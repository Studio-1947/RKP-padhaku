// Everything an event team is likely to change lives in this file.

/** Seconds without a touch before "are you still there?" appears. */
export const IDLE_SECONDS = 75;
/** Seconds the visitor then has before the kiosk signs out and starts over. */
export const WARNING_SECONDS = 15;

type Text = { hi: string; en: string };
export type Book = { title: string; author: string; cover: string; kind: Text; story: Text; facts: { label: Text; value: Text }[]; writer: Text };

/** Starter list: confirm every detail with the Rajkamal team. Covers live in public/books. */
export const BOOKS: Book[] = [
  {
    title: "राग दरबारी", author: "श्रीलाल शुक्ल", cover: "/books/raag-darbari.webp",
    kind: { hi: "व्यंग्य उपन्यास", en: "Satirical novel" },
    story: { hi: "शहर का पढ़ा-लिखा रंगनाथ शिवपालगंज आता है और देखता है कि गाँव का हर तार वैद्यजी के हाथ में है। सत्ता और राजनीति पर तीखा, हँसाता हुआ व्यंग्य।", en: "Ranganath, fresh from university, arrives in Shivpalganj and finds that Vaidyaji pulls every string in the village. A sharp, very funny satire of power and politics." },
    facts: [
      { label: { hi: "पहली बार छपा", en: "First published" }, value: { hi: "1968", en: "1968" } },
      { label: { hi: "साहित्य अकादेमी", en: "Sahitya Akademi Award" }, value: { hi: "1969", en: "1969" } },
      { label: { hi: "जगह", en: "Setting" }, value: { hi: "शिवपालगंज, उत्तर प्रदेश", en: "Shivpalganj, Uttar Pradesh" } },
    ],
    writer: { hi: "1925–2011। ज्ञानपीठ पुरस्कार और पद्मभूषण से सम्मानित।", en: "1925–2011. Received the Jnanpith Award and the Padma Bhushan." },
  },
  {
    title: "मैला आँचल", author: "फणीश्वरनाथ रेणु", cover: "/books/maila-aanchal.webp",
    kind: { hi: "आंचलिक उपन्यास", en: "Regional novel" },
    story: { hi: "एक युवा डॉक्टर बिहार के पिछड़े गाँव मेरीगंज में काम करने आता है। गाँव की बोली, गीत, अंधविश्वास और संघर्ष मिलकर इस कहानी के असली नायक बन जाते हैं।", en: "A young doctor comes to work in Maryganj, a poor village in Bihar. Its speech, songs, superstitions and struggles become the real heroes of the story." },
    facts: [
      { label: { hi: "पहली बार छपा", en: "First published" }, value: { hi: "1954", en: "1954" } },
      { label: { hi: "ख़ास बात", en: "Worth knowing" }, value: { hi: "रेणु का पहला उपन्यास", en: "Renu's first novel" } },
      { label: { hi: "जगह", en: "Setting" }, value: { hi: "मेरीगंज, बिहार", en: "Maryganj, Bihar" } },
    ],
    writer: { hi: "1921–1977। पद्मश्री मिला, जिसे उन्होंने आपातकाल के विरोध में लौटा दिया।", en: "1921–1977. Awarded the Padma Shri, which he returned in protest against the Emergency." },
  },
  {
    title: "तमस", author: "भीष्म साहनी", cover: "/books/tamas.webp",
    kind: { hi: "विभाजन का उपन्यास", en: "Partition novel" },
    story: { hi: "नत्थू से धोखे से ऐसा काम कराया जाता है जिससे पूरे शहर में दंगे भड़क उठते हैं। विभाजन से ठीक पहले की हिंसा में फँसे आम लोगों की कहानी।", en: "Nathu is tricked into an act that sets a whole town rioting. A story of ordinary people caught in the violence just before Partition." },
    facts: [
      { label: { hi: "साहित्य अकादेमी", en: "Sahitya Akademi Award" }, value: { hi: "1975", en: "1975" } },
      { label: { hi: "परदे पर", en: "On screen" }, value: { hi: "गोविन्द निहलानी की ‘तमस’", en: "Govind Nihalani's Tamas" } },
      { label: { hi: "जगह", en: "Setting" }, value: { hi: "पंजाब, 1947", en: "Punjab, 1947" } },
    ],
    writer: { hi: "1915–2003। पद्मभूषण से सम्मानित। अभिनेता बलराज साहनी के छोटे भाई।", en: "1915–2003. Received the Padma Bhushan. Younger brother of the actor Balraj Sahni." },
  },
  {
    title: "ज़िन्दगीनामा", author: "कृष्णा सोबती", cover: "/books/zindaginama.webp",
    kind: { hi: "ग्राम-जीवन का उपन्यास", en: "Novel of village life" },
    story: { hi: "शाहजी की हवेली में हर शाम गाँव जुटता है: झगड़े, व्यापार, राजनीति और लाहौर की ख़बरें। बँटवारे से पहले के पंजाब का जीवंत चित्र, जिसका नायक पूरा गाँव है।", en: "Every evening the village gathers at Shahji's haveli to talk over quarrels, trade, politics and news from Lahore. A vivid portrait of undivided Punjab, with a whole village as its hero." },
    facts: [
      { label: { hi: "पहली बार छपा", en: "First published" }, value: { hi: "1979", en: "1979" } },
      { label: { hi: "साहित्य अकादेमी", en: "Sahitya Akademi Award" }, value: { hi: "1980", en: "1980" } },
      { label: { hi: "जगह", en: "Setting" }, value: { hi: "अविभाजित पंजाब", en: "Undivided Punjab" } },
    ],
    writer: { hi: "1925–2019। 2017 में ज्ञानपीठ पुरस्कार से सम्मानित।", en: "1925–2019. Received the Jnanpith Award for 2017." },
  },
  {
    title: "आधा गाँव", author: "राही मासूम रज़ा", cover: "/books/aadha-gaon.webp",
    kind: { hi: "विभाजन का उपन्यास", en: "Partition novel" },
    story: { hi: "गंगौली के मुस्लिम परिवारों के रिश्ते, झगड़े और मुहर्रम, और उन सब पर धीरे-धीरे पड़ती विभाजन की छाया। लेखक ने अपने ही गाँव की कहानी लिखी है।", en: "The ties, feuds and Muharram gatherings of Gangauli's Muslim families, as the shadow of Partition slowly falls over them. The author is writing about his own village." },
    facts: [
      { label: { hi: "पहली बार छपा", en: "First published" }, value: { hi: "1966", en: "1966" } },
      { label: { hi: "अंग्रेज़ी में", en: "In English" }, value: { hi: "A Village Divided", en: "A Village Divided" } },
      { label: { hi: "जगह", en: "Setting" }, value: { hi: "गंगौली, ग़ाज़ीपुर", en: "Gangauli, Ghazipur" } },
    ],
    writer: { hi: "1927–1992। टीवी धारावाहिक ‘महाभारत’ के संवाद भी इन्होंने लिखे।", en: "1927–1992. Also wrote the dialogue for the television series Mahabharat." },
  },
  {
    title: "काशी का अस्सी", author: "काशीनाथ सिंह", cover: "/books/kashi-ka-assi.webp",
    kind: { hi: "बनारस का उपन्यास", en: "Novel of Banaras" },
    story: { hi: "अस्सी मोहल्ले की बैठकी में देश की हर बात पर बहस होती है, मंडल से मंदिर तक। बदलते बनारस की कहानी, उसी की बेधड़क बोली और ठहाकों में।", en: "In the Assi neighbourhood everything is up for argument, from the Mandal Commission to the temple movement. The story of a changing Banaras, in its own fearless voice." },
    facts: [
      { label: { hi: "समय", en: "Period" }, value: { hi: "1990 का दशक", en: "The 1990s" } },
      { label: { hi: "परदे पर", en: "On screen" }, value: { hi: "‘मोहल्ला अस्सी’, 2018", en: "Mohalla Assi, 2018" } },
      { label: { hi: "जगह", en: "Setting" }, value: { hi: "अस्सी, वाराणसी", en: "Assi, Varanasi" } },
    ],
    writer: { hi: "जन्म 1937। ‘रेहन पर रग्घू’ के लिए 2011 में साहित्य अकादेमी पुरस्कार।", en: "Born 1937. Won the Sahitya Akademi Award in 2011 for Rehan Par Ragghu." },
  },
];
