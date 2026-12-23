import { useEffect, useLayoutEffect, useRef } from 'react';
import { useLocation, useNavigationType } from 'react-router-dom';

const positions = new Map<string, number>();

// Restores the window scroll position on back/forward once `ready` content has rendered.
export function useScrollRestoration(ready: boolean): void {
  const { key } = useLocation();
  const navigationType = useNavigationType();
  const restored = useRef(false);

  useEffect(() => {
    const previous = window.history.scrollRestoration;
    window.history.scrollRestoration = 'manual';
    return () => {
      window.history.scrollRestoration = previous;
    };
  }, []);

  useLayoutEffect(() => {
    if (!ready || restored.current) return;
    restored.current = true;
    // A newly opened page starts at the top instead of inheriting the previous page's scroll.
    window.scrollTo(0, navigationType === 'POP' ? positions.get(key) ?? 0 : 0);
  }, [ready, key, navigationType]);

  // Layout effect so the listener is gone before the next page can clamp the scroll position.
  useLayoutEffect(() => {
    if (!ready) return;
    const save = () => positions.set(key, window.scrollY);
    window.addEventListener('scroll', save, { passive: true });
    return () => window.removeEventListener('scroll', save);
  }, [ready, key]);
}
