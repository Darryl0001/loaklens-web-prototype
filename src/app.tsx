import { useCallback, useEffect, useLayoutEffect, useRef, useState, useSyncExternalStore, type ReactNode } from 'react';
import { ApiStore } from './data/api_store';
import { About, AccessForm, EditProfile, Favorites, Profile, Settings } from './features/account';
import { Admin, AdminRecord } from './features/admin';
import { Browse } from './features/browse';
import { Business, ProductForm, ShopForm, ShopIntro } from './features/business';
import { Preview, ProductPage, Results, ShopPage } from './features/catalog';
import { Chat, ChatHistory, newThread, type Thread } from './features/chat';
import { Icon, type IconName } from './shared/icon';
import { useMotionCompletion } from './shared/motion';
import { NavigationContext, useNavigation, type Route, type Tab } from './shared/navigation';
import { isModal, useRouteHistory } from './shared/route_history';
import { AppBar } from './shared/ui';

const tabs: { id: Tab; label: string; normal: IconName; active: IconName }[] = [
  { id: 'chat', label: 'Chat', normal: 'chat_bubble_outline_rounded', active: 'chat_bubble_rounded' },
  { id: 'browse', label: 'Browse', normal: 'grid_view_outlined', active: 'grid_view_rounded' },
  { id: 'business', label: 'Business', normal: 'storefront_outlined', active: 'storefront_rounded' },
  { id: 'profile', label: 'Profile', normal: 'person_outline_rounded', active: 'person_rounded' },
];

export function App() {
  const [store] = useState(() => new ApiStore());
  useSyncExternalStore(store.subscribe, store.snapshot);
  const [directAdmin] = useState(() => location.pathname.replace(/\/$/, '') === '/admin');
  const { stack, modal, closingModal, page, pageMotion, navigate, back, finishPageMotion, finishClosingModal, modalFocus } = useRouteHistory();
  const [tab, setTab] = useState<Tab>('chat');
  const [thread, setThread] = useState(() => newThread(0));
  const [recent, setRecent] = useState<Thread[]>([]);
  const threadCounter = useRef(1);
  const shell = useRef<HTMLDivElement>(null);
  const selected = tab === 'business' && !store.accountShop ? 'chat' : tab;
  const overlay = modal ?? closingModal;
  const pages = stack.filter((entry) => !isModal(entry));
  const previousPage = pageMotion?.from;
  if (previousPage && !pages.some(({ id }) => id === previousPage.id)) pages.push(previousPage);

  useEffect(() => {
    if (!store.accountShop && tab === 'business') setTab('chat');
  }, [store.accountShop, tab]);

  useEffect(() => {
    void store.restoreProfile();
    const refresh = () => { if (store.account) void store.refreshShop(); };
    window.addEventListener('focus', refresh);
    return () => window.removeEventListener('focus', refresh);
  }, [store]);

  useLayoutEffect(() => {
    if (modal) return;
    const focus = modalFocus.current;
    const activeFrame = shell.current?.querySelector<HTMLElement>('[data-page-active]');
    if (closingModal) {
      modalFocus.current = null;
      if (focus?.id === closingModal.id && focus.pageId === page?.id && activeFrame?.contains(focus.trigger)) {
        focus.trigger.focus({ preventScroll: true });
        return;
      }
    }
    const focused = document.activeElement;
    if ((pageMotion || closingModal) && !activeFrame?.contains(focused)) activeFrame?.focus({ preventScroll: true });
  }, [closingModal, modal, modalFocus, page?.id, pageMotion]);

  const completePage = useCallback(() => {
    if (pageMotion) finishPageMotion(pageMotion);
  }, [finishPageMotion, pageMotion]);
  const completeModal = useCallback(() => {
    if (closingModal) finishClosingModal(closingModal);
  }, [closingModal, finishClosingModal]);

  function motionFor(id?: number) {
    if (pageMotion?.direction === 'forward' && pageMotion.to?.id === id) return 'enter';
    if (pageMotion?.direction === 'back' && pageMotion.from?.id === id) return 'exit';
  }

  const navigation = {
    open: (route: Route) => navigate(route),
    replace: (route: Route) => navigate(route, true),
    back: () => back(),
    finishShopSetup: () => { setTab('business'); back(2); },
  };

  return <NavigationContext.Provider value={navigation}>
    <div className="app-shell" ref={shell}>
      {!directAdmin && <PageFrame active={!page} blocked={!!modal} visible={!page || (!!pageMotion && !previousPage)}
        motion={motionFor()} complete={completePage}>
        <main className="relative min-h-0 grow">
          <div className="layer tab-layer" hidden={selected !== 'chat'}><Chat store={store} thread={thread}
            activate={(item) => setRecent((items) => [item, ...items.filter((previous) => previous !== item)])}
            startNew={() => setThread(newThread(threadCounter.current++))} /></div>
          <div className="layer tab-layer" hidden={selected !== 'browse'}><Browse store={store} /></div>
          {store.accountShop && <div className="layer tab-layer" hidden={selected !== 'business'}><Business key={store.accountShop.id} store={store} /></div>}
          <div className="layer tab-layer" hidden={selected !== 'profile'}><Profile store={store} /></div>
        </main>
        <nav className="bottom-nav" aria-label="Main navigation">
          <div className="bottom-tabs">
            {tabs.filter(({ id }) => id !== 'business' || store.accountShop).map(({ id, label, normal, active: activeIcon }) =>
              <button key={id} type="button" className={`tab-button ${id === selected ? 'selected' : ''} ${id === 'business' ? 'business-tab' : ''}`}
                aria-description={id === 'business' && store.hasUnseenShopApproval ? 'Shop approved' : undefined}
                aria-current={id === selected ? 'page' : undefined} onClick={() => {
                  if (document.activeElement instanceof HTMLInputElement || document.activeElement instanceof HTMLTextAreaElement) document.activeElement.blur();
                  setTab(id);
                  if (id === 'business') void store.refreshShop();
                }}>
                <span className="relative"><Icon name={id === selected ? activeIcon : normal} size={21} />
                  {id === 'business' && store.hasUnseenShopApproval && <span className="tab-notification" aria-hidden="true" />}
                </span>{label}
              </button>)}
          </div>
        </nav>
      </PageFrame>}
      {pages.map((entry) =>
        <PageFrame key={entry.id} active={entry.id === page?.id} blocked={!!modal}
          visible={entry.id === page?.id || entry.id === previousPage?.id} motion={motionFor(entry.id)} complete={completePage}>
          <RouteContent route={entry.route} store={store} directAdmin={entry.id === 0} />
        </PageFrame>,
      )}
      {overlay && <Modal key={overlay.id} type={overlay.route.type} closing={!modal} close={navigation.back} complete={completeModal}>
        {overlay.route.type === 'history' && <ChatHistory threads={recent} current={thread} choose={setThread} />}
        {overlay.route.type === 'preview' && <Preview store={store} id={overlay.route.id} />}
        {overlay.route.type === 'about' && <About />}
      </Modal>}
    </div>
  </NavigationContext.Provider>;
}

