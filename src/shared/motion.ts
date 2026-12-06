import { useLayoutEffect, type RefObject } from 'react';

// Wait for the browser's actual motion, including interruptions and reduced motion.
export function useMotionCompletion(
  target: RefObject<HTMLElement | null>,
  running: boolean,
  complete?: () => void,
  includeChildren = false,
) {
  useLayoutEffect(() => {
    if (!running || !complete) return;
    const animations = target.current?.getAnimations?.({ subtree: includeChildren })
      .filter((animation) => animation.effect?.getComputedTiming().endTime !== Infinity) ?? [];
    let active = true;
    void Promise.allSettled(animations.map(({ finished }) => finished)).then(() => {
      if (active) complete();
    });
    return () => { active = false; };
  }, [complete, includeChildren, running, target]);
}
