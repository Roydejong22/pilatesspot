import { Icon } from "./Icon";

/** Fixed bottom bar with the main actions on phones (hidden from md up). */
export function MobileActionBar({ phone, route, primary }: {
  phone: string | null; route: string; primary: { href: string; label: string } | null;
}) {
  const secondary = "flex h-12 flex-1 items-center justify-center gap-2 rounded-md border border-line bg-white text-sm font-bold";
  return (
    <div
      data-action-bar
      className="fixed inset-x-0 bottom-0 z-30 flex gap-2 border-t border-line bg-paper/95 px-4 pt-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] backdrop-blur md:hidden"
    >
      {phone && (
        <a href={phone} className={secondary}>
          <Icon name="phone" /> Bellen
        </a>
      )}
      <a href={route} target="_blank" rel="noopener nofollow" className={secondary}>
        <Icon name="route" /> Route
      </a>
      {primary && (
        <a href={primary.href} target="_blank" rel="noopener nofollow"
          className="flex h-12 flex-[1.4] items-center justify-center rounded-md bg-accent text-sm font-bold text-white">
          {primary.label}
        </a>
      )}
    </div>
  );
}
