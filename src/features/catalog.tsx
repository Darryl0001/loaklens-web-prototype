import { useRef, type PointerEvent } from 'react';
import { isStatus } from '../data/api';
import type { ApiStore } from '../data/api_store';
import { availabilityLabel, formatPrice, resultCount, type Listing, type ProductDetail, type SearchResult, type PublicShop } from '../data/models';
import { Icon } from '../shared/icon';
import { useNavigation } from '../shared/navigation';
import { ProductRows } from '../shared/product_rows';
import { AppBar, Button, Empty, ErrorMessage, Heading, IconButton, LoadStatus, PageList, ProductPhoto, Status } from '../shared/ui';
import { useAction } from '../shared/use_action';
import { useResource } from '../shared/use_resource';

export function FavoriteButton({ store, listing }: { store: ApiStore; listing: Listing }) {
  const save = useAction();
  const saved = store.isFavorite(listing.product.id);
  return <div className="relative"><IconButton icon={saved ? 'favorite_rounded' : 'favorite_border_rounded'}
    label={saved ? 'Remove from favorites' : 'Add to favorites'} aria-pressed={saved}
    disabled={save.pending} className={saved ? 'text-accent' : ''}
    onClick={() => void save.run(() => store.toggleFavorite(listing))} />
    {save.error && <div className="absolute top-full right-0 z-10 w-54 rounded-xl bg-white p-3 shadow-md"><ErrorMessage error={save.error} /></div>}
  </div>;
}

export function Preview({ store, id }: { store: ApiStore; id: number }) {
  const nav = useNavigation();
  const record = useResource(String(id), (signal) => store.publicListing(id, signal), { revision: store.catalogRevision });
  const listing = record.data;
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
      {listing && <FavoriteButton store={store} listing={listing} />}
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
    </> : record.loading || record.error ? <LoadStatus {...record} label="Loading product…" />
      : <Empty>This listing is no longer available.</Empty>}
  </div>;
}

export function Results({ store, result }: { store: ApiStore; result: SearchResult }) {
  const nav = useNavigation();
  const refresh = useAction();
  const records = useResource(result.search_id, (signal) => store.searchResults(result.search_id, signal), { revision: store.catalogRevision });
  const listings = records.data ?? [];
  const expired = isStatus(records.error, 404, 410);
  return <>
    <AppBar title="Search results" back={nav.back} />
    <div className="scroll-region"><PageList>
      <Heading subtitle={records.data ? resultCount(listings.length) : undefined}>“{result.query}”</Heading>
      <div className="mt-[22px]">
        {expired ? <div className="text-center">
          <Empty>This search has expired.</Empty>
          <Button variant="outline" disabled={refresh.pending} onClick={() => void refresh.run(async () => {
            nav.replace({ type: 'results', result: await store.search(result.query) });
          })}>Search again</Button><ErrorMessage error={refresh.error} />
        </div> : records.loading || records.error ? <LoadStatus {...records} label="Loading results…" />
          : listings.length ? <ProductRows mode="thumbnails" listings={listings} open={(id) => nav.open({ type: 'product', id })} />
            : <Empty>These listings are no longer available.</Empty>}
      </div>
    </PageList></div>
  </>;
}

function ShopBadge({ large = false }: { large?: boolean }) {
  return <span className={`grid shrink-0 place-items-center bg-pink text-accent ${large ? 'size-[52px] rounded-[13px]' : 'size-[42px] rounded-[10.5px]'}`}>
    <Icon name="storefront_outlined" size={large ? 28 : 22} />
  </span>;
}

function ContactCard({ shop, preview = false }: { shop: PublicShop; preview?: boolean }) {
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

function ProductSummary({ product }: { product: ProductDetail }) {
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

export function ProductPage({ store, id }: { store: ApiStore; id: number }) {
  const nav = useNavigation();
  const record = useResource(String(id), (signal) => store.publicListing(id, signal), { revision: store.catalogRevision });
  const listing = record.data;
  const photo = listing?.product.photo;
  return <section className="catalog-frame">
    <AppBar title="Product details" back={nav.back} centered warm={!!photo} action={listing && <FavoriteButton store={store} listing={listing} />} />
    {listing ? <div className="scroll-region"><div className="relative flow-root">
      {photo && <div className="product-hero"><ProductPhoto path={photo} name={listing.product.name} /></div>}
      <div className={`product-sheet ${photo ? 'product-sheet-with-photo' : ''}`}>
        <ProductSummary product={listing.product} />
        <div className="mt-[18px]"><ContactCard shop={listing.shop} preview /></div>
        <Button className="mt-4 w-full" onClick={() => nav.open({ type: 'shop', id: listing.shop.id })}>View shop profile</Button>
      </div>
    </div></div> : record.loading || record.error ? <LoadStatus {...record} label="Loading product…" />
      : <Empty>This listing is no longer available.</Empty>}
  </section>;
}

export function ShopPage({ store, id }: { store: ApiStore; id: number }) {
  const nav = useNavigation();
  const record = useResource(String(id), (signal) => store.publicShop(id, signal), { revision: store.catalogRevision });
  const products = useResource(record.data ? String(id) : null, (signal) => store.browse('', undefined, id, signal),
    { revision: store.catalogRevision });
  const shop = record.data;
  const listings = products.data ?? [];
  return <section className="catalog-frame">
    <AppBar title="Shop profile" back={nav.back} centered warm />
    {shop ? <div className="scroll-region">
      <div className="flex items-center gap-3 bg-warm px-[18px] pt-[22px] pb-6"><ShopBadge large /><Heading>{shop.name}</Heading></div>
      <div className="bg-warm"><div className="rounded-t-[26px] bg-white px-4 pt-6 pb-7">
        {!!shop.description && <p className="body-lg mx-1 mb-5">{shop.description}</p>}
        <ContactCard shop={shop} />
        <h2 className="head-sm mt-7 mb-1.5 font-bold">Products</h2>
        {products.loading || products.error ? <LoadStatus {...products} label="Loading products…" />
          : listings.length ? <ProductRows mode="shop" listings={listings} open={(productId) => nav.open({ type: 'product', id: productId })} />
          : <Empty>This shop has no public products yet.</Empty>}
      </div></div>
    </div> : record.loading || record.error ? <LoadStatus {...record} label="Loading shop…" />
      : <Empty>This shop is no longer available.</Empty>}
  </section>;
}
