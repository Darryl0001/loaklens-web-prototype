import { formatPrice, type Listing } from '../data/models';
import { Icon } from './icon';
import { ProductPhoto } from './ui';

const styles = {
  1: ['soup_kitchen_outlined', 'bg-pink'],
  2: ['coffee_outlined', 'bg-lavender'],
  3: ['shopping_bag_outlined', 'bg-panel'],
  4: ['chair_outlined', 'bg-panel'],
  10: ['chair_outlined', 'bg-panel'],
} as const;

export function ProductRows({ listings, open, mode = 'chat' }: {
  listings: Listing[]; open: (id: number) => void; mode?: 'chat' | 'thumbnails' | 'shop' | 'favorites';
}) {
  return <div className="product-rows">
    {listings.map(({ product, shop }) => {
      const style = styles[product.category_id as keyof typeof styles] ?? ['inventory_2_outlined', 'bg-panel'];
      const showThumb = mode === 'shop' || mode === 'favorites' || (mode === 'thumbnails' && product.photo);
      return <button key={product.id} type="button" className={`product-row ${mode === 'shop' ? 'shop-row' : ''}`} onClick={() => open(product.id)}>
        {showThumb && <span className={`row-thumbnail ${style[1]}`}>
          {product.photo ? <ProductPhoto path={product.photo} name="" /> : <Icon name={style[0]} size={20} />}
        </span>}
        <span className="row-label">
          <span className="title-md block">{product.name}</span>
          {mode !== 'shop' && <span className="body-sm mt-0.5 block text-muted">{shop.name}</span>}
          <span className={`row-price-stacked ${product.price === null ? 'body-sm text-muted' : 'title-sm'}`}>{formatPrice(product.price)}</span>
        </span>
        <span className={`row-price ${product.price === null ? 'body-sm text-muted' : mode === 'shop' ? 'body-lg' : 'title-sm'}`}>{formatPrice(product.price)}</span>
        <Icon name="chevron_right_rounded" size={17} className="text-muted" />
      </button>;
    })}
  </div>;
}
