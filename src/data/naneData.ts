export type ParrotState = 'idle' | 'talk' | 'head_shake' | 'flap';

export type ResponseMood = 'Boşta' | 'Hoş Geldin' | 'Laf Soktu' | 'Hediye Coşkusu' | 'Sohbet' | 'Dokunma';

export interface GiftDefinition {
  id: string;
  name: string;
  accent: string;
  intensity: 'normal' | 'big';
  lines: ((sender: string) => string)[];
}

export interface ChatEntry {
  id: string;
  type: 'join' | 'gift' | 'message' | 'nane';
  user: string;
  text: string;
  giftName?: string;
  time: string;
  naneAction?: 'replied' | 'ignored';
}

export const TURKISH_VIEWERS: string[] = [
  'CayciHuseyin',
  'KralMert_34',
  'GeceKusu',
  'BorekSever',
  'ZeynepYildiz',
  'TostcuErol',
  'KahveDelisi',
  'UykusuzEfe',
  'SelinK',
  'PatiDostu',
  'AnkaraliKaptan',
  'DondurmaliKedi',
  'SariLale',
  'EmreCan_06',
  'MaviDeniz',
  'SimitSarayi',
  'PinarB',
  'KuzeyRuzgari',
  'CekirdekCitleyen',
  'YorgunBiker',
  'EfsaneBurak',
  'SekerPortakali',
];

export const GIFTS: GiftDefinition[] = [
  {
    id: 'gul',
    name: 'Gül',
    accent: '#fb7185',
    intensity: 'normal',
    lines: [
      (u) => `Ooo ${u}, bir gül mü? Romantik takılıyorsun ama bir dahakine çekirdek yolla!`,
      (u) => `Eyvallah ${u}, kesenin ağzını ufak ufak açmışsın! Gül de iyidir, başlangıç sayılır.`,
      (u) => `Vay vay ${u}! Gül geldi, tüylerim kabardı. Bunu bozdurup yem mi alsam acaba?`,
    ],
  },
  {
    id: 'aslan',
    name: 'Aslan',
    accent: '#f59e0b',
    intensity: 'big',
    lines: [
      (u) => `DURUN! Yayın dursun! ${u} aslan yolladı! İşte buna kalite derim, kral adamsın vesselam!`,
      (u) => `Hoppalaaa ${u}! Kesenin ağzını değil, kasayı açmışsın resmen! Bu yayın artık senindir!`,
      (u) => `Aslan mı geldi?! ${u}, seninle papaz olmayalım bundan sonra, tüm laflarımı geri aldım!`,
    ],
  },
  {
    id: 'kahve',
    name: 'Kahve',
    accent: '#d97706',
    intensity: 'normal',
    lines: [
      (u) => `Heh işte budur ${u}! Kahve geldiğine göre çenem iki kat hızlı çalışır artık.`,
      (u) => `Süpersin ${u}, tam da uyuklayacaktım! Şöyle orta şekerli olsaydı dadından yenmezdi.`,
      (u) => `Eyvallah ${u}, kahveyi yolladın ama fal bakmam, sonra bana kızma!`,
    ],
  },
  {
    id: 'tac',
    name: 'Taç',
    accent: '#facc15',
    intensity: 'big',
    lines: [
      (u) => `Sonunda hak ettiğim taç geldi! ${u}, ağzının tadını ve kimin patron olduğunu biliyorsun!`,
      (u) => `Taç mı o?! ${u}, gözlerim doldu! Ama zaten ben bu tünekte doğuştan kraldım.`,
      (u) => `Alkışlayın şu ${u} kardeşimi! Bana taç taktı, diğerleri de boş boş izlesin şimdi!`,
    ],
  },
  {
    id: 'cekirdek',
    name: 'Çekirdek',
    accent: '#84cc16',
    intensity: 'normal',
    lines: [
      (u) => `ÇIT ÇIT ÇIT! İşte gerçek dost dediğin böyle olur ${u}! Papağanın kalbine giden yolu biliyorsun!`,
      (u) => `Nihayet beni anlayan biri çıktı! ${u}, bir paket çekirdekle günümü kurtardın.`,
      (u) => `Süper hareket ${u}! Şimdi çitleyip sohbeti daha da keyifli gömeceğim!`,
    ],
  },
  {
    id: 'roket',
    name: 'Roket',
    accent: '#38bdf8',
    intensity: 'big',
    lines: [
      (u) => `UÇUYORUUUZ! ${u} roketi ateşledi, ben daha kanat çırpmadan uzaya çıktık!`,
      (u) => `Büyük oynuyorsun ${u}! Kesenin ağzı sonuna kadar açık, bu hızla yayını yakarsın!`,
      (u) => `Vay be ${u}! Roket geldiğine göre bugün bana laf yetiştirmek iyice zorlaştı!`,
    ],
  },
];

