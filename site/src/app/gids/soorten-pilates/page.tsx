import type { Metadata } from "next";
import Link from "next/link";
import { ClassIcon } from "@/components/ClassIcon";
import { FaqList } from "@/components/FaqList";
import { Answer, BarList, GuideShell, Note, Prose, Section } from "@/components/Guide";
import { CLASS_TYPES } from "@/lib/classes";
import { studios } from "@/lib/data";
import { countType, getGuide, guideUrl, studiosWithClasses } from "@/lib/guides";
import type { ClassType } from "@/lib/types";

const guide = getGuide("soorten-pilates");

export const metadata: Metadata = {
  title: { absolute: guide.title },
  description: guide.description,
  alternates: { canonical: guideUrl(guide.slug) },
};

/** Longer explanations than on studio pages; yoga is not a pilates form, so it is left out. */
const MORE: Partial<Record<ClassType, string>> = {
  reformer: "De bekendste vorm van dit moment. Omdat je de weerstand per oefening instelt, is reformer geschikt voor beginners en voor ervaren sporters. Lessen zijn meestal in kleine groepen, omdat elke deelnemer een eigen toestel heeft.",
  mat: "Matpilates is de vorm waarmee Joseph Pilates begon. Je hebt niets nodig behalve een mat, dus je kunt de oefeningen ook thuis doen. Omdat het toestel je niet helpt of corrigeert, is matpilates verrassend zwaar.",
  wall: "Een tussenvorm tussen mat en reformer. Studio's gebruiken het vaak in kleinere ruimtes, omdat het minder plek inneemt dan een rij reformers.",
  chair: "Het toestel is klein, maar de oefeningen zijn pittig. Veel oefeningen doe je zittend of staand, waardoor je balans meteen meetraint.",
  cadillac: "Een groot toestel waarop veel verschillende oefeningen mogelijk zijn. Je vindt het vooral in studio's die privélessen of klassieke pilates geven.",
  barre: "Barre is geen pure pilates, maar wordt vaak in dezelfde studio's gegeven. Het tempo ligt hoger en de lessen draaien vaak op muziek.",
  hot: "Door de warmte voelen oefeningen zwaarder en zweet je veel. Drink goed en begin rustig als je het voor het eerst doet.",
  jumpboard: "Een springplank aan het eind van de reformer. Je springt liggend, dus je krijgt een cardiotraining zonder de klappen die je bij hardlopen op je knieën krijgt.",
  power: "Snellere, zwaardere lessen met meer herhalingen. Fijn als je pilates al kent en meer uitdaging zoekt.",
  classical: "Docenten van klassieke pilates houden de volgorde en techniek van Joseph Pilates aan. Wie voortgang wil zien, vindt dat vaak prettig, omdat je dezelfde reeks steeds beter gaat doen.",
  clinical: "Medische pilates wordt vaak gegeven in fysiotherapiepraktijken. Soms vergoedt je zorgverzekeraar een deel uit de aanvullende verzekering. Vraag dat na bij je verzekeraar.",
  stretch: "Rustige lessen die goed passen naast een zwaardere training, of voor wie stijf zit na een dag achter een bureau.",
};

