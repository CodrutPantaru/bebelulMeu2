#!/usr/bin/env node

const fs = require('fs');
const path = require('path');

const PROJECT_ROOT = path.join(__dirname, '..');
const ARTICLES_JSON_DIR = path.join(PROJECT_ROOT, 'src', 'assets', 'data');
const ARTICLES_TS_DIR = path.join(PROJECT_ROOT, 'src', 'app', 'data', 'articles');
const INDEX_FILE = path.join(ARTICLES_TS_DIR, 'index.ts');
const FIRST_NEW_ID = 115;
const PUBLISHED_DATE = '2026-05-18';
const AUTHOR = 'Echipa Editoriala Bebelul Meu';

const SOURCE_SETS = {
  general: [
    {
      label: "MedlinePlus - Children's Health",
      url: 'https://medlineplus.gov/childrenshealth.html',
      publisher: 'U.S. National Library of Medicine',
    },
    {
      label: 'HealthyChildren.org - Baby',
      url: 'https://www.healthychildren.org/English/ages-stages/baby/Pages/default.aspx',
      publisher: 'American Academy of Pediatrics',
    },
    {
      label: 'NHS - Your baby',
      url: 'https://www.nhs.uk/baby/',
      publisher: 'NHS',
    },
  ],
  feeding: [
    {
      label: 'CDC - Infant and Toddler Nutrition',
      url: 'https://www.cdc.gov/infant-toddler-nutrition/index.html',
      publisher: 'CDC',
    },
    {
      label: 'CDC - When, What, and How to Introduce Solid Foods',
      url: 'https://www.cdc.gov/infant-toddler-nutrition/foods-and-drinks/when-what-and-how-to-introduce-solid-foods.html',
      publisher: 'CDC',
    },
    {
      label: 'NHS - Your baby',
      url: 'https://www.nhs.uk/baby/',
      publisher: 'NHS',
    },
  ],
  safety: [
    {
      label: 'CDC - Choking Hazards',
      url: 'https://www.cdc.gov/infant-toddler-nutrition/foods-and-drinks/choking-hazards.html',
      publisher: 'CDC',
    },
    {
      label: 'HealthyChildren.org - Baby',
      url: 'https://www.healthychildren.org/English/ages-stages/baby/Pages/default.aspx',
      publisher: 'American Academy of Pediatrics',
    },
    {
      label: "MedlinePlus - Children's Health",
      url: 'https://medlineplus.gov/childrenshealth.html',
      publisher: 'U.S. National Library of Medicine',
    },
  ],
  development: [
    {
      label: 'CDC - Developmental Milestones',
      url: 'https://www.cdc.gov/act-early/milestones/index.html',
      publisher: 'CDC',
    },
    {
      label: 'CDC - Learn the Signs. Act Early.',
      url: 'https://www.cdc.gov/act-early/index.html',
      publisher: 'CDC',
    },
    {
      label: 'HealthyChildren.org - Baby',
      url: 'https://www.healthychildren.org/English/ages-stages/baby/Pages/default.aspx',
      publisher: 'American Academy of Pediatrics',
    },
  ],
};

