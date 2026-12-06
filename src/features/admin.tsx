import { useState, type ReactNode } from 'react';
import type { DemoStore } from '../data/demo_store';
import { availabilityLabel, formatPrice, titleCase, type Shop } from '../data/models';
import { Field } from '../shared/fields';
import { Icon } from '../shared/icon';
import { useNavigation } from '../shared/navigation';
import { AppBar, Button, Empty, ErrorMessage, Heading, PageList, Status, messageFrom } from '../shared/ui';
import { AccessForm } from './account';

const reviewLabel = (shop: Shop) => shop.review === 'pending' ? 'Pending review' : titleCase(shop.review);

export function Admin({ store, direct }: { store: DemoStore; direct: boolean }) {
  const nav = useNavigation();
  const [tab, setTab] = useState(0);
  return <>
    <AppBar title="Lokalens Admin" back={direct ? undefined : nav.back}
      action={store.adminSignedIn && <Button variant="text" onClick={() => { setTab(0); store.signOut(true); }}>Sign out</Button>} />
    {!store.adminSignedIn ? <AccessForm store={store} admin success={() => {}} /> : <>
      <div className="mx-auto w-full max-w-[1100px] px-5 pt-[5px]">
        <Segments labels={['Business review', 'Moderation']} selected={tab} select={setTab} />
      </div>
      <div className="relative min-h-0 grow">
        <div className="layer" hidden={tab !== 0}><ReviewQueue store={store} /></div>
        <div className="layer" hidden={tab !== 1}><Moderation store={store} /></div>
      </div>
    </>}
  </>;
}

function Segments({ labels, selected, select }: { labels: string[]; selected: number; select: (index: number) => void }) {
  return <div className="segments">
    {labels.map((label, index) => <button type="button" key={label} aria-pressed={selected === index}
      onClick={() => select(index)}>{label}</button>)}
  </div>;
}

function AdminSplit({ list, details }: { list: ReactNode; details: ReactNode }) {
  return <div className="admin-split">
    <div className="admin-list scroll-region">{list}</div>
    <div className="admin-details scroll-region">{details}</div>
  </div>;
}

function ReviewQueue({ store }: { store: DemoStore }) {
  const nav = useNavigation();
  const [id, setId] = useState<number>();
  const pending = store.adminShops.filter((shop) => shop.review === 'pending');
  const shop = pending.find((item) => item.id === id);
  return <AdminSplit list={<PageList>
    <Heading subtitle={pending.length === 1 ? '1 application pending' : `${pending.length} applications pending`}>Business review</Heading>
    <div className="mt-4">
      {pending.length ? <div className="surface">{pending.map((item) =>
        <RecordRow key={item.id} name={item.name} subtitle={item.address} active={item.id === id} leading
          select={() => window.innerWidth >= 820 ? setId(item.id) : nav.open({ type: 'review', id: item.id })} />,
      )}</div> : <Empty icon="fact_check_outlined">The review queue is empty.</Empty>}
    </div>
  </PageList>} details={shop ? <ReviewDetails key={shop.id} store={store} id={shop.id} done={() => setId(undefined)} />
    : <ChooseRecord>Select an application to review.</ChooseRecord>} />;
}

function ShopRecord({ shop }: { shop: Shop }) {
  return <>
    <Heading>{shop.name}</Heading>
    <div className="my-3"><Status>{reviewLabel(shop)}</Status></div>
    {shop.description && <p>{shop.description}</p>}
    <p>{shop.address}</p>
    {shop.contact_name && <p>{shop.contact_name}</p>}
    {shop.phone && <p>{shop.phone}</p>}
    {shop.review_note && <p className="mt-2 text-muted">Review note · {shop.review_note}</p>}
  </>;
}

function ReviewDetails({ store, id, done }: { store: DemoStore; id: number; done: () => void }) {
  const [note, setNote] = useState('');
  const [error, setError] = useState('');
  if (!store.adminSignedIn) return <Empty>Sign in as an admin.</Empty>;
  const shop = store.adminShops.find((item) => item.id === id);
  if (!shop) return <Empty>This record is unavailable.</Empty>;

  function review(status: 'approved' | 'declined') {
    try { store.reviewShop(id, status, note); done(); }
    catch (failure) { setError(messageFrom(failure)); }
  }

  return <PageList>
    <ShopRecord shop={shop} />
    <div className="mt-5"><Field label="Review note (optional)" name="note" rows={3} value={note} change={setNote} /></div>
    <div className="mt-3.5 flex flex-wrap gap-[9px]">
      <Button onClick={() => review('approved')}>Approve</Button>
      <Button variant="outline" onClick={() => review('declined')}>Decline</Button>
    </div>
    <ErrorMessage error={error} />
  </PageList>;
}

