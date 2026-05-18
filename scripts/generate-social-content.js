const fs = require('fs');
const path = require('path');

const root = path.resolve(__dirname, '..');
const marketingRoot = path.join(root, 'marketing');
const languages = ['ro', 'en'];

const features = [
  {
    id: '01-overview',
    title: { ro: 'Overview', en: 'Overview' },
    twitter: {
      ro: 'Bebelul Meu nu încearcă să-ți spună cum să fii părinte. Îți dă doar un loc clar pentru lucrurile pe care oricum le notezi: mese, somn, scutece, temperatură, medicamente și creștere. Mai puține note pierdute, mai mult context când ai nevoie.',
      en: 'Bebelul Meu is not here to tell you how to parent. It gives you one clear place for things you already track: feeds, sleep, diapers, temperature, meds and growth. Fewer lost notes, more context when you need it.',
    },
    alt: {
      ro: 'Screenshot din dashboardul aplicației Bebelul Meu, cu profilul copilului, acțiuni rapide și acces la funcții precum hrănire, somn, scutece și monitorizarea sănătății.',
      en: 'Screenshot of the Bebelul Meu dashboard, showing the child profile, quick actions, and access to features such as feeding, sleep, diapers and health tracking.',
    },
    facebook: {
      ro: `Am construit Bebelul Meu pentru părinții care vor ordine fără încă o aplicație complicată.

Poți nota mesele, somnul, scutecele, temperatura, medicamentele și măsurătorile copilului într-un singur loc. Nu înlocuiește medicul și nu promite minuni. Doar îți păstrează contextul, ca să nu trebuiască să-l reconstruiești din memorie când ai nevoie de el.

Util mai ales în zilele în care se întâmplă prea multe deodată.`,
      en: `We built Bebelul Meu for parents who want a little more order without another complicated app.

You can track feeds, sleep, diapers, temperature, medication and growth in one place. It does not replace medical advice and it does not promise miracles. It simply keeps the context together, so you do not have to rebuild it from memory when you need it.

Especially useful on the days when everything happens at once.`,
    },
    tiktok: {
      caption: {
        ro: 'Un loc calm pentru lucrurile pe care oricum le notezi zilnic. #BebelulMeu #parenting #bebeluși',
        en: 'A calmer place for the things you already track every day. #BebelulMeu #parenting #babytracker',
      },
      script: {
        ro: `Voice-over:
"Nu ai nevoie de încă un lucru care să te streseze.
Ai nevoie de un loc simplu unde să vezi ce s-a întâmplat azi: mese, somn, scutece, temperatură, medicamente și creștere.
Bebelul Meu păstrează contextul într-un singur loc."

Text pe ecran:
"Mai puține notițe pierdute. Mai mult context."`,
        en: `Voice-over:
"You do not need one more thing that makes parenting feel heavier.
You need a simple place to see what happened today: feeds, sleep, diapers, temperature, meds and growth.
Bebelul Meu keeps the context in one place."

On-screen text:
"Fewer lost notes. More context."`,
      },
      shots: {
        ro: `0-2s: Arată dashboardul cu profilul copilului.
2-5s: Zoom pe cardurile rapide: hrană, scutec, somn.
5-8s: Scroll scurt către Instrumente.
8-12s: Încheie cu logo/numele aplicației și textul "Un loc pentru rutina zilnică."`,
        en: `0-2s: Show the dashboard with the child profile.
2-5s: Zoom into quick cards: feeding, diaper, sleep.
5-8s: Short scroll toward the tools section.
8-12s: End with the app name and "One place for the daily routine."`,
      },
    },
  },
  {
    id: '02-somn',
    title: { ro: 'Somn', en: 'Sleep' },
    twitter: {
      ro: 'Somnul se schimbă de la o săptămână la alta. În Bebelul Meu poți vedea rapid orele, episoadele și calitatea somnului, fără să cauți prin mesaje sau notițe când te întreabă medicul cum a fost ultima perioadă.',
      en: 'Baby sleep changes fast. In Bebelul Meu you can see hours, naps and sleep quality in one place, so you are not digging through messages when you need to remember how the last few days went.',
    },
    alt: {
      ro: 'Screenshot cu pagina de somn din Bebelul Meu, unde apar rezumate, grafice și istoricul episoadelor de somn ale copilului.',
      en: 'Screenshot of the sleep page in Bebelul Meu, showing sleep summaries, progress and recent sleep entries.',
    },
    facebook: {
      ro: `Somnul bebelușului nu arată la fel în fiecare zi, iar asta poate face greu de urmărit ce s-a schimbat.

În Bebelul Meu poți nota episoadele de somn și poți vedea totalul pe zi, calitatea somnului și istoricul recent. Nu trebuie să fie perfect. Important este să ai o imagine mai clară când vrei să înțelegi rutina sau când discuți cu pediatrul.

Un mic jurnal poate reduce mult haosul.`,
      en: `Baby sleep does not look the same every day, which makes it hard to remember what changed.

In Bebelul Meu you can log sleep sessions and see the daily total, sleep quality and recent history. It does not have to be perfect. The point is to have a clearer picture when you want to understand the routine or talk to the pediatrician.

A small log can reduce a lot of chaos.`,
    },
    tiktok: {
      caption: {
        ro: 'Când somnul se schimbă, istoricul ajută. #somnbebelus #BebelulMeu #parinti',
        en: 'When baby sleep changes, the history helps. #babysleep #BebelulMeu #parenting',
      },
      script: {
        ro: `Voice-over:
"A dormit bine sau doar mi s-a părut?
În loc să ghicești, notezi episoadele de somn și vezi totalul pe zi.
Nu pentru perfecțiune. Pentru claritate."

Text pe ecran:
"Somn: total, episoade, istoric."`,
        en: `Voice-over:
"Did the baby sleep well, or does it just feel that way?
Instead of guessing, log the sleep sessions and see the daily total.
Not for perfection. For clarity."

On-screen text:
"Sleep: total, sessions, history."`,
      },
      shots: {
        ro: `0-2s: Deschide pagina Somn.
2-5s: Arată cardul cu totalul de azi.
5-8s: Pan către progres/istoric.
8-12s: Text final: "Când ești obosit, contextul contează."`,
        en: `0-2s: Open the Sleep page.
2-5s: Show today's total sleep card.
5-8s: Pan toward progress/history.
8-12s: Final text: "When you are tired, context matters."`,
      },
    },
  },
  {
    id: '03-medicamente',
    title: { ro: 'Medicamente', en: 'Medication' },
    twitter: {
      ro: 'Pentru medicamente, detaliile mici contează: ce ai deschis, cât mai ai, când expiră și ce dozaj ai notat. Bebelul Meu le ține într-un singur loc, ca să nu te bazezi doar pe memorie în zilele aglomerate.',
      en: 'For baby meds, small details matter: what is open, how much is left, when it expires and the dose you noted. Bebelul Meu keeps those details together for busy days.',
    },
    alt: {
      ro: 'Screenshot cu pagina de medicamente din Bebelul Meu, cu stoc, termen de valabilitate, dozaj și informații despre medicamentele adăugate.',
      en: 'Screenshot of the medication page in Bebelul Meu, showing remaining stock, validity, expiration and treatment usage.',
    },
    facebook: {
      ro: `La medicamente, de multe ori nu problema mare te încurcă, ci detaliile mici: când ai deschis flaconul, cât mai ai, ce dozaj ai notat, în ce tratament îl folosești.

Bebelul Meu adună aceste informații într-un singur loc. Nu ia decizii medicale pentru tine și nu înlocuiește recomandarea medicului. Te ajută doar să nu pierzi detaliile importante în zilele aglomerate.`,
      en: `With baby medication, the hard part is often the small details: when the bottle was opened, how much is left, what dose you noted, and which treatment it belongs to.

Bebelul Meu keeps those details in one place. It does not make medical decisions and it does not replace a doctor's advice. It simply helps you avoid losing important context on busy days.`,
    },
    tiktok: {
      caption: {
        ro: 'Pentru zilele în care nu vrei să te bazezi doar pe memorie. #medicamente #BebelulMeu #parinti',
        en: 'For the days when you do not want to rely only on memory. #babymeds #BebelulMeu #parenting',
      },
      script: {
        ro: `Voice-over:
"Când ai deschis medicamentul? Cât mai este? Când expiră?
Sunt detalii mici, dar contează.
Bebelul Meu le pune într-un singur loc, ca tu să verifici rapid când ai nevoie."

Text pe ecran:
"Medicamente: stoc, valabilitate, dozaj."`,
        en: `Voice-over:
"When did you open it? How much is left? When does it expire?
Small details, but they matter.
Bebelul Meu keeps them in one place so you can check quickly when needed."

On-screen text:
"Medication: stock, validity, dose."`,
      },
      shots: {
        ro: `0-2s: Arată cardul medicamentului.
2-5s: Zoom pe "doze rămase" și "expiră".
5-8s: Arată zona "folosit în tratamente".
8-12s: Text final: "Nu sfat medical. Doar ordine în informații."`,
        en: `0-2s: Show the medication card.
2-5s: Zoom on "doses left" and "expires".
5-8s: Show the treatment usage section.
8-12s: Final text: "Not medical advice. Just organized context."`,
      },
    },
  },
  {
    id: '04-stocuri',
    title: { ro: 'Stocuri', en: 'Stock' },
    twitter: {
      ro: 'Scutece și lapte praf: două lucruri pe care nu vrei să le observi prea târziu. Bebelul Meu urmărește stocul și ritmul de consum, ca să știi din timp când trebuie refăcută rezerva.',
      en: 'Diapers and formula are two things you do not want to notice too late. Bebelul Meu tracks stock and daily use, so you know earlier when it is time to restock.',
    },
    alt: {
      ro: 'Screenshot cu pagina de stoc pentru scutece din Bebelul Meu, afișând pachete, număr de bucăți rămase și estimări de consum.',
      en: 'Screenshot of the diaper stock page in Bebelul Meu, showing remaining diapers, daily use and estimated days left.',
    },
    facebook: {
      ro: `Sunt lucruri pe care le observi imediat doar când e prea târziu. Scutecele și laptele praf sunt pe listă.

În Bebelul Meu poți urmări stocul, consumul zilnic și estimarea de zile rămase. Nu e o funcție spectaculoasă, dar e genul de detaliu care îți poate salva o seară aglomerată sau un drum făcut pe fugă.

Simplu: vezi ce mai ai, cât consumi și când merită refăcută rezerva.`,
      en: `Some things become obvious only when it is already too late. Diapers and formula are on that list.

In Bebelul Meu you can track stock, daily use and estimated days left. It is not a flashy feature, but it can save a busy evening or a rushed trip to the store.

Simple: see what you have, how fast it is used, and when it is time to restock.`,
    },
    tiktok: {
      caption: {
        ro: 'Scutecele se termină mereu când e cel mai nepotrivit moment. #BebelulMeu #parinti #babytracker',
        en: 'Diapers always run out at the worst possible time. #BebelulMeu #parenting #babytracker',
      },
      script: {
        ro: `Voice-over:
"Câte scutece mai sunt? Ajung până la final de săptămână?
În loc să calculezi pe fugă, vezi stocul și ritmul de consum.
Un detaliu mic, dar foarte util."

Text pe ecran:
"Stocuri: scutece și lapte praf."`,
        en: `Voice-over:
"How many diapers are left? Will they last the week?
Instead of doing the math in a rush, see stock and daily use in one place.
A small detail that helps a lot."

On-screen text:
"Stock: diapers and formula."`,
      },
      shots: {
        ro: `0-2s: Arată pagina Scutece.
2-5s: Zoom pe "38 scutece rămase".
5-8s: Zoom pe "zile rămase".
8-12s: Text final: "Află mai devreme, nu prea târziu."`,
        en: `0-2s: Show the Diapers page.
2-5s: Zoom on "38 diapers left".
5-8s: Zoom on "days left".
8-12s: Final text: "Know earlier, not too late."`,
      },
    },
  },
  {
    id: '05-temperatura',
    title: { ro: 'Temperatura', en: 'Temperature' },
    twitter: {
      ro: 'Când apare febra, ultimul lucru de care ai nevoie este să reconstruiești istoricul din amintiri. Înregistrezi temperatura, ora și notițele, apoi vezi evoluția clar, pe zile.',
      en: 'When fever shows up, you should not have to rebuild the timeline from memory. Log temperature, time and notes, then see the trend clearly by day.',
    },
    alt: {
      ro: 'Screenshot cu pagina de temperatură din Bebelul Meu, cu selector de temperatură, grafic și istoric al înregistrărilor.',
      en: 'Screenshot of the temperature page in Bebelul Meu, showing a temperature selector, status card and saved readings.',
    },
    facebook: {
      ro: `Când copilul are temperatură, vrei să știi clar ce s-a întâmplat: cât a fost, la ce oră, dacă a crescut sau a scăzut.

În Bebelul Meu poți salva măsurătorile de temperatură cu notițe, ca să vezi evoluția în timp și să ai informațiile la îndemână când discuți cu medicul.

Nu înlocuiește consultul medical. Te ajută să păstrezi istoricul mai ordonat.`,
      en: `When your child has a temperature, you want the timeline to be clear: what the reading was, when it happened, and whether it went up or down.

In Bebelul Meu you can save temperature readings with notes, so the history is easier to follow and easier to share when talking to a doctor.

It does not replace medical care. It helps keep the timeline organized.`,
    },
    tiktok: {
      caption: {
        ro: 'Când apare febra, istoricul contează. #temperatura #BebelulMeu #parinti',
        en: 'When fever appears, the timeline matters. #temperature #BebelulMeu #parenting',
      },
      script: {
        ro: `Voice-over:
"37,4 dimineața. 38,2 seara. A scăzut după aceea?
Când notezi temperatura cu ora și observațiile, vezi evoluția mai clar.
Exact când ai nevoie de calm și context."

Text pe ecran:
"Temperatură: valori, ore, notițe."`,
        en: `Voice-over:
"37.4 in the morning. 38.2 at night. Did it go down after that?
When you log temperature with time and notes, the trend is clearer.
Useful when you need calm and context."

On-screen text:
"Temperature: readings, time, notes."`,
      },
      shots: {
        ro: `0-2s: Arată selectorul de temperatură.
2-5s: Zoom pe statusul "Normal" sau valoarea curentă.
5-8s: Arată zona de istoric/grafic.
8-12s: Text final: "Istoricul e mai bun decât memoria."`,
        en: `0-2s: Show the temperature selector.
2-5s: Zoom on the current value/status.
5-8s: Show history/chart area.
8-12s: Final text: "History beats memory."`,
      },
    },
  },
  {
    id: '06-crestere',
    title: { ro: 'Creștere', en: 'Growth' },
    twitter: {
      ro: 'Măsurătorile au sens abia când le vezi în timp. Greutate, înălțime, circumferință craniană: Bebelul Meu le pune într-un istoric simplu, util la controale și pentru liniștea ta.',
      en: 'Growth measurements make more sense over time. Weight, height and head circumference stay in a simple history that is useful at checkups and reassuring between them.',
    },
    alt: {
      ro: 'Screenshot cu pagina de măsurători din Bebelul Meu, afișând istoricul greutății, înălțimii și circumferinței craniene.',
      en: 'Screenshot of the measurements page in Bebelul Meu, showing height, weight and head circumference history.',
    },
    facebook: {
      ro: `O măsurătoare singură spune puțin. Istoricul este cel care ajută: cum a evoluat greutatea, înălțimea sau circumferința craniană în timp.

Bebelul Meu păstrează măsurătorile într-un jurnal simplu, pe categorii, ca să le ai la îndemână la controale sau când vrei să verifici evoluția copilului.

Mai puține foi pierdute. Mai multă claritate.`,
      en: `A single measurement only says so much. The history is what helps: how weight, height or head circumference changed over time.

Bebelul Meu keeps measurements in a simple journal by category, so they are easier to find at checkups or whenever you want to look back at your child's growth.

Fewer lost notes. More clarity.`,
    },
    tiktok: {
      caption: {
        ro: 'Măsurătorile sunt mai utile când le vezi în timp. #cresterecopil #BebelulMeu #parinti',
        en: 'Growth measurements help more when you can see them over time. #babygrowth #BebelulMeu #parenting',
      },
      script: {
        ro: `Voice-over:
"Cât avea luna trecută? Dar la ultimul control?
Greutate, înălțime, circumferință craniană - toate într-un istoric simplu.
Util la controale și pentru liniștea ta."

Text pe ecran:
"Creștere: istoric simplu, pe categorii."`,
        en: `Voice-over:
"What was the measurement last month? What about the last checkup?
Weight, height and head circumference stay in one simple history.
Useful at appointments and reassuring in between."

On-screen text:
"Growth: simple history by category."`,
      },
      shots: {
        ro: `0-2s: Arată pagina Măsurători.
2-5s: Comută vizual între Înălțime, Greutate, Circumferință cap.
5-8s: Zoom pe istoricul recent.
8-12s: Text final: "Vezi evoluția, nu doar valoarea."`,
        en: `0-2s: Show the Measurements page.
2-5s: Visually switch between Height, Weight, Head circumference.
5-8s: Zoom on recent history.
8-12s: Final text: "See the trend, not just the number."`,
      },
    },
  },
];

