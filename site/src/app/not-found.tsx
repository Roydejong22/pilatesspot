import Link from "next/link";
import { ReformerIllustration } from "@/components/ReformerIllustration";
import { SearchBox } from "@/components/SearchBox";

export default function NotFound() {
  return (
    <div className="mx-auto max-w-xl px-4 py-24 text-center">
      <ReformerIllustration className="mx-auto w-60 text-muted/60" />
      <h1 className="mt-8 font-serif text-4xl">Pagina niet gevonden</h1>
      <p className="mt-4 text-muted">Deze pagina bestaat niet (meer). Zoek een stad of studio:</p>
      <div className="mt-6 text-left"><SearchBox large /></div>
      <p className="mt-6"><Link href="/pilates" className="text-accent hover:underline">Of bekijk alle provincies →</Link></p>
    </div>
  );
}
