import { useCallback, useEffect, useRef, useState } from "react";

type LoadState<T> = { data: T | undefined; error: boolean; loading: boolean };

/** Runs `load` whenever `key` changes; keeps the last answer on screen while the next one is on its way. */
export function useLoad<T>(key: string, load: () => Promise<T>) {
  const [state, setState] = useState<LoadState<T>>({ data: undefined, error: false, loading: true });
  const [attempt, setAttempt] = useState(0);
  const latest = useRef(load);
  latest.current = load;

  useEffect(() => {
    let live = true;
    setState((s) => ({ ...s, error: false, loading: true }));
    latest.current().then(
      (data) => {
        if (live) setState({ data, error: false, loading: false });
      },
      () => {
        if (live) setState((s) => ({ ...s, error: true, loading: false }));
      },
    );
    return () => {
      live = false;
    };
  }, [key, attempt]);

  const reload = useCallback(() => setAttempt((n) => n + 1), []);
  /** Changes the answer on screen at once, for a tap whose result the server confirms afterwards. */
  const setData = useCallback(
    (change: (data: T) => T) => setState((s) => (s.data === undefined ? s : { ...s, data: change(s.data) })),
    [],
  );
  return { ...state, reload, setData };
}
