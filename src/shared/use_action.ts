import { useRef, useState } from 'react';
import { messageFrom } from './ui';

export function useAction() {
  const busy = useRef(false);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState('');

  async function run(action: () => Promise<void>) {
    if (busy.current) return;
    busy.current = true;
    setPending(true);
    setError('');
    try {
      await action();
    } catch (failure) {
      setError(messageFrom(failure));
    } finally {
      busy.current = false;
      setPending(false);
    }
  }

  return { pending, error, run };
}