function PageFrame({ active, blocked, visible, motion, complete, children }: {
  active: boolean; blocked: boolean; visible: boolean; motion?: 'enter' | 'exit'; complete: () => void; children: ReactNode;
}) {
  const ref = useRef<HTMLDivElement>(null);
  useMotionCompletion(ref, !!motion, complete);
  return <div ref={ref} className="layer page-frame" tabIndex={-1} hidden={!visible} inert={!active || blocked}
    aria-hidden={!active || blocked || undefined}
    data-page-active={active || undefined} data-page-motion={motion}>{children}</div>;
}

function Modal({ type, close, closing, complete, children }: {
  type: Route['type']; close: () => void; closing: boolean; complete: () => void; children: ReactNode;
}) {
  const ref = useRef<HTMLDivElement>(null);
  useMotionCompletion(ref, closing, complete, true);
  useLayoutEffect(() => {
    if (!closing) ref.current?.focus({ preventScroll: true });
  }, [closing]);
  return <div ref={ref} className={`modal-overlay modal-${type}`} role="dialog" aria-modal="true" tabIndex={-1}
    data-closing={closing || undefined} inert={closing} aria-hidden={closing || undefined}
    aria-label={type === 'history' ? 'Chat history' : type === 'preview' ? 'Product preview' : 'About Lokalens'}
    onClick={(event) => { if (event.target === event.currentTarget) close(); }}
    onKeyDown={(event) => {
      if (event.key === 'Escape') { event.preventDefault(); close(); }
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
    }}><div className="modal-scrim" aria-hidden="true" />{children}</div>;
}

function RouteContent({ route, store, directAdmin }: { route: Route; store: ApiStore; directAdmin: boolean }) {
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
