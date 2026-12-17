import { Breadcrumbs } from "@/components/Breadcrumbs";
import { SITE } from "@/lib/site";

export const metadata = {
  title: "Studio aanmelden of gegevens wijzigen",
  description: `Heb je een pilatesstudio? Meld je studio gratis aan bij ${SITE.name} of pas de gegevens van je studio aan.`,
  alternates: { canonical: "/studio-aanmelden" },
};

const body = encodeURIComponent(
  "Naam studio:\nAdres:\nPlaats:\nTelefoon:\nE-mail:\nWebsite:\nOpeningstijden:\n\nWat moet er aangepast worden?\n",
);

export default function SubmitPage() {
  return (
    <div className="mx-auto max-w-3xl px-4 py-8">
      <Breadcrumbs items={[{ name: "Studio aanmelden", href: "/studio-aanmelden" }]} />
      <h1 className="mt-6 font-serif text-4xl">Studio aanmelden of wijzigen</h1>
      <div className="prose-nl mt-6 text-muted">
        <p>Heb je een pilatesstudio die nog niet in onze gids staat, of kloppen de gegevens van je studio niet meer? Stuur ons de juiste gegevens, dan passen we het zo snel mogelijk aan. Aanmelden is gratis.</p>
        <p>Je kunt ons ook vragen om je studio uit de gids te verwijderen.</p>
      </div>
      <a
        href={`mailto:${SITE.contactEmail}?subject=${encodeURIComponent("Studio aanmelden / wijzigen")}&body=${body}`}
        className="mt-8 inline-block rounded-md bg-accent px-6 py-3 font-semibold text-white hover:bg-accent-dark"
      >
        Stuur ons een e-mail
      </a>
    </div>
  );
}
