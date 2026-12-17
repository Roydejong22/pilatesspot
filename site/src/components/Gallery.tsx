import Image from "next/image";
import type { StudioImage } from "@/lib/types";

export function Gallery({ images, name, city }: { images: StudioImage[]; name: string; city: string }) {
  if (!images.length) return null;
  const [first, ...rest] = images;
  return (
    <>
      <div
        data-scroll-x
        className="-mx-4 flex snap-x snap-mandatory gap-2 overflow-x-auto px-4 pb-1 [scrollbar-width:none] sm:hidden"
        aria-label={`Foto's van ${name}`}
      >
        {images.map((img, i) => (
          <div key={img.src} className={`relative aspect-[3/2] shrink-0 snap-center overflow-hidden rounded-lg ${images.length > 1 ? "w-[85%]" : "w-full"}`}>
            <Image src={i === 0 ? img.src : img.thumb} alt={i === 0 ? `${name}, pilatesstudio in ${city}` : `${name} foto ${i + 1}`}
              fill priority={i === 0} sizes="85vw" className="object-cover" />
          </div>
        ))}
      </div>
      <div className="hidden gap-2 overflow-hidden rounded-lg sm:grid sm:grid-cols-4 sm:grid-rows-2 sm:[height:26rem]">
      <a href={first.src} className="relative block sm:col-span-2 sm:row-span-2">
        {/* Same file as the first mobile photo, so it is only downloaded once. */}
        <Image src={first.src} alt={`${name}, pilatesstudio in ${city}`} fill priority
          sizes="50vw" className="object-cover" />
      </a>
      {rest.slice(0, 4).map((img, i) => (
        <a key={img.src} href={img.src} className="relative hidden sm:block">
          <Image src={img.thumb} alt={`${name} foto ${i + 2}`} fill sizes="25vw" className="object-cover" />
        </a>
      ))}
    </div>
    </>
  );
}
