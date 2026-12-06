import { useRef, type PointerEvent } from 'react';
import type { DemoStore } from '../data/demo_store';
import { availabilityLabel, formatPrice, resultCount, type Product, type SearchResult, type Shop } from '../data/models';
import { Icon } from '../shared/icon';
import { useNavigation } from '../shared/navigation';
import { ProductRows } from '../shared/product_rows';
import { AppBar, Button, Empty, Heading, IconButton, PageList, ProductPhoto, Status } from '../shared/ui';

export function FavoriteButton({ store, id }: { store: DemoStore; id: number }) {
  const saved = store.isFavorite(id);
  return <IconButton icon={saved ? 'favorite_rounded' : 'favorite_border_rounded'}
    label={saved ? 'Remove from favorites' : 'Add to favorites'} aria-pressed={saved}
    className={saved ? 'text-accent' : ''} onClick={() => store.toggleFavorite(id)} />;
}

export function Preview({ store, id }: { store: DemoStore; id: number }) {
  const nav = useNavigation();
  const listing = store.publicListing(id);
  const product = listing?.product;
  const sheet = useRef<HTMLDivElement>(null);
  const drag = useRef<{ pointer: number; startY: number; startTime: number; offset?: number } | null>(null);
  const ignoreClick = useRef(false);

  function startDrag(event: PointerEvent<HTMLButtonElement>) {
    if (!event.isPrimary || event.button !== 0) return;
    ignoreClick.current = false;
    drag.current = { pointer: event.pointerId, startY: event.clientY, startTime: event.timeStamp };
    event.currentTarget.setPointerCapture(event.pointerId);
  }

  function moveDrag(event: PointerEvent<HTMLButtonElement>) {
    const gesture = drag.current;
    const panel = sheet.current;
    if (!gesture || gesture.pointer !== event.pointerId || !panel) return;
    const distance = event.clientY - gesture.startY;
    if (Math.abs(distance) <= 6 && gesture.offset === undefined) return;
    if (gesture.offset === undefined) {
      const transform = getComputedStyle(panel).transform;
      gesture.offset = transform === 'none' ? 0 : new DOMMatrixReadOnly(transform).m42;
      panel.dataset.dragging = 'true';
    }
    panel.style.setProperty('--sheet-drag-y', `${Math.max(0, gesture.offset + distance)}px`);
  }

  function finishDrag(event: PointerEvent<HTMLButtonElement>, released: boolean) {
    const gesture = drag.current;
    if (!gesture || gesture.pointer !== event.pointerId) return;
    drag.current = null;
    const distance = event.clientY - gesture.startY;
    const elapsed = Math.max(1, event.timeStamp - gesture.startTime);
    const dismiss = released && (distance >= 80 || (distance >= 32 && distance / elapsed > 0.55));
    ignoreClick.current = gesture.offset !== undefined || Math.abs(distance) > 6 || dismiss;
    if (sheet.current) {
      delete sheet.current.dataset.dragging;
      if (!dismiss) sheet.current.style.removeProperty('--sheet-drag-y');
    }
    if (dismiss) nav.back();
  }

  return <div className="preview-sheet" ref={sheet}>
    <button type="button" className="drag-handle" tabIndex={-1} aria-label="Close product preview"
      onClick={() => {
        if (!ignoreClick.current) nav.back();
        ignoreClick.current = false;
      }}
      onPointerDown={startDrag} onPointerMove={moveDrag} onPointerUp={(event) => finishDrag(event, true)}
      onPointerCancel={(event) => finishDrag(event, false)} onLostPointerCapture={(event) => finishDrag(event, false)}>
      <span />
    </button>
    <header className="flex shrink-0 items-center pb-2 pr-3 pl-5">
      <h2 className="title-lg line-clamp-2 grow">{product?.name ?? 'Product preview'}</h2>
      {product && <FavoriteButton store={store} id={id} />}
      <IconButton label="Close preview" icon="close_rounded" className="text-muted" onClick={nav.back} />
    </header>
    {listing && product ? <>
      <div className="min-h-0 overflow-y-auto overscroll-contain px-5 pb-3.5">
        {product.photo && <div className="mb-3.5 h-[196px] overflow-hidden rounded-2xl"><ProductPhoto path={product.photo} name={product.name} contain /></div>}
        <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1.5">
          <span className={product.price === null ? 'body-sm text-muted' : 'title-md'}>{formatPrice(product.price)}</span>
          <Status tone={product.availability === 'inStock' ? 'sage' : 'panel'}>{availabilityLabel(product.availability)}</Status>
        </div>
        <p className="body-sm mt-1.5 text-muted">{listing.shop.name}</p>
        <p className="mt-2.5 line-clamp-3">{product.description}</p>
      </div>
      <div className="shrink-0 px-5"><Button icon="open_in_full_rounded" className="w-full" onClick={() => nav.replace({ type: 'product', id })}>Full details</Button></div>
    </> : <Empty>This listing is no longer available.</Empty>}
  </div>;
}

