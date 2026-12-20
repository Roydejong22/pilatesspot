import type { Metadata } from "next";
import Link from "next/link";
import { FaqList } from "@/components/FaqList";
import { Answer, GuideShell, Prose, Section, Stats, StudioRows } from "@/components/Guide";
import { LinkCloud } from "@/components/LinkCloud";
import { fmtEuro } from "@/lib/format";
import {
  citiesMatching, classMinutes, countLevel, getGuide, groupSizes, guideUrl, matchLevel, priceSpread,
  studiosWithClasses, topMatching,
} from "@/lib/guides";

const guide = getGuide("pilates-voor-beginners");

export const metadata: Metadata = {
  title: { absolute: guide.title },
  description: guide.description,
  alternates: { canonical: guideUrl(guide.slug) },
};

const STEPS = [
  ["Kies een vorm", "Matpilates of reformer pilates. Allebei prima om mee te beginnen."],
  ["Zoek een beginnersles", "Veel studio's hebben een introductieles of een vaste les voor beginners."],
  ["Boek een proefles", "Zo ervaar je de studio en de docent voor je iets vastlegt."],
  ["Plan vaste momenten", "Twee keer per week is ideaal, één vaste les per week werkt ook. Regelmaat telt meer dan hoe zwaar een les is."],
  ["Kies daarna een kaart of abonnement", "Pas als je weet dat het bevalt."],
] as const;

export default function BeginnersGuide() {
  const known = studiosWithClasses.length;
  const beginners = countLevel("beginners");
  const minutes = classMinutes();
  const groups = groupSizes();
  const trial = priceSpread("trial");
  const isBeginner = matchLevel("beginners");

  const faq = [
    {
      q: "Kan ik pilates doen zonder ervaring?",
      a: `Ja. Pilates is goed te leren zonder ervaring, en ${beginners} studio's in onze gids vermelden lessen voor beginners. Vertel de docent dat het je eerste keer is, dan krijg je makkelijkere varianten.`,
    },
    ...(minutes.value ? [{
      q: "Hoe lang duurt een pilatesles?",
      a: `Meestal ${minutes.value} minuten. Dat is de lesduur die we het vaakst tegenkwamen, bij ${minutes.n} van de ${minutes.total} studio's waar we een lesduur vonden. Korte lessen van 30 minuten en lange van 75 tot 90 minuten bestaan ook.`,
    }] : []),
    {
      q: "Wat moet ik aantrekken naar pilates?",
      a: "Sportkleding die goed aansluit, zodat de docent je houding kan zien. Pilates doe je meestal op blote voeten of met antislipsokken. Veel reformerstudio's verplichten antislipsokken; je kunt ze er vaak kopen.",
    },
    {
      q: "Hoe vaak moet ik pilates doen om resultaat te zien?",
      a: "De meeste mensen merken na een paar weken met twee tot drie lessen per week dat hun houding en core sterker worden. Eén vaste les per week werkt ook, het duurt dan wat langer.",
    },
    ...(trial ? [{
      q: "Wat kost een proefles pilates?",
      a: `Meestal ${fmtEuro(trial.median)}. De helft van de studio's vraagt tussen ${fmtEuro(trial.p25)} en ${fmtEuro(trial.p75)}. Soms is de eerste les gratis.`,
    }] : []),
  ];

  return (
    <GuideShell
      guide={guide}
      h1="Pilates voor beginners: zo begin je"
      lead={<p>Nog nooit pilates gedaan? Hier lees je wat je kunt verwachten van je eerste les, wat je meeneemt en hoe je een studio kiest die bij je past.</p>}
    >
      <Answer>
        <p className="font-bold">Kort antwoord</p>
        <p className="mt-2 text-muted">
          Boek een proefles of introductieles bij een studio met lessen voor beginners. Neem antislipsokken mee, vertel de docent dat je nieuw bent
          {minutes.value ? <> en reken op een les van ongeveer <strong className="text-ink">{minutes.value} minuten</strong></> : null}.
        </p>
      </Answer>

      <Stats items={[
        { label: "Studio's met beginnerslessen", value: String(beginners), note: `van de ${known} met bekend aanbod` },
        ...(trial ? [{ label: "Proefles", value: fmtEuro(trial.median), note: `middelste prijs, ${trial.n} studio's` }] : []),
        ...(minutes.value ? [{ label: "Meest voorkomende lesduur", value: `${minutes.value} min` }] : []),
        ...(groups ? [{ label: "Groepsgrootte", value: `${groups.p25}–${groups.p75}`, note: `maximaal aantal deelnemers, ${groups.n} studio's` }] : []),
      ]} />

      <Section id="stappen" title="In vijf stappen beginnen">
        <ol className="space-y-3">
          {STEPS.map(([t, d], i) => (
            <li key={t} className="flex gap-4 rounded-lg border border-line bg-white p-4">
              <span className="flex size-8 shrink-0 items-center justify-center rounded-full bg-blush font-bold tabular-nums text-accent-dark">{i + 1}</span>
              <span><span className="block font-bold">{t}</span><span className="text-muted">{d}</span></span>
            </li>
          ))}
        </ol>
      </Section>

      <Section id="eerste-les" title="Wat gebeurt er in je eerste les?">
        <Prose>
          <p>Een les begint meestal rustig, met ademhaling en het vinden van een neutrale houding van je rug en bekken. Daarna volgen oefeningen voor je core, benen, armen en rug. Je maakt kleine, gecontroleerde bewegingen en herhaalt ze een aantal keer.</p>
          <p>Verwacht geen zware cardio. Wel spieren die je normaal niet voelt: de volgende dag merk je vaak je buik en de achterkant van je benen. Dat is normaal.</p>
          <p>Op de reformer legt de docent eerst uit hoe het toestel werkt en hoe je de veren instelt. Kom op tijd, zodat er ruimte is voor die uitleg.</p>
        </Prose>
      </Section>

      <Section id="kiezen" title="Zo kies je een studio">
        <Prose>
          <p><strong>Kleine groepen.</strong> Hoe minder mensen, hoe meer aandacht van de docent.{groups ? ` Bij de studio's waar we het vonden, mogen meestal ${groups.p25} tot ${groups.p75} mensen meedoen.` : ""}</p>
          <p><strong>Lessen voor beginners.</strong> Een les op jouw niveau voorkomt dat je oefeningen verkeerd aanleert.</p>
          <p><strong>Dichtbij.</strong> Een studio op je route of dicht bij huis houd je langer vol.</p>
          <p><strong>Prijs.</strong> Vergelijk niet alleen de losse les. Lees <Link href={guideUrl("wat-kost-pilates")}>wat pilates kost</Link> en <Link href={guideUrl("reformer-of-matpilates")}>reformer of mat</Link>.</p>
        </Prose>
      </Section>

      <Section id="studios" title="Goed beoordeelde studio's met beginnerslessen">
        <StudioRows items={topMatching(isBeginner, 6).map((s) => ({
          studio: s, extra: s.prices?.summary.trial ? `proefles ${fmtEuro(s.prices.summary.trial)}` : undefined,
        }))} />
        <h3 className="mt-8 font-bold">Beginnerslessen in jouw stad</h3>
        <div className="mt-3"><LinkCloud links={citiesMatching(isBeginner, 16)} /></div>
      </Section>

      <FaqList title="Veelgestelde vragen van beginners" items={faq} />
    </GuideShell>
  );
}
