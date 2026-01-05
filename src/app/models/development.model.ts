export type DevelopmentCategory = 'motor-gross' | 'motor-fine' | 'language' | 'social-cognitive';

export interface Milestone {
  id: string;
  category: DevelopmentCategory;
  ageMonths: number; // age when milestone typically appears
  title: string;
  description: string;
  tips?: string[];
}

export interface ChildMilestone {
  id: string;
  childId: string;
  milestoneId: string;
  isCompleted: boolean;
  completedAt?: string; // ISO date string
  notes?: string;
  createdAt: string;
  lastModified: string;
}

export interface DevelopmentProduct {
  title: string;
  subtitle: string;
  searchQuery: string;
  icon: 'toys' | 'book' | 'music' | 'ball' | 'mirror';
  minAgeMonths: number;
  maxAgeMonths?: number;
  category: DevelopmentCategory[];
}

export const DEVELOPMENT_CATEGORIES: { type: DevelopmentCategory; label: string; emoji: string }[] = [
  { type: 'motor-gross', label: 'Motor Gross', emoji: '🏃' },
  { type: 'motor-fine', label: 'Motor Fine', emoji: '✋' },
  { type: 'language', label: 'Limbaj', emoji: '🗣️' },
  { type: 'social-cognitive', label: 'Social-Cognitiv', emoji: '🧠' }
];

