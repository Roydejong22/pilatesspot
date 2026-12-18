import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Breadcrumbs } from "@/components/Breadcrumbs";
import { FaqList } from "@/components/FaqList";
import { Gallery } from "@/components/Gallery";
import { HoursTable } from "@/components/HoursTable";
import { Icon, type IconName } from "@/components/Icon";
import { JsonLd } from "@/components/JsonLd";
import { LinkCloud } from "@/components/LinkCloud";
import { MapEmbed } from "@/components/MapEmbed";
import { OpenNow } from "@/components/OpenNow";
import { ClassList } from "@/components/ClassList";
import { PriceList } from "@/components/PriceList";
import { Rating } from "@/components/Rating";
import { MobileActionBar } from "@/components/MobileActionBar";
import { StudioCard, StudioGrid } from "@/components/StudioCard";
import { studioFaq, studioIntro } from "@/lib/content";
import {
  cityUrl, getCity, getProvince, getStudio, nearbyCities, nearbyStudios, provinceUrl, studios, studioUrl,
} from "@/lib/data";
import { fmtEuro, fmtRating, hostname, intlPhone, isReformer, telHref } from "@/lib/format";
import { absoluteUrl } from "@/lib/site";
import { DAYS, type Studio } from "@/lib/types";

type Props = PageProps<"/pilates/[provincie]/[stad]/[studio]">;

// All params are prerendered, so this route does not need an instant streaming shell.
export const instant = false;

export function generateStaticParams() {
  return studios.map((s) => ({ provincie: s.province, stad: s.citySlug, studio: s.slug }));
}

async function load(params: Props["params"]) {
  const { provincie, stad, studio } = await params;
  const s = getStudio(provincie, stad, studio);
  if (!s) return null;
  return { s, city: getCity(provincie, stad)!, province: getProvince(provincie)! };
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const d = await load(params);
  if (!d) return {};
  const { s } = d;
  const rating = s.rating && s.reviewCount ? ` ★ ${fmtRating(s.rating)} (${s.reviewCount} reviews).` : "";
  return {
    title: `${s.name} – pilates in ${s.city} | Openingstijden & contact`,
    description: `${s.name}, ${isReformer(s) ? "reformer pilatesstudio" : "pilatesstudio"} in ${s.city}.${rating} ${priceHint(s)} Bekijk adres, openingstijden, telefoon, e-mail en foto's.`.slice(0, 300),
    alternates: { canonical: studioUrl(s) },
    openGraph: {
      title: `${s.name} – pilates in ${s.city}`,
      images: s.images[0] ? [{ url: s.images[0].src, width: s.images[0].w, height: s.images[0].h }] : undefined,
    },
  };
}

function priceHint(s: Studio) {
  const p = s.prices?.summary;
  if (!p) return "";
  const from = p.single ?? p.trial ?? p.perClass;
  return from ? ` Les vanaf ${fmtEuro(from)}.` : "";
}

function ContactRow({ icon, label, children }: { icon: IconName; label: string; children: React.ReactNode }) {
  return (
    <div className="grid grid-cols-[16px_1fr] gap-x-2.5">
      <span className="flex h-5 items-center text-muted"><Icon name={icon} /></span>
      <dt className="text-muted">{label}</dt>
      <dd className="col-start-2">{children}</dd>
    </div>
  );
}

function studioJsonLd(s: Studio) {
  const dayMap = { monday: "Monday", tuesday: "Tuesday", wednesday: "Wednesday", thursday: "Thursday", friday: "Friday", saturday: "Saturday", sunday: "Sunday" };
  const hours = s.hours
    ? DAYS.flatMap((d) => (s.hours![d] ?? []).map((slot) => {
      const [opens, closes] = slot.split("-");
      return { "@type": "OpeningHoursSpecification", dayOfWeek: `https://schema.org/${dayMap[d]}`, opens, closes: closes === "24:00" ? "23:59" : closes };
    }))
    : undefined;
  return {
    "@context": "https://schema.org",
    "@type": "SportsActivityLocation",
    "@id": absoluteUrl(studioUrl(s)) + "#studio",
    name: s.name,
    url: absoluteUrl(studioUrl(s)),
    image: s.images.map((i) => absoluteUrl(i.src)),
    telephone: s.phone ? intlPhone(s.phone) : undefined,
    email: s.email ?? undefined,
    address: {
      "@type": "PostalAddress",
      streetAddress: s.street ?? undefined,
      postalCode: s.postcode ?? undefined,
      addressLocality: s.city,
      addressCountry: "NL",
    },
    geo: { "@type": "GeoCoordinates", latitude: s.lat, longitude: s.lng },
    hasMap: s.googleMapsUrl,
    openingHoursSpecification: hours?.length ? hours : undefined,
    sameAs: [s.website, ...Object.values(s.socials)].filter(Boolean),
  };
}

