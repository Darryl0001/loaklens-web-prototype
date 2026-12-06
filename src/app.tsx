import { useEffect, useLayoutEffect, useRef, useState, useSyncExternalStore } from 'react';
import { DemoStore } from './data/demo_store';
import { About, AccessForm, EditProfile, Favorites, Profile, Settings } from './features/account';
import { Admin, AdminRecord } from './features/admin';
import { Browse } from './features/browse';
import { Business, ProductForm, ShopForm, ShopIntro } from './features/business';
import { Preview, ProductPage, Results, ShopPage } from './features/catalog';
import { Chat, ChatHistory, newThread, type Thread } from './features/chat';
import { Icon, type IconName } from './shared/icon';
import { NavigationContext, useNavigation, type Route, type Tab } from './shared/navigation';
import { AppBar } from './shared/ui';

interface Entry { id: number; route: Route }
const modalTypes = new Set(['preview', 'history', 'about']);
const tabs: { id: Tab; label: string; normal: IconName; active: IconName }[] = [
  { id: 'chat', label: 'Chat', normal: 'chat_bubble_outline_rounded', active: 'chat_bubble_rounded' },
  { id: 'browse', label: 'Browse', normal: 'grid_view_outlined', active: 'grid_view_rounded' },
  { id: 'business', label: 'Business', normal: 'storefront_outlined', active: 'storefront_rounded' },
  { id: 'profile', label: 'Profile', normal: 'person_outline_rounded', active: 'person_rounded' },
];

export function App() {
  const [store] = useState(() => new DemoStore());
  useSyncExternalStore(store.subscribe, store.snapshot);
  const [directAdmin] = useState(() => location.pathname.replace(/\/$/, '') === '/admin');
  const [stack, setStack] = useState<Entry[]>(() => directAdmin ? [{ id: 0, route: { type: 'admin' } }] : []);
  const [tab, setTab] = useState<Tab>('chat');
  const [thread, setThread] = useState(() => newThread(0));
  const [recent, setRecent] = useState<Thread[]>([]);
  const threadCounter = useRef(1);
  const counter = useRef(1);
  const session = useRef(performance.timeOrigin);
  const active = stack.at(-1);
  const modal = !!active && modalTypes.has(active.route.type);
  const page = modal ? stack.at(-2) : active;
  const selected = tab === 'business' && !store.accountShop ? 'chat' : tab;

  useEffect(() => {
    if (!store.accountShop && tab === 'business') setTab('chat');
  }, [store.accountShop, tab]);

  useEffect(() => {
    function pop(event: PopStateEvent) {
      const state = event.state;
      if (state?.lokalens === session.current) setStack(state.stack);
      else setStack(location.pathname === '/admin' ? [{ id: 0, route: { type: 'admin' } }] : []);
    }
    window.addEventListener('popstate', pop);
    return () => window.removeEventListener('popstate', pop);
  }, []);

  function navigate(route: Route, replace = false) {
    if (document.activeElement instanceof HTMLElement) document.activeElement.blur();
    const entry = { id: counter.current++, route };
    const next = [...(replace ? stack.slice(0, -1) : stack), entry];
    const path = next.some((item) => item.route.type === 'admin') ? '/admin' : '/';
    if (replace) history.replaceState({ lokalens: session.current, stack: next }, '', path);
    else history.pushState({ lokalens: session.current, stack: next }, '', path);
    setStack(next);
  }

  const navigation = {
    open: (route: Route) => navigate(route),
    replace: (route: Route) => navigate(route, true),
    back: () => history.back(),
    finishShopSetup: () => { setTab('business'); history.go(-2); },
  };

  return <NavigationContext.Provider value={navigation}>
    <div className="app-shell">
      {!directAdmin && <div className="layer" hidden={!!page} inert={modal}>
        <main className="relative min-h-0 grow">
          <div className="layer" hidden={selected !== 'chat'}><Chat store={store} thread={thread}
            activate={(item) => setRecent((items) => [item, ...items.filter((previous) => previous !== item)])}
            startNew={() => setThread(newThread(threadCounter.current++))} /></div>
          <div className="layer" hidden={selected !== 'browse'}><Browse store={store} /></div>
          {store.accountShop && <div className="layer" hidden={selected !== 'business'}><Business key={store.accountShop.owner_id} store={store} /></div>}
          <div className="layer" hidden={selected !== 'profile'}><Profile store={store} /></div>
        </main>
        <nav className="bottom-nav" aria-label="Main navigation">
          <div className="bottom-tabs">
            {tabs.filter(({ id }) => id !== 'business' || store.accountShop).map(({ id, label, normal, active: activeIcon }) =>
              <button key={id} type="button" className={`tab-button ${id === selected ? 'selected' : ''} ${id === 'business' ? 'business-tab' : ''}`}
                aria-description={id === 'business' && store.hasUnseenShopApproval ? 'Shop approved' : undefined}
                aria-current={id === selected ? 'page' : undefined} onClick={() => {
                  if (document.activeElement instanceof HTMLInputElement || document.activeElement instanceof HTMLTextAreaElement) document.activeElement.blur();
                  setTab(id);
                }}>
                <span className="relative"><Icon name={id === selected ? activeIcon : normal} size={21} />
                  {id === 'business' && store.hasUnseenShopApproval && <span className="tab-notification" aria-hidden="true" />}
                </span>{label}
              </button>)}
          </div>
        </nav>
      </div>}
      {stack.filter(({ route }) => !modalTypes.has(route.type)).map((entry) =>
        <div className="layer" key={entry.id} hidden={entry !== page} inert={modal}>
          <RouteContent route={entry.route} store={store} directAdmin={entry.id === 0} />
        </div>,
      )}
      {modal && active && <Modal key={active.id} type={active.route.type} close={navigation.back}>
        {active.route.type === 'history' && <ChatHistory threads={recent} current={thread} choose={setThread} />}
        {active.route.type === 'preview' && <Preview store={store} id={active.route.id} />}
        {active.route.type === 'about' && <About />}
      </Modal>}
    </div>
  </NavigationContext.Provider>;
}

