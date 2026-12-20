import type { Metadata } from "next";
import Link from "next/link";
import { FaqList } from "@/components/FaqList";
import { Answer, GuideShell, Prose, Section, Stats, StudioRows } from "@/components/Guide";
import { LinkCloud } from "@/components/LinkCloud";
import {
  citiesMatching, countAudience, countType, getGuide, guideUrl, matchAudience, studiosWithClasses, topMatching,
} from "@/lib/guides";

const guide = getGuide("pilates-voor-50-plussers");

export const metadata: Metadata = {
  title: { absolute: guide.title },
  description: guide.description,
  alternates: { canonical: guideUrl(guide.slug) },
};

export default function SeniorsGuide() {
  const known = studiosWithClasses.length;
  const seniors = countAudience("seniors");
  const clinical = countType("clinical");
  const isSenior = matchAudience("seniors");

  const faq = [
    {
      q: "Is pilates geschikt voor 50-plussers?",
      a: "Ja. Pilates is rustig voor je gewrichten en richt zich op kracht, balans, houding en soepelheid. De oefeningen zijn aan te passen aan je niveau, ook als je lang niet hebt gesport.",
    },
    {
      q: "Kan ik pilates doen met rugklachten of artrose?",
      a: "Vaak wel, maar overleg eerst met je huisarts of fysiotherapeut. Medische pilates of een privéles is dan een goede start, omdat de docent de oefeningen op jouw klachten afstemt.",
    },
    {
      q: "Reformer of mat voor ouderen?",
      a: "Allebei kan. Op de reformer lig of zit je op een stabiel toestel en helpen de veren bij bewegingen; dat is fijn als op en neer gaan van de grond lastig is. Matpilates kun je ook op een stoel of met hulpmiddelen doen.",
    },
  ];

  return (
    <GuideShell
      guide={guide}
      h1="Pilates voor 50-plussers en senioren"
      lead={<p>Pilates wordt steeds populairder onder 50-plussers. Het is rustig voor je gewrichten en traint precies wat met de jaren minder wordt: kracht, balans en souplesse.</p>}
    >
      <Answer>
        <p className="font-bold">Kort antwoord</p>
        <p className="mt-2 text-muted">
          Pilates is goed geschikt voor 50-plussers, ook zonder sportervaring. Kies een les voor senioren of beginners, of start met een privéles.
          {" "}{seniors} studio&apos;s in onze gids noemen lessen speciaal voor ouderen, en {clinical} geven medische pilates.
        </p>
      </Answer>

      <Stats items={[
        { label: "Lessen voor senioren", value: String(seniors), note: `studio's, van de ${known} met bekend aanbod` },
        { label: "Medische pilates", value: String(clinical), note: "studio's, vaak met fysiotherapeut" },
      ]} />

      <Section id="waarom" title="Waarom pilates goed past bij 50-plussers">
        <Prose>
          <p><strong>Kracht zonder klappen.</strong> Je springt en rent niet, dus je gewrichten worden niet zwaar belast, terwijl je spieren wel sterker worden.</p>
          <p><strong>Balans.</strong> Veel oefeningen vragen stabiliteit van je romp en benen. Een goede balans helpt om vallen te voorkomen.</p>
          <p><strong>Houding en rug.</strong> Pilates traint de spieren rond je wervelkolom, wat helpt bij een rechte houding en minder stijfheid.</p>
          <p><strong>Op je eigen niveau.</strong> Elke oefening heeft makkelijkere en zwaardere varianten. Je bouwt op in je eigen tempo.</p>
        </Prose>
      </Section>

      <Section id="tips" title="Waar je op let bij het kiezen">
        <Prose>
          <p>Vraag naar de groepsgrootte: in een kleine groep ziet de docent je beter. Vertel bij je eerste les over eventuele klachten, operaties of medicijnen. Heb je botontkalking, dan vermijd je sommige diepe buigingen van je rug; een goede docent weet welke.</p>
          <p>Twijfel je over je gezondheid? Begin met <Link href={`${guideUrl("soorten-pilates")}#clinical`}>medische pilates</Link> of een paar privélessen, en stap daarna over op een groepsles. Bekijk ook <Link href={guideUrl("pilates-voor-beginners")}>pilates voor beginners</Link>.</p>
        </Prose>
      </Section>

      <Section id="studios" title="Goed beoordeelde studio&apos;s met lessen voor senioren">
        <StudioRows items={topMatching(isSenior, 6).map((s) => ({ studio: s }))} />
        <h3 className="mt-8 font-bold">Pilates voor senioren in jouw stad</h3>
        <div className="mt-3"><LinkCloud links={citiesMatching(isSenior, 16)} /></div>
      </Section>

      <FaqList title="Veelgestelde vragen over pilates voor 50-plussers" items={faq} />

      <p className="text-sm text-muted">Deze gids geeft algemene informatie en is geen medisch advies. Overleg bij klachten met je huisarts of fysiotherapeut.</p>
    </GuideShell>
  );
}
