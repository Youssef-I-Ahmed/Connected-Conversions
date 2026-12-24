import type { ReactNode } from "react";
import { Shell, siteMeta } from "@/components/Shell";
export const metadata = siteMeta("ar");
export default function Layout({ children }: { children: ReactNode }) { return <Shell lang="ar">{children}</Shell>; }
