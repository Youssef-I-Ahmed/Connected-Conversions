import type { ReactNode } from "react";
import { Shell, siteMeta } from "@/components/Shell";
export const metadata = siteMeta("en");
export default function Layout({ children }: { children: ReactNode }) { return <Shell lang="en">{children}</Shell>; }
