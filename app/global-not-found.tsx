import { Shell } from "@/components/Shell";
import { Art } from "@/components/Art";
import { LOGO } from "@/lib/art";
import { copy } from "@/lib/site";
export const metadata = { title: "404 | Connected Conversions" };
export default function NotFound() {
  return (
    <Shell lang="en">
      <main className="nf">
        <Art art={LOGO} className="logo-art" />
        <h1>404</h1>
        <p>{copy.en.notFound.title}. <span lang="ar">{copy.ar.notFound.title}.</span></p>
        <p className="nf-links"><a className="btn" href="/">{copy.en.notFound.back}</a><a className="btn" href="/ar" lang="ar">{copy.ar.notFound.back}</a></p>
      </main>
    </Shell>
  );
}
