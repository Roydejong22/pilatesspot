import { ClassIcon } from "@/components/ClassIcon";
import { CLASS_AUDIENCE, CLASS_FORMATS, CLASS_LEVELS, CLASS_TYPES } from "@/lib/classes";
import { hostname } from "@/lib/format";
import type { StudioClasses } from "@/lib/types";

export function ClassList({ classes, website }: { classes: StudioClasses; website: string | null }) {
  const formats = classes.formats.map((f) =>
    f === "small_group" && classes.maxGroupSize ? `Kleine groepen (max. ${classes.maxGroupSize} personen)` : CLASS_FORMATS[f],
  );
  const facts = [
    { label: "Niveau", value: classes.levels.map((l) => CLASS_LEVELS[l]).join(", ") },
    { label: "Geschikt voor", value: classes.audience.map((a) => CLASS_AUDIENCE[a]).join(", ") },
    { label: "Lesvorm", value: formats.join(", ") },
    { label: "Lesduur", value: classes.minutes ? `Meestal ${classes.minutes} minuten` : "" },
  ].filter((f) => f.value);

  return (
    <div>
      {classes.types.length > 0 && (
        <ul className="mt-4 grid gap-3 sm:grid-cols-2">
          {classes.types.map((t) => (
            <li key={t} className="flex gap-4 rounded-lg border border-line bg-white p-4">
              <span className="flex size-11 shrink-0 items-center justify-center rounded-md border border-line bg-sand text-accent">
                <ClassIcon type={t} className="size-6" />
              </span>
              <div>
                <h3 className="font-bold">{CLASS_TYPES[t].name}</h3>
                <p className="mt-1 text-sm text-muted">{CLASS_TYPES[t].text}</p>
              </div>
            </li>
          ))}
        </ul>
      )}

      {facts.length > 0 && (
        <dl className="mt-4 divide-y divide-line rounded-lg border border-line bg-white px-4 text-sm">
          {facts.map((f) => (
            <div key={f.label} className="grid gap-1 py-3 sm:grid-cols-[9rem_1fr] sm:gap-4">
              <dt className="text-muted">{f.label}</dt>
              <dd>{f.value}</dd>
            </div>
          ))}
        </dl>
      )}

      <p className="mt-2 text-xs text-muted">
        Op basis van de informatie op {website ? hostname(website) : "de website van de studio"}. Bekijk het actuele
        lesrooster bij de studio.
      </p>
    </div>
  );
}
