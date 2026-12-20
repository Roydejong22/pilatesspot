import type { Metadata } from "next";
import Link from "next/link";
import { FaqList } from "@/components/FaqList";
import { Answer, BarList, GuideShell, Note, PriceRanges, Prose, Section, StudioRows } from "@/components/Guide";
import { cityUrl, provinceUrl } from "@/lib/data";
import { fmtEuro } from "@/lib/format";
import {
  cheapTrials, cityPrices, countWithPrices, getGuide, GUIDE_YEAR, guideUrl, monthlyInSingles, PRICE_KEYS, priceSpread,
  provincePrices, reformerVsOther,
} from "@/lib/guides";

const guide = getGuide("wat-kost-pilates");

export const metadata: Metadata = {
  title: { absolute: guide.title },
  description: guide.description,
  alternates: { canonical: guideUrl(guide.slug) },
};

const oneDecimal = (x: number) => x.toFixed(1).replace(".", ",");

export default function PricesGuide() {
  const total = countWithPrices();
  const rows = PRICE_KEYS.map((k) => ({ ...k, spread: priceSpread(k.key) }))
    .filter((r) => r.spread && r.spread.n >= 20)
    .map((r) => ({ label: r.label, hint: r.hint, spread: r.spread!, unit: r.key === "monthly" ? " p/m" : "" }));
  const get = (label: string) => rows.find((r) => r.label === label)?.spread;
  const single = get("Losse les")!;
  const trial = get("Proefles");
  const monthly = get("Maandabonnement");
  const card = get("Leskaart");
  const priv = get("Privéles");
  const perClass = get("Per les met kaart of abonnement");

  const cities = cityPrices("single", 5);
  const provs = provincePrices("single", 4);
  const rv = reformerVsOther("single");
  const ratio = monthlyInSingles();
  const trials = cheapTrials(6, 3);
  const [dearest, cheapest] = [cities[0], cities.at(-1)];

  const faq = [
    {
      q: "Wat kost een pilatesles gemiddeld?",
      a: `Een losse groepsles pilates kost in Nederland meestal tussen ${fmtEuro(single.p25)} en ${fmtEuro(single.p75)}. De middelste prijs is ${fmtEuro(single.median)}, gemeten bij ${single.n} studio's.${perClass ? ` Met een leskaart of abonnement betaal je per les meestal rond ${fmtEuro(perClass.median)}.` : ""}`,
    },
    ...(monthly ? [{
      q: "Wat kost een pilatesabonnement per maand?",
      a: `Het goedkoopste maandabonnement kost meestal tussen ${fmtEuro(monthly.p25)} en ${fmtEuro(monthly.p75)}, met ${fmtEuro(monthly.median)} als middelste prijs. Voor dat bedrag krijg je vaak één les per week. Onbeperkt sporten kost meer.`,
    }] : []),
    ...(rv.reformer && rv.other ? [{
      q: "Is reformer pilates duurder dan matpilates?",
      a: rv.reformer.median > rv.other.median
        ? `Ja. Een losse les kost bij studio's met reformers meestal ${fmtEuro(rv.reformer.median)}, bij studio's zonder reformer ${fmtEuro(rv.other.median)}. Een reformer is een duur toestel en er passen minder mensen in een les.`
        : `Niet per se. Een losse les kost bij studio's met reformers meestal ${fmtEuro(rv.reformer.median)}, bij studio's zonder reformer ${fmtEuro(rv.other.median)}.`,
    }] : []),
    ...(trial ? [{
      q: "Kan ik een proefles pilates doen?",
      a: `Ja, bij veel studio's. We vonden een proefles of kennismakingsaanbod bij ${trial.n} studio's. Die kost meestal tussen ${fmtEuro(trial.p25)} en ${fmtEuro(trial.p75)}, en soms is de eerste les gratis of verrekenbaar met een abonnement.`,
    }] : []),
    ...(priv ? [{
      q: "Wat kost een privéles pilates?",
      a: `Een privéles kost meestal tussen ${fmtEuro(priv.p25)} en ${fmtEuro(priv.p75)} per les. Een duoles, met z'n tweeën bij één docent, is per persoon vaak goedkoper.`,
    }] : []),
    {
      q: "Waar is pilates het duurst?",
      a: dearest && cheapest
        ? `Van de steden met genoeg gegevens is een losse les het duurst in ${dearest.city.name} (meestal ${fmtEuro(dearest.spread.median)}) en het goedkoopst in ${cheapest.city.name} (${fmtEuro(cheapest.spread.median)}). In grote steden betaal je doorgaans meer dan in kleinere plaatsen.`
        : "In de grote steden betaal je doorgaans meer dan in kleinere plaatsen.",
    },
  ];

  return (
    <GuideShell
      guide={guide}
      h1={`Wat kost pilates in ${GUIDE_YEAR}?`}
      lead={<p>We verzamelden de prijzen van {total} pilatesstudio&apos;s in Nederland, rechtstreeks van hun eigen websites. Hieronder zie je wat je echt betaalt voor een proefles, losse les, leskaart, abonnement of privéles.</p>}
    >
      <Answer>
        <p className="font-bold">Kort antwoord</p>
        <p className="mt-2 text-muted">
          Een losse pilatesles kost meestal <strong className="text-ink">{fmtEuro(single.p25)} tot {fmtEuro(single.p75)}</strong>.
          {monthly && <> Een maandabonnement begint meestal rond <strong className="text-ink">{fmtEuro(monthly.median)} per maand</strong>.</>}
          {trial && <> Een proefles kost meestal <strong className="text-ink">{fmtEuro(trial.median)}</strong>.</>}
          {" "}Reformer pilates en lessen in de grote steden zitten aan de bovenkant.
        </p>
      </Answer>

      <Section id="per-lesvorm" title="Prijzen per lesvorm">
        <Prose>
          <p>De stip is de middelste prijs: de helft van de studio&apos;s is goedkoper, de helft duurder. De balk loopt van het goedkoopste tot het duurste kwart, dus daartussen zit de helft van alle studio&apos;s.</p>
        </Prose>
        <div className="mt-5">
          <PriceRanges rows={rows.filter((r) => r.label !== "Leskaart" && r.label !== "Maandabonnement")} />
        </div>
        {(card || monthly) && (
          <div className="mt-3">
            <PriceRanges rows={rows.filter((r) => r.label === "Leskaart" || r.label === "Maandabonnement")} />
          </div>
        )}
        <div className="mt-3">
          <Note>Kaarten en abonnementen staan apart, omdat ze op een andere schaal liggen. Bij elke studio telt de laagste prijs die we vonden, de &ldquo;vanaf&rdquo;-prijs.</Note>
        </div>
      </Section>

      {cities.length > 2 && (
        <Section id="per-stad" title="Wat kost een losse les per stad?">
          <Prose>
            <p>
              Alleen steden waar we bij minstens 5 studio&apos;s een losse les vonden.
              {dearest && cheapest && <> {dearest.city.name} is het duurst met meestal {fmtEuro(dearest.spread.median)} per les, {cheapest.city.name} het goedkoopst met {fmtEuro(cheapest.spread.median)}.</>}
            </p>
          </Prose>
          <div className="mt-5">
            <BarList rows={cities.map((c) => ({
              label: c.city.name, href: cityUrl(c.city), value: c.spread.median, meta: `${c.spread.n} studio's`,
            }))} />
          </div>
          <div className="mt-3"><Note>Middelste prijs van een losse groepsles. Studio&apos;s met meerdere vestigingen tellen per vestiging.</Note></div>
        </Section>
      )}

      {provs.length > 2 && (
        <Section id="per-provincie" title="Prijs per provincie">
          <BarList rows={provs.map((p) => ({
            label: p.province.name, href: provinceUrl(p.province.slug), value: p.spread.median, meta: `${p.spread.n} studio's`,
          }))} />
          <div className="mt-3"><Note>Middelste prijs van een losse groepsles, provincies met minstens 4 studio&apos;s met prijs.</Note></div>
        </Section>
      )}

      {rv.reformer && rv.other && (
        <Section id="reformer" title="Is reformer pilates duurder?">
          <Prose>
            <p>
              Een losse les kost bij studio&apos;s met reformers meestal <strong>{fmtEuro(rv.reformer.median)}</strong> ({rv.reformer.n} studio&apos;s).
              Bij studio&apos;s zonder reformer is dat <strong>{fmtEuro(rv.other.median)}</strong> ({rv.other.n} studio&apos;s).
              {rv.other.n < 30 && " Die tweede groep is klein, dus zie het als een indicatie."}
            </p>
            <p>Het verschil is logisch. Een reformer kost een studio duizenden euro&apos;s, neemt veel ruimte in en er passen minder mensen in een les. Bij matpilates heb je alleen een mat nodig, dus kan een docent een grotere groep lesgeven.</p>
            <p>Meer over de twee vormen lees je in <Link href={guideUrl("reformer-of-matpilates")}>reformer of matpilates</Link>.</p>
          </Prose>
        </Section>
      )}

      {ratio && (
        <Section id="besparen" title="Losse lessen, leskaart of abonnement?">
          <Prose>
            <p>
              Bij de helft van de studio&apos;s kost het goedkoopste maandabonnement evenveel als <strong>{oneDecimal(ratio.median)} losse lessen</strong> of minder.
              Ga je vaker dan dat per maand, dan is een abonnement meestal voordeliger.
            </p>
            <p>Twijfel je nog of je het volhoudt? Begin met een proefles en daarna een kleine leskaart. Een kaart is vaak een paar maanden geldig, dus je zit nergens aan vast. Een abonnement loont pas als je een vaste les per week hebt.</p>
            <p>Let bij een abonnement op de opzegtermijn, of je lessen kunt inhalen en of er inschrijfkosten zijn. Die staan niet altijd in de eerste prijs.</p>
          </Prose>
        </Section>
      )}

      {trials.length > 0 && (
        <Section id="proeflessen" title="Goedkope proeflessen in de grote steden">
          <div className="space-y-8">
            {trials.map(({ city, studios }) => (
              <div key={cityUrl(city)}>
                <h3 className="font-bold"><Link href={cityUrl(city)} className="hover:text-accent">Proefles pilates in {city.name}</Link></h3>
                <div className="mt-3">
                  <StudioRows items={studios.map((s) => ({ studio: s, extra: fmtEuro(s.prices!.summary.trial!) }))} />
                </div>
              </div>
            ))}
          </div>
        </Section>
      )}

      <FaqList title="Veelgestelde vragen over pilatesprijzen" items={faq} />

      <Section id="methode" title="Hoe we dit gemeten hebben">
        <Prose>
          <p>We bezochten de websites van alle pilatesstudio&apos;s in onze gids en lazen de prijzen van hun tarievenpagina&apos;s. Per studio en per lesvorm bewaren we de laagste prijs die we vonden. Aanbiedingen in webshops en cadeaubonnen tellen niet mee. Bij {total} studio&apos;s vonden we minstens één prijs.</p>
          <p>Prijzen veranderen, en soms staat een tarief anders op een site dan we het lezen. Kijk daarom altijd op de site van de studio zelf voor je boekt. Een fout gezien? Laat het ons weten via <Link href="/studio-aanmelden">studio aanmelden of wijzigen</Link>.</p>
        </Prose>
      </Section>
    </GuideShell>
  );
}
