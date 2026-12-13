import Link from "next/link";

export function BrandMark({ className = "brand-mark" }: { className?: string }) {
  // Scattered dots on the left, one clear peak on the right: noise in, signal out.
  return (
    <svg className={className} viewBox="0 0 24 24" aria-hidden="true">
      <circle cx="3" cy="14" r="1.6" fill="currentColor" opacity=".35" />
      <circle cx="7" cy="10" r="1.6" fill="currentColor" opacity=".5" />
      <circle cx="11" cy="15" r="1.6" fill="currentColor" opacity=".7" />
      <path d="M14 17 L17.5 5 L21 17" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

export function Brand({ href = "/" }: { href?: string }) {
  return (
    <Link href={href} className="brand">
      <BrandMark />
      SignalCheck
    </Link>
  );
}