const GROUPS = [
  {
    category: 'Respiratie & Febra',
    sourceSet: 'general',
    tags: ['respiratie bebelus', 'febra bebelus', 'semne de alarma'],
    summary:
      'La respiratie si febra conteaza starea generala, hidratarea, alimentatia si semnele de efort respirator, nu doar un simptom izolat.',
    monitor: [
      'Temperatura masurata corect si ora la care apare.',
      'Ritmul respiratiei si daca apar retrageri intre coaste, gemete sau culoare modificata.',
      'Cate mese accepta copilul si cate scutece ude are intr-o zi.',
      'Nivelul de energie: daca reactioneaza, se trezeste si poate fi consolat.',
      'Contextul: contact cu persoane bolnave, debut brusc, tuse, secretii sau eruptie.',
    ],
    safeActions: [
      'Pastreaza notite simple despre temperatura, mese, scutece si respiratie.',
      'Nu te baza pe aspectul extremitatilor pentru a decide gravitatea; priveste copilul per ansamblu.',
      'Evita supraincalzirea si imbraca bebelusul in straturi usor de ajustat.',
      'Suna pediatrul daca varsta este mica sau daca pattern-ul se schimba repede.',
    ],
    sameDay: [
      'Febra apare la un sugar foarte mic sau copilul pare vizibil schimbat.',
      'Respiratia este mai rapida decat de obicei si nu se linisteste dupa plans.',
      'Mesele scad clar sau scutecele ude sunt mai rare.',
      'Tusea, raguseala ori secretiile se asociaza cu oboseala marcata.',
      'Parintele simte ca simptomul nu seamana cu episoadele obisnuite ale copilului.',
    ],
    urgent: [
      'Respiratie grea, invinetire, pauze neobisnuite sau copil greu de trezit.',
      'Semne de deshidratare, plans fara lacrimi sau scutece ude foarte rare.',
      'Febra la sugar mic, stare generala alterata sau eruptie care nu se potriveste contextului.',
      'Orice episod in care copilul pare sa nu poata respira normal.',
    ],
    titles: [
      'Nas care curge la bebelus: ce urmaresti in primele zile',
      'Tuse uscata la bebelus: cand monitorizezi si cand ceri sfat',
      'Tuse productiva la bebelus: ce inseamna secretiile si starea generala',
      'Febra 38 la sugar: de ce varsta schimba decizia',
      'Febra dupa supraincalzire: cum diferentiezi contextul de boala',
      'Frisoane la bebelus: ce observi inainte sa tragi concluzii',
      'Respiratie zgomotoasa noaptea la bebelus: ce merita verificat',
      'Nas infundat si alaptare: cum protejezi mesele si hidratarea',
      'Stranut des la nou-nascut: ce este frecvent si ce nu ignori',
      'Buze uscate si febra la bebelus: semnele care conteaza',
      'Febra care revine seara: cum notezi pattern-ul pentru pediatru',
      'Maini reci si febra la bebelus: ce spune starea generala',
      'Tuse dupa masa la bebelus: cand poate fi reflux si cand altceva',
      'Secretii nazale galbene la bebelus: ce inseamna culoarea',
      'Bebelusul respira pe gura: cand este doar nas infundat',
      'Pauze scurte in respiratie la sugar: ce observi si cand actionezi',
      'Febra si eruptie la bebelus: cand combinatia merita evaluare',
      'Plans ragusit dupa raceala: ce urmaresti la respiratie',
      'Bebelus somnolent la raceala: cand somnul devine semn important',
      'Febra si pofta de mancare scazuta: cum urmaresti hidratarea',
      'Respiratie rapida dupa plans: cand revine la normal',
      'Congestie dupa baie la bebelus: cum verifici contextul',
      'Bebelusul tuseste in somn: ce notezi inainte de consult',
      'Nas infundat la doua luni: ce poate ajuta fara exces',
      'Febra si extremitati reci: cum privesti copilul per ansamblu',
    ],
  },
  {
    category: 'Hranire & Diversificare',
    sourceSet: 'feeding',
    tags: ['hranire bebelus', 'diversificare', 'alimentatie sugar'],
    summary:
      'La hranire conteaza cresterea, hidratarea, ritmul copilului si siguranta mesei mai mult decat o masa izolata sau o zi atipica.',
    monitor: [
      'Cate mese accepta copilul si daca refuzul se repeta sau este izolat.',
      'Scutecele ude, energia si starea generala dupa mese.',
      'Semnele de foame si satietate: intoarcerea capului, relaxarea, interesul pentru mancare.',
      'Textura, cantitatea si contextul mesei, mai ales in diversificare.',
      'Reactii repetate dupa un aliment nou, nu doar grimase sau scuipat la prima incercare.',
    ],
    safeActions: [
      'Pastreaza mesele calme si opreste-te cand copilul arata semne de satietate.',
      'Introdu alimentele noi intr-un ritm usor de urmarit, fara presiune.',
      'Alege forme si texturi potrivite dezvoltarii pentru a reduce riscul de inec.',
      'Nu schimba formula sau strategia de hranire pentru episoade izolate fara discutie medicala.',
    ],
    sameDay: [
      'Copilul refuza repetat mesele si scutecele ude se rareasca.',
      'Apar varsaturi repetate, somnolenta marcata sau semne de deshidratare.',
      'Exista reactie repetata dupa un aliment nou: umflare, urticarie, respiratie schimbata sau varsaturi.',
      'Greutatea stagneaza sau mesele devin constant tensionate.',
      'Parintele simte ca hranirea nu mai este doar o faza trecatoare.',
    ],
    urgent: [
      'Semne de inec, respiratie grea, umflare a fetei sau buzelor.',
      'Deshidratare, letargie sau refuz alimentar persistent la sugar mic.',
      'Varsaturi verzi, cu sange sau foarte fortate.',
      'Orice reactie alergica severa sau schimbare brusca a starii generale.',
    ],
    titles: [
      'Bebelusul adoarme la san: cand este normal si cand verifici transferul',
      'Pauze dese la biberon: semne de ritm prea rapid sau oboseala',
      'Refuzul sanului seara: ce poate schimba rutina meselor',
      'Lapte matern pompat: cum urmaresti cantitatea fara anxietate',
      'Formula ramasa in biberon: ce inseamna pentru urmatoarea masa',
      'Bebelusul cere mese foarte dese: puseu, confort sau foame reala',
      'Semne ca bebelusul s-a saturat: indicii mai utile decat gramajul',
      'Hranirea in puseu de crestere: cum ramai flexibil cateva zile',
      'Mese mai scurte brusc: ce observi inainte sa schimbi tot',
      'Biberon cu flux prea rapid: semne pe care le vezi la masa',
      'Introducerea texturilor: cum treci de la piure la bucati moi',
      'Bucati moi in diversificare: cum reduci riscul de inec',
      'Prima apa la masa: cand are sens si ce cantitati nu fortezi',
      'Bebelusul scuipa mancarea: invatare, textura sau refuz real',
      'Refuzul legumelor in diversificare: cum repeti fara presiune',
      'Gustari la 9 luni: cand ajuta si cand incurca mesele',
      'Proteine in diversificare: cum le introduci in portii mici',
      'Fructe acide la bebelus: ce urmaresti la piele si scaun',
      'Alimente bogate in fier: cum le adaugi in mese simple',
      'Program flexibil de mese la 6-8 luni: repere fara rigiditate',
      'Bebelusul se joaca cu mancarea: etapa de invatare sau lipsa de foame',
      'Trecerea de la piure la bucatele: semne ca bebelusul este pregatit',
      'Cana deschisa sau biberon: cum exersezi fara graba',
      'Masa in oras cu bebelusul: organizare, igiena si siguranta',
      'Refuzul alimentelor noi: cum diferentiezi neofobia de disconfort',
    ],
  },
  {
    category: 'Somn & Rutina',
    sourceSet: 'general',
    tags: ['somn bebelus', 'rutina bebelus', 'treziri nocturne'],
    summary:
      'Somnul se interpreteaza in contextul varstei, meselor, ferestrelor de veghe, mediului de somn si sigurantei, nu dupa o noapte izolata.',
    monitor: [
      'Orele de culcare, trezirile si durata somnurilor de zi.',
      'Ferestrele de veghe si semnele de oboseala sau suprastimulare.',
      'Mesele dinainte de somn si eventualul disconfort dupa ele.',
      'Mediul de somn: temperatura, lumina, zgomot si suprafata sigura.',
      'Simptome asociate: febra, tuse, nas infundat, eruptii sau durere.',
    ],
    safeActions: [
      'Pastreaza o rutina scurta si repetabila, usor de reluat si dupa zile atipice.',
      'Ajusteaza cate un element o data, ca sa vezi ce ajuta cu adevarat.',
      'Respecta regulile de somn sigur chiar daca bebelusul pare sa doarma mai bine altfel.',
      'Evita sa interpretezi orice trezire ca problema medicala daca starea generala este buna.',
    ],
    sameDay: [
      'Somnul se schimba brusc impreuna cu febra, tuse, respiratie grea sau alimentatie slaba.',
      'Bebelusul este greu de trezit sau mult mai somnolent decat de obicei.',
      'Trezirile se asociaza cu plans de durere sau refuz repetat al meselor.',
      'Exista stagnare in greutate ori semne de deshidratare.',
      'Parintele nu mai poate mentine conditii de somn sigur din cauza epuizarii.',
    ],
    urgent: [
      'Respiratie dificila, culoare schimbata sau copil greu de trezit.',
      'Somnolenta marcata impreuna cu febra sau refuz alimentar.',
      'Cadere, lovitura sau episod neobisnuit urmat de somn profund greu de intrerupt.',
      'Orice situatie in care siguranta somnului nu poate fi pastrata.',
    ],
    titles: [
      'Treziri la 45 de minute: ce pot spune ciclurile de somn',
      'Somnuri scurte ziua: cand sunt etapa si cand ajustezi rutina',
      'Ritual de culcare prea lung: cum il simplifici fara lupta',
      'Bebelusul adoarme doar leganat: cum reduci treptat dependenta',
      'Transferul in patut: de ce se trezeste si ce poti ajusta',
      'Somn agitat dupa vaccin: ce monitorizezi in aceeasi zi',
      'Plans la culcare: oboseala, stimulare sau disconfort',
      'Ora de culcare tarzie: cand programul impinge trezirile',
      'Somn in deplasare: cum pastrezi rutina fara rigiditate',
      'Treziri pentru suzeta: cand ajuta si cand fragmenteaza noaptea',
      'Lumina de veghe la bebelus: cand ajuta parintii si cand incurca',
      'Camera prea calda pentru somn: semne ca trebuie ajustata',
      'Somn dupa puseu de crestere: ce se poate schimba temporar',
      'Schimbarea numarului de somnuri: semne ca tranzitia a inceput',
      'Bebelusul se rostogoleste noaptea: ce ramane important pentru siguranta',
      'Treziri dese la 8 luni: rutina, separare si dezvoltare',
      'Somn intrerupt de dentitie: ce nu pui automat pe seama dintilor',
      'Rutina dupa vacanta: cum revii fara schimbari bruste',
      'Zi cu somn pierdut: cum repari seara fara supracorectare',
      'Trezire dupa 20 de minute: ce verifici la adormire',
      'Bebelusul adoarme la san: cand este confort si cand poate fi utila rutina',
      'Tranzitia de la trei somnuri la doua: repere practice',
      'Mutarea in camera proprie: semne de pregatire si siguranta',
      'Program de somn la 10 luni: cum pastrezi flexibilitatea',
      'Somn foarte lung ziua: cand il lasi si cand verifici contextul',
    ],
  },
  {
    category: 'Digestie & Scaun',
    sourceSet: 'general',
    tags: ['digestie bebelus', 'scaun bebelus', 'burtica'],
    summary:
      'Digestia se evalueaza prin evolutia in timp, hidratare, confort, alimentatie si semne de alarma, nu printr-un singur scaun sau episod.',
    monitor: [
      'Frecventa scaunelor si cum se schimba fata de obiceiul copilului.',
      'Consistenta, culoarea si prezenta mucusului, sangelui sau mirosului neobisnuit.',
      'Mesele, alimentele noi, formula si eventualele medicamente recente.',
      'Scutecele ude, energia si confortul dupa masa.',
      'Varsaturi, febra, balonare severa sau plans inconsolabil.',
    ],
    safeActions: [
      'Noteaza contextul timp de cateva zile, mai ales dupa alimente sau schimbari de rutina.',
      'Protejeaza hidratarea si nu forta mesele daca bebelusul refuza temporar.',
      'Nu folosi tratamente, ceaiuri sau suplimente fara indicatia pediatrului.',
      'Discuta cu medicul daca pattern-ul se repeta sau se asociaza cu crestere slaba.',
    ],
    sameDay: [
      'Apar sange, scaun foarte deschis la culoare, scaun negru neexplicat sau mucus persistent.',
      'Diareea ori varsaturile reduc scutecele ude sau copilul devine somnolent.',
      'Constipatia vine cu durere importanta, abdomen tensionat sau refuz alimentar.',
      'Refluxul, gazele sau balonarea afecteaza constant mesele.',
      'Simptomul apare la un sugar foarte mic ori starea generala se schimba.',
    ],
    urgent: [
      'Varsaturi verzi, in jet, cu sange sau copil greu de trezit.',
      'Semne de deshidratare ori scutece ude foarte rare.',
      'Abdomen tare, dureros, cu plans intens sau stare alterata.',
      'Sange in scaun impreuna cu febra, letargie sau alimentatie slaba.',
    ],
    titles: [
      'Gaze dupa fiecare masa: ce poate fi normal si ce merita schimbat',
      'Burtica tare seara: cand este acumulare de gaze si cand suni medicul',
      'Scaun cu miros puternic la bebelus: ce urmaresti in context',
      'Scaun cu spuma: cand conteaza alimentatia si hidratarea',
      'Scaun apos ocazional: diferenta dintre variatie si diaree',
      'Constipatie la formula: ce observi inainte sa schimbi laptele',
      'Constipatie la bebelus alaptat: cand rar nu inseamna automat problema',
      'Diaree dupa antibiotic: ce discuti rapid cu pediatrul',
      'Varsaturi dupa tuse: cand episodul ramane izolat',
      'Sughit dupa masa: cand este parte din rutina digestiva',
      'Ragaieli greu de scos: cum ajustezi pauzele la masa',
      'Balonare la diversificare: ce alimente si texturi notezi',
      'Scaun cu bucati de mancare: ce poate fi normal in diversificare',
      'Schimbarea culorii scaunului: cand conteaza nuanta',
      'Mucus dupa raceala in scaun: ce urmaresti cateva zile',
      'Dureri de burta noaptea: ce legatura poate avea cu mesele',
      'Crampe la diversificare: cum introduci mai lent alimentele',
      'Bebelusul impinge si se inroseste: efort normal sau constipatie',
      'Scaun rar la formula: cand ritmul cere evaluare',
      'Reflux la somn: siguranta ramane mai importanta decat pozitia',
      'Lapte branzit eliminat: ce inseamna regurgitatia dupa masa',
      'Varsaturi in masina: rau de miscare sau alt context',
      'Refuzul meselor dupa gastroenterita: cum revii gradual',
      'Hidratare dupa episoade de diaree: semne utile pentru parinti',
      'Gazele si pozitiile de confort: ce ajuta fara sa fortezi',
    ],
  },
  {
    category: 'Piele & Eruptii',
    sourceSet: 'general',
    tags: ['piele bebelus', 'eruptie bebelus', 'iritatie'],
    summary:
      'La piele conteaza distributia, evolutia, febra, umflarea, disconfortul si starea generala, nu doar aspectul unei pete izolate.',
    monitor: [
      'Unde apare modificarea si daca se extinde sau se retrage.',
      'Daca exista febra, umflare, secretii, durere sau copilul pare afectat.',
      'Contacte recente: caldura, haine, detergent, saliva, alimente noi sau plasturi.',
      'Cat de mult se scarpina sau cat de tare il deranjeaza zona.',
      'Cum arata pielea dupa baie, schimbarea scutecului sau aplicarea produselor.',
    ],
    safeActions: [
      'Foloseste produse blande si evita schimbarea mai multor lucruri in aceeasi zi.',
      'Pastreaza zona curata si uscata cand este vorba de pliuri sau scutec.',
      'Fotografiaza evolutia daca vrei sa arati pediatrului cum s-a schimbat.',
      'Nu aplica creme medicamentoase fara recomandare, mai ales pe suprafete mari.',
    ],
    sameDay: [
      'Eruptia vine cu febra, stare generala proasta sau copil greu de consolat.',
      'Zona este umflata, calda, dureroasa ori are secretii.',
      'Urticaria se repeta dupa un aliment sau medicament.',
      'Eruptia se extinde rapid sau apar basici neobisnuite.',
      'Pielea afectata interfereaza cu somnul, mesele sau hidratarea.',
    ],
    urgent: [
      'Eruptie cu respiratie grea, umflare a fetei sau buzelor.',
      'Puncte/pete care nu se albesc la apasare impreuna cu stare alterata.',
      'Semne de infectie extinsa, febra mare sau copil foarte somnolent.',
      'Basici extinse, piele foarte dureroasa sau deshidratare.',
    ],
    titles: [
      'Piele aspra pe obraji la bebelus: uscaciune, saliva sau eczema',
      'Roseata in pliuri: cum previi umezeala si iritatia',
      'Bubite dupa caldura: ce schimbi prima data in rutina',
      'Pete rosii dupa baie: temperatura apei, produse si piele sensibila',
      'Iritatie de la saliva: cum protejezi zona barbiei',
      'Eczema pe maini la bebelus: ce observi si cand ceri sfat',
      'Piele uscata iarna: rutina blanda fara exces de produse',
      'Iritatie sub barbie: pliuri, lapte si umezeala',
      'Unghii care zgarie pielea: prevenire si ingrijire simpla',
      'Zgarieturi pe fata: cand sunt superficiale si cand nu',
      'Bube mici pe trunchi: caldura, haine sau alt context',
      'Coji pe sprancene: cand seamana cu dermatita seboreica',
      'Roseata dupa plasture: iritatie locala sau alergie de contact',
      'Piele marmorata la bebelus: temperatura si starea generala',
      'Vanatai la bebelus: cand trebuie discutate rapid',
      'Muscaturi de tantari: ce este normal si ce nu',
      'Iritatie de la detergent: cum testezi schimbarea fara haos',
      'Piele rosie in zona scutecului: cand schimbi rutina',
      'Cruste galbene pe scalp: ingrijire blanda si limite',
      'Pete albe pe piele: cand doar observi si cand intrebi medicul',
      'Basici mici la caldura: cum reduci supraincalzirea',
      'Piele iritata dupa piscina: clor, dus si hidratare cutanata',
      'Maini crapate la bebelus: frig, saliva si spalari dese',
      'Urticarie dupa aliment nou: ce notezi si cand nu astepti',
      'Bubite in jurul gurii: saliva, alimente acide sau eruptie',
    ],
  },
  {
    category: 'Nou-nascut & Primele Saptamani',
    sourceSet: 'general',
    tags: ['nou nascut', 'primele saptamani', 'ingrijire bebelus'],
    summary:
      'La nou-nascut, multe semne sunt parte din adaptare, dar alimentatia, hidratarea, respiratia si starea generala trebuie urmarite atent.',
    monitor: [
      'Numarul de mese, scutecele ude si scaunele fata de varsta copilului.',
      'Starea de alerta: daca se trezeste pentru mese si reactioneaza la stimulare blanda.',
      'Respiratia, culoarea pielii si temperatura.',
      'Evolutia buricului, pielii si icterului daca exista.',
      'Schimbarile bruste fata de ziua anterioara.',
    ],
    safeActions: [
      'Pastreaza notite simple in primele saptamani, mai ales despre mese si scutece.',
      'Foloseste reguli de somn sigur si evita improvizatiile pentru confort temporar.',
      'Pregateste intrebarile pentru consult, ca sa nu te bazezi pe memorie obosita.',
      'Cere ajutor rapid cand instinctul iti spune ca bebelusul este diferit de obicei.',
    ],
    sameDay: [
      'Nou-nascutul mananca mult mai putin, se trezeste greu sau uda mai putine scutece.',
      'Respiratia, culoarea sau temperatura par neobisnuite.',
      'Buricul devine rosu, umflat, dureros sau cu miros/secretii.',
      'Icterul se accentueaza sau copilul devine mai somnolent.',
      'Plansul este inconsolabil si nu seamana cu agitatia obisnuita.',
    ],
    urgent: [
      'Respiratie grea, invinetire, copil greu de trezit.',
      'Febra sau temperatura scazuta la nou-nascut.',
      'Semne de deshidratare, refuz alimentar sau letargie.',
      'Convulsii, plans neobisnuit de ascutit sau stare generala clar alterata.',
    ],
    titles: [
      'Prima saptamana acasa cu nou-nascutul: ce urmaresti zilnic',
      'Scutece ude la nou-nascut: reper simplu pentru hidratare',
      'Somn mult la nou-nascut: cand este normal si cand verifici mesele',
      'Plans seara la nou-nascut: oboseala, foame sau disconfort',
      'Stranut la nou-nascut: adaptare sau semn de raceala',
      'Sughit la nou-nascut: cand este frecvent si cand conteaza contextul',
      'Cordon ombilical umed: ce este normal in vindecare',
      'Buric usor rosu: cand observi si cand ceri consult',
      'Icter usor acasa: ce monitorizezi intre controale',
      'Maini si picioare reci la nou-nascut: temperatura si culoare',
      'Piele care se descuameaza la nou-nascut: ingrijire fara exces',
      'Pierdere initiala in greutate: ce discuti la control',
      'Mese nocturne la nou-nascut: de ce sunt importante',
      'Pozitia capului in patut: somn sigur si prevenirea turtirii',
      'Ochii care lacrimeaza la nou-nascut: canal lacrimal sau iritatie',
      'Raguseala dupa plans: cand se linisteste si cand urmaresti respiratia',
      'Tremur fin al mainilor: ce poate fi adaptare normala',
      'Fontanela observata de parinti: ce este normal si ce nu',
      'Eructatii dupa masa la nou-nascut: cand ajuta pauzele',
      'Bebelusul tresare in somn: reflexe si siguranta',
      'Prima baie acasa: temperatura, durata si calm',
      'Temperatura camerei pentru nou-nascut: cum eviti supraincalzirea',
      'Vizitatori in primele saptamani: protectia rutinei si a sanatatii',
      'Semne de foame la nou-nascut: indicii timpurii inainte de plans',
      'Consultul de o luna: ce intrebari merita pregatite',
    ],
  },
  {
    category: 'Siguranta & Ingrijire',
    sourceSet: 'safety',
    tags: ['siguranta bebelus', 'ingrijire bebelus', 'preventie'],
    summary:
      'Siguranta inseamna rutine simple, mediu previzibil si eliminarea riscurilor evidente inainte ca bebelusul sa ajunga la ele.',
    monitor: [
      'Ce s-a schimbat in mobilitatea copilului: rostogolire, tarare, ridicare.',
      'Obiecte mici, cabluri, margini, suprafete inalte si produse la indemana.',
      'Contextul de masa, baie, somn si transport.',
      'Oboseala adultului, care poate schimba atentia si deciziile.',
      'Locurile noi: masina, vizite, vacante sau casa altcuiva.',
    ],
    safeActions: [
      'Pregateste mediul inainte de rutina, nu in timp ce tii bebelusul in brate.',
      'Pastreaza obiectele riscante inchise, sus sau in afara camerei.',
      'Respecta instructiunile produselor de siguranta si verifica periodic potrivirea.',
      'Alege solutii simple, repetabile, pe care orice adult din casa le poate urma.',
    ],
    sameDay: [
      'A avut loc o cazatura, lovitura sau episod de inec chiar daca pare sa fi trecut.',
      'Bebelusul a avut acces la medicamente, substante sau obiecte mici.',
      'Apar varsaturi, somnolenta, plans neobisnuit sau respiratie schimbata dupa un incident.',
      'Exista arsura, taietura, muscatura sau rana care nu pare superficiala.',
      'Nu esti sigur daca un produs sau o situatie este sigura pentru varsta copilului.',
    ],
    urgent: [
      'Ingestie posibila de medicamente, substante sau obiecte periculoase.',
      'Innecare, respiratie dificila sau culoare schimbata.',
      'Lovitura la cap cu somnolenta, varsaturi, convulsii sau comportament neobisnuit.',
      'Arsura extinsa, rana profunda sau sangerare care nu se opreste.',
    ],
    titles: [
      'Siguranta in carucior: centuri, frane si lucruri puse corect',
      'Ham in scaunul auto: verificari simple inainte de drum',
      'Haine groase in scoica: de ce pot schimba potrivirea centurilor',
      'Jucarii in patut: ce pastrezi afara pentru somn sigur',
      'Cabluri si incarcatoare: cum reduci riscul cand bebelusul se taraste',
      'Masa de infasat: prevenirea caderilor in cateva secunde',
      'Baia fara risc: pregatire inainte sa pui copilul in apa',
      'Temperatura apei la baie: cum verifici fara graba',
      'Medicamente in casa: unde le tii cand copilul devine mobil',
      'Produse de curatenie: reguli simple pentru dulapuri si baie',
      'Prevenirea inecului cu alimente: forme si texturi de evitat',
      'Bucati sigure in diversificare: cum tai mancarea pentru varsta',
      'Vizite in locuri aglomerate: cum reduci expunerea in sezonul rece',
      'Protectie solara la bebelus: umbra, haine si intervale potrivite',
      'Geanta de urgenta pentru bebelus: ce merita sa ai la indemana',
      'Plan pentru febra noaptea: informatii pregatite din timp',
      'Monitor video pentru bebelus: utilitate, limite si siguranta',
      'Prize si mobilier: ce securizezi inainte de tarare',
      'Cazaturi de pe canapea: ce faci in primele minute',
      'Aspirator nazal si igiena: cum eviti excesul',
      'Sterilizarea obiectelor: ce este util si ce devine inutil',
      'Termometru pentru bebelus: cum obtii masuratori mai coerente',
      'Calatorii cu masina: pauze, temperatura si organizare',
      'Somn in deplasare sigur: ce nu improvizezi',
      'Trusa de ingrijire acasa: ce pastrezi si ce nu folosesti fara medic',
    ],
  },
  {
    category: 'Dezvoltare & Monitorizare',
    sourceSet: 'development',
    tags: ['dezvoltare bebelus', 'achizitii bebelus', 'milestones'],
    summary:
      'Dezvoltarea se urmareste prin progres in timp si prin discutii la controale, nu prin comparatii rigide intre copii.',
    monitor: [
      'Ce abilitati apar, se consolideaza sau dispar fata de luna anterioara.',
      'Cum foloseste copilul privirea, sunetele, mainile, postura si miscarea.',
      'Daca exista prematuritate sau context medical care cere varsta corectata.',
      'Cum raspunde la interactiune, joaca si rutina zilnica.',
      'Orice regres, stagnare sau diferenta clara intre parti ale corpului.',
    ],
    safeActions: [
      'Ofera timp de joaca pe podea, supravegheat si adaptat varstei.',
      'Repeta activitati simple, fara presiune si fara a forta pozitii.',
      'Noteaza achizitiile si intrebarile pentru consultul pediatric.',
      'Cere evaluare cand exista ingrijorare persistenta, nu astepta doar comparand cu alti copii.',
    ],
    sameDay: [
      'Apare regres: copilul pierde o abilitate pe care o folosea clar.',
      'Exista asimetrie persistenta, rigiditate, moliciune marcata sau lipsa de reactie.',
      'Nu raspunde la sunete, privire sau interactiune asa cum o facea inainte.',
      'Alimentatia, somnul sau starea generala se schimba impreuna cu dezvoltarea.',
      'Parintele are ingrijorari repetate la mai multe activitati zilnice.',
    ],
    urgent: [
      'Regres brusc impreuna cu somnolenta, convulsii sau stare alterata.',
      'Slabiciune evidenta pe o parte, pierdere de tonus sau reactie neobisnuita dupa lovitura.',
      'Copilul este greu de trezit sau nu interactioneaza ca de obicei.',
      'Orice schimbare neurologica brusca sau episod care sperie familia.',
    ],
    titles: [
      'Rostogolirea la bebelus: cum urmaresti progresul fara comparatii',
      'Timp pe burtica: cum il introduci cand bebelusul protesteaza',
      'Prinderea jucariilor: ce spune despre coordonare',
      'Contact vizual la bebelus: cand observi si cand intrebi medicul',
      'Zambetul social: de ce este un reper de interactiune',
      'Gangurit si sunete: cum incurajezi comunicarea timpurie',
      'Statul in sezut: de ce nu trebuie fortat prea devreme',
      'Tararea: variante normale si semne de urmarit',
      'Ridicatul in picioare: siguranta si pregatirea mediului',
      'Primii pasi: cum protejezi explorarea fara presiune',
      'Preferinta pentru o mana la bebelus: cand merita discutata',
      'Raspunsul la nume: cum il observi in rutina',
      'Jocuri de ascuns: ce sustin in dezvoltarea sociala',
      'Anxietatea de separare: etapa normala sau stres intens',
      'Imitarea sunetelor: cum o stimulezi prin joaca simpla',
      'Aratatul cu degetul: comunicare inainte de cuvinte',
      'Motricitate fina: de la apucat la transfer intre maini',
      'Coordonare mana-gura: explorare normala si siguranta',
      'Joaca pe podea: spatiu sigur pentru achizitii',
      'Intarziere in achizitii: cum pregatesti discutia cu medicul',
      'Varsta corectata la prematuri: cum interpretezi reperele',
      'Stimulare fara presiune: activitati scurte si repetate',
      'Cand ceri evaluare pentru dezvoltare: semne care nu se amana',
      'Jurnal de dezvoltare: ce notezi intre controalele pediatrice',
      'Semnale de regres: cand o abilitate pierduta conteaza',
    ],
  },
];

