import { useState, type FormEvent } from 'react';
import { asset } from '../data/assets';
import type { DemoStore } from '../data/demo_store';
import { categories } from '../data/fixtures';
import { availabilityLabel, availabilityLabels, formatPrice, titleCase, type Availability, type Product, type Publication, type ShopInfo } from '../data/models';
import { parseCentavos } from '../data/search';
import { Field } from '../shared/fields';
import { Icon, type IconName } from '../shared/icon';
import { useNavigation } from '../shared/navigation';
import { AppBar, Button, Empty, ErrorMessage, Heading, PageList, ProductPhoto, Status, messageFrom } from '../shared/ui';

const benefits: { icon: IconName; title: string; description: string }[] = [
  { icon: 'search_rounded', title: 'Get found locally', description: 'Reach shoppers looking for products like yours nearby.' },
  { icon: 'photo_outlined', title: 'Showcase your products', description: 'Share photos, prices, and availability so shoppers know what you offer.' },
  { icon: 'location_on_outlined', title: 'Make your shop easy to find', description: 'Give shoppers one place to see your location, contact details, and products.' },
];

export function ShopIntro() {
  const nav = useNavigation();
  return <>
    <AppBar back={nav.back} />
    <div className="scroll-region"><div className="mx-auto max-w-[520px] px-2 pb-5">
      <div className="business-banner flex items-center gap-1.5 rounded-2xl py-3 pr-2 pl-4">
        <h1 className="head-sm grow font-bold leading-[1.12]">Help nearby shoppers discover your&nbsp;shop</h1>
        <img className="intro-art" src={asset('assets/account/business-storefront.png')} alt="" />
      </div>
      <div className="space-y-[22px] px-3 pt-6">
        {benefits.map(({ icon, title, description }) => <div className="flex items-start gap-3" key={title}>
          <span className="grid size-12 shrink-0 place-items-center rounded-full bg-pink text-accent"><Icon name={icon} /></span>
          <div><h2 className="title-md mb-1">{title}</h2><p>{description}</p></div>
        </div>)}
      </div>
    </div></div>
    <div className="fixed-form-footer"><Button className="w-full max-w-[488px]" onClick={() => nav.open({ type: 'shopForm', fromIntro: true })}>
      Set up your shop <Icon name="arrow_forward_rounded" size={18} />
    </Button></div>
  </>;
}