const hooks = {
  '01-overview': {
    twitter: {
      ro: [
        'Încă notezi mesele, somnul și scutecele în trei locuri diferite?',
        'Rutina unui bebeluș nu e simplă. Măcar istoricul poate fi.',
        'Un dashboard pentru zilele în care nu mai ții minte ce s-a întâmplat la 7 dimineața.',
      ],
      en: [
        'Still tracking feeds, sleep and diapers in three different places?',
        'Baby routines are not simple. The history can be.',
        'A dashboard for the days when you cannot remember what happened at 7 AM.',
      ],
    },
    facebook: {
      ro: [
        'Dacă ai simțit vreodată că ai informațiile copilului împrăștiate peste tot, asta e pentru tine.',
        'Nu e despre parenting perfect. E despre a avea contextul la îndemână.',
        'Uneori cea mai bună funcție este să nu mai cauți prin notițe.',
      ],
      en: [
        'If your child’s daily info feels scattered everywhere, this is for you.',
        'It is not about perfect parenting. It is about having context when you need it.',
        'Sometimes the best feature is not having to dig through notes.',
      ],
    },
    tiktok: {
      ro: [
        'POV: ai uitat când a mâncat ultima dată.',
        'Rutina bebelușului, dar fără haosul din notițe.',
        'Un singur loc pentru ce întreabă toată lumea: a mâncat, a dormit, e ok?',
      ],
      en: [
        'POV: you forgot when the last feed happened.',
        'Baby tracking without the notes chaos.',
        'One place for the daily questions: fed, slept, changed, okay?',
      ],
    },
  },
  '02-somn': {
    twitter: {
      ro: [
        'A dormit bine sau doar ai fost prea obosit ca să-ți dai seama?',
        'Somnul se schimbă repede. Istoricul îți arată ce s-a întâmplat de fapt.',
        'Când te întreabă pediatrul cum doarme, nu mai ghicești.',
      ],
      en: [
        'Did the baby sleep well, or were you just too tired to tell?',
        'Baby sleep changes fast. The history shows what actually happened.',
        'When the pediatrician asks about sleep, you do not have to guess.',
      ],
    },
    facebook: {
      ro: [
        'Somnul bebelușului nu se explică ușor din memorie.',
        'Dacă nopțile se amestecă între ele, un istoric simplu ajută.',
        'Nu trebuie să urmărești somnul perfect. Doar să vezi mai clar rutina.',
      ],
      en: [
        'Baby sleep is hard to explain from memory.',
        'When the nights blur together, a simple history helps.',
        'You do not need perfect sleep tracking. Just a clearer routine.',
      ],
    },
    tiktok: {
      ro: [
        'Câte ore a dormit azi? Hai să nu ghicim.',
        'Dacă nopțile se amestecă, asta te ajută.',
        'Pentru părinții care întreabă: a fost o noapte bună sau nu?',
      ],
      en: [
        'How many hours did the baby sleep today? Let’s not guess.',
        'If the nights blur together, this helps.',
        'For parents asking: was that a good night or not?',
      ],
    },
  },
  '03-medicamente': {
    twitter: {
      ro: [
        'Când ai deschis medicamentul? Câte doze mai sunt? Detaliile mici contează.',
        'În zilele aglomerate, nu vrei să te bazezi doar pe memorie.',
        'Un loc simplu pentru stoc, valabilitate și tratamente.',
      ],
      en: [
        'When did you open it? How many doses are left? Small details matter.',
        'On busy days, memory should not be the only system.',
        'One simple place for stock, validity and treatment context.',
      ],
    },
    facebook: {
      ro: [
        'La medicamente, ordinea nu e un moft.',
        'Sunt detalii mici, dar exact ele devin importante în zilele aglomerate.',
        'Nu înlocuiește medicul. Te ajută să nu pierzi informațiile.',
      ],
      en: [
        'With medication, organization is not a nice-to-have.',
        'The small details are exactly what matter on busy days.',
        'It does not replace a doctor. It helps you keep the information together.',
      ],
    },
    tiktok: {
      ro: [
        'Când ai deschis flaconul? Dacă nu știi, nu ești singurul.',
        'Nu sfat medical. Doar ordine în detaliile importante.',
        'Pentru zilele în care nu vrei să cauți ambalajul.',
      ],
      en: [
        'When did you open the bottle? If you forgot, you are not alone.',
        'Not medical advice. Just organized details.',
        'For the days when you do not want to search for the box.',
      ],
    },
  },
  '04-stocuri': {
    twitter: {
      ro: [
        'Scutecele nu se termină niciodată într-un moment convenabil.',
        'Dacă afli prea târziu că nu mai ai scutece, funcția asta e pentru tine.',
        'Stocul de scutece și lapte praf, fără calcule pe fugă.',
      ],
      en: [
        'Diapers never run out at a convenient time.',
        'If you find out too late that diapers are almost gone, this is for you.',
        'Diaper and formula stock, without rushed math.',
      ],
    },
    facebook: {
      ro: [
        'Unele probleme sunt mici până se întâmplă la ora nepotrivită.',
        'Scutece rămase, consum zilnic, zile estimate: simplu și util.',
        'O funcție discretă care poate salva o seară aglomerată.',
      ],
      en: [
        'Some problems feel small until they happen at the wrong time.',
        'Diapers left, daily use, estimated days: simple and useful.',
        'A quiet feature that can save a busy evening.',
      ],
    },
    tiktok: {
      ro: [
        'Ai verificat câte scutece mai sunt?',
        'Când scutecele sunt pe terminate, vrei să știi înainte.',
        'Un reminder vizual pentru stocurile care chiar contează.',
      ],
      en: [
        'Have you checked how many diapers are left?',
        'When diapers are running low, you want to know early.',
        'A visual reminder for the stock that actually matters.',
      ],
    },
  },
  '05-temperatura': {
    twitter: {
      ro: [
        'Când apare febra, istoricul bate memoria.',
        '37,4 dimineața. 38,2 seara. Ai nevoie de firul clar.',
        'Temperatură, oră, notițe. Simplu, când contează.',
      ],
      en: [
        'When fever appears, history beats memory.',
        '37.4 in the morning. 38.2 at night. You need the timeline.',
        'Temperature, time, notes. Simple, when it matters.',
      ],
    },
    facebook: {
      ro: [
        'Când copilul are temperatură, nu vrei să reconstruiești totul din amintiri.',
        'Un istoric clar poate face discuția cu medicul mai ușoară.',
        'Nu panică. Doar valori, ore și observații puse în ordine.',
      ],
      en: [
        'When your child has a temperature, you do not want to rebuild everything from memory.',
        'A clear history can make the conversation with a doctor easier.',
        'No panic. Just readings, times and notes in order.',
      ],
    },
    tiktok: {
      ro: [
        'Febră? Primul pas: notează clar.',
        'Nu încerca să ții minte toate valorile.',
        'Când temperatura se schimbă, istoricul contează.',
      ],
      en: [
        'Fever? First step: log it clearly.',
        'Do not try to remember every reading.',
        'When temperature changes, the timeline matters.',
      ],
    },
  },
  '06-crestere': {
    twitter: {
      ro: [
        'O măsurătoare spune puțin. Istoricul spune mai mult.',
        'Greutate, înălțime, circumferință craniană: toate în același loc.',
        'Pentru controale, e mai ușor când istoricul e deja pregătit.',
      ],
      en: [
        'One measurement says a little. The history says more.',
        'Weight, height, head circumference: all in one place.',
        'Checkups are easier when the history is already there.',
      ],
    },
    facebook: {
      ro: [
        'Creșterea se vede mai bine în timp, nu într-o singură valoare.',
        'Pentru părinții care vor măsurătorile copilului la îndemână.',
        'Mai puține foi pierdute. Mai multă claritate la controale.',
      ],
      en: [
        'Growth is easier to understand over time, not from one number.',
        'For parents who want child measurements easy to find.',
        'Fewer lost notes. More clarity at checkups.',
      ],
    },
    tiktok: {
      ro: [
        'Cât avea luna trecută? Nu mai căuta prin poze.',
        'Măsurătorile copilului, puse în ordine.',
        'Vezi evoluția, nu doar valoarea de azi.',
      ],
      en: [
        'What was the measurement last month? Stop digging through photos.',
        'Your child’s measurements, organized.',
        'See the trend, not just today’s number.',
      ],
    },
  },
};

