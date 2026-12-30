/* The rules of the contact form. The form, the drawing beside it (lib/connect) and app/api/contact all ask here, so they always agree. */
export const FIELDS = ["name", "phone", "email", "company", "interest", "message"] as const;
export type Field = (typeof FIELDS)[number];
export type Problem = "name" | "phone" | "email" | "emailFormat" | "message";

export const REQUIRED: readonly Field[] = ["name", "email", "message"];
export const MAX: Record<Field, number> = { name: 200, phone: 60, email: 200, company: 200, interest: 300, message: 5000 };

const ATOM = "[a-z0-9!#$%&'*+/=?^_`{|}~-]+";
const EMAIL = new RegExp(`^${ATOM}(\\.${ATOM})*@([a-z0-9-]+\\.)+[a-z][a-z0-9-]*[a-z0-9]$`, "i");

/** What is wrong with a field, or null. A field that may stay empty is only checked once something is in it. */
export function problem(field: Field, value: string): Problem | null {
  const v = value.trim();
  if (field === "name") return v.length < 2 ? "name" : null;
  if (field === "message") return v ? null : "message";
  if (field === "email") return !v ? "email" : EMAIL.test(v) ? null : "emailFormat";
  if (field === "phone" && v) {
    const digits = v.match(/\p{Nd}/gu)?.length ?? 0; // Arabic digits count too
    return /^\+?[\p{Nd}\s().\-/]+$/u.test(v) && digits >= 7 && digits <= 15 ? null : "phone";
  }
  return null;
}
