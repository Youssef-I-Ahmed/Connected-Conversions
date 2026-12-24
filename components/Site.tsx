import { copy, type Lang, type Page } from "@/lib/site";
import { Effects } from "./Effects";
import { Footer } from "./Footer";
import { Header } from "./Header";
import { About, Careers, Connect, Home, Services, Subsidiaries, WhyUs } from "./pages";

const VIEWS = { home: Home, about: About, subsidiaries: Subsidiaries, services: Services, "why-us": WhyUs, careers: Careers, connect: Connect };

export function Site({ lang, page }: { lang: Lang; page: Page }) {
  const View = VIEWS[page];
  return (
    <div className={`site page-${page}`}>
      <Header lang={lang} page={page} />
      <main><View t={copy[lang]} lang={lang} /></main>
      <Footer lang={lang} />
      <Effects key={`${lang}/${page}`} />
    </div>
  );
}
