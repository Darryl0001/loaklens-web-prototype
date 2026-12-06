import { useLayoutEffect, useRef, useState, type CSSProperties } from 'react';
import { asset } from '../data/assets';
import type { DemoStore } from '../data/demo_store';
import { categories } from '../data/fixtures';
import { formatPrice, resultCount } from '../data/models';
import { Icon } from '../shared/icon';
import { useNavigation } from '../shared/navigation';
import { Empty, Heading, IconButton, ProductPhoto } from '../shared/ui';

export function Browse({ store }: { store: DemoStore }) {
  const nav = useNavigation();
  const [query, setQuery] = useState('');
  const [category, setCategory] = useState<number>();
  const listings = store.browse(query, category);

  return <section className="scroll-region browse mx-auto w-full max-w-[960px]" aria-label="Browse products">
    <div className="px-5 pt-6 pb-3">
      <Heading>Browse</Heading>
      <div className="search-field mt-[17px]">
        <Icon name="search_rounded" className="mx-3 text-muted" />
        <input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search products" aria-label="Search products" enterKeyHint="search" />
        {query && <IconButton icon="close_rounded" label="Clear search" onClick={() => setQuery('')} />}
      </div>
      <CategoryFilters category={category} select={setCategory} />
      {!query.trim() && category === undefined && <div className="browse-banner mt-2">
        <h2>Good finds are closer than you&nbsp;think</h2>
        <img src={asset('assets/browse/nearby-finds.png')} alt="" />
      </div>}
      <p className="mt-3.5 text-muted" aria-live="polite">{resultCount(listings.length)}</p>
    </div>
    {listings.length ? <div className="browse-grid">
      {listings.map(({ product, shop }) => <button type="button" className="browse-card" key={product.id} onClick={() => nav.open({ type: 'product', id: product.id })}>
        <div className="browse-photo">
          {product.photo ? <ProductPhoto path={product.photo} name="" /> : <div className="body-sm flex size-full flex-col items-center justify-center gap-[5px] bg-panel text-muted">
            <Icon name="image_outlined" size={27} />No photo
          </div>}
        </div>
        <div className="browse-details">
          <span className="title-md line-clamp-2">{product.name}</span>
          <span className="body-sm mt-[3px] truncate text-muted">{shop.name}</span>
          <span className={`title-md mt-auto truncate ${product.price === null ? 'font-normal text-muted' : 'font-bold'}`}>{formatPrice(product.price)}</span>
        </div>
      </button>)}
    </div> : <Empty>No products match these filters.</Empty>}
  </section>;
}

function CategoryFilters({ category, select }: { category?: number; select: (id?: number) => void }) {
  const list = useRef<HTMLDivElement>(null);
  const [position, setPosition] = useState(0);
  const [scroll, setScroll] = useState({ max: 0, thumb: 100 });

  useLayoutEffect(() => {
    const element = list.current!;
    const observer = new ResizeObserver(() => {
      const { clientWidth, scrollWidth } = element;
      setScroll({ max: scrollWidth - clientWidth, thumb: scrollWidth ? 100 * clientWidth / scrollWidth : 100 });
      setPosition(element.scrollLeft);
    });
    observer.observe(element);
    return () => observer.disconnect();
  }, []);

  return <div className="category-strip mt-3">
    <div className="categories" aria-label="Categories" ref={list} onScroll={(event) => setPosition(event.currentTarget.scrollLeft)}>
      {[{ id: undefined, name: 'All' }, ...categories].map(({ id, name }) =>
        <button type="button" className="chip" aria-pressed={category === id} key={name}
          onClick={() => select(category === id ? undefined : id)}>{name}</button>)}
    </div>
    {scroll.max > 0 && <input type="range" className="category-scrollbar" aria-label="Scroll categories" min={0} max={scroll.max}
      value={position} style={{ '--thumb-width': `${scroll.thumb}%` } as CSSProperties}
      onChange={(event) => { list.current!.scrollLeft = event.currentTarget.valueAsNumber; }} />}
  </div>;
}
