import type { Metadata } from "next";
import Link from "next/link";
import { FaqList } from "@/components/FaqList";
import { Answer, GuideShell, Note, Prose, Section, Stats, StudioRows } from "@/components/Guide";
import { JsonLd } from "@/components/JsonLd";
import { provinceUrl, studioUrl } from "@/lib/data";
import { fmtRating } from "@/lib/format";
import { bestPerProvince, bestRated, getGuide, guideUrl, MIN_REVIEWS, ratingStats } from "@/lib/guides";
import { absoluteUrl } from "@/lib/site";

const guide = getGuide("beste-pilatesstudios");

export const metadata: Metadata = {
  title: { absolute: guide.title },
  description: guide.description,
  alternates: { canonical: guideUrl(guide.slug) },
};

export default function BestGuide() {
  const top = bestRated(20);
  const perProvince = bestPerProvince(3);
  const stats = ratingStats();
  const nl = (n: number) => n.toLocaleString("nl-NL");

  const faq = [
    {
      q: "Wat is de beste pilatesstudio van Nederland?",
      a: top[0]
        ? `Volgens onze ranglijst ${top[0].name} in ${top[0].city}, met een ${fmtRating(top[0].rating!)} uit ${nl(top[0].reviewCount!)} Google-reviews. De beste studio voor jou hangt ook af van de locatie, de lesvorm en je niveau.`
        : "Dat hangt af van je locatie, de lesvorm en je niveau.",
    },
    {
      q: "Hoe is deze ranglijst gemaakt?",
      a: `We gebruiken de beoordelingen op Google. Een studio met een 5,0 uit 4 reviews zegt minder dan een 4,9 uit 300, dus we wegen het aantal reviews mee. Alleen studio's met minstens ${MIN_REVIEWS} reviews doen mee. Niemand kan betalen voor een plek.`,
    },
    {
      q: "Hoe goed worden pilatesstudio's gemiddeld beoordeeld?",
      a: stats.spread
        ? `Hoog. De middelste beoordeling is een ${fmtRating(stats.spread.median)}, en ${stats.above45} van de ${stats.rated} beoordeelde studio's scoren een 4,5 of hoger.`
        : "Over het algemeen hoog.",
    },
  ];

  return (
    <GuideShell
      guide={guide}
      h1="De best beoordeelde pilatesstudio's van Nederland"
      lead={<p>Welke pilatesstudio&apos;s vinden bezoekers het best? We zetten ze op een rij op basis van {nl(stats.reviews)} Google-reviews, landelijk en per provincie.</p>}
    >
      <Answer>
        <p className="font-bold">Hoe we rangschikken</p>
        <p className="mt-2 text-muted">
          We wegen de beoordeling en het aantal reviews samen, zodat een paar toevallige vijfsterrenreviews niet winnen van honderden goede.
          Alleen studio&apos;s met minstens {MIN_REVIEWS} reviews doen mee. Studio&apos;s kunnen niet betalen voor een plek.
        </p>
      </Answer>

      {stats.spread && (
        <Stats items={[
          { label: "Beoordeelde studio's", value: String(stats.rated) },
          { label: "Reviews in totaal", value: nl(stats.reviews) },
          { label: "Middelste beoordeling", value: fmtRating(stats.spread.median) },
        ]} />
      )}

      <Section id="top" title={`Top ${top.length} van Nederland`}>
        <ol className="divide-y divide-line rounded-lg border border-line bg-white">
          {top.map((s, i) => (
            <li key={s.id}>
              <Link href={studioUrl(s)} className="flex min-h-14 items-center gap-4 px-4 py-2.5 hover:text-accent">
                <span className="w-6 shrink-0 text-right font-serif text-lg tabular-nums text-muted">{i + 1}</span>
                <span className="min-w-0 flex-1">
                  <span className="block truncate font-bold">{s.name}</span>
                  <span className="block text-sm text-muted">{s.city}</span>
                </span>
                <span className="shrink-0 text-right tabular-nums">
                  <span className="font-bold">{fmtRating(s.rating!)}</span>
                  <span className="block text-xs text-muted">{nl(s.reviewCount!)} reviews</span>
                </span>
              </Link>
            </li>
          ))}
        </ol>
        <div className="mt-3"><Note>Bron: beoordelingen op Google, zoals op de datum hierboven.</Note></div>
      </Section>

      <Section id="per-provincie" title="Beste studio's per provincie">
        <div className="space-y-8">
          {perProvince.map(({ province, studios }) => (
            <div key={province.slug}>
              <h3 className="font-bold">
                <Link href={provinceUrl(province.slug)} className="hover:text-accent">Pilates in {province.name}</Link>
              </h3>
              <div className="mt-3"><StudioRows items={studios.map((s) => ({ studio: s }))} /></div>
            </div>
          ))}
        </div>
      </Section>

      <Section id="kiezen" title="Meer dan een cijfer">
        <Prose>
          <p>Een hoge beoordeling zegt veel, maar de beste studio voor jou ligt ook dichtbij, geeft de lesvorm die je zoekt en past bij je budget. Bekijk <Link href={guideUrl("soorten-pilates")}>de soorten pilates</Link> en <Link href={guideUrl("wat-kost-pilates")}>wat pilates kost</Link>, of zoek <Link href="/pilates">een studio bij jou in de buurt</Link>.</p>
        </Prose>
      </Section>

      <FaqList title="Veelgestelde vragen over de ranglijst" items={faq} />

      <JsonLd data={{
        "@context": "https://schema.org",
        "@type": "ItemList",
        name: guide.title,
        numberOfItems: top.length,
        itemListElement: top.map((s, i) => ({ "@type": "ListItem", position: i + 1, url: absoluteUrl(studioUrl(s)), name: s.name })),
      }} />
    </GuideShell>
  );
}