function ensureDir(dir) {
  fs.mkdirSync(dir, { recursive: true });
}

function writeText(file, value) {
  fs.writeFileSync(file, `${String(value).trim()}\n`, 'utf8');
}

function copyIfExists(from, to) {
  if (!fs.existsSync(from)) {
    console.warn(`Missing screenshot source: ${path.relative(root, from)}`);
    return;
  }
  fs.copyFileSync(from, to);
}

function readIfExists(file) {
  return fs.existsSync(file) ? fs.readFileSync(file, 'utf8').trim() : '';
}

function validateDefinition() {
  const errors = [];
  for (const feature of features) {
    for (const lang of languages) {
      const tweetLength = feature.twitter[lang].length;
      if (tweetLength > 280) {
        errors.push(`${feature.id} twitter ${lang} has ${tweetLength} chars`);
      }
      const captionLength = feature.tiktok.caption[lang].length;
      if (captionLength > 300) {
        errors.push(`${feature.id} TikTok caption ${lang} has ${captionLength} chars`);
      }
    }
    if (!hooks[feature.id]) {
      errors.push(`${feature.id} is missing hooks`);
    }
  }
  return errors;
}

function numberedList(items) {
  return items.map((item, index) => `${index + 1}. ${item}`).join('\n');
}

function writeHooks(platformDir, feature, platform) {
  const featureHooks = hooks[feature.id]?.[platform];
  for (const lang of languages) {
    writeText(path.join(platformDir, `hooks.${lang}.txt`), numberedList(featureHooks[lang]));
  }
}

