import Studio from "../studio/Studio";
import { getSiteContent } from "../lib/site-content";

export const dynamic = "force-dynamic";

export default async function Home() {
  const { content } = await getSiteContent();
  return <Studio content={content} />;
}