function Moderation({ store }: { store: DemoStore }) {
  const nav = useNavigation();
  const [isShop, setIsShop] = useState(true);
  const [keyword, setKeyword] = useState('');
  const [visibility, setVisibility] = useState('All');
  const [selected, setSelected] = useState<number>();
  const records = isShop ? store.adminShops : store.adminProducts;
  const filtered = records.filter((item) => item.name.toLowerCase().includes(keyword.trim().toLowerCase())
    && (visibility === 'All' || item.hidden === (visibility === 'Hidden')));
  return <AdminSplit list={<PageList>
    <Heading>Moderation</Heading>
    <div className="mt-3.5 mb-3"><Segments labels={['Businesses', 'Products']} selected={isShop ? 0 : 1}
      select={(index) => { setIsShop(index === 0); setSelected(undefined); }} /></div>
    <div className="moderation-search relative">
      <Icon name="search_rounded" className="pointer-events-none absolute top-4 left-3 z-10 text-muted" />
      <Field label="Search records" name="records" value={keyword} change={setKeyword} />
    </div>
    <div className="mt-2 mb-2.5 flex gap-2">
      {['All', 'Visible', 'Hidden'].map((label) =>
        <button type="button" className="chip" key={label} aria-pressed={visibility === label} onClick={() => setVisibility(label)}>{label}</button>)}
    </div>
    {filtered.length ? <div className="surface">{filtered.map((item) =>
      <RecordRow key={item.id} name={item.name} subtitle={`${'review' in item ? reviewLabel(item) : titleCase(item.publication)} · ${item.hidden ? 'Hidden' : 'Visible'}`}
        active={item.id === selected} select={() => window.innerWidth >= 820 ? setSelected(item.id)
          : nav.open({ type: 'moderation', id: item.id, shop: isShop })} />,
    )}</div> : <Empty>No records match these filters.</Empty>}
  </PageList>} details={selected === undefined ? <ChooseRecord>Select a record to inspect.</ChooseRecord>
    : <ModerationDetails key={`${isShop}-${selected}`} store={store} id={selected} isShop={isShop} />} />;
}

function RecordRow({ name, subtitle, active, leading, select }: {
  name: string; subtitle: string; active: boolean; leading?: boolean; select: () => void;
}) {
  return <button type="button" className={`record-row ${active ? 'bg-pink text-accent' : ''}`} onClick={select}>
    {leading && <Icon name="storefront_outlined" />}
    <span className="grow"><span className={leading ? 'body-lg block' : 'title-md block'}>{name}</span>
      <span className="body-sm text-muted">{subtitle}</span></span>
    <Icon name="chevron_right_rounded" />
  </button>;
}

function ChooseRecord({ children }: { children: string }) {
  return <div className="grid h-full place-items-center"><Empty icon="list_alt_outlined">{children}</Empty></div>;
}

function ModerationDetails({ store, id, isShop }: { store: DemoStore; id: number; isShop: boolean }) {
  const [error, setError] = useState('');
  if (!store.adminSignedIn) return <Empty>Sign in as an admin.</Empty>;
  const shop = isShop ? store.adminShops.find((item) => item.id === id) : undefined;
  const product = isShop ? undefined : store.adminProducts.find((item) => item.id === id);
  const item = shop ?? product;
  if (!item) return <Empty>This record is unavailable.</Empty>;
  return <PageList>
    {shop && <ShopRecord shop={shop} />}
    {product && <>
      <Heading subtitle={store.adminShops.find((entry) => entry.id === product.shop_id)?.name}>{product.name}</Heading>
      <div className="mt-3 mb-2.5"><Status>{titleCase(product.publication)}</Status></div>
      <p className="body-lg">{product.description}</p>
      <p className="mt-2">{formatPrice(product.price)} · {availabilityLabel(product.availability)}</p>
    </>}
    <div className="mt-[13px] mb-[17px]"><Status tone={item.hidden ? 'pink' : 'sage'}>{item.hidden ? 'Hidden' : 'Visible'}</Status></div>
    <Button onClick={() => {
      try { store.setHidden(id, isShop, !item.hidden); setError(''); }
      catch (failure) { setError(messageFrom(failure)); }
    }}>{item.hidden ? 'Restore' : 'Hide'}</Button>
    <ErrorMessage error={error} />
  </PageList>;
}

export function AdminRecord({ store, type, id, isShop = false }: { store: DemoStore; type: 'review' | 'moderation'; id: number; isShop?: boolean }) {
  const nav = useNavigation();
  return <>
    <AppBar back={nav.back} title={type === 'review' ? 'Shop application' : isShop ? 'Business record' : 'Product record'} />
    <div className="scroll-region">{type === 'review' ? <ReviewDetails store={store} id={id} done={nav.back} />
      : <ModerationDetails store={store} id={id} isShop={isShop} />}</div>
  </>;
}