function ensureLanguageScreenshot(twitterDir, lang) {
  const languageScreenshot = path.join(twitterDir, `screenshot.${lang}.png`);
  const legacyScreenshot = path.join(twitterDir, 'screenshot.png');

  if (!fs.existsSync(languageScreenshot) && lang === 'ro' && fs.existsSync(legacyScreenshot)) {
    fs.copyFileSync(legacyScreenshot, languageScreenshot);
  }

  return languageScreenshot;
}

function copyLanguageScreenshots(twitterDir, facebookDir, tiktokDir) {
  for (const lang of languages) {
    const source = ensureLanguageScreenshot(twitterDir, lang);
    copyIfExists(source, path.join(facebookDir, `screenshot.${lang}.png`));
    copyIfExists(source, path.join(tiktokDir, `cover.${lang}.png`));

    if (lang === 'ro') {
      copyIfExists(source, path.join(twitterDir, 'screenshot.png'));
      copyIfExists(source, path.join(facebookDir, 'screenshot.png'));
      copyIfExists(source, path.join(tiktokDir, 'cover.png'));
    }
  }
}

function writeReadmes() {
  ensureDir(path.join(marketingRoot, 'twitter'));
  ensureDir(path.join(marketingRoot, 'facebook'));
  ensureDir(path.join(marketingRoot, 'tiktok'));

  writeText(
    path.join(marketingRoot, 'README.md'),
    `# Social content pack

Pachet de continut pentru Bebelul Meu.

Platforme:
- \`twitter/\` - postari scurte pentru Twitter/X, RO si EN, cu screenshoturi.
- \`facebook/\` - texte mai ample pentru Facebook, RO si EN, cu screenshoturi.
- \`tiktok/\` - caption, voice-over si shot list pentru clipuri scurte, RO si EN, cu cover image.

Automatizare:
- \`npm run marketing:social\` regenereaza capturile RO/EN si apoi continutul.
- \`npm run marketing:social:screenshots\` regenereaza doar screenshoturile RO/EN.
- \`npm run marketing:social:content\` regenereaza textele si copiaza imaginile.
- \`npm run marketing:social:check\` valideaza limitele principale si fisierele generate.

Screenshoturile sursa sunt cele din \`marketing/twitter/*/screenshot.ro.png\` si \`screenshot.en.png\`.
Capturile sunt regenerate cu un utilizator demo PRO, astfel incat sa prezinte functionalitatile premium active, fara badge-uri PRO pe functii blocate si fara carduri de upgrade.
`
  );

  writeText(
    path.join(marketingRoot, 'twitter', 'README.md'),
    `# Twitter/X promo pack

Pachet cu texte si screenshoturi din aplicatie pentru postari calme, fara ton agresiv.

Ordine recomandata pentru un thread:
1. \`01-overview\`
2. \`02-somn\`
3. \`03-medicamente\`
4. \`04-stocuri\`
5. \`05-temperatura\`
6. \`06-crestere\`

Pentru o singura postare tip carousel, foloseste maxim 4 imagini: \`01-overview\`, \`02-somn\`, \`03-medicamente\`, \`04-stocuri\`.

Fiecare folder contine:
- \`postare.txt\` - varianta RO pastrata pentru compatibilitate.
- \`postare.ro.txt\` si \`postare.en.txt\`
- \`hooks.ro.txt\` si \`hooks.en.txt\`
- \`alt-text.txt\` - varianta RO pastrata pentru compatibilitate.
- \`alt-text.ro.txt\` si \`alt-text.en.txt\`
- \`screenshot.ro.png\`, \`screenshot.en.png\`
- \`screenshot.png\` - varianta RO pastrata pentru compatibilitate.

Capturile sunt facute in mod demo PRO, ca thread-ul sa arate functiile disponibile, nu starea de paywall.
`
  );

  writeText(
    path.join(marketingRoot, 'facebook', 'README.md'),
    `# Facebook promo pack

Texte mai ample pentru postari Facebook, in romana si engleza.

Fiecare folder contine:
- \`postare.ro.txt\`
- \`postare.en.txt\`
- \`hooks.ro.txt\`
- \`hooks.en.txt\`
- \`alt-text.ro.txt\`
- \`alt-text.en.txt\`
- \`screenshot.ro.png\`
- \`screenshot.en.png\`
- \`screenshot.png\` - varianta RO pastrata pentru compatibilitate
`
  );

  writeText(
    path.join(marketingRoot, 'tiktok', 'README.md'),
    `# TikTok content pack

Continut pentru clipuri scurte in romana si engleza.

Fiecare folder contine:
- \`caption.ro.txt\` si \`caption.en.txt\`
- \`hooks.ro.txt\` si \`hooks.en.txt\`
- \`script.ro.txt\` si \`script.en.txt\`
- \`shot-list.ro.txt\` si \`shot-list.en.txt\`
- \`hashtags.ro.txt\` si \`hashtags.en.txt\`
- \`cover.ro.png\`, \`cover.en.png\`
- \`cover.png\` - varianta RO pastrata pentru compatibilitate
`
  );
}

