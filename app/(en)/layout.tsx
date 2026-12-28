import type { ReactNode } from "react";
import { Fingers } from "@/components/Fingers";
import { Shell, siteMeta } from "@/components/Shell";
export const metadata = siteMeta("en");
export default function Layout({ children }: { children: ReactNode }) { return <Shell lang="en">{children}<Fingers lang="en" /></Shell>; }
