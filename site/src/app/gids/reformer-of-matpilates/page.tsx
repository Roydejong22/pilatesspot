import type { Metadata } from "next";
import Link from "next/link";
import { FaqList } from "@/components/FaqList";
import { Answer, GuideShell, Prose, Section, Stats, StudioRows } from "@/components/Guide";
import { LinkCloud } from "@/components/LinkCloud";
import { fmtEuro } from "@/lib/format";
import {
  citiesMatching, countType, getGuide, guideUrl, matchType, reformerVsOther, studiosWithClasses, topMatching,
} from "@/lib/guides";

const guide = getGuide("reformer-of-matpilates");

export const metadata: Metadata = {
  title: { absolute: guide.title },
  description: guide.description,
  alternates: { canonical: guideUrl(guide.slug) },
};

const COMPARE = [
  ["Materiaal", "Reformer: slede met veren, touwen en een voetenstang", "Mat, soms met bal, band of ring"],
  ["Weerstand", "Instelbaar met veren, lichter of zwaarder", "Je eigen lichaamsgewicht"],
  ["Groepsgrootte", "Klein, één toestel per persoon", "Vaak groter"],
  ["Voor beginners", "Prettig, de veren ondersteunen je", "Goed, maar je moet meer zelf doen"],
  ["Thuis te doen", "Nee, je hebt het toestel nodig", "Ja"],
] as const;

export default function ReformerVsMat() {
  const known = studiosWithClasses.length;
  const reformer = countType("reformer");
  const mat = countType("mat");
  const both = studiosWithClasses.filter((s) => s.classes!.types.includes("reformer") && s.classes!.types.includes("mat")).length;
  const single = reformerVsOther("single");
  const monthly = reformerVsOther("monthly");

  const faq = [
    {
      q: "Wat is het verschil tussen reformer pilates en matpilates?",
      a: "Bij reformer pilates train je op een toestel met veren die weerstand of steun geven. Bij matpilates gebruik je alleen je eigen lichaamsgewicht. De principes zijn hetzelfde: core, ademhaling, controle en houding.",
    },
    {
      q: "Is reformer pilates zwaarder dan matpilates?",
      a: "Niet altijd. Op de reformer kun je de weerstand zwaarder maken, maar ook lichter, zodat de veren je helpen. Matpilates is juist vaak zwaarder dan verwacht, omdat niets je ondersteunt.",
    },
    ...(single.reformer && single.other ? [{
      q: "Wat kost reformer pilates?",
      a: `Een losse reformerles kost meestal tussen ${fmtEuro(single.reformer.p25)} en ${fmtEuro(single.reformer.p75)}, met ${fmtEuro(single.reformer.median)} als middelste prijs. Bij studio's zonder reformer is een losse les meestal ${fmtEuro(single.other.median)}.`,
    }] : []),
    {
      q: "Waarmee kan ik het beste beginnen?",
      a: "Allebei is prima. Wil je thuis kunnen oefenen of zoek je een betaalbare les, kies dan mat. Wil je persoonlijke begeleiding in een kleine groep en feedback van de veren, kies dan reformer. Veel studio's bieden een proefles aan.",
    },
  ];

  return (
    <GuideShell
      guide={guide}
      h1="Reformer of matpilates: wat is het verschil?"
      lead={<p>Beide vormen trainen je core, houding en ademhaling. Het verschil zit in het toestel, de groepsgrootte en de prijs. Zo kies je wat bij je past.</p>}
    >
      <Answer>
        <p className="font-bold">Kort antwoord</p>
        <p className="mt-2 text-muted">
          <strong className="text-ink">Reformer pilates</strong> doe je op een toestel met veren in een kleine groep. Het is persoonlijker en meestal duurder.
          {" "}<strong className="text-ink">Matpilates</strong> doe je met je eigen lichaamsgewicht. Het is betaalbaarder en je kunt het ook thuis doen.
        </p>
      </Answer>

      <Stats items={[
        { label: "Studio's met reformer", value: String(reformer), note: `van de ${known} met bekend aanbod` },
        { label: "Studio's met matpilates", value: String(mat) },
        { label: "Studio's met allebei", value: String(both) },
        ...(single.reformer ? [{ label: "Losse reformerles", value: fmtEuro(single.reformer.median), note: "middelste prijs" }] : []),
        ...(single.other ? [{ label: "Losse les, geen reformer", value: fmtEuro(single.other.median), note: `${single.other.n} studio's` }] : []),
        ...(monthly.reformer ? [{ label: "Abonnement reformer", value: fmtEuro(monthly.reformer.median), note: "per maand, vanaf" }] : []),
      ]} />

      <Section id="vergelijking" title="Reformer en mat naast elkaar">
        <div className="overflow-x-auto rounded-lg border border-line bg-white">
          <table className="w-full min-w-[36rem] text-left text-sm">
            <thead className="border-b border-line text-muted">
              <tr><th className="p-3 font-semibold" scope="col"></th><th className="p-3 font-semibold" scope="col">Reformer</th><th className="p-3 font-semibold" scope="col">Mat</th></tr>
            </thead>
            <tbody className="divide-y divide-line">
              {COMPARE.map(([k, a, b]) => (
                <tr key={k}><th scope="row" className="p-3 font-bold">{k}</th><td className="p-3 text-muted">{a}</td><td className="p-3 text-muted">{b}</td></tr>
              ))}
              {single.reformer && single.other && (
                <tr><th scope="row" className="p-3 font-bold">Losse les</th><td className="p-3 tabular-nums text-muted">meestal {fmtEuro(single.reformer.median)}</td><td className="p-3 tabular-nums text-muted">meestal {fmtEuro(single.other.median)}*</td></tr>
              )}
            </tbody>
          </table>
        </div>
        <p className="mt-3 text-sm text-muted">* Studio&apos;s zonder reformer. Meer prijzen in <Link href={guideUrl("wat-kost-pilates")} className="text-accent underline">wat kost pilates</Link>.</p>
      </Section>

      <Section id="reformer" title="Hoe werkt een reformerles?">
        <Prose>
          <p>De reformer is een bed met een slede die over rails rolt. Veren aan de slede bepalen hoe zwaar het is om hem weg te duwen of terug te laten komen. Met touwen en een voetenstang doe je oefeningen liggend, zittend, knielend en staand.</p>
          <p>Omdat de veren altijd meebewegen, voel je direct of je een beweging gecontroleerd uitvoert. Een les duurt meestal 45 tot 55 minuten. Er staan vaak 6 tot 12 toestellen in een zaal, zodat de docent iedereen kan zien.</p>
        </Prose>
      </Section>

      <Section id="mat" title="Hoe werkt een matles?">
        <Prose>
          <p>Op de mat doe je dezelfde principes zonder hulp van veren. Je lichaamsgewicht is de weerstand, soms aangevuld met een kleine bal, een weerstandsband of een pilatesring.</p>
          <p>Omdat je geen toestel nodig hebt, zijn groepen groter en lessen goedkoper. Een groot voordeel: wat je in de les leert, kun je thuis herhalen.</p>
        </Prose>
      </Section>

      <Section id="studios" title="Goed beoordeelde reformerstudio's">
        <StudioRows items={topMatching(matchType("reformer"), 6).map((s) => ({ studio: s }))} />
        <h3 className="mt-8 font-bold">Steden met de meeste reformerstudio&apos;s</h3>
        <div className="mt-3"><LinkCloud links={citiesMatching(matchType("reformer"), 14)} /></div>
      </Section>

      <FaqList title="Veelgestelde vragen over reformer en mat" items={faq} />
    </GuideShell>
  );
}
