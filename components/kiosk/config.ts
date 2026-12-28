// Everything an event team is likely to change lives in this file.

/** Seconds without a touch before "are you still there?" appears. */
export const IDLE_SECONDS = 75;
/** Seconds the visitor then has before the kiosk signs out and starts over. */
export const WARNING_SECONDS = 15;

export type Book = { title: string; author: string; hi: string; en: string; color: string; ink: string };

/** Starter list: confirm titles and descriptions with the Rajkamal team. */
export const BOOKS: Book[] = [
  { title: "राग दरबारी", author: "श्रीलाल शुक्ल", color: "#d61f27", ink: "#fdfdfc", hi: "शिवपालगंज गाँव के बहाने सत्ता और राजनीति पर तीखा, हँसाता हुआ व्यंग्य।", en: "A sharp, very funny satire of power and politics in the village of Shivpalganj." },
  { title: "मैला आँचल", author: "फणीश्वरनाथ रेणु", color: "#11458c", ink: "#fdfdfc", hi: "बिहार के एक गाँव की बोली, गीत और संघर्ष से बना आंचलिक उपन्यास।", en: "A regional classic built from the speech, songs and struggles of a village in Bihar." },
  { title: "तमस", author: "भीष्म साहनी", color: "#ffffff", ink: "#292961", hi: "विभाजन से ठीक पहले के दंगों और उनमें फँसे आम लोगों की कहानी।", en: "Ordinary people caught in the riots just before Partition." },
  { title: "ज़िन्दगीनामा", author: "कृष्णा सोबती", color: "#292961", ink: "#fdfdfc", hi: "बँटवारे से पहले के पंजाब के एक गाँव का जीवंत जीवन-चित्र।", en: "A vivid portrait of village life in Punjab before it was divided." },
  { title: "आधा गाँव", author: "राही मासूम रज़ा", color: "#8f1720", ink: "#fdfdfc", hi: "गंगौली गाँव और उस पर पड़ती विभाजन की छाया की कहानी।", en: "The village of Gangauli, and the shadow Partition casts over it." },
  { title: "काशी का अस्सी", author: "काशीनाथ सिंह", color: "#2f589f", ink: "#fdfdfc", hi: "बनारस के अस्सी मोहल्ले की बैठकी, बहस और ठहाके।", en: "The gossip, arguments and laughter of Banaras's Assi neighbourhood." },
];
