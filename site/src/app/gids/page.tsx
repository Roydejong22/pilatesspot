import type { Metadata } from "next";
import Link from "next/link";
import { Breadcrumbs } from "@/components/Breadcrumbs";
import { studios } from "@/lib/data";
import { GUIDES, guideUrl } from "@/lib/guides";

export const metadata: Metadata = {
  title: "Gidsen over pilates",
  description: "Wat kost pilates, welke soorten zijn er en hoe begin je? Gidsen gebaseerd op de gegevens van alle pilatesstudio's in Nederland.",
  alternates: { canonical: "/gids" },
};

export default function GuidesPage() {
  return (
    <div className="mx-auto max-w-3xl px-4 py-8">
      <Breadcrumbs items={[{ name: "Gidsen", href: "/gids" }]} />
      <header className="mt-2 sm:mt-6">
        <h1 className="font-serif text-4xl sm:text-5xl">Gidsen over pilates</h1>
        <p className="mt-4 text-lg text-muted">
          Antwoorden op de vragen die je hebt voordat je een studio kiest. Elke gids is gebaseerd op de prijzen, lessen en beoordelingen van de {studios.length} studio&apos;s in onze gids.
        </p>
      </header>
      <ul className="mt-10 divide-y divide-line rounded-lg border border-line bg-white">
        {GUIDES.map((g) => (
          <li key={g.slug}>
            <Link href={guideUrl(g.slug)} className="group flex items-start justify-between gap-4 p-5 sm:p-6">
              <span>
                <span className="block font-serif text-xl group-hover:text-accent">{g.name}</span>
                <span className="mt-1 block text-muted">{g.description}</span>
              </span>
              <span aria-hidden="true" className="mt-1 text-muted group-hover:text-accent">→</span>
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}
