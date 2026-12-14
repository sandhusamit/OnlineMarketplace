import { useCallback, useMemo, useState } from "react";
import { ToastContext } from "./contexts.js";

let nextId = 1;

export default function ToastProvider({ children }) {
    const [toasts, setToasts] = useState([]);

    const dismiss = useCallback((id) => setToasts((t) => t.filter((x) => x.id !== id)), []);

    const show = useCallback(
        (message, type = "success") => {
            const id = nextId++;
            setToasts((t) => [...t, { id, message, type }]);
            setTimeout(() => dismiss(id), 3500);
        },
        [dismiss],
    );

    const value = useMemo(
        () => ({
            success: (m) => show(m, "success"),
            error: (m) => show(m, "error"),
            info: (m) => show(m, "info"),
        }),
        [show],
    );

    return (
        <ToastContext.Provider value={value}>
            {children}
            <div className="toasts" role="status" aria-live="polite">
                {toasts.map((t) => (
                    <div key={t.id} className={`toast toast-${t.type}`}>
                        <span>{t.message}</span>
                        <button type="button" aria-label="Dismiss" onClick={() => dismiss(t.id)}>
                            ×
                        </button>
                    </div>
                ))}
            </div>
        </ToastContext.Provider>
    );
}