export function Business({ store }: { store: DemoStore }) {
  const nav = useNavigation();
  const [filter, setFilter] = useState<Publication>();
  const [actionError, setActionError] = useState('');
  const shop = store.accountShop;
  if (!shop) return null;
  const addProduct = <Button icon="add_rounded" onClick={() => nav.open({ type: 'productForm' })}>Add product</Button>;

  if (shop.review === 'pending') return <section className="scroll-region">
    <div className="business-stage pt-[30px]">
      <Heading>Shop application</Heading>
      <p className="title-md mt-3.5 flex items-center gap-2.5 text-[20px]">
        <Icon name="storefront_outlined" className="text-muted" /><span>{shop.name}</span>
      </p>
      <div className="business-message business-message-offset">
        <span className="grid size-[72px] place-items-center rounded-full bg-[#fff2de] text-[#ae630e]"><Icon name="schedule_rounded" size={43} /></span>
        <h2 className="head-sm mt-3 font-bold">Pending review</h2>
        <p className="mt-3 max-w-[280px] text-muted">You can add and publish products once your shop is approved.</p>
      </div>
    </div>
  </section>;

  if (shop.review === 'declined') return <section className="scroll-region"><PageList width={580}>
    <Heading subtitle="Shop application">{shop.name}</Heading>
    <div className="surface mt-[22px] p-[18px]">
      <Status tone="pink">Declined</Status>
      <p className="body-lg mt-3">You can update your shop details and submit your application again.</p>
      {shop.review_note && <p className="mt-3 text-muted">{shop.review_note}</p>}
    </div>
    <Button className="mt-[17px] w-full" onClick={() => nav.open({ type: 'shopForm' })}>Update and resubmit</Button>
  </PageList></section>;

  if (store.hasUnseenShopApproval) return <section className="scroll-region">
    <div className="business-stage"><div className="business-message p-6">
      <span className="grid size-[86px] place-items-center rounded-full bg-sage text-[#22663c]"><Icon name="check_circle_outline_rounded" size={45} /></span>
      <h1 className="mt-4">Your shop is approved!</h1>
      <p className="mt-2.5 max-w-[320px] text-muted">{shop.name} can now add and publish products for nearby shoppers.</p>
      <Button className="mt-6" onClick={() => store.acknowledgeShopApproval()}>Continue to My shop <Icon name="arrow_forward_rounded" size={18} /></Button>
    </div></div>
  </section>;

  const products = store.ownerProducts;
  const listings = products.filter((item) => !filter || item.publication === filter);
  return <section className="scroll-region">
    <div className="business-stage py-6">
      <Heading>My shop</Heading>
      <div className="mt-2.5 flex items-center gap-2 border-b border-line pb-[7px]">
        <Icon name="storefront_outlined" /><p className="title-md grow">{shop.name}</p>
        <Button variant="text" className="px-1" onClick={() => nav.open({ type: 'shopForm' })}>Edit shop profile</Button>
      </div>
      {shop.hidden && <p className="body-sm mt-3 text-muted">Your shop is hidden by moderation.</p>}
      {products.length ? <>
        <div className="mt-3.5">{addProduct}</div>
        <div className="mt-2.5 flex gap-2 overflow-x-auto border-b border-line pb-[9px]">
          {([undefined, 'published', 'draft', 'unpublished'] as const).map((status) =>
            <button type="button" className="chip" aria-pressed={filter === status} key={status ?? 'all'}
              onClick={() => setFilter(filter === status ? undefined : status)}>{status ? titleCase(status) : 'All'}</button>)}
        </div>
        <ErrorMessage error={actionError} />
        {listings.length ? <div className="divide-y divide-line">
          {listings.map((product) => <OwnerListing product={product} key={product.id}
            edit={() => nav.open({ type: 'productForm', id: product.id })}
            toggle={() => {
              try { store.setPublication(product.id, product.publication === 'published' ? 'unpublished' : 'published'); setActionError(''); }
              catch (error) { setActionError(messageFrom(error)); }
            }} />)}
        </div> : <Empty>No products match this filter.</Empty>}
      </> : <div className="business-message business-message-offset gap-4">
        <span className="grid size-[84px] place-items-center rounded-full bg-pink text-accent"><Icon name="inventory_2_outlined" size={39} /></span>
        <h2 className="head-sm font-bold">No products yet</h2>{addProduct}
      </div>}
    </div>
  </section>;
}

function OwnerListing({ product, edit, toggle }: { product: Product; edit: () => void; toggle: () => void }) {
  const [menu, setMenu] = useState(false);
  const label = `Manage ${product.name}`;
  const published = product.publication === 'published';
  return <article className="flex items-center gap-3 py-3.5">
    <div className="grid size-[72px] shrink-0 place-items-center overflow-hidden rounded-xl bg-panel text-muted">
      {product.photo ? <ProductPhoto path={product.photo} name="" /> : <Icon name="image_outlined" />}
    </div>
    <div className="grow space-y-1">
      <h2 className="title-md">{product.name}</h2>
      <p className="body-sm text-muted">{formatPrice(product.price)} · {availabilityLabel(product.availability)}</p>
      <div className="flex flex-wrap gap-1.5">
        <Status tone={published ? 'sage' : 'panel'}>{titleCase(product.publication)}</Status>
        {product.hidden && <Status tone="pink">Hidden by moderation</Status>}
      </div>
    </div>
    <div className="relative" onBlur={(event) => {
      if (!event.currentTarget.contains(event.relatedTarget)) setMenu(false);
    }} onKeyDown={(event) => {
      if (event.key === 'Escape' && menu) { event.stopPropagation(); setMenu(false); }
    }}>
      <button type="button" className="icon-button text-muted" title={label} aria-label={label} aria-expanded={menu}
        onClick={() => setMenu(!menu)}><Icon name="more_horiz_rounded" /></button>
      {menu && <div className="owner-menu">
        <button type="button" onClick={() => { setMenu(false); edit(); }}>Edit</button>
        <button type="button" onClick={() => { setMenu(false); toggle(); }}>{published ? 'Unpublish' : 'Publish'}</button>
      </div>}
    </div>
  </article>;
}

