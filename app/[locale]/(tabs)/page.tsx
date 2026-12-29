import { setRequestLocale } from "next-intl/server";

import { BrandHeader } from "@/components/ui/night-sky";

export default async function HomePage({ params }: PageProps<"/[locale]">) {
  const { locale } = await params;
  setRequestLocale(locale as "en");
  return (
    <BrandHeader>
      <div className="page py-10">
        <h1 className="t-display">AstraVvya</h1>
      </div>
    </BrandHeader>
  );
}
