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
  // 0-3 months - Motor Gross
  { id: 'mg_0_1', category: 'motor-gross', ageMonths: 0, title: 'Reflexe la naștere', description: 'Reflexele newborn sunt prezente', tips: ['Normal la naștere'] },
  { id: 'mg_0_2', category: 'motor-gross', ageMonths: 1, title: 'Ridică ușor capul', description: 'Ridică capul scurt timp când e pe burtă', tips: ['La 1 lună'] },
  { id: 'mg_0_3', category: 'motor-gross', ageMonths: 2, title: 'Ține capul cu sprijin', description: 'Ține capul cu sprijin minimal', tips: ['Se întăresc mușchii gâtului'] },
  { id: 'mg_0_4', category: 'motor-gross', ageMonths: 3, title: 'Ține capul stabil', description: 'Ține capul stabilit chiar și pe spate', tips: ['Control crescut al capului'] },

  // 0-3 months - Motor Fine
  { id: 'mf_0_1', category: 'motor-fine', ageMonths: 0, title: 'Grijă involuntară', description: 'Strânge degetele involuntar', tips: ['Reflex palmar'] },
  { id: 'mf_0_2', category: 'motor-fine', ageMonths: 1, title: 'Urmărește obiecte', description: 'Urmărește cu privirea obiecte în mișcare', tips: ['Vision se dezvoltă'] },
  { id: 'mf_0_3', category: 'motor-fine', ageMonths: 2, title: 'Ține obiecte scurt', description: 'Poate ține scurt timp un obiect pus în mână', tips: ['Grip voluntar se dezvoltă'] },
  { id: 'mf_0_4', category: 'motor-fine', ageMonths: 3, title: 'Deschide și închide mâinile', description: 'Deschide și închide voluntar mâinile', tips: ['Control crescut'] },

  // 0-3 months - Language
  { id: 'lang_0_1', category: 'language', ageMonths: 0, title: 'Plânsul comunicativ', description: 'Plânsul ca formă de comunicare', tips: ['Instinctiv'] },
  { id: 'lang_0_2', category: 'language', ageMonths: 1, title: 'Sunete vocale', description: 'Emite sunete vocale (cooing)', tips: ['Primele vocalizări'] },
  { id: 'lang_0_3', category: 'language', ageMonths: 2, title: 'Răspunde la sunete', description: 'Se oprește și ascultă sunete', tips: ['Răspuns auditiv'] },
  { id: 'lang_0_4', category: 'language', ageMonths: 3, title: 'Vorbește în bule', description: 'Face sunete de "bule" și "gla gla"', tips: ['Babbling începe'] },

  // 0-3 months - Social Cognitive
  { id: 'sc_0_1', category: 'social-cognitive', ageMonths: 0, title: 'Contactul inițial', description: 'Contactul ochilor incipient', tips: ['Se dezvoltă treptat'] },
  { id: 'sc_0_2', category: 'social-cognitive', ageMonths: 1, title: 'Zâmbetul reflex', description: 'Zâmbet involuntar', tips: ['Reflex la naștere'] },
  { id: 'sc_0_3', category: 'social-cognitive', ageMonths: 2, title: 'Zâmbet social', description: 'Zâmbește în răspuns la zâmbete', tips: ['Dezvoltare socială'] },
  { id: 'sc_0_4', category: 'social-cognitive', ageMonths: 3, title: 'Urmărește fețe', description: 'Urmărește și se concentrează pe fețe', tips: ['Interes în oameni'] },

  // 4-6 months - Motor Gross
  { id: 'mg_4_1', category: 'motor-gross', ageMonths: 4, title: 'Rasturnare - spate la lateral', description: 'Se rotește de pe spate pe lateral', tips: ['Creștere forță'] },
  { id: 'mg_4_2', category: 'motor-gross', ageMonths: 5, title: 'Stă pe spate fără sprijin', description: 'Stă pe spate fără ajutor', tips: ['Control trunchiului'] },
  { id: 'mg_4_3', category: 'motor-gross', ageMonths: 6, title: 'Rasturnare bidirecțională', description: 'Se rasturnă într-ambele direcții', tips: ['Îndemânare din ce în ce mai mare'] },

  // 4-6 months - Motor Fine
  { id: 'mf_4_1', category: 'motor-fine', ageMonths: 4, title: 'Prinde obiectele în mână', description: 'Prinde cu o mână obiecte oferite', tips: ['Grasp voluntar'] },
  { id: 'mf_4_2', category: 'motor-fine', ageMonths: 5, title: 'Trece obiecte mână la mână', description: 'Ia obiecte cu ambele mâini și le trece', tips: ['Coordonare bilaterală'] },
  { id: 'mf_4_3', category: 'motor-fine', ageMonths: 6, title: 'Ia obiecte cu degetele', description: 'Ia obiecte usando degetele', tips: ['Pincer grip incipient'] },

  // 4-6 months - Language
  { id: 'lang_4_1', category: 'language', ageMonths: 4, title: 'Bubuituri repetate', description: 'Bubuituri și cooing repetate', tips: ['Babbling continuă'] },
  { id: 'lang_4_2', category: 'language', ageMonths: 5, title: 'Vorbește silvelor', description: 'Vorbește silvele (ba ba ba)', tips: ['Combinații de sunete'] },
  { id: 'lang_4_3', category: 'language', ageMonths: 6, title: 'Răspunde la nume', description: 'Se răsuceește când aude numele', tips: ['Recunoaștere numelui'] },

  // 4-6 months - Social Cognitive
  { id: 'sc_4_1', category: 'social-cognitive', ageMonths: 4, title: 'Recunoaște părinți', description: 'Recunoaște și răspunde diferit părinților', tips: ['Atașament crescut'] },
  { id: 'sc_4_2', category: 'social-cognitive', ageMonths: 5, title: 'Joacă cu obiecte', description: 'Manipulează și explorează obiecte', tips: ['Curiozitate crescută'] },
  { id: 'sc_4_3', category: 'social-cognitive', ageMonths: 6, title: 'Anxietate de străini', description: 'Poate fi timid în fața străinilor', tips: ['Normal la această vârstă'] },

  // 7-9 months - Motor Gross
  { id: 'mg_7_1', category: 'motor-gross', ageMonths: 7, title: 'Târâie pe burtă', description: 'Se târâie pe burtă folosind brațele', tips: ['Târâire începe'] },
  { id: 'mg_7_2', category: 'motor-gross', ageMonths: 8, title: 'Stă în șezut', description: 'Stă singur în șezut pentru scurt timp', tips: ['Prea mult timp fără sprijin'] },
  { id: 'mg_7_3', category: 'motor-gross', ageMonths: 9, title: 'Se târâie pe patru', description: 'Târâie pe patru membri', tips: ['Mobilitate crescută'] },

  // 7-9 months - Motor Fine
  { id: 'mf_7_1', category: 'motor-fine', ageMonths: 7, title: 'Apucă cu degetul arătător', description: 'Pune degetul arătător în obiecte mici', tips: ['Curiositate'] },
  { id: 'mf_7_2', category: 'motor-fine', ageMonths: 8, title: 'Pincer grip', description: 'Ia obiecte mici cu degetele', tips: ['Dezvoltare motorie fină'] },
  { id: 'mf_7_3', category: 'motor-fine', ageMonths: 9, title: 'Ia și dă obiecte', description: 'Poate lua și da obiecte la cerere', tips: ['Cooperare crescută'] },

  // 7-9 months - Language
  { id: 'lang_7_1', category: 'language', ageMonths: 7, title: 'Vorbește consoane duble', description: 'Cuvinte cu consoane duble (ma-ma)', tips: ['Babbling avansat'] },
  { id: 'lang_7_2', category: 'language', ageMonths: 8, title: 'Primii cuvinte', description: 'Înțelege cuvinte simple ca "nu"', tips: ['Înțelegere crește'] },
  { id: 'lang_7_3', category: 'language', ageMonths: 9, title: 'Spune "mama" și "tata"', description: 'Spune aceste cuvinte (chiar dacă neintențional)', tips: ['Limbaj se dezvoltă'] },

  // 7-9 months - Social Cognitive
  { id: 'sc_7_1', category: 'social-cognitive', ageMonths: 7, title: 'Joacă cu părinți', description: 'Joacă și interacționează cu părinți', tips: ['Atașament puternic'] },
  { id: 'sc_7_2', category: 'social-cognitive', ageMonths: 8, title: 'Imită gesturi', description: 'Imită plausul și alte gesturi', tips: ['Învățare prin imitație'] },
  { id: 'sc_7_3', category: 'social-cognitive', ageMonths: 9, title: 'Anxietate de separare', description: 'Plânge când și pleacă părinții', tips: ['Normal și sănătos'] },

  // 10-12 months - Motor Gross
  { id: 'mg_10_1', category: 'motor-gross', ageMonths: 10, title: 'Stă singur fără sprijin', description: 'Se ține pe verticală cu mici echilibre', tips: ['Pregătire pentru mers'] },
  { id: 'mg_10_2', category: 'motor-gross', ageMonths: 11, title: 'Stă și în picior cu sprijin', description: 'Stă în picior ținând ceva', tips: ['Forță în picioare'] },
  { id: 'mg_10_3', category: 'motor-gross', ageMonths: 12, title: 'Primii pași', description: 'Face primii pași cu ajutor sau independent', tips: ['Milestone major'] },

  // 10-12 months - Motor Fine
  { id: 'mf_10_1', category: 'motor-fine', ageMonths: 10, title: 'Apasă butoane', description: 'Apasă butoane și obiecte', tips: ['Forță crescută'] },
  { id: 'mf_10_2', category: 'motor-fine', ageMonths: 11, title: 'Răstoarn cărți', description: 'Răstoarnă cărți și obiecte intențional', tips: ['Explorator'] },
  { id: 'mf_10_3', category: 'motor-fine', ageMonths: 12, title: 'Pune în și ia din containere', description: 'Pune și scoate obiecte din cutii', tips: ['Concepte spațiale'] },

  // 10-12 months - Language
  { id: 'lang_10_1', category: 'language', ageMonths: 10, title: 'Spune cuvinte', description: 'Spune 1-2 cuvinte în afară de mama/tata', tips: ['Vocabular se dezvoltă'] },
  { id: 'lang_10_2', category: 'language', ageMonths: 11, title: 'Înțelege comenzi simple', description: 'Înțelege "Da" și "Nu"', tips: ['Obediență incepe'] },
  { id: 'lang_10_3', category: 'language', ageMonths: 12, title: 'Vocabular de 3-5 cuvinte', description: 'Cunoaște și spune 3-5 cuvinte', tips: ['Limbaj se accelerează'] },

  // 10-12 months - Social Cognitive
  { id: 'sc_10_1', category: 'social-cognitive', ageMonths: 10, title: 'Joacă pe deasupra', description: 'Joacă "coo-coo" și alte jocuri', tips: ['Inteligență socială'] },
  { id: 'sc_10_2', category: 'social-cognitive', ageMonths: 11, title: 'Demonstrează afecțiune', description: 'Dă îmbrățișări și sărutări', tips: ['Emoții exprimate'] },
  { id: 'sc_10_3', category: 'social-cognitive', ageMonths: 12, title: 'Interes în alți copii', description: 'Se interesează de alți copii', tips: ['Socialitate crește'] },

  // 13-18 months
  { id: 'mg_13_1', category: 'motor-gross', ageMonths: 13, title: 'Merge încet cu sprijin', description: 'Merge ținând ceva', tips: ['Dezvoltare în curs'] },
  { id: 'mg_13_2', category: 'motor-gross', ageMonths: 15, title: 'Merge independent', description: 'Merge singur fără sprijin', tips: ['Milestone major'] },
  { id: 'mg_13_3', category: 'motor-gross', ageMonths: 18, title: 'Merge și se întinde', description: 'Merge și încearcă să se curveze', tips: ['Creștere echilibru'] },

  { id: 'mf_13_1', category: 'motor-fine', ageMonths: 13, title: 'Folosește pincer grip', description: 'Folosește pincer grip pentru obiecte mici', tips: ['Dexteritate crescută'] },
  { id: 'mf_13_2', category: 'motor-fine', ageMonths: 15, title: 'Ține creion și desenează', description: 'Ține creion și desenează pe hârtie', tips: ['Creativitate'] },
  { id: 'mf_13_3', category: 'motor-fine', ageMonths: 18, title: 'Construiește turnuri cu cuburi', description: 'Stivuiește 2-3 cuburi', tips: ['Concepte spațiale'] },

  { id: 'lang_13_1', category: 'language', ageMonths: 13, title: 'Vocabular de 4-6 cuvinte', description: 'Spune 4-6 cuvinte', tips: ['Limbaj în creștere'] },
  { id: 'lang_13_2', category: 'language', ageMonths: 15, title: 'Arată obiecte când spui numele', description: 'Înțelege și arată obiecte', tips: ['Înțelegere crește'] },
  { id: 'lang_13_3', category: 'language', ageMonths: 18, title: 'Spune 10-20 cuvinte', description: 'Vocabular în creștere rapidă', tips: ['Explozie de limbaj'] },

  { id: 'sc_13_1', category: 'social-cognitive', ageMonths: 13, title: 'Imită activități adulți', description: 'Pretinde să bea și să mănânce', tips: ['Joc imaginativ incepe'] },
  { id: 'sc_13_2', category: 'social-cognitive', ageMonths: 15, title: 'Arată obiecte cu entuziasm', description: 'Arată lucruri interesante', tips: ['Partajare de experiențe'] },
  { id: 'sc_13_3', category: 'social-cognitive', ageMonths: 18, title: 'Asistență cu sarcinile zilei', description: 'Ajută la îmbrăcare, spălare', tips: ['Cooperare crescută'] },

  // 19-24 months
  { id: 'mg_19_1', category: 'motor-gross', ageMonths: 19, title: 'Merge și fuge incepator', description: 'Merge și încearcă să fugă', tips: ['Viteză crește'] },
  { id: 'mg_19_2', category: 'motor-gross', ageMonths: 21, title: 'Urcă scări cu ajutor', description: 'Urca trepte ținând mâna', tips: ['Curaj crește'] },
  { id: 'mg_19_3', category: 'motor-gross', ageMonths: 24, title: 'Sare cu ambele picioare', description: 'Incearcă să sară', tips: ['Control motor avansat'] },

  { id: 'mf_19_1', category: 'motor-fine', ageMonths: 19, title: 'Sorteaza piesele puzzle', description: 'Sorteaza obiecte în forme', tips: ['Gândire logică'] },
  { id: 'mf_19_2', category: 'motor-fine', ageMonths: 21, title: 'Mânânc singur cu lingură', description: 'Ține lingură și mănâncă', tips: ['Independență crește'] },
  { id: 'mf_19_3', category: 'motor-fine', ageMonths: 24, title: 'Scrie linii și cercuri', description: 'Desenează linii și cercuri simple', tips: ['Pre-scris'] },

  { id: 'lang_19_1', category: 'language', ageMonths: 19, title: 'Spune 20-50 cuvinte', description: 'Vocabular în creștere rapidă', tips: ['Limbaj se accelerează'] },
  { id: 'lang_19_2', category: 'language', ageMonths: 21, title: 'Propoziții cu 2 cuvinte', description: 'Spune fraze de 2 cuvinte (papă gata)', tips: ['Gramatică incepe'] },
  { id: 'lang_19_3', category: 'language', ageMonths: 24, title: 'Spune 50-100 cuvinte', description: 'Vocabular semnificativ crește', tips: ['Comunicare mai bună'] },

  { id: 'sc_19_1', category: 'social-cognitive', ageMonths: 19, title: 'Joacă lângă copii', description: 'Joacă în apropiere dar nu în interacțiune', tips: ['Joc paralel'] },
  { id: 'sc_19_2', category: 'social-cognitive', ageMonths: 21, title: 'Arată emoții și drăgi', description: 'Demonstrează drăgi și frustrare', tips: ['Control emoțional incipient'] },
  { id: 'sc_19_3', category: 'social-cognitive', ageMonths: 24, title: 'Recunoaște sine în oglindă', description: 'Arată recunoașterea de sine', tips: ['Conștiință de sine'] },

  // 25-30 months
  { id: 'mg_25_1', category: 'motor-gross', ageMonths: 25, title: 'Stă pe un picior', description: 'Stă pe un picior scurt timp', tips: ['Echilibru excelent'] },
  { id: 'mg_25_2', category: 'motor-gross', ageMonths: 27, title: 'Sare pe ambele picioare', description: 'Sare cu control', tips: ['Putere și control'] },
  { id: 'mg_25_3', category: 'motor-gross', ageMonths: 30, title: 'Merge în spate', description: 'Merge în spate cu ușă', tips: ['Orientare spațială avansată'] },

  { id: 'mf_25_1', category: 'motor-fine', ageMonths: 25, title: 'Construiește turnuri de 4-6 cuburi', description: 'Stivuiește cuburi mai stabil', tips: ['Precizie crește'] },
  { id: 'mf_25_2', category: 'motor-fine', ageMonths: 27, title: 'Copia linii verticale', description: 'Copia linii desenate', tips: ['Pre-scris avansat'] },
  { id: 'mf_25_3', category: 'motor-fine', ageMonths: 30, title: 'Folosește furculiță și cuțit de jucărie', description: 'Mănâncă cu unelte multiple', tips: ['Independență crescută'] },

  { id: 'lang_25_1', category: 'language', ageMonths: 25, title: 'Spune 100-200 cuvinte', description: 'Vocabular semnificativ', tips: ['Expunere cuvinte'] },
  { id: 'lang_25_2', category: 'language', ageMonths: 27, title: 'Propoziții cu 2-3 cuvinte', description: 'Structuri de propoziții simple', tips: ['Gramatică se dezvoltă'] },
  { id: 'lang_25_3', category: 'language', ageMonths: 30, title: 'Înțelege pronume simple', description: 'Înțelege eu, tu, el', tips: ['Abstracție incepe'] },

  { id: 'sc_25_1', category: 'social-cognitive', ageMonths: 25, title: 'Joacă corect cu jucării', description: 'Folosește jucăriile cum trebuie', tips: ['Înțelegere funcțională'] },
  { id: 'sc_25_2', category: 'social-cognitive', ageMonths: 27, title: 'Ascultă cu atenție povești', description: 'Se concentrează pe povești', tips: ['Atenție crește'] },
  { id: 'sc_25_3', category: 'social-cognitive', ageMonths: 30, title: 'Joacă jocuri interactive', description: 'Joacă jocuri cu reguli simple', tips: ['Joc social crește'] },

  // 31-36 months
  { id: 'mg_31_1', category: 'motor-gross', ageMonths: 31, title: 'Urcă și coboară scări singur', description: 'Navigheaza scările cu ușă', tips: ['Încredere în mișcare'] },
  { id: 'mg_31_2', category: 'motor-gross', ageMonths: 33, title: 'Merge pe triciclu', description: 'Pedalează pe triciclu cu ajutor', tips: ['Coordonare avansată'] },
  { id: 'mg_31_3', category: 'motor-gross', ageMonths: 36, title: 'Fuge ușor, nu cade des', description: 'Mișcări motoare foarte bune', tips: ['Controlul se perfecționează'] },

  { id: 'mf_31_1', category: 'motor-fine', ageMonths: 31, title: 'Copia cercuri și cruci', description: 'Copia forme simple', tips: ['Pre-scris avansat'] },
  { id: 'mf_31_2', category: 'motor-fine', ageMonths: 33, title: 'Puzzle cu piese mai mici', description: 'Face puzzle cu 4-6 piese', tips: ['Problem solving'] },
  { id: 'mf_31_3', category: 'motor-fine', ageMonths: 36, title: 'Ține creion cum trebuie', description: 'Grip maturing pentru scris', tips: ['Pregătire pentru scris'] },

  { id: 'lang_31_1', category: 'language', ageMonths: 31, title: 'Spune 200-300 cuvinte', description: 'Vocabular vorbitor fluent', tips: ['Expunere continuă'] },
  { id: 'lang_31_2', category: 'language', ageMonths: 33, title: 'Propoziții cu 3-4 cuvinte', description: 'Fraze mai complexe', tips: ['Gramatică mai bună'] },
  { id: 'lang_31_3', category: 'language', ageMonths: 36, title: 'Încearcă cântece și ritmuri', description: 'Repetă versuri și melodii', tips: ['Memorie și limbaj'] },

  { id: 'sc_31_1', category: 'social-cognitive', ageMonths: 31, title: 'Pune întrebări "de ce"', description: 'Curiozitate expandată', tips: ['Gândire analitică'] },
  { id: 'sc_31_2', category: 'social-cognitive', ageMonths: 33, title: 'Joacă imaginativ deschis', description: 'Pretinde și creează povești', tips: ['Creativitate avansat'] },
  { id: 'sc_31_3', category: 'social-cognitive', ageMonths: 36, title: 'Recunoaște emoții în alții', description: 'Înțelege și răspunde la emoții', tips: ['Empatie incepe'] }
];

