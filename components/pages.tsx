import Link from "next/link";
import type { ReactNode } from "react";
import { BAND, DIVIDER, MAIL, PHONE, PIN, TAB } from "@/lib/art";
import { COMPANIES, CONTACT, href, type Lang } from "@/lib/site";
import type { Copy } from "@/i18n/en";
import { Art } from "./Art";
import { ContactForm } from "./ContactForm";

type Props = { t: Copy; lang: Lang };

const Title = ({ children, as: H = "h1" }: { children: string; as?: "h1" | "h2" }) => <H className="title" data-type><span className="line">{children}</span></H>;

/** White card with the emblem's hand holding its top edge. */
const HandCard = ({ children, className = "" }: { children: ReactNode; className?: string }) => (
  <article className={`hand-card ${className}`}><Art art={TAB} className="tab" />{children}</article>
);

export function Home({ t, lang }: Props) {
  return (
    <>
      <section className="hero">
        <picture><source srcSet="/assets/hero.webp" type="image/webp" /><img src="/assets/hero.jpg" alt="" width={1376} height={768} fetchPriority="high" /></picture>
        <div className="hero-text">
          <h1 data-type>{t.hero.title.map((l) => <span className="line" key={l}>{l}</span>)}</h1>
          <p>{t.hero.sub.map((l) => <span className="line" key={l}>{l}</span>)}</p>
          <Link className="btn" href={href(lang, "connect")}>{t.hero.cta}</Link>
        </div>
      </section>
      <div className="home-top">
        <section className="home-about" data-appear>
          <Title as="h2">{t.about.title}</Title>
          <p className="body">{t.about.text}</p>
        </section>
      </div>
      <section className="home-vm">
        <Art art={DIVIDER} className="divider" />
        <div className="home-vm-in" data-dark>
          <article className="dark-card"><h3>{t.about.vision}</h3><p>{t.about.visionText}</p></article>
          <article className="dark-card"><h3>{t.about.mission}</h3><p>{t.about.missionText}</p></article>
        </div>
      </section>
    </>
  );
}

export function About({ t }: Props) {
  return (
    <section className="page about">
      <Title>{t.about.title}</Title>
      <p className="body">{t.about.text}</p>
      <div className="about-vm">
        <HandCard><h2>{t.about.vision}</h2><p>{t.about.visionText}</p></HandCard>
        <HandCard><h2>{t.about.mission}</h2><p>{t.about.missionText}</p></HandCard>
      </div>
    </section>
  );
}

// This page is empty in the Figma: built from the group's company logos and the white cards of Why us.
export function Subsidiaries({ t }: Props) {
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
  return (
    <section className="page services">
      <Title>{t.services.title}</Title>
      <div className="services-grid">
        {t.services.items.map((s, i) => (
          <HandCard key={s.title}>
            <h2>{i + 1}. {s.title}</h2>
            <p>{s.text}</p>
            <h3>{t.services.areas}</h3>
            <ul>{s.areas.map((a) => <li key={a}>{a}</li>)}</ul>
          </HandCard>
        ))}
      </div>
    </section>
  );
}

export function WhyUs({ t }: Props) {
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
  return (
    <section className="page careers">
      <Title>{t.careers.title}</Title>
      <p className="careers-lead">{t.careers.lead}</p>
      <p className="careers-text">{t.careers.text}</p>
      <p className="careers-close">{t.careers.close}</p>
    </section>
  );
}

export function Connect({ t, lang }: Props) {
  return (
    <section className="connect">
      <div className="connect-art" data-dark><img src="/assets/handshake.svg" alt="" loading="lazy" /></div>
      <div className="connect-main">
        <Title>{t.connect.title}</Title>
        <ContactForm t={t.connect} lang={lang} />
        <ul className="connect-info">
          <li><Art art={PHONE} /><a href={`tel:${CONTACT.phone.replace(/ /g, "")}`} dir="ltr">{CONTACT.phone}</a></li>
          <li><Art art={MAIL} /><a href={`mailto:${CONTACT.email}`} dir="ltr">{CONTACT.email}</a></li>
          <li><Art art={PIN} /><span>{t.connect.address}</span></li>
        </ul>
      </div>
    </section>
  );
}
