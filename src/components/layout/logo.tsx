import { cn } from "@/lib/utils";

/** Mushmallow mascot: a marshmallow-soft mushroom. */
export function LogoMark({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 40 40" className={cn("size-9", className)} aria-hidden>
      <path d="M14 22h12v8.5a5 5 0 0 1-5 5h-2a5 5 0 0 1-5-5Z" fill="#FFF6E6" stroke="#3A2F2B" strokeWidth="1.6" />
      <path
        d="M4.5 21.5C4.5 12.4 11.4 5 20 5s15.5 7.4 15.5 16.5c0 1-.8 1.5-1.8 1.5H6.3c-1 0-1.8-.5-1.8-1.5Z"
        fill="#F4C9CF"
        stroke="#3A2F2B"
        strokeWidth="1.6"
      />
      <circle cx="13" cy="14" r="2.2" fill="#FFF6E6" />
      <circle cx="24.5" cy="11" r="1.7" fill="#FFF6E6" />
      <circle cx="28.5" cy="17.5" r="2" fill="#FFF6E6" />
      <circle cx="18" cy="28" r="1" fill="#3A2F2B" />
      <circle cx="22" cy="28" r="1" fill="#3A2F2B" />
      <path d="M18.8 31c.7.6 1.7.6 2.4 0" fill="none" stroke="#3A2F2B" strokeWidth="1.2" strokeLinecap="round" />
    </svg>
  );
}

export function Logo({ className, compactClassName }: { className?: string; compactClassName?: string }) {
  return (
    <span className={cn("flex items-center gap-2.5", className)}>
      <LogoMark />
      <span className={cn("leading-none", compactClassName)}>
        <span className="block font-serif text-lg font-semibold">Mushmallow</span>
        <span className="block text-[0.7rem] font-medium tracking-[0.2em] text-muted-foreground uppercase">
          English
        </span>
      </span>
    </span>
  );
}