function main() {
  const specs = GROUPS.flatMap((group) =>
    group.titles.map((title) => ({
      ...group,
      title,
    }))
  );

  if (specs.length !== 200) {
    throw new Error(`Expected 200 article specs, got ${specs.length}`);
  }

  const existingSlugs = new Set(loadExistingSlugs());
  const createdSlugs = new Set();

  specs.forEach((spec, index) => {
    const id = FIRST_NEW_ID + index;
    const slug = uniqueSlug(slugify(spec.title), existingSlugs, createdSlugs);
    const article = buildArticle(id, slug, spec, index);
    fs.writeFileSync(
      path.join(ARTICLES_JSON_DIR, `article-${id}.json`),
      `${JSON.stringify(article, null, 2)}\n`,
      'utf8'
    );
  });

  regenerateArticleDataFiles();
  regenerateArticleIndex();

  console.log(`Generated ${specs.length} article JSON files and refreshed article imports.`);
}

function buildArticle(id, slug, spec, index) {
  const shortTopic = spec.title.split(':')[0].toLowerCase();
  const sourceSet = SOURCE_SETS[spec.sourceSet] || SOURCE_SETS.general;
  const groupTag = spec.category.toLowerCase().replace(/\s*&\s*/g, ' ');

  return {
    id,
    title: spec.title,
    slug,
    excerpt: `${
      spec.title.split(':')[0]
    } poate fi interpretat corect doar in contextul varstei, starii generale, hidratarii si evolutiei pe cateva ore sau zile.`,
    category: spec.category,
    readTime: '7-10 min',
    publishedDate: PUBLISHED_DATE,
    author: AUTHOR,
    tags: unique([...spec.tags, groupTag, shortTopic.replace(/[^a-z0-9 ]/g, '').trim()]).slice(
      0,
      6
    ),
    relatedArticles: relatedForCategory(spec.category, index),
    answerSummary: spec.summary,
    review: {
      lastReviewed: PUBLISHED_DATE,
      reviewedBy: 'Echipa editoriala Bebelul Meu',
      methodology:
        'Sinteza educationala bazata pe surse institutionale pediatrice si de sanatate publica; continutul nu inlocuieste evaluarea medicala.',
    },
    references: sourceSet,
    faq: [
      {
        question: `Este mereu motiv de urgenta cand apare ${shortTopic}?`,
        answer:
          'Nu intotdeauna. Conteaza varsta, starea generala, respiratia, hidratarea, alimentatia si daca simptomul se agraveaza sau se repeta.',
      },
      {
        question: 'Ce notez ca sa ajut pediatrul?',
        answer:
          'Noteaza ora aparitiei, durata, mesele, scutecele ude, temperatura daca exista, simptomele asociate si ce s-a schimbat fata de obiceiul copilului.',
      },
      {
        question: 'Cand nu mai astept acasa?',
        answer:
          'Nu astepta daca apar respiratie grea, copil greu de trezit, deshidratare, varsaturi neobisnuite, sange, febra la sugar mic sau stare generala clar alterata.',
      },
    ],
    content: buildContentBlocks(spec, shortTopic),
  };
}

