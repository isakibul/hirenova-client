import Link from "next/link";

export default function BrandLogo({ className = "" }) {
  return (
    <Link
      href="/"
      aria-label="HireNova home"
      className={`inline-flex items-center font-sans text-xl font-bold leading-none tracking-[-0.04em] text-(--site-fg) ${className}`}
    >
      <span className="inline-flex items-center">
        <span>Hire</span>
        <span className="relative ml-0.5 inline-flex items-center py-1.5 pl-1 pr-3.5 text-(--site-accent)">
          <span>Nova</span>
          <svg
            aria-hidden="true"
            viewBox="0 0 84 36"
            preserveAspectRatio="none"
            className="pointer-events-none absolute inset-0 h-full w-full"
            fill="none"
          >
            <path
              d="M1.2 8.5V1.2H82.8V34.8H1.2V27.5"
              stroke="currentColor"
              strokeWidth="2.2"
              strokeLinecap="square"
              vectorEffect="non-scaling-stroke"
            />
          </svg>
        </span>
      </span>
    </Link>
  );
}