function trimmedData(event: FormEvent<HTMLFormElement>) {
  const data = new FormData(event.currentTarget);
  return (name: string) => String(data.get(name) ?? '').trim();
}

export function ShopForm({ store, fromIntro = false }: { store: DemoStore; fromIntro?: boolean }) {
  const nav = useNavigation();
  const shop = store.accountShop;
  const [errors, setErrors] = useState<Record<string, string>>({});
  const approved = shop?.review === 'approved';
  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const value = trimmedData(event);
    const info: ShopInfo = { name: value('name'), address: value('address'), description: value('description'),
      contact_name: value('contact_name'), phone: value('phone') };
    const problems: Record<string, string> = {};
    if (!info.name) problems.name = 'This field is required.';
    if (!info.address) problems.address = 'This field is required.';
    const digits = info.phone.replace(/\D/g, '');
    if (!info.phone) problems.phone = 'Enter a business phone number.';
    else if (digits.length < 7 || digits.length > 15 || !/^\+?[\d\s().-]+$/.test(info.phone)) problems.phone = 'Enter a valid phone number.';
    setErrors(problems);
    if (Object.keys(problems).length) return;
    try {
      store.saveShop(info);
      if (fromIntro) nav.finishShopSetup();
      else nav.back();
    } catch (error) { setErrors({ form: messageFrom(error) }); }
  }

  return <>
    <AppBar back={nav.back} title={shop ? approved ? 'Edit shop profile' : 'Resubmit shop' : undefined} />
    <form onSubmit={submit} className="flex min-h-0 grow flex-col">
      <div className="scroll-region"><div className="form-content">
        {!shop && <div className="mb-[30px]"><Heading>Set up your shop</Heading></div>}
        <h2 className="section-heading mb-3">Shop details</h2>
        <div className="space-y-[13px]">
          <Field label="Shop name" name="name" initial={shop?.name} error={errors.name} />
          <Field label="Shop address" name="address" initial={shop?.address} error={errors.address} />
          <Field label="Description (optional)" name="description" initial={shop?.description} rows={3} />
        </div>
        <h2 className="section-heading mt-3.5 mb-3">Public contact details</h2>
        <div className="space-y-[13px]">
          <Field label="Contact name (optional)" name="contact_name" initial={shop?.contact_name} />
          <Field label="Business phone" name="phone" type="tel" initial={shop?.phone} error={errors.phone} />
          <ErrorMessage error={errors.form} />
        </div>
      </div></div>
      <div className="fixed-form-footer"><Button type="submit" className="w-full max-w-[524px]">{approved ? 'Save shop profile' : 'Submit for review'}</Button></div>
    </form>
  </>;
}

