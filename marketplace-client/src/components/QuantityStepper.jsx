export default function QuantityStepper({ value, max, min = 1, onChange, label = "Quantity" }) {
    const clamp = (n) => Math.max(min, Math.min(max ?? Infinity, Number.isFinite(n) ? n : min));
    return (
        <div className="stepper" role="group" aria-label={label}>
            <button type="button" aria-label="Decrease" disabled={value <= min} onClick={() => onChange(clamp(value - 1))}>
                −
            </button>
            <input
                type="number"
                inputMode="numeric"
                aria-label={label}
                min={min}
                max={max}
                value={value}
                onChange={(e) => onChange(clamp(parseInt(e.target.value, 10)))}
            />
            <button type="button" aria-label="Increase" disabled={max !== undefined && value >= max} onClick={() => onChange(clamp(value + 1))}>
                +
            </button>
        </div>
    );
}
