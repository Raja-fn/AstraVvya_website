import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import { notFound } from "next/navigation";

import { LifeReportPage } from "@/components/kundli/life-report";
import { Messages } from "@/components/messages";
import { LIFE_TOPICS } from "@/lib/kundli";
import { pageLocale } from "@/lib/page";

type Props = PageProps<"/[locale]/kundli/reading/[topic]">;

const topicOf = async (props: Props) => {
  const { topic } = await props.params;
  return LIFE_TOPICS.find((t) => t.name === topic)?.name;
};

export async function generateMetadata(props: Props): Promise<Metadata> {
  await pageLocale(props);
  const t = await getTranslations();
  const topic = await topicOf(props);
  return {
    title: topic && t("lifeTopicTitle", { topic }),
    robots: { index: false, follow: false },
  };
}

export default async function Page(props: Props) {
  await pageLocale(props);
  const topic = await topicOf(props);
  if (!topic) notFound();
  return (
    <Messages groups={["life", "kundliNoProfile", "kundliSample"]}>
      <LifeReportPage topic={topic} />
    </Messages>
  );
}