export function ProductForm({ store, id }: { store: DemoStore; id?: number }) {
  const nav = useNavigation();
  const product = store.ownerProducts.find((item) => item.id === id);
  const [photo, setPhoto] = useState(product?.photo ?? null);
  const [photoName, setPhotoName] = useState(product?.photo_name);
  const [photoError, setPhotoError] = useState('');
  const [loading, setLoading] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const published = product?.publication === 'published';

  async function choosePhoto(file: File) {
    setPhotoError('');
    if (!/\.(jpe?g|png)$/i.test(file.name)) { setPhotoError('Choose a JPG or PNG image.'); return; }
    if (file.size > 10 * 1024 * 1024) { setPhotoError('Choose an image that is 10 MB or smaller.'); return; }
    setLoading(true);
    try {
      const candidate = await new Promise<string>((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => resolve(String(reader.result));
        reader.onerror = () => reject(reader.error);
        reader.readAsDataURL(file);
      });
      const image = new Image();
      image.src = candidate;
      await image.decode();
      setPhoto(candidate);
      setPhotoName(file.name);
    } catch {
      setPhotoError('Couldn’t open this photo. Try another file.');
    } finally { setLoading(false); }
  }

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (loading) return;
    const value = trimmedData(event);
    const name = value('name');
    const description = value('description');
    const categoryId = Number(value('category'));
    const price = parseCentavos(value('price'));
    const problems: Record<string, string> = {};
    if (!name) problems.name = 'This field is required.';
    if (!description) problems.description = 'This field is required.';
    if (!categoryId) problems.category = 'Choose a category.';
    if (price === null) problems.price = value('price') ? 'Enter a price such as 1,299 or 1299.50.' : 'Enter a product price.';
    setErrors(problems);
    if (Object.keys(problems).length) return;
    const publish = (event.nativeEvent as SubmitEvent).submitter?.getAttribute('value') === 'publish';
    try {
      store.saveProduct({ name, description, category_id: categoryId, price, photo, photo_name: photoName,
        availability: (value('availability') || null) as Availability | null }, id, publish);
      nav.back();
    } catch (error) { setErrors({ form: messageFrom(error) }); }
  }

  return <>
    <AppBar title={product ? 'Edit product' : 'Add product'} back={nav.back} />
    <form onSubmit={submit} className="scroll-region"><PageList width={560} className="space-y-[13px]">
      <Field label="Product name" name="name" initial={product?.name} error={errors.name} />
      <Field label="Description" name="description" initial={product?.description} rows={4} error={errors.description} />
      <Field label="Category" name="category" initial={product ? String(product.category_id) : ''} error={errors.category}
        options={[{ value: '', label: '' }, ...categories.map((category) => ({ value: String(category.id), label: category.name }))]} />
      <div className="surface space-y-2 p-3">
        <h2 className="title-sm">Product photo (optional)</h2>
        {photo ? <div className="flex items-center gap-3">
          <div className="size-[72px] shrink-0 overflow-hidden rounded-xl"><ProductPhoto path={photo} name="Photo preview" /></div>
          <p className="body-sm line-clamp-2">{photoName ?? 'Current photo'}</p>
        </div> : <p className="body-sm text-muted">JPG or PNG, up to 10 MB</p>}
        <div className="flex flex-wrap items-center gap-2">
          <label className="action action-outline cursor-pointer">
            <Icon name="upload_rounded" size={18} />{loading ? 'Opening photo…' : photo ? 'Replace photo' : 'Choose photo'}
            <input type="file" aria-label={photo ? 'Replace photo' : 'Choose photo'} className="sr-only" accept=".jpg,.jpeg,.png,image/jpeg,image/png" disabled={loading}
              onChange={(event) => { const file = event.target.files?.[0]; if (file) void choosePhoto(file); event.target.value = ''; }} />
          </label>
          {photo && <Button variant="text" disabled={loading} onClick={() => { setPhoto(null); setPhotoName(undefined); setPhotoError(''); }}>Remove photo</Button>}
        </div>
        <ErrorMessage error={photoError} />
      </div>
      <Field label="Price in PHP (required)" name="price" error={errors.price}
        initial={product?.price == null ? '' : (product.price / 100).toFixed(product.price % 100 ? 2 : 0)} />
      <Field label="Availability" name="availability" initial={product?.availability ?? ''} options={[
        { value: '', label: 'Unspecified' }, ...Object.entries(availabilityLabels).map(([value, label]) => ({ value, label })),
      ]} />
      <ErrorMessage error={errors.form} />
      <div className="grid gap-2 pt-1">
        {!published && <Button type="submit" value="publish" disabled={loading}>Save and publish</Button>}
        <Button type="submit" variant={published ? 'filled' : 'outline'} disabled={loading}>{product ? 'Save changes' : 'Save draft'}</Button>
      </div>
    </PageList></form>
  </>;
}