export const MILESTONES: Milestone[] = [
  // Regina Maria 0-12 luni (sinteză)
  {
    id: 'mg_rm_0_2',
    category: 'motor-gross',
    ageMonths: 1,
    title: 'Recuperează greutatea inițială',
    description: 'În primele 2 săptămâni poate pierde 5-10% din greutatea de la naștere și o recuperează; suptul și somnul domină.',
    tips: ['Monitorizează greutatea și hidratarea; cere sfat medical dacă pierderea depășește 10%.']
  },
  {
    id: 'mg_rm_2',
    category: 'motor-gross',
    ageMonths: 2,
    title: 'Cap sus pe burtică câteva secunde',
    description: 'Ține capul scurt pe burtică, mișcă mai des membrele și duce mâinile la gură.',
    tips: ['Tummy time supravegheat de câteva ori pe zi pe suprafață fermă.']
  },
  {
    id: 'mg_rm_3',
    category: 'motor-gross',
    ageMonths: 3,
    title: 'Cap sus în șezut',
    description: 'Susține capul în plan vertical (reflex tonic cervical); creștere medie ~25 g/zi.',
    tips: ['Sprijină scurt bebelușul pe umărul tău; evită statul prelungit în scaune înclinate.']
  },
  {
    id: 'mg_rm_4_gross',
    category: 'motor-gross',
    ageMonths: 4,
    title: 'Rostogolire și cap stabil',
    description: 'Se rostogolește pe spate, ridică capul la 90° pe burtă, balansul capului dispare.',
    tips: ['Pune jucării lateral pentru a încuraja rostogolirea; timp zilnic pe burtă.']
  },
  {
    id: 'mf_rm_4_fine',
    category: 'motor-fine',
    ageMonths: 4,
    title: 'Prinde cu toată palma',
    description: 'Ține un obiect, îl duce la gură și se joacă scurt cu el (prehensiune palmară).',
    tips: ['Oferă jucării ușoare, sigure de băgat în gură, cu texturi diferite.']
  },
  {
    id: 'mg_rm_5',
    category: 'motor-gross',
    ageMonths: 5,
    title: 'Șezut cu sprijin',
    description: 'Stă în șezut cu sprijin (scaun de masă, scaun auto rabatabil).',
    tips: ['Folosește sprijin lateral/pernuțe, supravegheat; limitează timpul în scaune rigide.']
  },
  {
    id: 'mg_rm_6',
    category: 'motor-gross',
    ageMonths: 6,
    title: 'Șezut fără sprijin și rostogoliri',
    description: 'Se întoarce de pe spate pe burtă și invers; stă în șezut fără sprijin și se mișcă în pat în mai multe direcții.',
    tips: ['Creează un spațiu moale și sigur; încurajează întoarcerea cu jucării așezate lateral.']
  },
  {
    id: 'mg_rm_7',
    category: 'motor-gross',
    ageMonths: 7,
    title: 'Ridicări pe genunchi',
    description: 'Încearcă să se ridice în genunchi cu sprijin și se balansează ca la flotări.',
    tips: ['Oferă mobilă joasă, stabilă; pune jucării ușor mai sus pentru a-l motiva.']
  },
  {
    id: 'mg_rm_9',
    category: 'motor-gross',
    ageMonths: 9,
    title: 'Se ridică în picioare',
    description: 'Se cațără și ajunge fără sprijin în picioare; are reflexul „parașută” când se apleacă.',
    tips: ['Asigură mobilă ancorată; lasă spațiu liber pentru ridicări și coborâri controlate.']
  },
  {
    id: 'mf_rm_9',
    category: 'motor-fine',
    ageMonths: 9,
    title: 'Prindere fină și auto-hrănire',
    description: 'Apucă cu police și index (pincer grip), lovește și aruncă obiecte, se poate hrăni cu bucățele.',
    tips: ['Oferă bucățele moi/sigure pentru auto-hrănire; jocuri de pus-scuturat pentru dexteritate.']
  },
  {
    id: 'mg_rm_12',
    category: 'motor-gross',
    ageMonths: 12,
    title: 'Pași și stat în picioare',
    description: 'Stă în picioare fără sprijin scurt, face pași singur sau ținut de mână; greutate ~triplă și lungime cu ~50% peste cea de la naștere.',
    tips: ['Pantofi moi/flexibili; mers desculț în casă pe suprafețe sigure pentru echilibru.']
  },
  {
    id: 'mf_rm_12',
    category: 'motor-fine',
    ageMonths: 12,
    title: 'Prindere vârf degetelor',
    description: 'Apucă cu vârfurile degetelor, lovește două jucării între ele și le mută între mâini.',
    tips: ['Oferă piese mici dar sigure (fără risc de înghițire) pentru a fi mutate între mâini.']
  },

  // Regina Maria inspirat 12-36 luni (sinteză pe intervale)
  {
    id: 'mg_rm_15',
    category: 'motor-gross',
    ageMonths: 15,
    title: 'Mers independent și trepte cu sprijin',
    description: 'Merge singur, se ridică în picioare fără ajutor, urcă 1-2 trepte cu sprijin.',
    tips: ['Folosește balustradă/jucării de împins; protejează colțurile și scările.']
  },
  {
    id: 'mg_rm_18',
    category: 'motor-gross',
    ageMonths: 18,
    title: 'Alergare începută și împinge/tractează',
    description: 'Alergarea devine vizibilă; împinge sau trage jucării pe roți, se cațără pe mobilier jos.',
    tips: ['Oferă trasee sigure pentru împins/tras; evită mobilierul instabil pentru cățărat.']
  },
  {
    id: 'mg_rm_21',
    category: 'motor-gross',
    ageMonths: 21,
    title: 'Trepte cu balustradă și șut la minge',
    description: 'Urcă/coboară trepte cu balustradă, dă cu piciorul în minge, mai mult control în cățărare.',
    tips: ['Exersează trepte cu sprijin; jocuri cu minge ușoară pentru coordonare.']
  },
  {
    id: 'mg_rm_24',
    category: 'motor-gross',
    ageMonths: 24,
    title: 'Alergare stabilă și sărit pe loc',
    description: 'Aleargă mai stabil, sare cu ambele picioare pe loc, lovește mingea cu mai mult control.',
    tips: ['Jocuri de sărit pe linie/marcaje; mingii moi pentru șuturi.']
  },
  {
    id: 'mg_rm_27',
    category: 'motor-gross',
    ageMonths: 27,
    title: 'Trepte picior cu picior',
    description: 'Urcă/coboară trepte punând câte un picior pe fiecare treaptă (cu/fără sprijin).',
    tips: ['Exersează-l să urce pe trepte joase; ține mâna sau balustrada pentru siguranță.']
  },
  {
    id: 'mg_rm_30',
    category: 'motor-gross',
    ageMonths: 30,
    title: 'Sărituri scurte și lovit în mers',
    description: 'Sare de pe o treaptă mică, lovește mingea în mers, echilibru tot mai bun.',
    tips: ['Saltele/jocuri de hop; curse scurte cu șut la minge.']
  },
  {
    id: 'mg_rm_33',
    category: 'motor-gross',
    ageMonths: 33,
    title: 'Pedalează tricicleta (început)',
    description: 'Încearcă/pedalează pe tricicletă cu ajutor, coordonare mai bună.',
    tips: ['Tricicletă cu ghidon stabil; împinge ușor la start până prinde pedalatul.']
  },
  {
    id: 'mg_rm_36',
    category: 'motor-gross',
    ageMonths: 36,
    title: 'Sare și stă pe un picior scurt',
    description: 'Sare pe ambele picioare la distanță scurtă, stă câteva secunde pe un picior.',
    tips: ['Jocuri de echilibru pe o linie; sărituri pe marcaje tip „șotron”.']
  },

  {
    id: 'mf_rm_15',
    category: 'motor-fine',
    ageMonths: 15,
    title: 'Pune și scoate obiecte',
    description: 'Pune și scoate obiecte din cutii, răstoarnă, începe să folosească lingura cu mici vărsări.',
    tips: ['Cutii cu capace mari, joc de umplere/golire; lingură cu bol adânc.']
  },
  {
    id: 'mf_rm_18',
    category: 'motor-fine',
    ageMonths: 18,
    title: 'Turn 3-4 cuburi și capace',
    description: 'Construiește turn de 3-4 cuburi, deschide/închide capace, folosește lingura mai curat.',
    tips: ['Cuburi moi/lemn ușor; borcane cu capace simple de închis/deschis.']
  },
  {
    id: 'mf_rm_21',
    category: 'motor-fine',
    ageMonths: 21,
    title: 'Linii simple și transfer recipiente',
    description: 'Desenează linii simple, mută obiecte între recipiente, coordonare mai precisă.',
    tips: ['Creioane groase; jocuri de transfer cu boabe mari/figuri sigure.']
  },
  {
    id: 'mf_rm_24',
    category: 'motor-fine',
    ageMonths: 24,
    title: 'Turn 5-6 cuburi și forme simple',
    description: 'Construiește turn 5-6 cuburi, potrivește forme simple, răsfoiește pagini una câte una.',
    tips: ['Jocuri de sortat forme; cărți cartonate pentru răsfoit singur.']
  },
  {
    id: 'mf_rm_27',
    category: 'motor-fine',
    ageMonths: 27,
    title: 'Linii verticale/orizontale și furculiță',
    description: 'Imită linii verticale/orizontale, folosește furculița, mărgele mari pe șnur scurt.',
    tips: ['Hârtie fixată și creioane scurte; mărgele mari/șnur gros sub supraveghere.']
  },
  {
    id: 'mf_rm_30',
    category: 'motor-fine',
    ageMonths: 30,
    title: 'Puzzle simplu și turn 6+',
    description: 'Puzzle 3-6 piese, turn mai înalt, controlează mai bine uneltele de masă.',
    tips: ['Puzzle cu piese mari/ghidaje; tacâmuri ușoare pentru exersat.']
  },
  {
    id: 'mf_rm_33',
    category: 'motor-fine',
    ageMonths: 33,
    title: 'Cercuri imitate și foarfecă sigură',
    description: 'Imită cercuri, decupează grosier cu foarfecă de siguranță, coordonare bimanuală mai bună.',
    tips: ['Foarfecă cu vârf rotunjit; hârtie subțire ușor de tăiat.']
  },
  {
    id: 'mf_rm_36',
    category: 'motor-fine',
    ageMonths: 36,
    title: 'Prindere corectă de creion',
    description: 'Ține creionul mai corect, face puzzle-uri simple și manevrează piese mici cu precizie.',
    tips: ['Creioane triunghiulare scurte; puzzle-uri cu piese mici sub supraveghere.']
  },

  {
    id: 'lang_rm_15',
    category: 'language',
    ageMonths: 15,
    title: 'Primele 3-5 cuvinte',
    description: 'Folosește 3-5 cuvinte cu sens, arată la cerere obiecte familiare, înțelege comenzi simple.',
    tips: ['Vorbește simplu și repetat; numește obiectele când le oferi.']
  },
  {
    id: 'lang_rm_18',
    category: 'language',
    ageMonths: 18,
    title: '10-20 cuvinte și gesturi',
    description: 'Extinde vocabularul, combină gesturi cu cuvinte, folosește „nu”/„da” intențional.',
    tips: ['Citește zilnic cărți scurte; oferă alegeri cu 2 opțiuni pentru a răspunde verbal.']
  },
  {
    id: 'lang_rm_21',
    category: 'language',
    ageMonths: 21,
    title: 'Combinații de 2 cuvinte',
    description: '20-50 cuvinte, combină 2 cuvinte („mama apa”), denumește obiecte familiare.',
    tips: ['Modelează fraze de 2 cuvinte („vrei apă”); întreabă „ce este?” arătând obiecte.']
  },
  {
    id: 'lang_rm_24',
    category: 'language',
    ageMonths: 24,
    title: 'Propoziții scurte și pronume',
    description: 'Propoziții de 2-3 cuvinte, întrebări simple „ce e asta?”, folosește eu/tu.',
    tips: ['Extinde răspunsurile copilului („da, mașină roșie”); numește acțiuni zilnice.']
  },
  {
    id: 'lang_rm_27',
    category: 'language',
    ageMonths: 27,
    title: 'Vocabular în expansiune',
    description: '50-200 cuvinte, propoziții mai clare, începe pluralul și verbe la prezent, urmează comenzi în 2 pași.',
    tips: ['Dă instrucțiuni în doi pași; repetă corect, nu critica pronunția.']
  },
  {
    id: 'lang_rm_30',
    category: 'language',
    ageMonths: 30,
    title: 'Fraze mai lungi',
    description: 'Fraze de 3 cuvinte, povestește foarte scurt ce a făcut, inteligibilitate în creștere.',
    tips: ['Pune întrebări deschise („ce ai făcut?”); încurajează povestirea de imagini.']
  },
  {
    id: 'lang_rm_33',
    category: 'language',
    ageMonths: 33,
    title: 'Întrebări \"de ce\"',
    description: 'Pune „de ce?”, fraze de 3-4 cuvinte, povestește scurt evenimente.',
    tips: ['Răspunde simplu și concret la „de ce”; folosește cărți cu povești scurte.']
  },
  {
    id: 'lang_rm_36',
    category: 'language',
    ageMonths: 36,
    title: 'Povești scurte inteligibile',
    description: 'Relatează scurt activități, inteligibil >75% pentru străini, folosește propoziții de 4+ cuvinte.',
    tips: ['Încurajează povestiri zilnice („ce ai făcut azi?”); corectează bland prin reformulare.']
  },

  {
    id: 'sc_rm_15',
    category: 'social-cognitive',
    ageMonths: 15,
    title: 'Salută și imită gesturi',
    description: 'Face „pa”, salută, imită gesturi simple, joacă umplu/golesc.',
    tips: ['Încurajează salutul și „pa” în rutină; jocuri de umplere/golire supravegheată.']
  },
  {
    id: 'sc_rm_18',
    category: 'social-cognitive',
    ageMonths: 18,
    title: 'Imită activități casnice',
    description: 'Aduce obiecte la cerere, imită activități casnice, joacă dă-și-ia.',
    tips: ['Include-l în rutine simple (șters masă, pus jucării); laudă imitația.']
  },
  {
    id: 'sc_rm_21',
    category: 'social-cognitive',
    ageMonths: 21,
    title: 'Joc paralel și rol simplu',
    description: 'Joacă paralel lângă copii, imită acțiuni cu păpuși/figurine, recunoaște părți ale corpului.',
    tips: ['Numește părțile corpului; joacă „hrănește păpușa” pentru roluri simple.']
  },
  {
    id: 'sc_rm_24',
    category: 'social-cognitive',
    ageMonths: 24,
    title: 'Joc simbolic simplu',
    description: 'Hrănește păpușa, așteaptă scurt la rând, arată interesul pentru obiecte/activități.',
    tips: ['Exersează așteptarea cu minute scurte; jocuri de rol cu obiecte reale mici.']
  },
  {
    id: 'sc_rm_27',
    category: 'social-cognitive',
    ageMonths: 27,
    title: 'Joc imaginativ mai bogat',
    description: 'Urmează rutine simple, identifică emoții de bază (fericit/trist), joc imaginativ mai elaborat.',
    tips: ['Denumește emoții în contexte zilnice; oferă recuzită simplă pentru joc de rol.']
  },
  {
    id: 'sc_rm_30',
    category: 'social-cognitive',
    ageMonths: 30,
    title: 'Împarte și respectă reguli simple',
    description: 'Tolerează mai bine împărțirea jucăriilor, urmează reguli simple de joc.',
    tips: ['Introduce jocuri cu reguli clare și scurte; modeleză împărțirea și laudă cooperarea.']
  },
  {
    id: 'sc_rm_33',
    category: 'social-cognitive',
    ageMonths: 33,
    title: 'Cooperare scurtă',
    description: 'Joc cooperativ scurt, inventează scenarii, acceptă să joace roluri simple.',
    tips: ['Jocuri de echipă foarte scurte; schimbă rolurile (doctor/pacient) pentru flexibilitate.']
  },
  {
    id: 'sc_rm_36',
    category: 'social-cognitive',
    ageMonths: 36,
    title: 'Reguli și empatie incipientă',
    description: 'Înțelege reguli de bază, recunoaște emoții la alții, participă mai mult în jocuri cu reguli.',
    tips: ['Discută reguli înainte de joc; întreabă „cum crezi că se simte?” pentru a exersa empatia.']
  }
];