function generate() {
  ensureDir(marketingRoot);
  writeReadmes();

  for (const feature of features) {
    const twitterDir = path.join(marketingRoot, 'twitter', feature.id);
    const facebookDir = path.join(marketingRoot, 'facebook', feature.id);
    const tiktokDir = path.join(marketingRoot, 'tiktok', feature.id);
    ensureDir(twitterDir);
    ensureDir(facebookDir);
    ensureDir(tiktokDir);

    writeText(path.join(twitterDir, 'postare.txt'), feature.twitter.ro);
    writeText(path.join(twitterDir, 'postare.ro.txt'), feature.twitter.ro);
    writeText(path.join(twitterDir, 'postare.en.txt'), feature.twitter.en);
    writeHooks(twitterDir, feature, 'twitter');
    writeText(path.join(twitterDir, 'alt-text.txt'), feature.alt.ro);
    writeText(path.join(twitterDir, 'alt-text.ro.txt'), feature.alt.ro);
    writeText(path.join(twitterDir, 'alt-text.en.txt'), feature.alt.en);

    writeText(path.join(facebookDir, 'postare.ro.txt'), feature.facebook.ro);
    writeText(path.join(facebookDir, 'postare.en.txt'), feature.facebook.en);
    writeHooks(facebookDir, feature, 'facebook');
    writeText(path.join(facebookDir, 'alt-text.ro.txt'), feature.alt.ro);
    writeText(path.join(facebookDir, 'alt-text.en.txt'), feature.alt.en);

    writeText(path.join(tiktokDir, 'caption.ro.txt'), feature.tiktok.caption.ro);
    writeText(path.join(tiktokDir, 'caption.en.txt'), feature.tiktok.caption.en);
    writeHooks(tiktokDir, feature, 'tiktok');
    writeText(path.join(tiktokDir, 'script.ro.txt'), feature.tiktok.script.ro);
    writeText(path.join(tiktokDir, 'script.en.txt'), feature.tiktok.script.en);
    writeText(path.join(tiktokDir, 'shot-list.ro.txt'), feature.tiktok.shots.ro);
    writeText(path.join(tiktokDir, 'shot-list.en.txt'), feature.tiktok.shots.en);
    writeText(
      path.join(tiktokDir, 'hashtags.ro.txt'),
      '#BebelulMeu #parinti #bebeluși #babytracker'
    );
    writeText(
      path.join(tiktokDir, 'hashtags.en.txt'),
      '#BebelulMeu #parenting #babytracker #babyapp'
    );
    copyLanguageScreenshots(twitterDir, facebookDir, tiktokDir);
  }
}