function Modal({ type, close, children }: { type: Route['type']; close: () => void; children: React.ReactNode }) {
  const ref = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => { ref.current?.focus(); }, []);
  return <div ref={ref} className={`modal-overlay modal-${type}`} role="dialog" aria-modal="true" tabIndex={-1}
    aria-label={type === 'history' ? 'Chat history' : type === 'preview' ? 'Product preview' : 'About Lokalens'}
    onClick={(event) => { if (event.target === event.currentTarget) close(); }}
    onKeyDown={(event) => {
      if (event.key === 'Escape') close();
      if (event.key !== 'Tab') return;
      const buttons = ref.current?.querySelectorAll<HTMLElement>('button:not([disabled]):not([tabindex="-1"]), a[href]');
      if (!buttons?.length) return;
      const first = buttons[0];
      const last = buttons[buttons.length - 1];
      if (event.shiftKey && (document.activeElement === first || document.activeElement === ref.current)) {
        event.preventDefault(); last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault(); first.focus();
      }
    }}>{children}</div>;
}

function RouteContent({ route, store, directAdmin }: { route: Route; store: DemoStore; directAdmin: boolean }) {
  const nav = useNavigation();
  switch (route.type) {
    case 'results': return <Results store={store} result={route.result} />;
    case 'product': return <ProductPage store={store} id={route.id} />;
    case 'shop': return <ShopPage store={store} id={route.id} />;
    case 'favorites': return <Favorites store={store} />;
    case 'settings': return <Settings store={store} />;
    case 'editProfile': return <EditProfile store={store} />;
    case 'access': return <><AppBar back={nav.back} />
      <AccessForm store={store} initialRegister={route.mode === 'register'} success={nav.back} /></>;
    case 'shopIntro': return <ShopIntro />;
    case 'shopForm': return <ShopForm store={store} fromIntro={route.fromIntro} />;
    case 'productForm': return <ProductForm store={store} id={route.id} />;
    case 'admin': return <Admin store={store} direct={directAdmin} />;
    case 'review':
    case 'moderation': return <AdminRecord store={store} type={route.type} id={route.id} isShop={route.shop} />;
    default: return null;
  }
}
