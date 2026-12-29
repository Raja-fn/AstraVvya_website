import { getTranslations } from "next-intl/server";
import { notFound } from "next/navigation";

import { Messages } from "@/components/messages";
import { PanditProfile } from "@/components/pandits/pandit-profile";
import { fetchAstrologers, fetchServices } from "@/lib/astrologers";
import { fetchFollowerCount } from "@/lib/community";
import { pageLocale, publicMeta } from "@/lib/page";
import { supabasePublic } from "@/lib/supabase/server";

type Props = PageProps<"/[locale]/pandit/[id]">;

export const generateStaticParams = () => [];

// The whole list is one cached read, shared by every profile.
const find = async (id: string) =>
  (await fetchAstrologers(supabasePublic())).find((a) => a.id === id);

export async function generateMetadata(props: Props) {
  const locale = await pageLocale(props);
  const { id } = await props.params;
  const t = await getTranslations();
  const p = await find(id);
  if (!p) return { title: t("panditNotFound"), robots: { index: false } };
  return publicMeta(locale, `/pandit/${id}`, {
    title: p.name,
    description:
      p.bio.trim() ||
      [p.skills.map((name) => t("specialty", { name })).join(", "), t("webDescription")]
        .filter(Boolean)
        .join(". "),
    image: p.photoUrl,
  });
}

export default async function Page(props: Props) {
  await pageLocale(props);
  const { id } = await props.params;
  const pandit = await find(id);
  if (!pandit) notFound();
  const db = supabasePublic();
  const [services, followers] = await Promise.all([
    fetchServices(db, id),
    fetchFollowerCount(db, id).catch(() => undefined),
  ]);
  return (
    <Messages groups={["pandit", "service", "astro", "home", "specialty", "follow", "start", "checkout", "pay", "chatPassPending", "poojaMinutes"]}>
      <PanditProfile initial={pandit} services={services} followers={followers} />
    </Messages>
  );
}
