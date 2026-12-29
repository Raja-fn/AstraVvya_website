import { notFound } from "next/navigation";

export const metadata = { robots: { index: false } };

/** Any address without a page of its own, in the visitor's language. */
export default function Page() {
  notFound();
}
