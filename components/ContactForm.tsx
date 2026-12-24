"use client";
import { useState, type FormEvent } from "react";
import type { Copy } from "@/i18n/en";
import { CONTACT, type Lang } from "@/lib/site";

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function ContactForm({ t, lang }: { t: Copy["connect"]; lang: Lang }) {
  const [state, setState] = useState<"idle" | "sending" | "ok" | "invalid" | "error">("idle");

  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = e.currentTarget;
    const data = Object.fromEntries(new FormData(form)) as Record<string, string>;
    if (!data.name.trim() || !EMAIL.test(data.email.trim())) return setState("invalid");
    setState("sending");
    try {
      const r = await fetch("/api/contact", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ ...data, lang }) });
      if (r.status === 422) return setState("invalid");
      if (!r.ok) throw new Error(String(r.status));
      form.reset();
      setState("ok");
    } catch {
      setState("error");
    }
  }

  const input = (name: "name" | "phone" | "email" | "company", type: string, autoComplete: string, required = false) => (
    <input className={`f-${name}`} name={name} type={type} autoComplete={autoComplete} placeholder={t[name]} aria-label={t[name]} maxLength={name === "phone" ? 60 : 200} required={required} />
  );

  return (
    <form className="form" onSubmit={submit} noValidate>
      {input("name", "text", "name", true)}
      {input("phone", "tel", "tel")}
      {input("email", "email", "email", true)}
      {input("company", "text", "organization")}
      <textarea name="interest" placeholder={t.interest} aria-label={t.interest} maxLength={300} />
      <textarea name="message" placeholder={t.message} aria-label={t.message} maxLength={5000} />
      <input className="trap" name="website" tabIndex={-1} autoComplete="off" aria-hidden="true" />
      <button className="send" type="submit" disabled={state === "sending"}>{state === "sending" ? t.sending : t.send}</button>
      <div className="toast-area" role="status">
        {(state === "ok" || state === "invalid" || state === "error") && (
          <div className={`toast toast-${state}`} onClick={() => setState("idle")}>
            {t[state]}{state === "error" && <> <a href={`mailto:${CONTACT.email}`} dir="ltr">{CONTACT.email}</a></>}
          </div>
        )}
      </div>
    </form>
  );
}
