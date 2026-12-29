import { scriptJson } from "@/lib/structured-data";

/** Facts about the page for search engines. Not shown. */
export function JsonLd({ data }: { data: object }) {
  return (
    <script
      type="application/ld+json"
      dangerouslySetInnerHTML={{ __html: scriptJson(data) }}
    />
  );
}
