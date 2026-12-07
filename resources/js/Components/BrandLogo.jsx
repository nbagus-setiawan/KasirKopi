export default function BrandLogo({ size = 30, showText = true, textClassName = 'text-[20px]' }) {
    return (
        <div className="inline-flex items-center gap-2.5 select-none">
            <svg
                width={size}
                height={size}
                viewBox="0 0 40 40"
                fill="none"
                xmlns="http://www.w3.org/2000/svg"
                aria-hidden="true"
                className="shrink-0"
            >
                <path d="M15 7C15 5 17 4 17 2" stroke="#8B5A2B" strokeWidth="2.4" strokeLinecap="round" />
                <path d="M21 8C21 6 23 5 23 2.5" stroke="#8B5A2B" strokeWidth="2.4" strokeLinecap="round" />
                <path d="M8 13H28V22C28 27.5228 23.5228 32 18 32C12.4772 32 8 27.5228 8 22V13Z" fill="#8B5A2B" />
                <path
                    d="M28 15H31.5C33.9853 15 36 17.0147 36 19.5C36 21.9853 33.9853 24 31.5 24H28"
                    stroke="#8B5A2B"
                    strokeWidth="3"
                    strokeLinecap="round"
                />
                <rect x="6" y="34" width="25" height="3" rx="1.5" fill="#8B5A2B" />
            </svg>
            {showText && (
                <span className={`font-extrabold tracking-tight text-[#5C3718] ${textClassName}`}>
                    Kasir<span className="text-[#9C6735]">Kopi</span>
                </span>
            )}
        </div>
    );
}
