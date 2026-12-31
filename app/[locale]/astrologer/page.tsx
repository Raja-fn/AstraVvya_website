import { Messages } from "@/components/messages";
import { Dashboard } from "@/components/pandit-area/dashboard";
import { pageLocale, privateMeta } from "@/lib/page";

export const generateMetadata = privateMeta("chatAstrologer");

export default async function Page(props: PageProps<"/[locale]/astrologer">) {
  await pageLocale(props);
  return (
    <Messages
      groups={["dash", "payout", "live", "chatAstrologer", "chatAccept", "chatDecline", "chatInProgress", "chatFreeForThem", "profileLogOut", "logout"]}
    >
      <Dashboard />
    </Messages>
  );
}
