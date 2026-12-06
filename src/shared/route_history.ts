import { useCallback, useEffect, useRef, useState } from 'react';
import type { Route } from './navigation';

export interface RouteEntry {
  id: number;
  route: Route;
}

interface PageMotion {
  from?: RouteEntry;
  to?: RouteEntry;
  direction: 'forward' | 'back';
}

interface HistoryView {
  stack: RouteEntry[];
  pageMotion?: PageMotion;
  closingModal?: RouteEntry;
}

const modalTypes = new Set<Route['type']>(['preview', 'history', 'about']);

export function isModal(entry?: RouteEntry): boolean {
  return !!entry && modalTypes.has(entry.route.type);
}

function pageEntry(stack: RouteEntry[]) {
  const last = stack.at(-1);
  return isModal(last) ? stack.at(-2) : last;
}

function initialStack(): RouteEntry[] {
  return location.pathname.replace(/\/$/, '') === '/admin' ? [{ id: 0, route: { type: 'admin' } }] : [];
}

function changeStack(previous: HistoryView, stack: RouteEntry[]): HistoryView {
  const from = pageEntry(previous.stack);
  const to = pageEntry(stack);
  const last = previous.stack.at(-1);

  return {
    stack,
    pageMotion: from?.id === to?.id ? previous.pageMotion : {
      from, to,
      direction: stack.length < previous.stack.length ? 'back' : 'forward',
    },
    closingModal: isModal(stack.at(-1)) ? undefined : isModal(last) ? last : previous.closingModal,
  };
}

export function useRouteHistory() {
  const [view, setView] = useState<HistoryView>(() => ({ stack: initialStack() }));
  const current = useRef(view.stack);
  const nextId = useRef(1);
  const session = useRef(performance.timeOrigin);
  const traversing = useRef(false);
  const modalFocus = useRef<{ id: number; pageId?: number; trigger: HTMLElement } | null>(null);

  const updateStack = useCallback((stack: RouteEntry[]) => {
    current.current = stack;
    setView((previous) => changeStack(previous, stack));
  }, []);

  useEffect(() => {
    function pop(event: PopStateEvent) {
      const state = event.state;
      traversing.current = false;
      updateStack(state?.lokalens === session.current ? state.stack : initialStack());
    }

    window.addEventListener('popstate', pop);
    return () => window.removeEventListener('popstate', pop);
  }, [updateStack]);

  function navigate(route: Route, replace = false) {
    if (traversing.current) return;
    const stack = current.current;
    const entry = { id: nextId.current++, route };
    const focused = document.activeElement;
    if (focused instanceof HTMLElement && focused !== document.body) {
      if (isModal(entry)) modalFocus.current = { id: entry.id, pageId: pageEntry(stack)?.id, trigger: focused };
      focused.blur();
    }
    const next = [...(replace ? stack.slice(0, -1) : stack), entry];
    const path = next.some((item) => item.route.type === 'admin') ? '/admin' : '/';
    const state = { lokalens: session.current, stack: next };
    if (replace) history.replaceState(state, '', path);
    else history.pushState(state, '', path);
    updateStack(next);
  }

  function back(steps = 1) {
    const stack = current.current;
    const depth = stack.length - (stack[0]?.id === 0 ? 1 : 0);
    if (traversing.current || steps > depth) return;
    traversing.current = true;
    history.go(-steps);
  }

  const finishPageMotion = useCallback((motion: PageMotion) => {
    setView((previous) => previous.pageMotion === motion ? { ...previous, pageMotion: undefined } : previous);
  }, []);

  const finishClosingModal = useCallback((entry: RouteEntry) => {
    setView((previous) => previous.closingModal?.id === entry.id ? { ...previous, closingModal: undefined } : previous);
  }, []);

  const last = view.stack.at(-1);
  const modal = isModal(last) ? last : undefined;
  const page = pageEntry(view.stack);
  return { ...view, modal, page, navigate, back, finishPageMotion, finishClosingModal, modalFocus };
}
