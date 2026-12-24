import { Alexandria, Inter, Poppins } from "next/font/google";

const inter = Inter({ subsets: ["latin"], variable: "--f-inter", display: "swap" });
// one face per weight: a 100-900 range next to fixed weights is ignored by Chrome
const alexandria = Alexandria({ subsets: ["latin", "arabic"], weight: ["400", "500", "600", "700", "800"], variable: "--f-alexandria", display: "swap" });
const poppins = Poppins({ subsets: ["latin"], weight: "500", variable: "--f-poppins", display: "swap", preload: false });
export const fontVars = [inter, alexandria, poppins].map((f) => f.variable).join(" ");