function checkGeneratedFiles() {
  const errors = validateDefinition();
  for (const feature of features) {
    for (const platform of ['twitter', 'facebook', 'tiktok']) {
      const dir = path.join(marketingRoot, platform, feature.id);
      if (!fs.existsSync(dir)) {
        errors.push(`Missing folder: ${path.relative(root, dir)}`);
      }
    }

    for (const lang of languages) {
      const twitterText = readIfExists(
        path.join(marketingRoot, 'twitter', feature.id, `postare.${lang}.txt`)
      );
      if (!twitterText) errors.push(`Missing twitter ${lang}: ${feature.id}`);
      if (twitterText.length > 280) {
        errors.push(`Generated twitter ${lang} ${feature.id} has ${twitterText.length} chars`);
      }

      const facebookText = readIfExists(
        path.join(marketingRoot, 'facebook', feature.id, `postare.${lang}.txt`)
      );
      if (!facebookText) errors.push(`Missing facebook ${lang}: ${feature.id}`);

      const tiktokScript = readIfExists(
        path.join(marketingRoot, 'tiktok', feature.id, `script.${lang}.txt`)
      );
      if (!tiktokScript) errors.push(`Missing tiktok script ${lang}: ${feature.id}`);

      for (const platform of ['twitter', 'facebook', 'tiktok']) {
        const hookText = readIfExists(
          path.join(marketingRoot, platform, feature.id, `hooks.${lang}.txt`)
        );
        if (!hookText) errors.push(`Missing ${platform} hooks ${lang}: ${feature.id}`);
      }

      if (
        !fs.existsSync(path.join(marketingRoot, 'twitter', feature.id, `screenshot.${lang}.png`))
      ) {
        errors.push(`Missing twitter screenshot ${lang}: ${feature.id}`);
      }
      if (
        !fs.existsSync(path.join(marketingRoot, 'facebook', feature.id, `screenshot.${lang}.png`))
      ) {
        errors.push(`Missing facebook screenshot ${lang}: ${feature.id}`);
      }
      if (!fs.existsSync(path.join(marketingRoot, 'tiktok', feature.id, `cover.${lang}.png`))) {
        errors.push(`Missing tiktok cover ${lang}: ${feature.id}`);
      }
    }

    if (!fs.existsSync(path.join(marketingRoot, 'twitter', feature.id, 'screenshot.png'))) {
      errors.push(`Missing twitter screenshot: ${feature.id}`);
    }
    if (!fs.existsSync(path.join(marketingRoot, 'facebook', feature.id, 'screenshot.png'))) {
      errors.push(`Missing facebook screenshot: ${feature.id}`);
    }
    if (!fs.existsSync(path.join(marketingRoot, 'tiktok', feature.id, 'cover.png'))) {
      errors.push(`Missing tiktok cover: ${feature.id}`);
    }
  }
  return errors;
}

const checkOnly = process.argv.includes('--check') || process.argv.includes('--validate');

if (!checkOnly) {
  const definitionErrors = validateDefinition();
  if (definitionErrors.length) {
    console.error(definitionErrors.join('\n'));
    process.exit(1);
  }
  generate();
  console.log(`Generated social content for ${features.length} features.`);
}

const errors = checkGeneratedFiles();
if (errors.length) {
  console.error(errors.join('\n'));
  process.exit(1);
}

console.log('Social content pack OK.');
