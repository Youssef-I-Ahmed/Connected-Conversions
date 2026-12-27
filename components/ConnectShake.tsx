"use client";
import type { Copy } from "@/i18n/en";
import { MAIL, PHONE, PIN } from "@/lib/art";
import { motion } from "@/lib/motion-config";
import { CONTACT, type Lang } from "@/lib/site";
import { Art } from "./Art";
import { ContactForm } from "./ContactForm";
import { useStage } from "./useStage";

const build = async (el: HTMLElement, signal: AbortSignal, plain: () => void) => {
  if (!motion.connectShake) return false;
  const { createShake } = await import("@/lib/connect/shake");
  return !signal.aborted && createShake(el, signal, plain);
};

/** Connect: the details over a drawing, and the form beside it. The drawing is the logo until the form is filled in: then it is a handshake.
    lib/connect draws it. Without 3D, or with reduced motion, it is the handshake as a still picture. */
export function ConnectShake({ t, lang }: { t: Copy["connect"]; lang: Lang }) {
  const root = useStage(build);
  return (
    <section className="connect" ref={root}>
      <div className="connect-art" data-dark>
        <canvas aria-hidden="true" />
        <img src="/assets/handshake.svg" alt="" loading="lazy" />
        <div className="connect-words">
          <h1 className="title">{t.title}</h1>
          <ul className="connect-info">
            <li><Art art={PHONE} /><a href={`tel:${CONTACT.phone.replace(/ /g, "")}`} dir="ltr">{CONTACT.phone}</a></li>
            <li><Art art={MAIL} /><a href={`mailto:${CONTACT.email}`} dir="ltr">{CONTACT.email}</a></li>
            <li><Art art={PIN} /><span>{t.address}</span></li>
          </ul>
        </div>
      </div>
      <div className="connect-main"><ContactForm t={t} lang={lang} /></div>
    </section>
  );
}
