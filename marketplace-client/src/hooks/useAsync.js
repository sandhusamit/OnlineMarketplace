import { useCallback, useEffect, useState } from "react";

/**
 * Runs an async loader whenever `deps` change and tracks loading/error state.
 * Previous data stays available while a reload is in flight so lists don't
 * flash empty between pages.
 */
export function useAsync(loader, deps = []) {
    const [reloads, setReloads] = useState(0);
    const [state, setState] = useState({ key: null, data: undefined, error: null });
    const key = JSON.stringify([deps, reloads]);

    useEffect(() => {
        let active = true;
        loader().then(
            (data) => active && setState({ key, data, error: null }),
            (error) => active && setState((s) => ({ key, data: s.data, error })),
        );
        return () => {
            active = false;
        };
        // `key` captures deps; the loader closure is intentionally excluded.
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [key]);

    const reload = useCallback(() => setReloads((n) => n + 1), []);
    const setData = useCallback(
        (updater) =>
            setState((s) => ({
                ...s,
                data: typeof updater === "function" ? updater(s.data) : updater,
            })),
        [],
    );

    const loading = state.key !== key;
    return { data: state.data, error: loading ? null : state.error, loading, reload, setData };
}
