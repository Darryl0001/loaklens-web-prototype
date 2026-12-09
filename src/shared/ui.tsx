import type { ButtonHTMLAttributes, ReactNode } from 'react';
import { asset } from '../data/assets';
import { Icon, type IconName } from './icon';

type ButtonProps = ButtonHTMLAttributes<HTMLButtonElement> & {
  icon?: IconName;
  variant?: 'filled' | 'outline' | 'text' | 'tonal';
};

export function Button({ variant = 'filled', icon, className = '', children, ...props }: ButtonProps) {
  return <button type="button" {...props} className={`action action-${variant} ${className}`}>
    {icon && <Icon name={icon} size={18} />}{children}
  </button>;
}

export function IconButton({ icon, label, size, className = '', ...props }: Omit<ButtonProps, 'icon'> & {
  icon: IconName; label: string; size?: number;
}) {
  return <button type="button" {...props} aria-label={label} title={label} className={`icon-button ${className}`}>
    <Icon name={icon} size={size} />
  </button>;
}

export function Heading({ children, subtitle }: { children: ReactNode; subtitle?: ReactNode }) {
  return <><h1>{children}</h1>{subtitle && <p className="mt-1.5 text-muted">{subtitle}</p>}</>;
}

export function AppBar({ title, back, centered = false, warm = false, action, bordered = false }: {
  title?: string; back?: () => void; centered?: boolean; warm?: boolean; action?: ReactNode; bordered?: boolean;
}) {
  return <header className={`app-bar ${centered ? 'app-bar-centered' : ''} ${warm ? 'bg-warm' : 'bg-white'} ${bordered ? 'border-b border-line' : ''}`}>
    {back && <IconButton icon="arrow_back" label="Back" onClick={back} size={centered ? 21 : 24}
      className={centered ? 'catalog-back' : ''} />}
    {title && <span className="title-md app-bar-title">{title}</span>}
    {action && <div className="app-bar-action">{action}</div>}
  </header>;
}

export function PageList({ children, width = 720, className = '' }: { children: ReactNode; width?: number; className?: string }) {
  return <div className={`page-list ${className}`} style={{ maxWidth: width }}>{children}</div>;
}

export function Empty({ icon = 'search_off_outlined', children }: { icon?: IconName; children: ReactNode }) {
  return <div className="flex flex-col items-center gap-3 px-3 py-9 text-center text-muted"><Icon name={icon} size={30} /><p>{children}</p></div>;
}

export function Status({ children, tone = 'panel' }: { children: ReactNode; tone?: 'panel' | 'sage' | 'pink' | 'lavender' }) {
  return <span className={`status status-${tone}`}>{children}</span>;
}

export function BrandMark() {
  return <span className="grid size-[38px] place-items-center rounded-full bg-accent text-white"><Icon name="location_on_outlined" size={23} /></span>;
}

export function Photo({ path, name, className = '', contain = false }: { path: string; name: string; className?: string; contain?: boolean }) {
  return <img className={`size-full ${contain ? 'object-contain' : 'object-cover'} ${className}`} src={asset(path)} alt={name}
    onError={(event) => { event.currentTarget.hidden = true; event.currentTarget.nextElementSibling?.removeAttribute('hidden'); }} />;
}

export function ProductPhoto(props: Parameters<typeof Photo>[0]) {
  return <div className={`product-photo relative size-full bg-panel ${props.className ?? ''}`} key={props.path}>
    <Photo {...props} className="" />
    <span hidden className="absolute inset-0 place-items-center text-muted"><Icon name="broken_image_outlined" /></span>
  </div>;
}

export function ErrorMessage({ error }: { error?: string }) {
  return error ? <p role="alert" className="body-sm text-error">{error}</p> : null;
}

export function LoadStatus({ loading, error, retry, label = 'Loading…' }: {
  loading?: boolean; error?: unknown; retry?: () => void; label?: string;
}) {
  if (error) return <div className="px-3 py-4 text-center">
    <ErrorMessage error={messageFrom(error)} />
    {retry && <Button variant="text" onClick={retry}>Try again</Button>}
  </div>;
  return loading ? <p className="body-sm py-5 text-center text-muted" role="status">{label}</p> : null;
}

export function messageFrom(error: unknown) {
  return error instanceof Error ? error.message : String(error);
}
