import { env, PLAY_STORE_URL } from "./env";
import { maxQuantity, productDetails, productTitle, type StoreProduct } from "./store";

/** What search engines read about the company. */
export const organization = () => ({
  "@context": "https://schema.org",
  "@type": "Organization",
  name: "AstraVvya",
  url: env.siteUrl,
  logo: `${env.siteUrl}/icon.png`,
  sameAs: [PLAY_STORE_URL],
});

/** A store item, with the price and stock that the page shows. */
export const productData = (p: StoreProduct, lang: string) => ({
  "@context": "https://schema.org",
  "@type": "Product",
  name: productTitle(p, lang),
  sku: p.id,
  ...(p.imageUrls.length && { image: p.imageUrls }),
  ...(productDetails(p, lang).trim() && { description: productDetails(p, lang).trim() }),
  offers: {
    "@type": "Offer",
    url: `${env.siteUrl}/${lang}/store/product/${p.id}`,
    priceCurrency: "INR",
    price: (p.pricePaise / 100).toFixed(2),
    availability: `https://schema.org/${maxQuantity(p) > 0 ? "InStock" : "OutOfStock"}`,
  },
});

/** Safe inside a <script>, whatever an admin typed into a name. */
export const scriptJson = (data: object) =>
  JSON.stringify(data).replace(/</g, "\\u003c");
