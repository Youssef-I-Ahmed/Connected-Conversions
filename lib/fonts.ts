import { Alexandria, Inter } from "next/font/google";

// the shared standard: Inter for English, Alexandria for Arabic and for the brand name
const inter = Inter({ subsets: ["latin"], variable: "--f-inter", display: "swap" });
// one face per weight: a 100-900 range next to fixed weights is ignored by Chrome
const alexandria = Alexandria({ subsets: ["latin", "arabic"], weight: ["400", "500", "600", "700", "800"], variable: "--f-alexandria", display: "swap" });
export const fontVars = [inter, alexandria].map((f) => f.variable).join(" ");
