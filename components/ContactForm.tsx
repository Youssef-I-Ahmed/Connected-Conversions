"use client";
import { useEffect, useRef, useState, type FormEvent } from "react";
import type { Copy } from "@/i18n/en";
import { FIELDS, MAX, REQUIRED, problem, type Field, type Problem } from "@/lib/contact";
import { CONTACT, type Lang } from "@/lib/site";

type Alert = "ok" | "invalid" | "busy" | "error";

export function ContactForm({ t, lang }: { t: Copy["connect"]; lang: Lang }) {
  const [sending, setSending] = useState(false);
  const [alert, setAlert] = useState<Alert | null>(null);
  const [wrong, setWrong] = useState<Partial<Record<Field, Problem | null>>>({});
  const busy = useRef(false); // two quick clicks come before the button is disabled

  useEffect(() => {
    if (alert !== "ok") return;
    const timer = setTimeout(() => setAlert(null), 8000);
    return () => clearTimeout(timer);
  }, [alert]);

  const check = (name: Field, value: string) => setWrong((was) => ({ ...was, [name]: problem(name, value) }));

  /** Marks the fields and takes the visitor to the first one. */
  function refuse(form: HTMLFormElement, found: Partial<Record<Field, Problem | null>>) {
    setWrong(found);
    setAlert("invalid");
    const first = FIELDS.find((name) => found[name]);
    if (first) (form.elements.namedItem(first) as HTMLElement).focus();
  }

  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (busy.current) return;
    const form = e.currentTarget;
    const data = Object.fromEntries(new FormData(form)) as Record<string, string>;
    const found = Object.fromEntries(FIELDS.map((name) => [name, problem(name, data[name])]));
    if (FIELDS.some((name) => found[name])) return refuse(form, found);
    busy.current = true;
    setWrong({});
    setAlert(null);
    setSending(true);
    try {
      const r = await fetch("/api/contact", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ ...data, lang }),
        signal: AbortSignal.timeout(20_000),
      });
      if (r.status === 422) refuse(form, (await r.json()).fields ?? {});
      else if (r.status === 429) setAlert("busy");
      else if (!r.ok) setAlert("error");
      else {
        form.reset(); // the hands shake: lib/connect listens for this
        setAlert("ok");
      }
    } catch {
      setAlert("error");
    }
    busy.current = false;
    setSending(false);
  }

  const field = (name: Field, type?: string, autoComplete?: string) => {
    const needed = REQUIRED.includes(name),
      bad = wrong[name];
    const props = {
      name,
      placeholder: needed ? `${t[name]}\u00a0*` : t[name],
      "aria-label": t[name],
      "aria-required": needed,
      "aria-invalid": !!bad,
      "aria-describedby": bad ? `wrong-${name}` : undefined,
      maxLength: MAX[name],
      // checked when the visitor leaves a field with something in it; once marked, with every letter
      onBlur: (e: { currentTarget: { value: string } }) => { if (e.currentTarget.value.trim()) check(name, e.currentTarget.value); },
      onChange: (e: { currentTarget: { value: string } }) => {
        if (bad) check(name, e.currentTarget.value);
        if (alert) setAlert(null);
      },
    };
    return (
      <div className={`field f-${name}`}>
        {type ? <input type={type} autoComplete={autoComplete} {...props} /> : <textarea {...props} />}
        {bad && <p className="field-wrong" id={`wrong-${name}`}>{t.wrong[bad]}</p>}
      </div>
    );
  };

  return (
    <form className="form" onSubmit={submit} noValidate>
      {field("name", "text", "name")}
      {field("phone", "tel", "tel")}
      {field("email", "email", "email")}
      {field("company", "text", "organization")}
      {field("interest")}
      {field("message")}
      <input className="trap" name="website" tabIndex={-1} autoComplete="off" aria-hidden="true" />
      <button className="send" type="submit" disabled={sending}>{sending ? t.sending : t.send}</button>
      <div className="toast-area" role={alert === "ok" ? "status" : "alert"}>
        {alert && (
          <div className={`toast toast-${alert}`}>
            <svg viewBox="0 0 24 24" aria-hidden="true"><path d={alert === "ok" ? "M5 12.5l4.5 4.5L19 7.5" : "M12 6v7.5M12 17.6v.1"} /></svg>
            <p>{t[alert]}{alert === "error" && <> <a href={`mailto:${CONTACT.email}`} dir="ltr">{CONTACT.email}</a></>}</p>
            <button type="button" aria-label={t.close} onClick={() => setAlert(null)}>×</button>
          </div>
        )}
      </div>
    </form>
  );
}