export default async function StudioPage({ params }: Props) {
  const d = await load(params);
  if (!d) notFound();
  const { s, city, province } = d;
  const sameCity = city.studios.filter((x) => x.id !== s.id).slice(0, 6);
  const sameCityIds = new Set(city.studios.map((x) => x.id));
  const nearby = nearbyStudios(s, { exclude: (x) => sameCityIds.has(x.id), limit: 3, maxKm: 25 });
  const nearCities = nearbyCities(city, 8);
  const address = [s.street, [s.postcode, s.city].filter(Boolean).join(" ")].filter(Boolean).join(", ");
  const socials = Object.entries(s.socials) as [string, string][];

  return (
    <div className="mx-auto max-w-6xl px-4 py-8">
      <Breadcrumbs items={[
        { name: "Pilates in Nederland", href: "/pilates" },
        { name: province.name === city.name ? `Provincie ${province.name}` : province.name, href: provinceUrl(province.slug) },
        { name: city.name, href: cityUrl(city) },
        { name: s.name, href: studioUrl(s) },
      ]} />

      <header className="mt-6">
        <p className="text-sm text-muted">{isReformer(s) ? "Reformer pilates" : (s.category ?? "Pilatesstudio")} in {s.city}</p>
        <h1 className="mt-1 text-balance font-serif text-3xl sm:text-5xl">{s.name}</h1>
        <div className="mt-3 flex flex-wrap items-center gap-3">
          <Rating rating={s.rating} count={s.reviewCount} size="lg" />
          {s.hours && <OpenNow hours={s.hours} />}
          {s.temporarilyClosed && <span className="rounded-md bg-red-50 px-2.5 py-0.5 text-xs font-semibold text-red-800">Tijdelijk gesloten</span>}
        </div>
      </header>

      {s.images.length > 0 && <div className="mt-6 sm:mt-8"><Gallery images={s.images} name={s.name} city={s.city} /></div>}

      <div className="mt-8 grid gap-10 sm:mt-10 lg:grid-cols-[1fr_22rem] lg:gap-12">
        <div className="space-y-12 sm:space-y-14">
          <section aria-labelledby="over">
            <h2 id="over" className="font-serif text-2xl">Over {s.name}</h2>
            <div className="prose-nl mt-4 text-muted">
              {studioIntro(s, city, province.name).map((t) => <p key={t}>{t}</p>)}
            </div>
            {city.studios.length > 1 && (
              <p className="mt-4">
                <Link href={cityUrl(city)} className="font-semibold text-accent hover:underline">
                  Alle {city.studios.length} pilatesstudio&apos;s in {city.name} vergelijken →
                </Link>
              </p>
            )}
          </section>

          {s.classes && (
            <section aria-labelledby="lessen">
              <h2 id="lessen" className="font-serif text-2xl">Lessen bij {s.name}</h2>
              <ClassList classes={s.classes} website={s.website} />
            </section>
          )}

          {s.prices && (
            <section aria-labelledby="prijzen">
              <h2 id="prijzen" className="font-serif text-2xl">Prijzen</h2>
              <PriceList prices={s.prices} name={s.name} website={s.website} />
            </section>
          )}

          {s.hours && (
            <section aria-labelledby="tijden">
              <h2 id="tijden" className="font-serif text-2xl">Openingstijden</h2>
              <div className="mt-4 max-w-md rounded-lg border border-line bg-white px-5 py-2">
                <HoursTable hours={s.hours} />
              </div>
              <p className="mt-2 text-xs text-muted">Lestijden kunnen afwijken. Bekijk het actuele rooster bij de studio.</p>
            </section>
          )}

          <section aria-labelledby="locatie">
            <h2 id="locatie" className="font-serif text-2xl">Locatie en route</h2>
            <p className="mt-2 text-muted">{address}</p>
            <div className="mt-4">
              <MapEmbed lat={s.lat} lng={s.lng} title={`Kaart met de locatie van ${s.name}`} />
            </div>
            <a
              href={`https://www.google.com/maps/dir/?api=1&destination=${s.lat},${s.lng}`}
              target="_blank" rel="noopener nofollow"
              className="mt-2 inline-flex min-h-11 items-center gap-2 text-sm font-semibold text-accent hover:underline"
            >
              <Icon name="route" />
              Route plannen
            </a>
          </section>

          <FaqList title={`Veelgestelde vragen over ${s.name}`} items={studioFaq(s)} />
        </div>

        <aside className="order-first lg:sticky lg:top-6 lg:order-last lg:self-start">
          <div className="rounded-lg border border-line bg-white p-5 sm:p-6">
            <h2 className="font-bold">Contact</h2>
            <dl className="mt-4 space-y-3 text-sm">
              <ContactRow icon="pin" label="Adres">{address}</ContactRow>
              {s.phone && (
                <ContactRow icon="phone" label="Telefoon">
                  <a href={telHref(s.phone)} className="text-accent hover:underline">{s.phone}</a>
                </ContactRow>
              )}
              {s.email && (
                <ContactRow icon="mail" label="E-mail">
                  <a href={`mailto:${s.email}`} className="break-all text-accent hover:underline">{s.email}</a>
                </ContactRow>
              )}
              {s.website && (
                <ContactRow icon="globe" label="Website">
                  <a href={s.website} target="_blank" rel="noopener" className="break-all text-accent hover:underline">{hostname(s.website)}</a>
                </ContactRow>
              )}
              {socials.length > 0 && (
                <ContactRow icon="share" label="Social media">
                  <span className="flex flex-wrap gap-x-3">
                    {socials.map(([k, v]) => (
                      <a key={k} href={v} target="_blank" rel="noopener nofollow" className="capitalize text-accent hover:underline">{k}</a>
                    ))}
                  </span>
                </ContactRow>
              )}
            </dl>
            {(s.bookingUrl || s.website) && (
              <a
                href={s.bookingUrl ?? s.website!}
                target="_blank" rel="noopener nofollow"
                className="mt-6 block rounded-md bg-accent px-5 py-3 text-center font-semibold text-white hover:bg-accent-dark"
              >
                {s.bookingUrl ? "Les boeken" : "Naar de website"}
              </a>
            )}
          </div>
          <p className="mt-3 px-2 text-xs text-muted">
            Ben jij eigenaar van deze studio? <Link href="/studio-aanmelden" className="underline">Gegevens aanpassen</Link>
          </p>
        </aside>
      </div>

      {sameCity.length > 0 && (
        <section aria-labelledby="stad" className="mt-20">
          <h2 id="stad" className="font-serif text-2xl">Andere pilatesstudio&apos;s in {city.name}</h2>
          <div className="mt-5">
            <StudioGrid>{sameCity.map((x) => <StudioCard key={x.id} studio={x} />)}</StudioGrid>
          </div>
        </section>
      )}

      {nearby.length > 0 && (
        <section aria-labelledby="buurt" className="mt-16">
          <h2 id="buurt" className="font-serif text-2xl">Pilates in de buurt</h2>
          <div className="mt-5">
            <StudioGrid>{nearby.map(({ studio, km }) => <StudioCard key={studio.id} studio={studio} km={km} />)}</StudioGrid>
          </div>
        </section>
      )}

      <section aria-labelledby="omgeving" className="mt-16">
        <h2 id="omgeving" className="font-serif text-2xl">Pilates in de omgeving</h2>
        <div className="mt-5">
          <LinkCloud links={[
            { href: cityUrl(city), label: `Pilates ${city.name}` },
            ...nearCities.map(({ city: c }) => ({ href: cityUrl(c), label: `Pilates ${c.name}` })),
            { href: provinceUrl(province.slug), label: `Pilates in ${province.name}` },
          ]} />
        </div>
      </section>

      <MobileActionBar
        phone={s.phone ? telHref(s.phone) : null}
        route={`https://www.google.com/maps/dir/?api=1&destination=${s.lat},${s.lng}`}
        primary={s.bookingUrl ? { href: s.bookingUrl, label: "Les boeken" } : s.website ? { href: s.website, label: "Website" } : null}
      />
      <JsonLd data={studioJsonLd(s)} />
    </div>
  );
}
