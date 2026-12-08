import { HomeSections } from "@/components/sections/HomeSections";

export const dynamic = "force-dynamic";
export const revalidate = 0;

export default function Home() {
  return <HomeSections />;
}
