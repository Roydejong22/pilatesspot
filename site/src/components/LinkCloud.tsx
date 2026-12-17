import Link from "next/link";

export function LinkCloud({ links, center = false }: {
  links: { href: string; label: string; meta?: string }[]; center?: boolean;
}) {
  return (
    <ul className={`flex flex-wrap gap-2 ${center ? "justify-center" : ""}`}>
      {links.map((l) => (
        <li key={l.href}>
          <Link href={l.href} className="inline-flex min-h-11 items-center gap-1.5 rounded-md border border-line bg-white px-3.5 text-sm md:min-h-9 hover:border-accent hover:text-accent">
            {l.label}
            {l.meta && <span className="text-xs text-muted">{l.meta}</span>}
          </Link>
        </li>
      ))}
    </ul>
  );
}
