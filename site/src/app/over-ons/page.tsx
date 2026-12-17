import { Breadcrumbs } from "@/components/Breadcrumbs";
import { allCities, DATA_DATE, studios } from "@/lib/data";
import { SITE } from "@/lib/site";

export const metadata = {
  title: "Over ons",
  description: `${SITE.name} is de onafhankelijke gids voor pilates in Nederland, met ${studios.length} studio's in ${allCities.length} plaatsen.`,
  alternates: { canonical: "/over-ons" },
};

export default function AboutPage() {
  const updated = new Date(DATA_DATE).toLocaleDateString("nl-NL", { day: "numeric", month: "long", year: "numeric" });
  return (
    <div className="mx-auto max-w-3xl px-4 py-8">
      <Breadcrumbs items={[{ name: "Over ons", href: "/over-ons" }]} />
      <h1 className="mt-6 font-serif text-4xl">Over {SITE.name}</h1>
      <div className="prose-nl mt-6 text-muted">
        <p>{SITE.name} helpt je om snel een pilatesstudio bij jou in de buurt te vinden. We brengen alle pilates- en reformerstudio&apos;s van Nederland samen op één plek: op dit moment {studios.length} studio&apos;s in {allCities.length} plaatsen.</p>
        <p>Per studio tonen we het adres, de openingstijden, de contactgegevens en foto&apos;s, en de beoordeling die bezoekers op Google gaven. Zo kun je studio&apos;s in je eigen stad en in de buurt eenvoudig vergelijken.</p>
        <p>De gegevens zijn samengesteld uit openbare bronnen en de websites van de studio&apos;s zelf. Ze zijn voor het laatst bijgewerkt op {updated}. Klopt er iets niet, of mis je een studio? Laat het ons weten via <a className="text-accent underline" href={`mailto:${SITE.contactEmail}`}>{SITE.contactEmail}</a>.</p>
      </div>
    </div>
  );
}
