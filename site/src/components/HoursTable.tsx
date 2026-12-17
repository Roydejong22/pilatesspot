import { DAY_NL, fmtDayHours } from "@/lib/format";
import { DAYS, type Hours } from "@/lib/types";

export function HoursTable({ hours }: { hours: Hours }) {
  return (
    <table className="w-full text-sm">
      <caption className="sr-only">Openingstijden</caption>
      <tbody className="divide-y divide-line">
        {DAYS.map((d) => (
          <tr key={d}>
            <th scope="row" className="py-2 text-left font-normal capitalize text-muted">{DAY_NL[d]}</th>
            <td className={`py-2 text-right tabular-nums ${hours[d] && !hours[d]!.length ? "text-muted" : ""}`}>
              {fmtDayHours(hours[d])}
            </td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}
