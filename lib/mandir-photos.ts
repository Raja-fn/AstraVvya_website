/**
 * Photos of the famous mandirs, for those without a photo link in the admin
 * website. From Wikimedia Commons, resized; the licences need the credit shown.
 * Kashi's is of Dashashwamedh Ghat, near the temple.
 */
export const MANDIR_PHOTOS: Record<
  string,
  { author: string; licence: string; url: string } | undefined
> = {
  "somnath": {
    author: "B. SurajPatro1997", licence: "CC BY-SA 4.0",
    url: "https://commons.wikimedia.org/wiki/File:Somanath_mandir_(cropped).jpg",
  },
  "mahakaleshwar": {
    author: "Ashverse", licence: "CC BY-SA 4.0",
    url: "https://commons.wikimedia.org/wiki/File:Mahakaleshwar_Temple,_Ujjain.jpg",
  },
  "omkareshwar": {
    author: "Deveshc92", licence: "CC BY 4.0",
    url: "https://commons.wikimedia.org/wiki/File:Omkareswar_Jyotirlinga.jpg",
  },
  "trimbakeshwar": {
    author: "Abhideo21", licence: "CC BY-SA 4.0",
    url: "https://commons.wikimedia.org/wiki/File:Trimbakeshwar_Temple-Nashik-Maharashtra-1.jpg",
  },
  "kedarnath": {
    author: "Shivam Kumar 766", licence: "CC BY-SA 4.0",
    url: "https://commons.wikimedia.org/wiki/File:Kedarnath_Temple_in_Rainy_season.jpg",
  },
  "baidyanath": {
    author: "Pinakpani", licence: "CC BY 4.0",
    url: "https://commons.wikimedia.org/wiki/File:Baidyanath_temple_and_temple_complex,_Deoghar_04.jpg",
  },
  "siddhivinayak": {
    author: "Darwininan", licence: "CC BY-SA 3.0",
    url: "https://commons.wikimedia.org/wiki/File:Shree_Siddhivinayak_Temple_Mumbai.jpg",
  },
  "dwarkadhish": {
    author: "Vishnupranay.k", licence: "CC BY-SA 4.0",
    url: "https://commons.wikimedia.org/wiki/File:Dwarakadheesh_Temple,_2014.jpg",
  },
  "kamakhya": {
    author: "Devkmaravi", licence: "CC BY-SA 4.0",
    url: "https://commons.wikimedia.org/wiki/File:Kamakhya_Temple_-_DEV_8829.jpg",
  },
  "vishnupad-gaya": {
    author: "Deeppsychological", licence: "CC BY-SA 4.0",
    url: "https://commons.wikimedia.org/wiki/File:Vishnupad_Temple,Updated.jpg",
  },
  "har-ki-pauri": {
    author: "Sanatansociety", licence: "CC BY-SA 2.5",
    url: "https://commons.wikimedia.org/wiki/File:Evening_view_of_Har-ki-Pauri,_Haridwar.jpg",
  },
  "triveni-sangam": {
    author: "Puffino", licence: "CC BY-SA 3.0",
    url: "https://commons.wikimedia.org/wiki/File:Triveni_Sangam.JPG",
  },
  "kashi-vishwanath": {
    author: "Saaremees", licence: "CC BY-SA 4.0",
    url: "https://commons.wikimedia.org/wiki/File:Dasaswamedh_ghat-varanasi_india-andres_larin.jpg",
  },
};

const path = (slug: string) => `/images/mandirs/${slug}.webp`;

/** Our photo of a mandir, or null when there is none. */
export const mandirPhoto = (slug: string | null | undefined): string | null =>
  slug && MANDIR_PHOTOS[slug] ? path(slug) : null;

/** Who took the picture at [imageUrl], if it's one of ours. */
export const photoCredit = (slug: string | null, imageUrl: string | null) =>
  slug && imageUrl === path(slug) ? MANDIR_PHOTOS[slug] : undefined;
