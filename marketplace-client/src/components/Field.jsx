import { useId } from "react";

// Labelled form control that renders server validation messages.
export default function Field({ label, error, hint, as = "input", children, className = "", ...props }) {
    const id = useId();
    const Control = as;
    return (
        <div className={`field ${error ? "has-error" : ""} ${className}`}>
            <label htmlFor={id}>{label}</label>
            {as === "select" ? (
                <select id={id} aria-invalid={Boolean(error)} {...props}>
                    {children}
                </select>
            ) : (
                <Control id={id} aria-invalid={Boolean(error)} {...props} />
            )}
            {error ? <div className="field-error">{error}</div> : hint ? <div className="field-hint">{hint}</div> : null}
        </div>
    );
}