function buildContentBlocks(spec, shortTopic) {
  return [
    {
      type: 'heading',
      level: 2,
      content: 'De ce contextul conteaza',
    },
    {
      type: 'paragraph',
      content: `Cand observi ${shortTopic}, primul impuls este sa cauti o explicatie rapida. La bebelusi, acelasi semn poate avea sensuri diferite in functie de varsta, mese, somn, hidratare si starea generala.`,
    },
    {
      type: 'paragraph',
      content:
        'Un episod izolat, la un copil vioi si bine hidratat, se interpreteaza diferit fata de un simptom care se repeta, se agraveaza sau vine impreuna cu respiratie modificata, refuz alimentar ori somnolenta neobisnuita.',
    },
    {
      type: 'heading',
      level: 2,
      content: 'Cum separi o variatie de un semn de alarma',
    },
    {
      type: 'table',
      table: {
        headers: ['Situatie', 'Ce poate insemna', 'Pas util'],
        rows: [
          [
            'Copilul ramane vioi, mananca si uda scutece',
            'Poate fi o variatie de rutina',
            'Monitorizezi fara schimbari bruste',
          ],
          [
            'Simptomul se repeta, dar starea generala este buna',
            'Merita notat pentru urmatorul control',
            'Urmaresti pattern-ul 24-48 de ore',
          ],
          [
            'Apar mese slabe, disconfort important sau somn neobisnuit',
            'Poate cere discutie medicala',
            'Suni pediatrul in aceeasi zi',
          ],
          [
            'Respiratie grea, deshidratare, sange, letargie sau schimbare brusca',
            'Semn de alarma',
            'Ceri evaluare rapida',
          ],
        ],
      },
    },
    {
      type: 'heading',
      level: 2,
      content: 'Ce monitorizezi acasa',
    },
    {
      type: 'list',
      ordered: false,
      items: spec.monitor,
    },
    {
      type: 'heading',
      level: 2,
      content: 'Ce poti face fara sa fortezi lucrurile',
    },
    {
      type: 'list',
      ordered: false,
      items: spec.safeActions,
    },
    {
      type: 'heading',
      level: 2,
      content: 'Cand suni pediatrul in aceeasi zi',
    },
    {
      type: 'list',
      ordered: false,
      items: spec.sameDay,
    },
    {
      type: 'heading',
      level: 2,
      content: 'Cand mergi la urgenta',
    },
    {
      type: 'list',
      ordered: false,
      items: spec.urgent,
    },
    {
      type: 'blockquote',
      content: `Acest articol este educational. Pentru ${shortTopic}, decizia corecta se bazeaza pe copilul real din fata ta: varsta, respiratie, hidratare, alimentatie, energie si evolutie in timp.`,
    },
  ];
}

