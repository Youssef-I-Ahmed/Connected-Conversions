import type { ReactNode } from "react";
import { Fingers } from "@/components/Fingers";
import { Shell, siteMeta } from "@/components/Shell";
export const metadata = siteMeta("ar");
export default function Layout({ children }: { children: ReactNode }) { return <Shell lang="ar">{children}<Fingers lang="ar" /></Shell>; }
