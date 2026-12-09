import { useEffect, useEffectEvent, useState } from 'react';

interface Resource<T> {
  key: string;
  data?: T;
  error?: unknown;
  loading: boolean;
}

export function useResource<T>(
  key: string | null,
  load: (signal: AbortSignal) => Promise<T>,
  { revision = 0, delay = 0 }: { revision?: number; delay?: number } = {},
) {
  const fetchData = useEffectEvent(load);
  const [state, setState] = useState<Resource<T>>();
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    if (key === null) return;
    const controller = new AbortController();
    setState((previous) => ({ key, loading: true, data: previous?.key === key ? previous.data : undefined }));

    async function run() {
      try {
        const data = await fetchData(controller.signal);
        if (!controller.signal.aborted) setState({ key: key!, loading: false, data });
      } catch (error) {
        if (!controller.signal.aborted) setState((previous) => ({ key: key!, loading: false, error, data: previous?.data }));
      }
    }

    const timer = window.setTimeout(() => void run(), delay);
    return () => { window.clearTimeout(timer); controller.abort(); };
  }, [attempt, delay, key, revision]);

  const current = state?.key === key ? state : undefined;
  return { data: current?.data, error: current?.error, loading: current?.loading ?? key !== null,
    retry: () => setAttempt((value) => value + 1) };
}