function relatedForCategory(category, index) {
  const pools = {
    'Respiratie & Febra': [10, 54, 57, 60, 61, 62, 63, 64],
    'Hranire & Diversificare': [3, 6, 14, 15, 16, 41, 46, 49],
    'Somn & Rutina': [4, 24, 25, 26, 42, 50, 97, 98],
    'Digestie & Scaun': [8, 21, 22, 52, 53, 58, 79, 109],
    'Piele & Eruptii': [9, 18, 65, 66, 67, 68, 69, 70],
    'Nou-nascut & Primele Saptamani': [71, 72, 73, 74, 75, 76, 77, 78],
    'Siguranta & Ingrijire': [19, 28, 29, 30, 31, 32, 33, 34],
    'Dezvoltare & Monitorizare': [1, 5, 13, 17, 89, 90, 91, 92],
  };
  const pool = pools[category] || [1, 2, 3, 4];
  return unique([
    pool[index % pool.length],
    pool[(index + 2) % pool.length],
    pool[(index + 5) % pool.length],
  ]).slice(0, 3);
}

function regenerateArticleDataFiles() {
  const ids = getArticleIdsFromJson();
  ids.forEach((id) => {
    const file = path.join(ARTICLES_TS_DIR, `article-${id}.data.ts`);
    if (fs.existsSync(file)) {
      return;
    }
    const constant = `ARTICLE_${id}_DATA`;
    const content = `import { Article } from '../../models/article.model';\nimport article from '../../../assets/data/article-${id}.json';\n\nexport const ${constant}: Article = article as Article;\n`;
    fs.writeFileSync(file, content, 'utf8');
  });
}

