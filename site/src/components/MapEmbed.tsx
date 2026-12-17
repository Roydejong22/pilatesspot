export function MapEmbed({ lat, lng, title }: { lat: number; lng: number; title: string }) {
  const d = 0.006;
  const bbox = [lng - d * 1.6, lat - d, lng + d * 1.6, lat + d].join(",");
  return (
    <iframe
      title={title}
      loading="lazy"
      className="h-56 w-full sm:h-72 rounded-lg border border-line"
      src={`https://www.openstreetmap.org/export/embed.html?bbox=${bbox}&layer=mapnik&marker=${lat},${lng}`}
    />
  );
}