export const DEVELOPMENT_PRODUCTS: DevelopmentProduct[] = [
  // 0-3 months
  { title: 'Pătură de activitate', subtitle: 'Stimulare vizuală și audio', searchQuery: 'pătură activitate bebeluș', icon: 'toys', minAgeMonths: 0, maxAgeMonths: 6, category: ['motor-gross', 'motor-fine', 'social-cognitive'] },
  { title: 'Cărți cu textură', subtitle: 'Explorare tactilă', searchQuery: 'cărți cu textură bebeluș', icon: 'book', minAgeMonths: 0, maxAgeMonths: 12, category: ['motor-fine', 'social-cognitive'] },
  { title: 'Zornăitor de înalt contrast', subtitle: 'Viziune și apucare', searchQuery: 'zornăitor bebeluș', icon: 'toys', minAgeMonths: 1, maxAgeMonths: 6, category: ['motor-fine', 'social-cognitive'] },
  { title: 'Cușcă muzicală', subtitle: 'Stimulare audio', searchQuery: 'cușcă muzicală bebeluș', icon: 'music', minAgeMonths: 0, maxAgeMonths: 12, category: ['social-cognitive'] },

  // 4-6 months
  { title: 'Jucării de apucare cu textură', subtitle: 'Dezvoltare motor fine', searchQuery: 'jucării apucare bebeluș', icon: 'toys', minAgeMonths: 4, maxAgeMonths: 12, category: ['motor-fine'] },
  { title: 'Oglindă sigură pentru bebeluș', subtitle: 'Explorare de sine', searchQuery: 'oglindă bebeluș', icon: 'mirror', minAgeMonths: 4, maxAgeMonths: 18, category: ['social-cognitive'] },
  { title: 'Mingii și jucării de rostogolire moi', subtitle: 'Motor gross și explorator', searchQuery: 'mingii moi bebeluș', icon: 'ball', minAgeMonths: 4, maxAgeMonths: 12, category: ['motor-gross', 'motor-fine'] },

  // 7-12 months
  { title: 'Cuburi moi pentru stivuire', subtitle: 'Construire și coordonare', searchQuery: 'cuburi moi bebeluș', icon: 'toys', minAgeMonths: 6, maxAgeMonths: 18, category: ['motor-fine', 'social-cognitive'] },
  { title: 'Cărți cu imagini mari', subtitle: 'Dezvoltare limbaj', searchQuery: 'cărți bebeluș', icon: 'book', minAgeMonths: 6, maxAgeMonths: 18, category: ['language', 'social-cognitive'] },
  { title: 'Jucărie de împins cu sunete', subtitle: 'Cauza și efect', searchQuery: 'jucărie impins sunete bebeluș', icon: 'toys', minAgeMonths: 6, maxAgeMonths: 18, category: ['motor-fine', 'social-cognitive'] },

  // 13-24 months
  { title: 'Jucării de târâre', subtitle: 'Motor gross și explorator', searchQuery: 'jucării târâre copii', icon: 'toys', minAgeMonths: 12, maxAgeMonths: 24, category: ['motor-gross'] },
  { title: 'Cărți cartonate cu pagini groase', subtitle: 'Durabilitate și limbaj', searchQuery: 'cărți cartonate copii', icon: 'book', minAgeMonths: 12, maxAgeMonths: 36, category: ['language', 'social-cognitive'] },
  { title: 'Puzzle cu piese mari', subtitle: 'Problem solving', searchQuery: 'puzzle copii piese mari', icon: 'toys', minAgeMonths: 12, maxAgeMonths: 24, category: ['motor-fine', 'social-cognitive'] },
  { title: 'Cântece și melodii pentru copii', subtitle: 'Limbaj și ritm', searchQuery: 'melodii cântece copii', icon: 'music', minAgeMonths: 12, maxAgeMonths: 36, category: ['language'] },

  // 25-36 months
  { title: 'Triciclu mic', subtitle: 'Motor gross și echilibru', searchQuery: 'triciclu copii', icon: 'toys', minAgeMonths: 24, maxAgeMonths: 36, category: ['motor-gross'] },
  { title: 'Cărți cu povești', subtitle: 'Limbaj și fantazie', searchQuery: 'cărți povești copii', icon: 'book', minAgeMonths: 18, maxAgeMonths: 36, category: ['language', 'social-cognitive'] },
  { title: 'Blocuri de construcție', subtitle: 'Creativitate și inginerie', searchQuery: 'blocuri construcție copii', icon: 'toys', minAgeMonths: 18, maxAgeMonths: 36, category: ['motor-fine', 'social-cognitive'] },
  { title: 'Instrumente muzicale copil', subtitle: 'Creativitate și ritm', searchQuery: 'instrumente muzicale copii', icon: 'music', minAgeMonths: 18, maxAgeMonths: 36, category: ['language', 'social-cognitive'] }
];