export function Results({ store, result }: { store: DemoStore; result: SearchResult }) {
  const nav = useNavigation();
  const listings = store.resolve(result);
  return <>
    <AppBar title="Search results" back={nav.back} />
    <div className="scroll-region"><PageList>
      <Heading subtitle={resultCount(listings.length)}>“{result.query}”</Heading>
      <div className="mt-[22px]">{listings.length ? <ProductRows mode="thumbnails" listings={listings} open={(id) => nav.open({ type: 'product', id })} />
        : <Empty>These listings are no longer available.</Empty>}</div>
    </PageList></div>
  </>;
}

function ShopBadge({ large = false }: { large?: boolean }) {
  return <span className={`grid shrink-0 place-items-center bg-pink text-accent ${large ? 'size-[52px] rounded-[13px]' : 'size-[42px] rounded-[10.5px]'}`}>
    <Icon name="storefront_outlined" size={large ? 28 : 22} />
  </span>;
}

function ContactCard({ shop, preview = false }: { shop: Shop; preview?: boolean }) {
  return <section className={preview ? 'body-sm rounded-[14px] bg-panel p-3.5' : 'rounded-2xl bg-panel px-5 pt-3.5 pb-3'}>
    {preview && <h2 className="title-md mb-2 flex items-center gap-2.5"><ShopBadge />{shop.name}</h2>}
    <p className={`flex ${preview ? 'gap-2' : 'gap-3'}`}><Icon name="location_on_outlined" size={preview ? 16 : 20} className="mt-0.5 text-muted" />{shop.address}</p>
    {(shop.contact_name || shop.phone) && <dl className="contact-table">
      {shop.contact_name && <><dt>Contact</dt><dd>{shop.contact_name}</dd></>}
      {shop.phone && <><dt>Phone</dt><dd>{preview ? shop.phone : <a className="flex min-h-11 items-center underline decoration-muted"
        href={`tel:${shop.phone.replace(/[^\d+]/g, '')}`}>{shop.phone}</a>}</dd></>}
    </dl>}
  </section>;
}

function ProductSummary({ product }: { product: Product }) {
  return <div className="summary mx-2 space-y-2.5">
    <div className="summary-heading">
      <h1>{product.name}</h1>
      <div className="summary-offer">
        <p className={product.price === null ? 'text-muted' : 'title-lg font-bold'}>{formatPrice(product.price)}</p>
        <p className="body-sm flex items-center gap-1.5"><span className={`size-2 shrink-0 rounded-full ${product.availability === 'inStock' ? 'bg-[#16834b]' : 'bg-muted'}`} />
          {availabilityLabel(product.availability)}</p>
      </div>
    </div>
    <p>{product.description}</p>
  </div>;
}

export function ProductPage({ store, id }: { store: DemoStore; id: number }) {
  const nav = useNavigation();
  const listing = store.publicListing(id);
  const photo = listing?.product.photo;
  return <section className="catalog-frame">
    <AppBar title="Product details" back={nav.back} centered warm={!!photo} action={listing && <FavoriteButton store={store} id={id} />} />
    {listing ? <div className="scroll-region"><div className="relative flow-root">
      {photo && <div className="product-hero"><ProductPhoto path={photo} name={listing.product.name} /></div>}
      <div className={`product-sheet ${photo ? 'product-sheet-with-photo' : ''}`}>
        <ProductSummary product={listing.product} />
        <div className="mt-[18px]"><ContactCard shop={listing.shop} preview /></div>
        <Button className="mt-4 w-full" onClick={() => nav.open({ type: 'shop', id: listing.shop.id })}>View shop profile</Button>
      </div>
    </div></div> : <Empty>This listing is no longer available.</Empty>}
  </section>;
}

export function ShopPage({ store, id }: { store: DemoStore; id: number }) {
  const nav = useNavigation();
  const shop = store.publicShop(id);
  const listings = store.browse('', undefined, id);
  return <section className="catalog-frame">
    <AppBar title="Shop profile" back={nav.back} centered warm />
    {shop ? <div className="scroll-region">
      <div className="flex items-center gap-3 bg-warm px-[18px] pt-[22px] pb-6"><ShopBadge large /><Heading>{shop.name}</Heading></div>
      <div className="bg-warm"><div className="rounded-t-[26px] bg-white px-4 pt-6 pb-7">
        {!!shop.description && <p className="body-lg mx-1 mb-5">{shop.description}</p>}
        <ContactCard shop={shop} />
        <h2 className="head-sm mt-7 mb-1.5 font-bold">Products</h2>
        {listings.length ? <ProductRows mode="shop" listings={listings} open={(productId) => nav.open({ type: 'product', id: productId })} />
          : <Empty>This shop has no public products yet.</Empty>}
      </div></div>
    </div> : <Empty>This shop is no longer available.</Empty>}
  </section>;
}