export const WELCOME_LINES: ((user: string) => string)[] = [
  (u) => `Ooo ${u}, sen de mi geldin? Hadi otur, fazla ses yapma.`,
  (u) => `Hoş geldin ${u}! Geç şöyle ön sıraya, kaçırdığın çok bir şey yok zaten.`,
  (u) => `Bak kim gelmiş... ${u}! Yine boş vaktin çok herhalde, ayıp ettin.`,
  (u) => `Selamlar ${u}, umarım boş yapmaya değil, muhabbete gelmişsindir.`,
  (u) => `Vay ${u} giriş yaptı! Sohbetin kalitesi şimdi belli olacak.`,
  (u) => `Hoş geldin ${u}, biletini kestin mi? Şaka şaka, bir çekirdeğe anlaşırız.`,
  (u) => `${u} geldi, şenlendi buralar! Hadi bakalım, klavye sende.`,
];

interface TriggerRule {
  keywords: string[];
  mood: ResponseMood;
  state: ParrotState;
  alwaysReply?: boolean;
  replies: ((user: string, message: string) => string)[];
}

export const TRIGGER_RULES: TriggerRule[] = [
  {
    keywords: ['selam', 'merhaba', 'slm', 'mrb', 'sa', 's.a', 'selamlar', 'günaydın', 'iyi akşamlar'],
    mood: 'Sohbet',
    state: 'talk',
    alwaysReply: true,
    replies: [
      (u) => `Aleyküm selam ${u}! Yine enerjin yerinde, hayırdır?`,
      (u) => `Selam ${u}, boşuna el sallama, tünekteyim ve her şeyi görüyorum.`,
      (u) => `Merhaba ${u}! Kısa kes, ne soracaksan sor da çekirdeğime döneyim.`,
    ],
  },
  {
    keywords: ['naber', 'nasılsın', 'nasilsin', 'ne var ne yok', 'iyi misin'],
    mood: 'Laf Soktu',
    state: 'head_shake',
    alwaysReply: true,
    replies: [
      (u) => `İyidir ${u}, tünekte oturup sizin boş muhabbeti süzüyorum. Sende ne var?`,
      (u) => `Bomba gibiyim ${u}, hediye gelse daha da iyi olacağım ama neyse!`,
      (u) => `Aynı tas aynı hamam ${u}. Kanatlar sağlam, laflar hazır.`,
    ],
  },
  {
    keywords: ['bot', 'yapay', 'robot', 'sahte', 'kayıt', 'gerçek'],
    mood: 'Laf Soktu',
    state: 'head_shake',
    alwaysReply: true,
    replies: [
      (u) => `Bot mu?! Ayıp ettin ${u}! Gel de gagamı bir yokla bakalım bot muymuşum.`,
      (u) => `Tabii tabii ${u}, bütün gün senin gibi yazanlara laf yetiştiren çok zeki bir botum. Boş yapma!`,
      (u) => `Bana bot diyen ilk sen değilsin ${u}, ama en hızlı pişman olan sen olabilirsin.`,
    ],
  },
  {
    keywords: ['nane', 'papağan', 'papagan', 'kuş', 'kus'],
    mood: 'Laf Soktu',
    state: 'head_shake',
    alwaysReply: true,
    replies: [
      (u) => `Buyur ${u}, ismimi boşuna anma. Önemli bir şey yoksa tüyümü düzeltmeye döneyim.`,
      (u) => `Efendim ${u}? Papağan dedin ama benden zeki kaç kişi var bu sohbette, bir düşün!`,
      (u) => `Ha bire Nane, Nane... Buyur ${u}, çekirdeğin yoksa lafım kısa.`,
    ],
  },
  {
    keywords: ['kaç', 'kac', 'fiyat', 'para', 'ücret', 'ucret', 'tl', 'lira', 'pahalı'],
    mood: 'Laf Soktu',
    state: 'head_shake',
    alwaysReply: false,
    replies: [
      (u) => `${u}, kesenin ağzı bu kadar mı sıkı? Benim kaliteme paha biçilmez!`,
      (u) => `Kaç mı? ${u}, bir avuç çekirdeğe gülümserim ama roket atarsan dans bile ederim.`,
      (u) => `Hemen hesaba kitaba girme ${u}, bir gül yolla da keyfimizi görelim.`,
    ],
  },
  {
    keywords: ['şarkı', 'sarki', 'türkü', 'turku', 'söyle', 'soyle', 'rap'],
    mood: 'Laf Soktu',
    state: 'head_shake',
    replies: [
      (u) => `Şarkı mı ${u}? Sesim güzel ama bedavaya konser yok, önce bir kahve ısmarla!`,
      (u) => `Bülbül değilim ben ${u}, tatlı sert yorum yaparım, o da yeter zaten.`,
    ],
  },
  {
    keywords: ['hediye', 'gül', 'aslan', 'roket', 'kahve', 'çekirdek', 'cekirdek', 'taç'],
    mood: 'Sohbet',
    state: 'talk',
    replies: [
      (u) => `Lafta kalmasın ${u}! Hediye yazacağına sağdaki butona bas da görelim.`,
      (u) => `${u}, hediye lafı geçince kulaklarım dikiliyor. Hadi bakalım, görelim marifetini!`,
    ],
  },
  {
    keywords: ['kral', 'baba', 'abi', 'abla', 'hocam', 'reisim', 'reis'],
    mood: 'Sohbet',
    state: 'talk',
    replies: [
      (u) => `Yağlama başlama şimdi ${u}, ama hitabın hoşuma gitmedi değil!`,
      (u) => `Eyvallah ${u}, övgünü kabul ettim ama yine de kaytarırsan lafı yersin.`,
    ],
  },
  {
    keywords: ['sus', 'yeter', 'kapat', 'boş', 'bos', 'sıkıcı', 'sikici'],
    mood: 'Laf Soktu',
    state: 'head_shake',
    replies: [
      (u) => `Bak hele ${u}'ye! Yayına gelip bana sus diyor. Çayını al, sakinleş!`,
      (u) => `Ayıp ettin ${u}, ben burada sanat icra ediyorum, sen sıkıcı diyorsun.`,
    ],
  },
];

