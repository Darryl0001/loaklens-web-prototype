import { useLayoutEffect, useRef, useState } from 'react';
import type { ApiStore } from '../data/api_store';
import type { SearchResult } from '../data/models';
import { Icon, type IconName } from '../shared/icon';
import { useNavigation } from '../shared/navigation';
import { ProductRows } from '../shared/product_rows';
import { Button, IconButton, PageList, messageFrom } from '../shared/ui';

interface Turn {
  query: string;
  result?: SearchResult;
  failed?: string;
}

export interface Thread {
  id: number;
  turns: Turn[];
  draft: string;
  scroll: number;
}

export function newThread(id: number): Thread {
  return { id, turns: [], draft: '', scroll: 0 };
}

const prompts: { text: string; icon: IconName }[] = [
  { text: 'Rice cooker under ₱1,500', icon: 'rice_bowl_outlined' },
  { text: 'Coffee essentials', icon: 'coffee_outlined' },
  { text: 'Canvas tote bags', icon: 'shopping_bag_outlined' },
];

export function Chat({ store, thread, activate, startNew }: {
  store: ApiStore; thread: Thread; activate: (thread: Thread) => void; startNew: () => void;
}) {
  const nav = useNavigation();
  return <section className="chat mx-auto flex size-full max-w-[720px] flex-col">
    <header className="flex shrink-0 items-start justify-between px-5 pt-2">
      <IconButton icon="history_rounded" label="Chat history" className="history-button" onClick={() => nav.open({ type: 'history' })} />
      {!!thread.turns.length && <Button variant="tonal" title="New chat" onClick={startNew} className="new-chat">New<Icon name="add_rounded" size={18} /></Button>}
    </header>
    <Conversation key={thread.id} thread={thread} store={store} activate={activate} />
  </section>;
}

function Conversation({ store, thread, activate }: { store: ApiStore; thread: Thread; activate: (thread: Thread) => void }) {
  const nav = useNavigation();
  const [draft, setDraft] = useState(thread.draft);
  const [, redraw] = useState(0);
  const scroll = useRef<HTMLDivElement>(null);
  const input = useRef<HTMLTextAreaElement>(null);
  const follow = useRef(false);
  const busy = thread.turns.some((turn) => !turn.result && !turn.failed);

  useLayoutEffect(() => {
    if (scroll.current) scroll.current.scrollTop = thread.scroll;
  }, [thread]);

  useLayoutEffect(() => {
    if (!follow.current || !scroll.current) return;
    const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    scroll.current.scrollTo({ top: scroll.current.scrollHeight, behavior: reduceMotion ? 'instant' : 'smooth' });
    follow.current = false;
  });

  function updateDraft(value: string) {
    thread.draft = value;
    setDraft(value);
  }

  async function load(turn: Turn) {
    follow.current = true;
    redraw((value) => value + 1);
    try {
      turn.result = await store.search(turn.query);
    } catch (error) {
      turn.failed = messageFrom(error);
    }
    follow.current = true;
    redraw((value) => value + 1);
  }

  function send(text: string) {
    const query = text.trim();
    if (!query || thread.turns.some((turn) => !turn.result && !turn.failed)) return;
    input.current?.blur();
    updateDraft('');
    const turn = { query };
    thread.turns.push(turn);
    activate(thread);
    void load(turn);
  }

  function edit(query: string) {
    updateDraft(query);
    input.current?.focus();
    requestAnimationFrame(() => input.current?.setSelectionRange(query.length, query.length));
  }

  return <>
    {thread.turns.length ? <div ref={scroll} className="scroll-region" onScroll={(event) => { thread.scroll = event.currentTarget.scrollTop; }}>
      <PageList>
        {thread.turns.map((turn, index) => {
          const result = turn.result;
          const count = result?.total_matches ?? 0;
          let message = 'Searching…';
          if (turn.failed) message = turn.failed;
          else if (result) message = count === 1 ? '1 match' : count ? `${count} matches` : 'No matches found.';
          return <article key={index} className="mb-6">
            <div className="ml-auto mb-3 w-fit max-w-[480px] rounded-2xl bg-panel px-3.5 py-2.5">{turn.query}</div>
            <p className="body-sm flex items-center gap-2 text-muted" aria-live="polite">
              {!turn.failed && !turn.result && <span className="size-[13px] animate-spin rounded-full border-2 border-accent border-r-transparent" />}{message}
            </p>
            {result?.reply_source === 'groq' && <p className="mt-1 mb-2">{result.reply}</p>}
            {!!result?.preview.length && <ProductRows listings={result.preview} open={(id) => nav.open({ type: 'preview', id })} />}
            {result && count > 3 && <Button variant="text" onClick={() => nav.open({ type: 'results', result })}>View all results</Button>}
            {result && !count && <Button variant="text" onClick={() => edit(turn.query)}>Edit search</Button>}
            {turn.failed && <Button variant="text" disabled={busy} onClick={() => { turn.failed = undefined; void load(turn); }}>Retry</Button>}
          </article>;
        })}
      </PageList>
    </div> : <div className="chat-welcome-region">
      <div className="chat-welcome">
        <h1>Find products nearby</h1>
        <div aria-label="Suggested searches" className="mt-[18px] grid grid-cols-2 gap-2">
          {prompts.map(({ text, icon }, index) => <button type="button" key={text}
            className={index === 0 ? 'featured-prompt' : 'small-prompt'} onClick={() => send(text)}>
            <Icon name={icon} size={index ? 29 : 28} className={index ? '' : 'text-accent'} />
            <span>{text}</span>
            {index === 0 && <Icon name="north_east_rounded" size={16} className="ml-auto" />}
          </button>)}
        </div>
      </div>
    </div>}
    <form className="composer" onSubmit={(event) => { event.preventDefault(); send(draft); }}>
      <div className="composer-field">
        <textarea ref={input} value={draft} rows={1} maxLength={500} aria-label="Search local products" placeholder="Search local products"
          onChange={(event) => updateDraft(event.target.value)} autoCapitalize="sentences" enterKeyHint="send"
          onKeyDown={(event) => {
            if (event.key === 'Enter' && !event.shiftKey && !event.nativeEvent.isComposing) {
              event.preventDefault();
              send(draft);
            }
          }} />
        <IconButton icon="arrow_upward_rounded" size={21} label="Send" type="submit" className="send-button" disabled={!draft.trim() || busy} />
      </div>
    </form>
  </>;
}

export function ChatHistory({ threads, current, choose }: { threads: Thread[]; current: Thread; choose: (thread: Thread) => void }) {
  const nav = useNavigation();
  return <aside aria-label="Chat history" className="history-drawer">
    <header className="flex h-[65px] shrink-0 items-center justify-between border-b border-line pr-2.5 pl-5">
      <h2 className="title-lg">Chat history</h2>
      <IconButton icon="close_rounded" label="Close chat history" onClick={nav.back} />
    </header>
    {threads.length ? <div className="scroll-region space-y-1 p-3">
      {threads.map((thread) => <button type="button" className={`history-row ${thread === current ? 'bg-pink text-accent' : ''}`}
        key={thread.id} onClick={() => { choose(thread); nav.back(); }}>
        <Icon name="chat_bubble_outline_rounded" size={19} /><span className="line-clamp-2">{thread.turns[0].query}</span>
      </button>)}
    </div> : <p className="p-5 text-muted">No chats yet.</p>}
  </aside>;
}
