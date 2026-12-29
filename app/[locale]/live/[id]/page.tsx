import { LiveRoom } from "@/components/live/live-room";
import { Messages } from "@/components/messages";
import { pageLocale, privateMeta } from "@/lib/page";

export const generateMetadata = privateMeta("liveTitle");

export default async function Page(props: PageProps<"/[locale]/live/[id]">) {
  await pageLocale(props);
  const { id } = await props.params;
  return (
    <Messages groups={["live", "follow", "communityLike", "homeComingSoon"]}>
      <LiveRoom id={id} />
    </Messages>
  );
}