export const RANDOM_ROASTS: ((user: string) => string)[] = [
  (u) => `${u}, o yazdığını bir daha oku, bence sen de güleceksin.`,
  (u) => `Boş yapma ${u}, daha yaratıcı bir şeylerle gel karşıma!`,
  (u) => `Vay be ${u}, bunu yazmak için çok düşündün mü gerçekten?`,
  (u) => `Doğru mu duydum ${u}? Tamam, bu seferlik görmezden geliyorum... şaka şaka, not aldım!`,
  (u) => `Bazen susmak da bir sanattır ${u}, bir dene derim.`,
  (u) => `İlginç bir bakış açısı ${u}, ama benim tünekten pek öyle görünmüyor.`,
  (u) => `${u}, klavyenin tuşlarına yazık etme, güzel bir laf at da keyiflenelim.`,
  (u) => `He ${u}, he... Kesin öyledir! Şuradan bana bir çekirdek uzatın.`,
  (u) => `Ayıp ettin ${u}, azıcık daha iddialı bir mesaj beklerdim senden.`,
  (u) => `Sözlerine dikkat et ${u}, bugün gagam biraz sivri.`,
];

export const POKE_LINES: string[] = [
  'Elini çek! Tüylerim yeni tarandı, bozma şimdi.',
  'Hoop! Ekrana tıklama, çekirdek gönder de anlaşalım.',
  'Yavaş ol şampiyon, ben stres topu değilim!',
  'Gıdıklanmıyorum, boşuna uğraşma!',
];

export const IGNORE_TOASTS: string[] = [
  'Nane umursamadı...',
  'Nane göz ucuyla bile bakmadı...',
  'Nane tüylerini düzeltmekle meşgul...',
  'Nane bunu duymamış gibi yaptı...',
];

export const QUICK_CHAT_SAMPLES: string[] = [
  'Selam Nane, naber?',
  'Sen bot musun?',
  'Bu yayın kaç para?',
  'Bugün hava baya güzel',
  'Şarkı söylesene',
  'Çay demledim gel',
];

export function pickRandom<T>(items: T[], avoid?: T): T {
  if (items.length <= 1) return items[0];
  let chosen = items[Math.floor(Math.random() * items.length)];
  if (avoid !== undefined && chosen === avoid) {
    const idx = (items.indexOf(chosen) + 1 + Math.floor(Math.random() * (items.length - 1))) % items.length;
    chosen = items[idx];
  }
  return chosen;
}

export function normalizeTurkish(text: string): string {
  return text
    .toLocaleLowerCase('tr-TR')
    .replace(/[^\p{L}\p{N}\s.]/gu, ' ')
    .trim();
}

export function evaluateChatMessage(
  user: string,
  message: string
): { reply: boolean; text?: string; mood?: ResponseMood; state?: ParrotState; reason?: 'trigger' | 'random' } {
  const normalized = normalizeTurkish(message);
  const words = new Set(normalized.split(/\s+/).filter(Boolean));

  // Match trigger rules
  const matchedRule = TRIGGER_RULES.find((rule) =>
    rule.keywords.some((kw) => {
      if (kw.length <= 2) return words.has(kw);
      return normalized.includes(kw);
    })
  );

  if (matchedRule) {
    const shouldReply = matchedRule.alwaysReply ? true : Math.random() < 0.85;
    if (shouldReply) {
      const fn = pickRandom(matchedRule.replies);
      return {
        reply: true,
        text: fn(user, message),
        mood: matchedRule.mood,
        state: matchedRule.state,
        reason: 'trigger',
      };
    }
  }

  // Otherwise ~40% random reply rate
  if (Math.random() < 0.4) {
    const fn = pickRandom(RANDOM_ROASTS);
    return {
      reply: true,
      text: fn(user),
      mood: 'Laf Soktu',
      state: Math.random() < 0.65 ? 'head_shake' : 'talk',
      reason: 'random',
    };
  }

  return { reply: false };
}

export function formatTimeTR(): string {
  const now = new Date();
  return now.toLocaleTimeString('tr-TR', { hour: '2-digit', minute: '2-digit' });
}
