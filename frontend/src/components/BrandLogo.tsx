export function ArtisanAtlasLogo({
  size = "md",
  showSubtext = true,
  compact = false,
}: {
  size?: "sm" | "md" | "lg";
  showSubtext?: boolean;
  compact?: boolean;
}) {
  const markSize = size === "sm" ? 32 : size === "lg" ? 42 : 36;
  const titleClass =
    size === "sm"
      ? "text-[16px]"
      : size === "lg"
        ? "text-[22px]"
        : "text-[18px] sm:text-[19px]";

  return (
    <span className="inline-flex shrink-0 items-center gap-2.5 text-left">
      <svg
        width={markSize}
        height={markSize}
        viewBox="0 0 64 64"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        aria-hidden="true"
        className="shrink-0 drop-shadow-[0_4px_10px_rgba(241,100,30,0.22)]"
      >
        <rect width="64" height="64" rx="18" fill="#F1641E" />
        <circle cx="32" cy="32" r="19" stroke="#FFFDF9" strokeWidth="2.6" strokeOpacity="0.92" />
        <ellipse cx="32" cy="32" rx="9.5" ry="19" stroke="#FFFDF9" strokeWidth="2.4" strokeOpacity="0.92" />
        <path
          d="M13.5 32H50.5"
          stroke="#FFFDF9"
          strokeWidth="2.4"
          strokeLinecap="round"
          strokeOpacity="0.92"
        />
        <path
          d="M32 16L44 32L32 48L20 32L32 16Z"
          fill="#222222"
          fillOpacity="0.22"
          stroke="#FFFDF9"
          strokeWidth="2.6"
          strokeLinejoin="round"
        />
        <circle cx="32" cy="32" r="4" fill="#FFFDF9" />
      </svg>

      {!compact && (
        <span className="flex flex-col leading-none">
          <span className={`font-heading font-extrabold tracking-[-.04em] text-[#222] ${titleClass}`}>
            Artisan <span className="text-[#F1641E]">Atlas</span>
          </span>
          {showSubtext && (
            <span className="mt-0.5 text-[10px] font-bold uppercase tracking-[.2em] text-[#707070]">
              Crafted in India
            </span>
          )}
        </span>
      )}
    </span>
  );
}
