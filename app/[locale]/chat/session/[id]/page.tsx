import { ChatSession } from "@/components/chat/chat-session";
import { Messages } from "@/components/messages";
import { pageLocale, privateMeta } from "@/lib/page";

export const generateMetadata = privateMeta("navChat");

export default async function Page(props: PageProps<"/[locale]/chat/session/[id]">) {
  await pageLocale(props);
  const { id } = await props.params;
  return (
    <Messages groups={["chat", "startChatTitle", "premiumGet"]}>
      <ChatSession id={id} />
    </Messages>
  );
}
