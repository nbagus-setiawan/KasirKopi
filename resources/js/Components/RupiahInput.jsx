export function formatRibuan(value) {
    if (value === null || value === undefined || value === '') {
        return '';
    }
    const digits = String(value).replace(/\D+/g, '');
    if (digits === '') {
        return '';
    }
    const normalized = String(parseInt(digits, 10));
    return normalized.replace(/\B(?=(\d{3})+(?!\d))/g, '.');
}

export default function RupiahInput({
    id,
    value,
    onChange,
    placeholder = '0',
    disabled = false,
    allowEmpty = false,
    className = '',
    inputClassName = '',
    ariaLabel,
}) {
    const displayValue = formatRibuan(value);

    const handleChange = (e) => {
        const rawDigits = e.target.value.replace(/\D+/g, '');
        if (rawDigits === '') {
            onChange(allowEmpty ? '' : '0');
            return;
        }
        onChange(String(parseInt(rawDigits, 10)));
    };

    return (
        <div
            className={`flex items-center overflow-hidden rounded-xl border border-[#DFD1C2] bg-[#FCF9F5] transition focus-within:border-[#8B5A2B] focus-within:bg-white ${className}`}
        >
            <span className="shrink-0 pl-3 text-[12.5px] font-extrabold text-[#7A6250] select-none">Rp</span>
            <input
                id={id}
                type="text"
                inputMode="numeric"
                autoComplete="off"
                disabled={disabled}
                aria-label={ariaLabel}
                value={displayValue}
                onChange={handleChange}
                placeholder={placeholder}
                className={`h-full w-full min-w-0 bg-transparent pr-3 pl-1.5 text-[13px] font-bold text-[#1A110B] tabular-nums placeholder:font-normal placeholder:text-[#A38E7C] focus:outline-none disabled:cursor-not-allowed disabled:opacity-60 ${inputClassName}`}
            />
        </div>
    );
}
