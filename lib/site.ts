import { en } from "@/i18n/en";
import { ar } from "@/i18n/ar";

export type Lang = "en" | "ar";
export const SLUGS = ["about", "subsidiaries", "services", "why-us", "careers", "connect"] as const;
export type Page = "home" | (typeof SLUGS)[number];
export const PAGES: readonly Page[] = ["home", ...SLUGS];

export const copy = { en, ar };
export const href = (lang: Lang, page: Page) => (lang === "ar" ? "/ar" : "") + (page === "home" ? (lang === "ar" ? "" : "/") : `/${page}`);

export const CONTACT = {
  phone: "+971 3 733 3677",
  email: process.env.NEXT_PUBLIC_CONTACT_EMAIL || "connect@connected.group",
};

// Order and colours: site standard, sections 6 and 8. The Visit buttons and the footer lead to url; this site's own company has none.
export const COMPANIES = [
  { id: "flow", name: "Connected Flow", color: "#505a60", url: "https://www.connectedflow.co" },
  { id: "capital", name: "Connected Capital", color: "#173f35", url: "https://www.connected-capital.co" },
  { id: "ventures", name: "Connected Ventures", color: "#33201a", url: "https://www.connected-ventures.co" },
  { id: "conversions", name: "Connected Conversions", color: "#491017", url: "" },
  { id: "knowledge", name: "Connected Knowledge", color: "#034545", url: "https://www.connectedknowledge.co" },
  { id: "systems", name: "Connected Systems", color: "#151e89", url: "https://www.connected-systems.co" },
  { id: "identity", name: "Connected Identity", color: "#c08f22", url: "https://www.connected-identity.co" },
  { id: "potential", name: "Connected Potential", color: "#4c3c70", url: "https://www.connected-potential.co" },
] as const;
