import type { Faq } from "@/lib/content";
import { JsonLd } from "./JsonLd";

export function FaqList({ items, title }: { items: Faq[]; title: string }) {
  if (!items.length) return null;
  return (
    <section aria-labelledby="faq">
      <h2 id="faq" className="font-serif text-2xl">{title}</h2>
      <div className="mt-4 divide-y divide-line rounded-lg border border-line bg-white">
        {items.map((f) => (
          <details key={f.q} className="group">
            <summary className="flex min-h-14 cursor-pointer list-none items-center justify-between gap-4 p-4 font-semibold">
              <h3>{f.q}</h3>
              <span aria-hidden="true" className="text-muted transition group-open:rotate-45">+</span>
            </summary>
            <p className="-mt-1 px-4 pb-4 text-muted">{f.a}</p>
          </details>
        ))}
      </div>
      <JsonLd
        data={{
          "@context": "https://schema.org",
          "@type": "FAQPage",
          mainEntity: items.map((f) => ({
            "@type": "Question",
            name: f.q,
            acceptedAnswer: { "@type": "Answer", text: f.a },
          })),
        }}
      />
    </section>
  );
}
