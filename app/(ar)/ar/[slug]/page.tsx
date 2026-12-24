import { Site } from "@/components/Site";
import { copy, SLUGS, type Page } from "@/lib/site";
type Props = { params: Promise<{ slug: string }> };
export const dynamicParams = false;
export const generateStaticParams = () => SLUGS.map((slug) => ({ slug }));
export const generateMetadata = async ({ params }: Props) => ({ title: copy.ar.nav[(await params).slug as Page] });
export default async function SubPage({ params }: Props) { return <Site lang="ar" page={(await params).slug as Page} />; }