export default function TypesGuide() {
  const types = (Object.keys(CLASS_TYPES) as ClassType[])
    .filter((t) => t !== "yoga")
    .map((t) => ({ t, n: countType(t) }))
    .sort((a, b) => b.n - a.n);
  const known = studiosWithClasses.length;
  const [first, second] = types;

  const faq = [
    {
      q: "Welke soort pilates is het populairst?",
      a: `${CLASS_TYPES[first.t].name}. We vonden het bij ${first.n} van de ${known} studio's waarvan we het lesaanbod kennen. Daarna volgt ${CLASS_TYPES[second.t].name.toLowerCase()} met ${second.n} studio's.`,
    },
    {
      q: "Welke soort pilates is het beste voor beginners?",
      a: "Matpilates en reformer pilates zijn allebei geschikt om mee te beginnen, zolang je een les voor beginners kiest. Op de reformer helpen de veren je bij de oefeningen, dat voelt voor veel beginners prettig. Hot pilates, power en jumpboard kun je beter bewaren tot je de basis kent.",
    },
    {
      q: "Wat is het verschil tussen pilates en yoga?",
      a: "Yoga draait om houdingen, flexibiliteit en ontspanning. Pilates is meer gericht op kracht en controle, vooral in je core, met kleine gecontroleerde bewegingen. Veel studio's geven allebei.",
    },
    {
      q: "Is barre hetzelfde als pilates?",
      a: "Nee. Barre combineert elementen uit pilates met ballet en krachttraining. Je traint aan een stang, vaak op muziek en in een hoger tempo.",
    },
  ];

  return (
    <GuideShell
      guide={guide}
      h1="Soorten pilates uitgelegd"
      lead={<p>Pilates is allang niet meer alleen een les op de mat. Hier lees je wat elke vorm inhoudt, voor wie hij geschikt is en hoe vaak studio&apos;s in Nederland hem aanbieden.</p>}
    >
      <Answer>
        <p className="font-bold">Kort antwoord</p>
        <p className="mt-2 text-muted">
          De twee hoofdvormen zijn <strong className="text-ink">reformer pilates</strong>, op een toestel met veren, en <strong className="text-ink">matpilates</strong>, met je eigen lichaamsgewicht.
          Daarnaast zijn er vormen op andere toestellen (wall, chair, cadillac) en varianten zoals barre, hot pilates en jumpboard.
        </p>
      </Answer>

      <Section id="hoe-vaak" title="Hoeveel studio's bieden welke vorm aan?">
        <BarList
          rows={types.map(({ t, n }) => ({ label: CLASS_TYPES[t].name, value: n }))}
          format={(v) => String(v)}
        />
        <div className="mt-3">
          <Note>Aantal studio&apos;s, op basis van de websites van {known} van de {studios.length} studio&apos;s in onze gids. Een studio kan meerdere vormen aanbieden.</Note>
        </div>
      </Section>

      <Section id="alle-vormen" title="Alle vormen op een rij">
        <ul className="space-y-3">
          {types.map(({ t, n }) => (
            <li key={t} id={t} className="flex gap-4 rounded-lg border border-line bg-white p-5">
              <span className="flex size-11 shrink-0 items-center justify-center rounded-md border border-line bg-sand text-accent">
                <ClassIcon type={t} className="size-6" />
              </span>
              <div>
                <h3 className="font-serif text-xl">{CLASS_TYPES[t].name}</h3>
                <p className="mt-1 text-muted">{CLASS_TYPES[t].text} {MORE[t]}</p>
                <p className="mt-2 text-sm text-muted">Aangeboden door {n} studio&apos;s</p>
              </div>
            </li>
          ))}
        </ul>
      </Section>

      <Section id="kiezen" title="Welke vorm past bij jou?">
        <Prose>
          <p><strong>Je wilt sterker worden en je houding verbeteren.</strong> Begin met reformer of matpilates. Dat is de basis waarop alle andere vormen voortbouwen.</p>
          <p><strong>Je hebt klachten of herstelt van een blessure.</strong> Kies medische pilates bij een fysiotherapeut, of privélessen op de reformer of cadillac.</p>
          <p><strong>Je zoekt een stevige workout.</strong> Power, jumpboard of hot pilates, als je de basis al beheerst.</p>
          <p><strong>Je wilt weten wat het kost.</strong> Lees <Link href={guideUrl("wat-kost-pilates")}>wat pilates kost</Link>, met prijzen per stad.</p>
        </Prose>
      </Section>

      <FaqList title="Veelgestelde vragen over soorten pilates" items={faq} />
    </GuideShell>
  );
}
