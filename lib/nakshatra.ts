/** Nakshatra names as the server sends them (in English), translated. */
const HI: Record<string, string> = {
  "Ashwini": "अश्विनी", "Bharani": "भरणी", "Krittika": "कृत्तिका",
  "Rohini": "रोहिणी", "Mrigashira": "मृगशिरा", "Ardra": "आर्द्रा",
  "Punarvasu": "पुनर्वसु", "Pushya": "पुष्य", "Ashlesha": "आश्लेषा",
  "Magha": "मघा", "Purva Phalguni": "पूर्वा फाल्गुनी",
  "Uttara Phalguni": "उत्तरा फाल्गुनी", "Hasta": "हस्त", "Chitra": "चित्रा",
  "Swati": "स्वाती", "Vishakha": "विशाखा", "Anuradha": "अनुराधा",
  "Jyeshtha": "ज्येष्ठा", "Mula": "मूल", "Purva Ashadha": "पूर्वाषाढ़ा",
  "Uttara Ashadha": "उत्तराषाढ़ा", "Shravana": "श्रवण", "Dhanishta": "धनिष्ठा",
  "Shatabhisha": "शतभिषा", "Purva Bhadrapada": "पूर्वा भाद्रपद",
  "Uttara Bhadrapada": "उत्तरा भाद्रपद", "Revati": "रेवती",
};

// Marathi uses the same Devanagari names as Hindi, with Marathi spelling
// where it differs.
const MR: Record<string, string> = {
  "Swati": "स्वाती",
  "Purva Ashadha": "पूर्वाषाढा",
  "Uttara Ashadha": "उत्तराषाढा",
  "Mula": "मूळ",
};

const GU: Record<string, string> = {
  "Ashwini": "અશ્વિની", "Bharani": "ભરણી", "Krittika": "કૃત્તિકા",
  "Rohini": "રોહિણી", "Mrigashira": "મૃગશીર્ષ", "Ardra": "આર્દ્રા",
  "Punarvasu": "પુનર્વસુ", "Pushya": "પુષ્ય", "Ashlesha": "આશ્લેષા",
  "Magha": "મઘા", "Purva Phalguni": "પૂર્વા ફાલ્ગુની",
  "Uttara Phalguni": "ઉત્તરા ફાલ્ગુની", "Hasta": "હસ્ત", "Chitra": "ચિત્રા",
  "Swati": "સ્વાતિ", "Vishakha": "વિશાખા", "Anuradha": "અનુરાધા",
  "Jyeshtha": "જ્યેષ્ઠા", "Mula": "મૂળ", "Purva Ashadha": "પૂર્વાષાઢા",
  "Uttara Ashadha": "ઉત્તરાષાઢા", "Shravana": "શ્રવણ", "Dhanishta": "ધનિષ્ઠા",
  "Shatabhisha": "શતભિષા", "Purva Bhadrapada": "પૂર્વા ભાદ્રપદ",
  "Uttara Bhadrapada": "ઉત્તરા ભાદ્રપદ", "Revati": "રેવતી",
};

export const nakshatraName = (english: string, lang: string): string =>
  (lang === "hi"
    ? HI[english]
    : lang === "mr"
      ? (MR[english] ?? HI[english])
      : lang === "gu"
        ? GU[english]
        : null) ?? english;
