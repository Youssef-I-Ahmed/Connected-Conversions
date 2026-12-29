import Link from "next/link";
import type { ReactNode } from "react";
import { BAND, TAB } from "@/lib/art";
import { COMPANIES, href, type Lang } from "@/lib/site";
import type { Copy } from "@/i18n/en";
import { AboutCity } from "./AboutCity";
import { Art } from "./Art";
import { CareersPlace } from "./CareersPlace";
import { ConnectShake } from "./ConnectShake";
import { Hero } from "./Hero";
import { Journey } from "./Journey";
import { SubsidiariesFilm } from "./SubsidiariesFilm";
import { SubsidiariesRing } from "./SubsidiariesRing";
import { WhyRide } from "./WhyRide";
import { motion } from "@/lib/motion-config";

type Props = { t: Copy; lang: Lang };

const Title = ({ children, as: H = "h1" }: { children: string; as?: "h1" | "h2" }) => <H className="title">{children}</H>;

/** White card with the emblem's hand holding its top edge. */
const HandCard = ({ children, appear }: { children: ReactNode; appear?: boolean }) => (
  <article className="hand-card" data-appear={appear ? "" : undefined}><Art art={TAB} className="tab" />{children}</article>
);

/** The six services, on their own page and on Home. appear: a hand brings each card in. */
function ServiceCards({ t, appear }: { t: Copy["services"]; appear?: boolean }) {
  const [Name, Areas] = appear ? (["h3", "h4"] as const) : (["h2", "h3"] as const);
  return (
    <div className="services-grid">
      {t.items.map((s, i) => (
        <HandCard key={s.title} appear={appear}>
          <Name className="service-name">{i + 1}. {s.title}</Name>
          <p>{s.text}</p>
          <Areas className="service-areas">{t.areas}</Areas>
          <ul>{s.areas.map((a) => <li key={a}>{a}</li>)}</ul>
        </HandCard>
      ))}
    </div>
  );
}

export function Home({ t, lang }: Props) {
  return (
    <>
      <Hero t={t.hero} lang={lang} />
      {motion.servicesJourney ? <Journey t={t.services} /> : (
        <section className="services home-services">
          <Title as="h2">{t.services.title}</Title>
          <ServiceCards t={t.services} appear />
        </section>
      )}
    </>
  );
}

export function About({ t }: Props) {
  if (motion.aboutCity) return <AboutCity t={t.about} />;
  return (
    <section className="page about">
      <Title>{t.about.title}</Title>
      <p className="body">{t.about.text.join(" ")}</p>
      <div className="about-vm">
        <HandCard><h2>{t.about.vision}</h2><p>{t.about.visionText}</p></HandCard>
        <HandCard><h2>{t.about.mission}</h2><p>{t.about.missionText}</p></HandCard>
      </div>
    </section>
  );
}

// This page is empty in the Figma: built from the group's company logos and the white cards of Why us.
export function Subsidiaries({ t, lang }: Props) {
  if (motion.subsidiariesFilm) return <SubsidiariesFilm t={t.subsidiaries} lang={lang} />;
  if (motion.subsidiariesRing) return <SubsidiariesRing t={t.subsidiaries} />;
  return (
    <section className="page subs">
      <Title>{t.subsidiaries.title}</Title>
      <ul>
        {COMPANIES.map((c) => {
          const logo = <img src={`/assets/companies/${c.id}.svg`} alt={c.name} loading="lazy" />;
          return <li key={c.id}>{c.url ? <a className="white-card" href={c.url} target="_blank" rel="noopener noreferrer">{logo}<span>{t.subsidiaries.visit}</span></a> : <div className="white-card">{logo}</div>}</li>;
        })}
      </ul>
    </section>
  );
}

export function Services({ t }: Props) {
  if (motion.servicesJourney) return <Journey t={t.services} page />;
  return (
    <section className="page services">
      <Title>{t.services.title}</Title>
      <ServiceCards t={t.services} />
    </section>
  );
}

export function WhyUs({ t }: Props) {
  if (motion.whyRide) return <WhyRide t={t.why} />;
  return (
    <section className="page why">
      <Title>{t.why.title}</Title>
      <div className="why-frame">
        <Art art={BAND} className="band" />
        <div className="why-grid">
          {t.why.items.map((w) => <article className="white-card" key={w.title}><h2>{w.title}</h2><p>{w.text}</p></article>)}
        </div>
      </div>
      <p className="why-line">{t.why.line}</p>
    </section>
  );
}

export function Careers({ t }: Props) {
  if (motion.careersPlace) return <CareersPlace t={t.careers} />;
  return (
    <section className="page careers">
      <Title>{t.careers.title}</Title>
      <p className="careers-lead">{t.careers.lead}</p>
      <p className="careers-text">{t.careers.text.join(" ")}</p>
      <p className="careers-close">{t.careers.close}</p>
    </section>
  );
}

export const Connect = ({ t, lang }: Props) => <ConnectShake t={t.connect} lang={lang} />;
