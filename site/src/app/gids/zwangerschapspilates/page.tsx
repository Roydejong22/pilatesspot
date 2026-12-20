import type { Metadata } from "next";
import Link from "next/link";
import { FaqList } from "@/components/FaqList";
import { Answer, GuideShell, Prose, Section, Stats, StudioRows } from "@/components/Guide";
import { LinkCloud } from "@/components/LinkCloud";
import { citiesMatching, countAudience, getGuide, guideUrl, matchAudience, studiosWithClasses, topMatching } from "@/lib/guides";

const guide = getGuide("zwangerschapspilates");

export const metadata: Metadata = {
  title: { absolute: guide.title },
  description: guide.description,
  alternates: { canonical: guideUrl(guide.slug) },
};

export default function PregnancyGuide() {
  const known = studiosWithClasses.length;
  const prenatal = countAudience("prenatal");
  const pelvic = countAudience("pelvic");
  const isPrenatal = matchAudience("prenatal");
  const isPelvic = matchAudience("pelvic");

  const faq = [
    {
      q: "Mag ik pilates doen als ik zwanger ben?",
      a: "Bij een gezonde zwangerschap meestal wel, mits je oefeningen aanpast. Overleg altijd eerst met je verloskundige of arts, zeker als je klachten hebt of nog niet eerder pilates deed. Vertel de docent hoe ver je bent.",
    },
    {
      q: "Wanneer mag ik na de bevalling weer met pilates beginnen?",
      a: "Dat verschilt per persoon en per bevalling. Vaak wordt rond zes weken na de bevalling geadviseerd, na een keizersnede meestal later. Laat je verloskundige, huisarts of bekkenfysiotherapeut meekijken voor je begint.",
    },
    {
      q: "Wat is bekkenbodemtraining?",
      a: "Oefeningen om de spieren onderin je bekken sterker en soepeler te maken. Dat helpt bij herstel na een bevalling en bij urineverlies. Pilates besteedt van zichzelf al veel aandacht aan de bekkenbodem.",
    },
    {
      q: "Is hot pilates geschikt tijdens de zwangerschap?",
      a: "Nee. Les in een verwarmde ruimte raden studio's tijdens de zwangerschap af. Kies een gewone les of een speciale zwangerschapsles.",
    },
  ];

  return (
    <GuideShell
      guide={guide}
      h1="Zwangerschapspilates en pilates na de bevalling"
      lead={<p>Pilates is populair bij zwangeren en jonge moeders: het werkt rustig, aan je core en je bekkenbodem. Hier lees je waar je op let en welke studio&apos;s speciale lessen geven.</p>}
    >
      <Answer>
        <p className="font-bold">Kort antwoord</p>
        <p className="mt-2 text-muted">
          Bij een gezonde zwangerschap kun je meestal pilates blijven doen, met aangepaste oefeningen. Kies het liefst een les speciaal voor zwangeren, en <strong className="text-ink">overleg eerst met je verloskundige</strong>.
          {" "}{prenatal} studio&apos;s in onze gids geven lessen voor zwangeren of jonge moeders.
        </p>
      </Answer>

      <Stats items={[
        { label: "Lessen voor zwangeren en jonge moeders", value: String(prenatal), note: `studio's, van de ${known} met bekend aanbod` },
        { label: "Bekkenbodemtraining", value: String(pelvic), note: "studio's" },
      ]} />

      <Section id="tijdens" title="Pilates tijdens je zwangerschap">
        <Prose>
          <p>Tijdens je zwangerschap verandert je houding en worden je buikspieren gerekt. Pilates helpt je je rug, bekken en ademhaling bewust te gebruiken. Veel zwangeren merken dat ze minder last hebben van hun onderrug.</p>
          <p>In een zwangerschapsles zijn oefeningen aangepast. Vanaf ongeveer de tweede helft van de zwangerschap lig je minder lang plat op je rug, en oefeningen waarbij je buik hard moet werken laat je weg. Ga nooit door bij pijn, duizeligheid of bloedverlies.</p>
          <p>Volg je een gewone les? Meld bij elke les dat je zwanger bent, zodat de docent alternatieven kan geven.</p>
        </Prose>
      </Section>

      <Section id="na" title="Pilates na de bevalling">
        <Prose>
          <p>Na de bevalling ligt de nadruk op herstel: je bekkenbodem, je diepe buikspieren en eventueel een buikspierscheur (diastase). Begin rustig en bouw op. Een les voor jonge moeders, of een privéles, past daar vaak beter bij dan een volle groepsles.</p>
          <p>Bij klachten als urineverlies, pijn of een gevoel van zwaarte is een bekkenfysiotherapeut de eerste stap. Pilates is daarna een goede aanvulling.</p>
        </Prose>
      </Section>

      <Section id="studios" title="Goed beoordeelde studio's met zwangerschapslessen">
        <StudioRows items={topMatching(isPrenatal, 6).map((s) => ({ studio: s }))} />
        <h3 className="mt-8 font-bold">Zwangerschapspilates in jouw stad</h3>
        <div className="mt-3"><LinkCloud links={citiesMatching(isPrenatal, 16)} /></div>
        <h3 className="mt-8 font-bold">Bekkenbodemtraining in jouw stad</h3>
        <div className="mt-3"><LinkCloud links={citiesMatching(isPelvic, 12)} /></div>
      </Section>

      <Section id="verder" title="Verder lezen">
        <Prose>
          <p>Kies je tussen toestellen? Lees <Link href={guideUrl("reformer-of-matpilates")}>reformer of matpilates</Link>. Wil je weten wat lessen kosten? Zie <Link href={guideUrl("wat-kost-pilates")}>wat pilates kost</Link>.</p>
        </Prose>
      </Section>

      <FaqList title="Veelgestelde vragen over pilates en zwangerschap" items={faq} />

      <p className="text-sm text-muted">Deze gids geeft algemene informatie en is geen medisch advies. Overleg bij twijfel met je verloskundige, arts of bekkenfysiotherapeut.</p>
    </GuideShell>
  );
}
