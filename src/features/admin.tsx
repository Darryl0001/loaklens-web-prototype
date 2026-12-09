import { useState, type ReactNode } from 'react';
import type { ApiStore } from '../data/api_store';
import { availabilityLabel, formatPrice, titleCase, type ShopRecord as Shop } from '../data/models';
import { Field } from '../shared/fields';
import { Icon } from '../shared/icon';
import { useNavigation } from '../shared/navigation';
import { AppBar, Button, Empty, ErrorMessage, Heading, LoadStatus, PageList, Status } from '../shared/ui';
import { useAction } from '../shared/use_action';
import { useResource } from '../shared/use_resource';
import { AccessForm } from './account';

const reviewLabel = (shop: Shop) => shop.review_status === 'pending' ? 'Pending review' : titleCase(shop.review_status);

export function Admin({ store, direct }: { store: ApiStore; direct: boolean }) {
  const nav = useNavigation();
  const [tab, setTab] = useState(0);
  const signOut = useAction();
  return <>
    <AppBar title="Lokalens Admin" back={direct ? undefined : nav.back}
      action={store.adminSignedIn && <Button variant="text" disabled={signOut.pending} onClick={() => void signOut.run(async () => {
        await store.signOut(true); setTab(0);
      })}>Sign out</Button>} />
    <ErrorMessage error={signOut.error} />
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

function ReviewQueue({ store }: { store: ApiStore }) {
  const nav = useNavigation();
  const [id, setId] = useState<number>();
  const records = useResource('pending', (signal) => store.adminShops('', undefined, 'pending', signal), { revision: store.catalogRevision });
  const pending = records.data ?? [];
  const shop = pending.find((item) => item.id === id);
  return <AdminSplit list={<PageList>
    <Heading subtitle={records.data && (pending.length === 1 ? '1 application pending' : `${pending.length} applications pending`)}>Business review</Heading>
    <div className="mt-4">
      <LoadStatus loading={records.loading && !records.data} error={records.error} retry={records.retry} label="Loading review queue…" />
      {pending.length ? <div className="surface">{pending.map((item) =>
        <RecordRow key={item.id} name={item.name} subtitle={item.address} active={item.id === id} leading
          select={() => window.innerWidth >= 820 ? setId(item.id) : nav.open({ type: 'review', id: item.id })} />,
      )}</div> : records.data && <Empty icon="fact_check_outlined">The review queue is empty.</Empty>}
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

function ReviewDetails({ store, id, done }: { store: ApiStore; id: number; done: () => void }) {
  const [note, setNote] = useState('');
  const decision = useAction();
  const record = useResource(store.adminSignedIn ? String(id) : null, (signal) => store.adminShop(id, signal), { revision: store.catalogRevision });
  if (!store.adminSignedIn) return <Empty>Sign in as an admin.</Empty>;
  const shop = record.data;
  if (!shop) return <LoadStatus {...record} label="Loading application…" />;

  function review(status: 'approved' | 'declined') {
    void decision.run(async () => { await store.reviewShop(id, status, note); done(); });
  }

  return <PageList>
    <ShopRecord shop={shop} />
    {shop.review_status === 'pending' && <>
      <div className="mt-5"><Field label="Review note (optional)" name="note" rows={3} value={note} change={setNote} /></div>
      <div className="mt-3.5 flex flex-wrap gap-[9px]">
        <Button disabled={decision.pending} onClick={() => review('approved')}>Approve</Button>
        <Button variant="outline" disabled={decision.pending} onClick={() => review('declined')}>Decline</Button>
      </div>
    </>}
    <ErrorMessage error={decision.error} />
  </PageList>;
}

function Moderation({ store }: { store: ApiStore }) {
  const nav = useNavigation();
  const [isShop, setIsShop] = useState(true);
  const [keyword, setKeyword] = useState('');
  const [visibility, setVisibility] = useState('All');
  const [selected, setSelected] = useState<number>();
  const hidden = visibility === 'All' ? undefined : visibility === 'Hidden';
  const q = keyword.trim();
  const records = useResource(JSON.stringify([isShop, q, hidden]), async (signal) => isShop
    ? store.adminShops(q, hidden, undefined, signal) : store.adminProducts(q, hidden, signal),
    { revision: store.catalogRevision, delay: q ? 200 : 0 });
  const filtered = records.data ?? [];
  return <AdminSplit list={<PageList>
    <Heading>Moderation</Heading>
    <div className="mt-3.5 mb-3"><Segments labels={['Businesses', 'Products']} selected={isShop ? 0 : 1}
      select={(index) => { setIsShop(index === 0); setSelected(undefined); }} /></div>
    <div className="moderation-search relative">
      <Icon name="search_rounded" className="pointer-events-none absolute top-4 left-3 z-10 text-muted" />
      <Field label="Search records" name="records" value={keyword} change={(value) => setKeyword(value.slice(0, 200))} />
    </div>
    <div className="mt-2 mb-2.5 flex gap-2">
      {['All', 'Visible', 'Hidden'].map((label) =>
        <button type="button" className="chip" key={label} aria-pressed={visibility === label} onClick={() => setVisibility(label)}>{label}</button>)}
    </div>
    <LoadStatus loading={records.loading && !records.data} error={records.error} retry={records.retry} label="Loading records…" />
    {filtered.length ? <div className="surface">{filtered.map((item) =>
      <RecordRow key={item.id} name={item.name} subtitle={`${'review_status' in item ? reviewLabel(item) : titleCase(item.publication)} · ${item.hidden ? 'Hidden' : 'Visible'}`}
        active={item.id === selected} select={() => window.innerWidth >= 820 ? setSelected(item.id)
          : nav.open({ type: 'moderation', id: item.id, shop: isShop })} />,
    )}</div> : records.data && <Empty>No records match these filters.</Empty>}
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

function ModerationDetails({ store, id, isShop }: { store: ApiStore; id: number; isShop: boolean }) {
  const change = useAction();
  const record = useResource(store.adminSignedIn ? `${isShop}-${id}` : null, async (signal) => isShop
    ? store.adminShop(id, signal) : store.adminProduct(id, signal), { revision: store.catalogRevision });
  const item = record.data;
  const product = item && 'shop_id' in item ? item : undefined;
  const shop = item && 'review_status' in item ? item : undefined;
  const owner = useResource(product ? String(product.shop_id) : null, (signal) => store.adminShop(product!.shop_id, signal),
    { revision: store.catalogRevision });
  if (!store.adminSignedIn) return <Empty>Sign in as an admin.</Empty>;
  if (!item) return <LoadStatus {...record} label="Loading record…" />;
  return <PageList>
    {shop && <ShopRecord shop={shop} />}
    {product && <>
      <Heading subtitle={owner.data?.name}>{product.name}</Heading>
      <div className="mt-3 mb-2.5"><Status>{titleCase(product.publication)}</Status></div>
      <p className="body-lg">{product.description}</p>
      <p className="mt-2">{formatPrice(product.price)} · {availabilityLabel(product.availability)}</p>
    </>}
    <div className="mt-[13px] mb-[17px]"><Status tone={item.hidden ? 'pink' : 'sage'}>{item.hidden ? 'Hidden' : 'Visible'}</Status></div>
    <Button disabled={change.pending || record.loading} onClick={() => void change.run(() => store.setHidden(id, isShop, !item.hidden))}>
      {item.hidden ? 'Restore' : 'Hide'}
    </Button>
    <ErrorMessage error={change.error} />
    {Boolean(record.error) && <LoadStatus error={record.error} retry={record.retry} />}
  </PageList>;
}

export function AdminRecord({ store, type, id, isShop = false }: { store: ApiStore; type: 'review' | 'moderation'; id: number; isShop?: boolean }) {
  const nav = useNavigation();
  return <>
    <AppBar back={nav.back} title={type === 'review' ? 'Shop application' : isShop ? 'Business record' : 'Product record'} />
    <div className="scroll-region">{type === 'review' ? <ReviewDetails store={store} id={id} done={nav.back} />
      : <ModerationDetails store={store} id={id} isShop={isShop} />}</div>
  </>;
}
