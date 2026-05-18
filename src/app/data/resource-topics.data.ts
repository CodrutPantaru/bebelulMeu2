export interface ResourceTopic {
  slug: string;
  title: string;
  description: string;
  shortAnswer: string;
  keywords: string[];
  focusTerms: string[];
  matchScope?: 'metadata' | 'full';
}

export const RESOURCE_TOPICS: ResourceTopic[] = [
  {
    slug: 'respiratie-si-febra',
    title: 'Respiratie si febra la bebelusi',
    description:
      'Ghiduri clare despre febra, respiratie dificila, wheezing, bronsiolita si semne de alarma care cer evaluare rapida.',
    shortAnswer:
      'Cand un bebelus respira greu sau are febra, cele mai utile repere sunt starea generala, alimentatia, hidratarea si semnele de efort respirator.',
    keywords: [
      'febra',
      'respiratie',
      'tuse',
      'nas infundat',
      'bronsiolita',
      'wheezing',
      'stridor',
      'urgenta',
    ],
    focusTerms: ['febra bebelus', 'respiratie dificila bebe', 'cand mergi la urgenta'],
  },
  {
    slug: 'hranire-si-diversificare',
    title: 'Hranire si diversificare',
    description:
      'Articole despre alaptare, formula, refuz alimentar, diversificare, mese pe varste si semne ca bebelusul primeste suficient.',
    shortAnswer:
      'Pentru hranire conteaza mai mult ritmul copilului, hidratarea si cresterea in timp decat o masa izolata sau o zi mai slaba.',
    keywords: ['alaptare', 'formula', 'diversificare', 'mancare', 'lapte', 'solid', 'blw', 'mese'],
    focusTerms: ['diversificare 6 luni', 'refuz mancare bebelus', 'bebelus nu mananca'],
  },
  {
    slug: 'somn-si-rutina',
    title: 'Somn si rutina',
    description:
      'Resurse despre treziri dese, tranzitii de somn, rutina de seara, somn in siguranta si pattern-uri normale pe varste.',
    shortAnswer:
      'Somnul se interpreteaza mai bine in contextul intregii zile: varsta, numarul de somnuri, orele de veghe si mediul de somn.',
    keywords: ['somn', 'treziri', 'patut', 'rutina', 'adormire', 'somn de zi', 'somn noapte'],
    focusTerms: ['bebelus se trezeste des', 'program somn bebe', 'somn siguranta'],
  },
  {
    slug: 'digestie-si-scaun',
    title: 'Digestie si scaun',
    description:
      'Ghiduri despre reflux, varsaturi, constipatie, diaree, mucus sau sange in scaun si ce urmaresti acasa.',
    shortAnswer:
      'La digestie conteaza evolutia in timp, hidratarea, confortul copilului si prezenta semnelor de alarma, nu doar aspectul unui scaun izolat.',
    keywords: [
      'scaun',
      'diaree',
      'constipatie',
      'reflux',
      'varsaturi',
      'mucus',
      'sange',
      'burtica',
    ],
    focusTerms: ['scaun bebelus', 'diaree bebe', 'reflux sugar'],
  },
  {
    slug: 'reflux-la-bebelusi',
    title: 'Reflux la bebelusi',
    description:
      'Zona dedicata refluxului la sugari: regurgitatie, reflux silentios, ragaieli, mese mai mici, semne de alarma si ce notezi pentru pediatru.',
    shortAnswer:
      'Refluxul este frecvent la sugari, dar devine relevant medical cand afecteaza mesele, cresterea, hidratarea, respiratia sau confortul copilului.',
    keywords: ['reflux', 'regurgitatie', 'reflux gastroesofagian', 'silentios'],
    focusTerms: ['reflux bebelusi', 'reflux silentios bebelus', 'regurgitatie sugar'],
    matchScope: 'metadata',
  },
  {
    slug: 'piele-si-eruptii',
    title: 'Piele si eruptii',
    description:
      'Articole despre eruptii, dermatita seboreica, urticarie, piele uscata, iritatii si ingrijirea blajina a pielii.',
    shortAnswer:
      'Pentru piele trebuie separat ce este frecvent si autolimitat de eruptiile insotite de febra, umflare, afectare generala sau disconfort sever.',
    keywords: ['piele', 'eruptie', 'cruste de lapte', 'urticarie', 'dermatita', 'rash', 'iritatie'],
    focusTerms: ['eruptie bebelus', 'cruste de lapte', 'urticarie copil'],
  },
  {
    slug: 'nou-nascut-si-primele-saptamani',
    title: 'Nou-nascut si primele saptamani',
    description:
      'Intrebari frecvente despre icter, cordon ombilical, somnolenta, canal lacrimal, hernie ombilicala si semne normale de adaptare.',
    shortAnswer:
      'La nou-nascut, multe schimbari sunt normale, dar alimentatia slaba, letargia, deshidratarea si respiratia anormala trebuie evaluate rapid.',
    keywords: ['nou nascut', 'icter', 'cordon', 'fontanela', 'canal lacrimal', 'primele saptamani'],
    focusTerms: ['nou nascut semne alarma', 'icter bebe', 'cordon ombilical'],
  },
  {
    slug: 'siguranta-si-ingrijire',
    title: 'Siguranta si ingrijire',
    description:
      'Ghiduri despre siguranta acasa, transport, baie, somn in deplasare, obiecte mici, medicamente si rutine de ingrijire fara exces.',
    shortAnswer:
      'Siguranta inseamna mediu pregatit din timp, rutine simple si eliminarea riscurilor inainte ca bebelusul sa ajunga la ele.',
    keywords: ['siguranta & ingrijire', 'siguranta bebelus', 'preventie acasa'],
    focusTerms: ['siguranta bebelus', 'ingrijire bebelus', 'preventie acasa'],
    matchScope: 'metadata',
  },
  {
    slug: 'dezvoltare-si-monitorizare',
    title: 'Dezvoltare si monitorizare',
    description:
      'Articole despre achizitii, motricitate, comunicare timpurie, varsta corectata, jurnal de dezvoltare si semne care merita evaluate.',
    shortAnswer:
      'Dezvoltarea se urmareste prin progres in timp si prin discutii la controale, nu prin comparatii rigide intre copii.',
    keywords: [
      'dezvoltare & monitorizare',
      'dezvoltare bebelus',
      'achizitii bebelus',
      'milestones',
    ],
    focusTerms: ['dezvoltare bebelus', 'achizitii bebelus', 'milestones'],
    matchScope: 'metadata',
  },
];