export const DEVELOPMENT_PRODUCTS: DevelopmentProduct[] = [
  // 0-3 months
  { title: 'Pătură de activitate', subtitle: 'Stimulare vizuală și audio', searchQuery: 'pătură activitate bebeluș', icon: 'toys', minAgeMonths: 0, maxAgeMonths: 6, category: ['motor-gross', 'motor-fine', 'social-cognitive'] },
  { title: 'Cărți cu textură', subtitle: 'Explorare tactilă', searchQuery: 'cărți cu textură bebeluș', icon: 'book', minAgeMonths: 0, maxAgeMonths: 12, category: ['motor-fine', 'social-cognitive'] },
  { title: 'Zornăitor de înalt contrast', subtitle: 'Viziune și apucare', searchQuery: 'zornăitor bebeluș', icon: 'toys', minAgeMonths: 1, maxAgeMonths: 6, category: ['motor-fine', 'social-cognitive'] },
  { title: 'Cușcă muzicală', subtitle: 'Stimulare audio', searchQuery: 'cușcă muzicală bebeluș', icon: 'music', minAgeMonths: 0, maxAgeMonths: 12, category: ['social-cognitive'] },

  // 4-6 months
  { title: 'Jucării de apucare', subtitle: 'Dezvoltare motor fine', searchQuery: 'jucării incizie bebeluș', icon: 'toys', minAgeMonths: 4, maxAgeMonths: 12, category: ['motor-fine'] },
  { title: 'Oglindă sigurantă pentru bebeluș', subtitle: 'Explorare de sine', searchQuery: 'oglindă bebeluș', icon: 'mirror', minAgeMonths: 4, maxAgeMonths: 18, category: ['social-cognitive'] },
  { title: 'Role și bale moi', subtitle: 'Motor gross și explorator', searchQuery: 'bale moi bebeluș', icon: 'ball', minAgeMonths: 4, maxAgeMonths: 12, category: ['motor-gross', 'motor-fine'] },

  // 7-12 months
  { title: 'Cuburi moi pentru stivuire', subtitle: 'Construire și coordonare', searchQuery: 'cuburi moi bebeluș', icon: 'toys', minAgeMonths: 6, maxAgeMonths: 18, category: ['motor-fine', 'social-cognitive'] },
  { title: 'Cărți cu imagini mari', subtitle: 'Dezvoltare limbaj', searchQuery: 'cărți bebeluș', icon: 'book', minAgeMonths: 6, maxAgeMonths: 18, category: ['language', 'social-cognitive'] },
  { title: 'Jucării cu sunete și butoane', subtitle: 'Cauza și efect', searchQuery: 'jucării sunete bebeluș', icon: 'toys', minAgeMonths: 6, maxAgeMonths: 18, category: ['motor-fine', 'social-cognitive'] },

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