function regenerateArticleIndex() {
  const ids = getArticleIdsFromJson();
  const imports = ids
    .map((id) => `import { ARTICLE_${id}_DATA } from './article-${id}.data';`)
    .join('\n');
  const entries = ids.map((id) => `  ARTICLE_${id}_DATA,`).join('\n');

  const content = `// Auto-generated file - do not edit manually\nimport { Article } from '../../models/article.model';\n\n${imports}\n\nexport const ALL_ARTICLES: Article[] = [\n${entries}\n];\n\nexport function getArticleById(id: number): Article | undefined {\n  return ALL_ARTICLES.find((a) => a.id === id);\n}\n\nexport function getArticleBySlug(slug: string): Article | undefined {\n  return ALL_ARTICLES.find((a) => a.slug === slug);\n}\n`;

  fs.writeFileSync(INDEX_FILE, content, 'utf8');
}

function getArticleIdsFromJson() {
  return fs
    .readdirSync(ARTICLES_JSON_DIR)
    .map((file) => file.match(/^article-(\d+)\.json$/)?.[1])
    .filter(Boolean)
    .map(Number)
    .sort((left, right) => left - right);
}

function loadExistingSlugs() {
  return fs
    .readdirSync(ARTICLES_JSON_DIR)
    .filter((file) => /^article-\d+\.json$/.test(file))
    .map((file) => {
      try {
        return JSON.parse(fs.readFileSync(path.join(ARTICLES_JSON_DIR, file), 'utf8')).slug;
      } catch {
        return null;
      }
    })
    .filter(Boolean);
}

function uniqueSlug(baseSlug, existingSlugs, createdSlugs) {
  let slug = baseSlug;
  let suffix = 2;
  while (existingSlugs.has(slug) || createdSlugs.has(slug)) {
    slug = `${baseSlug}-${suffix}`;
    suffix += 1;
  }
  createdSlugs.add(slug);
  return slug;
}

function slugify(text) {
  return text
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/&/g, ' si ')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

function unique(values) {
  return [...new Set(values.filter(Boolean))];
}

main();
