#!/usr/bin/env node

const fs = require('fs');
const path = require('path');

const PROJECT_ROOT = path.join(__dirname, '..');
const ARTICLES_DIR = path.join(PROJECT_ROOT, 'src', 'assets', 'data');
const OUTPUT_ROOT = path.join(PROJECT_ROOT, 'dist', 'bebelulMeu2', 'browser');
const RESOURCES_DIR = path.join(OUTPUT_ROOT, 'resources');
const PUBLIC_SITEMAP = path.join(PROJECT_ROOT, 'public', 'sitemap.xml');
const DIST_SITEMAP = path.join(OUTPUT_ROOT, 'sitemap.xml');
const BASE_URL = 'https://bebelulmeu.ro';
const DEFAULT_IMAGE = `${BASE_URL}/assets/icons/pwaIcons/maskable_icon_x512.png`;
const BUILD_DATE = '2026-05-18';

const RESOURCE_TOPICS = [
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

const INDEXABLE_PAGES = [
  { path: '/', priority: '1.0', changefreq: 'weekly', lastmod: BUILD_DATE },
  { path: '/resources/', priority: '0.95', changefreq: 'weekly', lastmod: BUILD_DATE },
  { path: '/politica-editoriala/', priority: '0.70', changefreq: 'monthly', lastmod: BUILD_DATE },
  { path: '/about', priority: '0.60', changefreq: 'monthly', lastmod: BUILD_DATE },
  { path: '/contact', priority: '0.60', changefreq: 'monthly', lastmod: BUILD_DATE },
  { path: '/medical-disclaimer', priority: '0.30', changefreq: 'yearly', lastmod: BUILD_DATE },
];

main();

function main() {
  ensureDir(RESOURCES_DIR);
  ensureDir(path.join(OUTPUT_ROOT, 'resources'));

  const articles = loadArticles().map((article) => enrichArticle(article));

  generateResourcesHub(articles);
  generateTopicPages(articles);
  generateEditorialPolicyPage();
  generateArticlePages(articles);
  generateSitemap(articles);

  console.log(`SEO prerender complete: ${articles.length} article pages + sitemap.`);
}

function loadArticles() {
  if (!fs.existsSync(ARTICLES_DIR)) {
    throw new Error(`Missing article directory: ${ARTICLES_DIR}`);
  }

  return fs
    .readdirSync(ARTICLES_DIR)
    .filter((file) => /^article-\d+\.json$/.test(file))
    .sort(
      (left, right) => Number(left.match(/\d+/)?.[0] || 0) - Number(right.match(/\d+/)?.[0] || 0)
    )
    .map((file) => JSON.parse(fs.readFileSync(path.join(ARTICLES_DIR, file), 'utf8')));
}

function enrichArticle(article) {
  return {
    ...article,
    answerSummary: article.answerSummary || article.excerpt || article.title,
    review: article.review || {
      lastReviewed: article.publishedDate || BUILD_DATE,
      reviewedBy: 'Echipa editoriala Bebelul Meu',
      methodology: 'Sinteza educationala bazata pe surse pediatrice si institutionale',
    },
    faq: Array.isArray(article.faq) && article.faq.length ? article.faq : buildDerivedFaq(article),
    references:
      Array.isArray(article.references) && article.references.length
        ? article.references
        : buildDefaultReferences(article),
  };
}

function generateResourcesHub(articles) {
  const topicCards = RESOURCE_TOPICS.map((topic) => {
    const count = articles.filter((article) => matchesTopic(article, topic)).length;
    return `
        <a class="topic-card" href="/resources/topic/${topic.slug}/">
        <div class="topic-head">
          <h2>${escapeHtml(topic.title)}</h2>
          <span>${count}</span>
        </div>
        <p>${escapeHtml(topic.shortAnswer)}</p>
      </a>
    `;
  }).join('\n');

  const cards = articles
    .map(
      (article) => `
        <article class="card">
          <p class="meta">${escapeHtml(article.category || 'Resurse')}</p>
          <h2><a href="/resources/${article.slug}/">${escapeHtml(article.title)}</a></h2>
          <p>${escapeHtml(article.answerSummary || article.excerpt || '')}</p>
          <div class="footer">
            <span>${escapeHtml(article.readTime || '')}</span>
            <a href="/resources/${article.slug}/">Citeste articolul</a>
          </div>
        </article>
      `
    )
    .join('\n');

  const structuredData = [
    {
      '@context': 'https://schema.org',
      '@type': 'CollectionPage',
      name: 'Resurse pentru parinti - Bebelul Meu',
      url: `${BASE_URL}/resources/`,
      description:
        'Articole utile despre bebelusi, dezvoltare, vaccinare, somn, alimentatie si ingrijire.',
    },
    {
      '@context': 'https://schema.org',
      '@type': 'ItemList',
      itemListElement: RESOURCE_TOPICS.map((topic, index) => ({
        '@type': 'ListItem',
        position: index + 1,
        url: `${BASE_URL}/resources/topic/${topic.slug}/`,
        name: topic.title,
      })),
    },
  ];

  const html = buildDocument({
    title: 'Resurse pentru parinti - Bebelul Meu',
    description:
      'Articole utile despre bebelusi, dezvoltare, vaccinare, somn, alimentatie si ingrijire.',
    canonicalUrl: `${BASE_URL}/resources/`,
    imageUrl: DEFAULT_IMAGE,
    type: 'website',
    body: `
      <main class="page">
        <header class="hero">
          <p class="eyebrow">Bebelul Meu</p>
          <h1>Resurse pentru parinti</h1>
          <p>Continut evergreen structurat clar: raspuns scurt, semne de alarma, monitorizare acasa si pasi practici.</p>
        </header>
        <section class="topic-grid">
          ${topicCards}
        </section>
        <section class="trust-grid">
          <article class="trust-card">
            <h2>Politica editoriala</h2>
            <p>Explicam cum alegem sursele si cum revizuim articolele.</p>
            <a href="/politica-editoriala/">Vezi metodologia</a>
          </article>
          <article class="trust-card">
            <h2>Disclaimer medical</h2>
            <p>Articolele sunt educationale si nu inlocuiesc consultul pediatric.</p>
            <a href="/medical-disclaimer">Vezi disclaimerul</a>
          </article>
        </section>
        <section class="grid">
          ${cards}
        </section>
      </main>
    `,
    structuredData,
  });

  fs.writeFileSync(path.join(RESOURCES_DIR, 'index.html'), html, 'utf8');
}

function generateTopicPages(articles) {
  for (const topic of RESOURCE_TOPICS) {
    const topicArticles = articles.filter((article) => matchesTopic(article, topic));
    const topicDir = path.join(RESOURCES_DIR, 'topic', topic.slug);
    ensureDir(topicDir);

    const cards = topicArticles
      .map(
        (article) => `
          <article class="card">
            <p class="meta">${escapeHtml(article.category || 'Resurse')}</p>
            <h2><a href="/resources/${article.slug}/">${escapeHtml(article.title)}</a></h2>
            <p>${escapeHtml(article.answerSummary || article.excerpt || '')}</p>
          </article>
        `
      )
      .join('\n');

    const structuredData = [
      {
        '@context': 'https://schema.org',
        '@type': 'CollectionPage',
        name: topic.title,
        url: `${BASE_URL}/resources/topic/${topic.slug}/`,
        description: topic.description,
      },
      {
        '@context': 'https://schema.org',
        '@type': 'ItemList',
        itemListElement: topicArticles.map((article, index) => ({
          '@type': 'ListItem',
          position: index + 1,
          url: `${BASE_URL}/resources/${article.slug}/`,
          name: article.title,
        })),
      },
    ];

    const html = buildDocument({
      title: `${topic.title} - Bebelul Meu`,
      description: topic.description,
      canonicalUrl: `${BASE_URL}/resources/topic/${topic.slug}/`,
      imageUrl: DEFAULT_IMAGE,
      type: 'website',
      body: `
        <main class="page article-page">
          <nav class="breadcrumbs">
            <a href="/">Acasa</a>
            <span>/</span>
          <a href="/resources/">Resurse</a>
            <span>/</span>
            <span>${escapeHtml(topic.title)}</span>
          </nav>
          <section class="hero">
            <p class="eyebrow">Hub tematic</p>
            <h1>${escapeHtml(topic.title)}</h1>
            <p>${escapeHtml(topic.description)}</p>
          </section>
          <section class="quick-box">
            <h2>Pe scurt</h2>
            <p>${escapeHtml(topic.shortAnswer)}</p>
          </section>
          <section class="chip-row">
            ${topic.focusTerms
              .map((term) => `<span class="chip">${escapeHtml(term)}</span>`)
              .join('')}
          </section>
          <section class="grid">
            ${cards}
          </section>
        </main>
      `,
      structuredData,
    });

    fs.writeFileSync(path.join(topicDir, 'index.html'), html, 'utf8');

    const legacyTopicDir = path.join(OUTPUT_ROOT, 'resources', 'topic', topic.slug);
    ensureDir(legacyTopicDir);
    fs.writeFileSync(path.join(legacyTopicDir, 'index.html'), html, 'utf8');
  }
}

function generateEditorialPolicyPage() {
  const targetDir = path.join(OUTPUT_ROOT, 'politica-editoriala');
  ensureDir(targetDir);

  const html = buildDocument({
    title: 'Politica editoriala - Bebelul Meu',
    description:
      'Cum sunt scrise, revizuite si actualizate articolele medicale si educationale din Bebelul Meu.',
    canonicalUrl: `${BASE_URL}/politica-editoriala/`,
    imageUrl: DEFAULT_IMAGE,
    type: 'article',
    body: `
      <main class="page article-page">
        <section class="hero">
          <p class="eyebrow">Politica editoriala</p>
          <h1>Cum lucram pe continutul medical</h1>
          <p>Articolele din Bebelul Meu au rol educational pentru parinti si sunt gandite sa fie clare, citabile si usor de verificat.</p>
        </section>
        <article class="article">
          <div class="content">
            <h2>Ce urmarim</h2>
            <ul>
              <li>Raspuns scurt la inceputul articolului.</li>
              <li>Sectiuni clare despre semne de alarma.</li>
              <li>Separarea intre monitorizare acasa si urgenta.</li>
              <li>Actualizare periodica si transparenta surselor.</li>
            </ul>
            <h2>Surse orientative</h2>
            <ul>
              <li><a href="https://www.healthychildren.org/English/ages-stages/baby/Pages/default.aspx">HealthyChildren.org</a></li>
              <li><a href="https://medlineplus.gov/childrenshealth.html">MedlinePlus</a></li>
              <li><a href="https://www.cdc.gov/infant-toddler-nutrition/index.html">CDC Infant and Toddler Nutrition</a></li>
              <li><a href="https://www.nhs.uk/baby/">NHS Baby</a></li>
              <li><a href="https://www.who.int/news-room/fact-sheets/detail/infant-and-young-child-feeding">WHO Infant and Young Child Feeding</a></li>
            </ul>
            <h2>Limita importanta</h2>
            <p>Continutul nu inlocuieste consultul pediatric sau evaluarea de urgenta.</p>
          </div>
        </article>
      </main>
    `,
    structuredData: {
      '@context': 'https://schema.org',
      '@type': 'AboutPage',
      name: 'Politica editoriala - Bebelul Meu',
      url: `${BASE_URL}/politica-editoriala/`,
      description: 'Metodologia editoriala pentru continutul educational Bebelul Meu.',
    },
  });

  fs.writeFileSync(path.join(targetDir, 'index.html'), html, 'utf8');
}

function generateArticlePages(articles) {
  for (const article of articles) {
    if (!article.slug || !article.title) {
      continue;
    }

    const articleDir = path.join(RESOURCES_DIR, article.slug);
    ensureDir(articleDir);

    const articleUrl = `${BASE_URL}/resources/${article.slug}/`;
    const articleHtml = renderContentBlocks(article.content || []);
    const imageUrl =
      article.imageUrl && article.imageUrl.startsWith('http')
        ? article.imageUrl
        : article.imageUrl
        ? `${BASE_URL}${article.imageUrl}`
        : DEFAULT_IMAGE;

    const structuredData = [
      {
        '@context': 'https://schema.org',
        '@type': 'Article',
        headline: article.title,
        description: article.answerSummary || article.excerpt || article.title,
        datePublished: article.publishedDate || BUILD_DATE,
        dateModified: article.review?.lastReviewed || article.publishedDate || BUILD_DATE,
        author: { '@type': 'Person', name: article.author || 'Echipa Bebelul Meu' },
        image: [imageUrl],
        mainEntityOfPage: articleUrl,
        publisher: {
          '@type': 'Organization',
          name: 'Bebelul Meu',
          logo: { '@type': 'ImageObject', url: DEFAULT_IMAGE },
        },
        keywords: Array.isArray(article.tags) ? article.tags.join(', ') : '',
      },
      {
        '@context': 'https://schema.org',
        '@type': 'BreadcrumbList',
        itemListElement: [
          { '@type': 'ListItem', position: 1, name: 'Acasa', item: `${BASE_URL}/` },
          { '@type': 'ListItem', position: 2, name: 'Resurse', item: `${BASE_URL}/resources/` },
          { '@type': 'ListItem', position: 3, name: article.title, item: articleUrl },
        ],
      },
    ];

    if (article.faq?.length) {
      structuredData.push({
        '@context': 'https://schema.org',
        '@type': 'FAQPage',
        mainEntity: article.faq.map((item) => ({
          '@type': 'Question',
          name: item.question,
          acceptedAnswer: { '@type': 'Answer', text: item.answer },
        })),
      });
    }

    const html = buildDocument({
      title: article.title,
      description: article.answerSummary || article.excerpt || article.title,
      canonicalUrl: articleUrl,
      imageUrl,
      type: 'article',
      keywords: Array.isArray(article.tags) ? article.tags.join(', ') : '',
      body: `
        <main class="page article-page">
          <nav class="breadcrumbs">
            <a href="/">Acasa</a>
            <span>/</span>
            <a href="/resources/">Resurse</a>
            <span>/</span>
            <span>${escapeHtml(article.title)}</span>
          </nav>
          <article class="article">
            <header class="hero article-hero">
              <p class="eyebrow">${escapeHtml(article.category || 'Resurse')}</p>
              <h1>${escapeHtml(article.title)}</h1>
              <p>${escapeHtml(article.excerpt || '')}</p>
              <div class="article-meta">
                <span>${escapeHtml(article.author || 'Echipa Bebelul Meu')}</span>
                <span>${escapeHtml(article.publishedDate || BUILD_DATE)}</span>
                <span>${escapeHtml(article.readTime || '')}</span>
              </div>
            </header>
            <section class="quick-box">
              <h2>Raspuns scurt</h2>
              <p>${escapeHtml(article.answerSummary || article.excerpt || '')}</p>
            </section>
            <section class="review-box">
              <div><strong>Ultima revizuire:</strong> ${escapeHtml(
                article.review.lastReviewed
              )}</div>
              <div><strong>Revizuit de:</strong> ${escapeHtml(article.review.reviewedBy)}</div>
              <div><strong>Metodologie:</strong> ${escapeHtml(
                article.review.methodology || ''
              )}</div>
            </section>
            <div class="content">
              ${articleHtml}
            </div>
            ${renderFaq(article.faq)}
            ${renderReferences(article.references)}
          </article>
          <section class="cta">
            <h2>Vrei sa urmaresti totul intr-un singur loc?</h2>
            <p>Aplicatia Bebelul Meu te ajuta sa monitorizezi mese, somn, scutece, tratamente si crestere.</p>
            <a class="button" href="/">Deschide aplicatia</a>
          </section>
        </main>
      `,
      structuredData,
    });

    fs.writeFileSync(path.join(articleDir, 'index.html'), html, 'utf8');

    const legacyArticleDir = path.join(OUTPUT_ROOT, 'resources', article.slug);
    ensureDir(legacyArticleDir);
    fs.writeFileSync(path.join(legacyArticleDir, 'index.html'), html, 'utf8');
  }
}

function generateSitemap(articles) {
  const topicEntries = RESOURCE_TOPICS.map((topic) => ({
    path: `/resources/topic/${topic.slug}/`,
    priority: '0.75',
    changefreq: 'weekly',
    lastmod: BUILD_DATE,
  }));

  const articleEntries = articles.map((article) => ({
    path: `/resources/${article.slug}/`,
    priority: '0.85',
    changefreq: 'monthly',
    lastmod: article.review?.lastReviewed || article.publishedDate || BUILD_DATE,
  }));

  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${[...INDEXABLE_PAGES, ...topicEntries, ...articleEntries]
  .map(
    (entry) => `  <url>
    <loc>${BASE_URL}${entry.path === '/' ? '/' : entry.path}</loc>
    <lastmod>${entry.lastmod}</lastmod>
    <changefreq>${entry.changefreq}</changefreq>
    <priority>${entry.priority}</priority>
  </url>`
  )
  .join('\n')}
</urlset>
`;

  if (fs.existsSync(OUTPUT_ROOT)) {
    fs.writeFileSync(DIST_SITEMAP, xml, 'utf8');
  }

  fs.writeFileSync(PUBLIC_SITEMAP, xml, 'utf8');
}

function buildDerivedFaq(article) {
  const faq = [];
  const sectionMap = [
    ['ce monitorizezi acasa', 'Ce urmaresti acasa?'],
    ['ce poti face pana vorbesti cu medicul', 'Ce poti face pana vorbesti cu medicul?'],
    ['cand suni pediatrul in aceeasi zi', 'Cand suni pediatrul in aceeasi zi?'],
    ['cand mergi la urgenta', 'Cand mergi la urgenta?'],
  ];

  for (const [headingNeedle, question] of sectionMap) {
    const answer = extractAnswerForHeading(article.content || [], headingNeedle);
    if (answer) {
      faq.push({ question, answer });
    }
  }

  if (!faq.length) {
    faq.push({
      question: `Ce este important de retinut despre ${String(article.title || '').toLowerCase()}?`,
      answer: article.excerpt || article.title || '',
    });
  }

  return faq.slice(0, 4);
}

function extractAnswerForHeading(blocks, headingNeedle) {
  for (let index = 0; index < blocks.length; index += 1) {
    const block = blocks[index];
    if (block.type !== 'heading' || !block.content) {
      continue;
    }

    if (!normalize(block.content).includes(headingNeedle)) {
      continue;
    }

    const next = blocks[index + 1];
    if (!next) {
      return null;
    }

    if (next.type === 'list' && Array.isArray(next.items) && next.items.length) {
      return next.items.join(' ');
    }

    if (next.type === 'paragraph' && next.content) {
      return next.content;
    }

    if (next.type === 'table' && Array.isArray(next.table?.rows) && next.table.rows.length) {
      return next.table.rows.map((row) => row.join(' - ')).join(' ');
    }
  }

  return null;
}

function buildDefaultReferences(article) {
  const haystack = normalize([article.title, article.excerpt, ...(article.tags || [])].join(' '));
  const references = [
    {
      label: 'HealthyChildren.org - American Academy of Pediatrics',
      url: 'https://www.healthychildren.org/English/ages-stages/baby/Pages/default.aspx',
      publisher: 'American Academy of Pediatrics',
    },
    {
      label: "MedlinePlus - Children's Health",
      url: 'https://medlineplus.gov/childrenshealth.html',
      publisher: 'U.S. National Library of Medicine',
    },
  ];

  if (
    haystack.includes('diversific') ||
    haystack.includes('formula') ||
    haystack.includes('lapte') ||
    haystack.includes('manc')
  ) {
    references.push(
      {
        label: 'CDC - Infant and Toddler Nutrition',
        url: 'https://www.cdc.gov/infant-toddler-nutrition/index.html',
        publisher: 'CDC',
      },
      {
        label: 'WHO - Infant and young child feeding',
        url: 'https://www.who.int/news-room/fact-sheets/detail/infant-and-young-child-feeding',
        publisher: 'WHO',
      }
    );
  }

  if (
    haystack.includes('somn') ||
    haystack.includes('respirat') ||
    haystack.includes('febra') ||
    haystack.includes('tuse')
  ) {
    references.push({
      label: 'NHS - Baby health',
      url: 'https://www.nhs.uk/baby/',
      publisher: 'NHS',
    });
  }

  if (
    haystack.includes('crest') ||
    haystack.includes('greutate') ||
    haystack.includes('inaltime') ||
    haystack.includes('lungime')
  ) {
    references.push({
      label: 'WHO - Child growth',
      url: 'https://www.who.int/health-topics/child-growth',
      publisher: 'WHO',
    });
  }

  return references.slice(0, 4);
}

function matchesTopic(article, topic) {
  const searchableFields =
    topic.matchScope === 'metadata'
      ? [article.title, article.excerpt, article.category, ...(article.tags || [])]
      : [
          article.title,
          article.excerpt,
          article.category,
          ...(article.tags || []),
          extractTextFromBlocks(article.content || []),
        ];

  const haystack = normalize(searchableFields.join(' '));

  return topic.keywords.some((keyword) => haystack.includes(normalize(keyword)));
}

function extractTextFromBlocks(blocks) {
  return blocks
    .map((block) => {
      if (!block || typeof block !== 'object') {
        return '';
      }

      if (['heading', 'paragraph', 'blockquote'].includes(block.type)) {
        return block.content || '';
      }

      if (block.type === 'list') {
        return Array.isArray(block.items) ? block.items.join(' ') : '';
      }

      if (block.type === 'table') {
        const headers = Array.isArray(block.table?.headers) ? block.table.headers.join(' ') : '';
        const rows = Array.isArray(block.table?.rows)
          ? block.table.rows.map((row) => row.join(' ')).join(' ')
          : '';
        return `${headers} ${rows}`.trim();
      }

      return '';
    })
    .join(' ');
}

function normalize(value) {
  return String(value || '')
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '');
}

function renderFaq(faq) {
  if (!Array.isArray(faq) || !faq.length) {
    return '';
  }

  return `
    <section class="quick-box">
      <h2>Intrebari rapide</h2>
      ${faq
        .map(
          (item) => `
        <article class="faq-item">
          <h3>${escapeHtml(item.question)}</h3>
          <p>${escapeHtml(item.answer)}</p>
        </article>
      `
        )
        .join('')}
    </section>
  `;
}

function renderReferences(references) {
  if (!Array.isArray(references) || !references.length) {
    return '';
  }

  return `
    <section class="quick-box">
      <h2>Surse utile</h2>
      <ul>
        ${references
          .map(
            (reference) => `
          <li>
            <a href="${escapeHtml(reference.url)}">${escapeHtml(reference.label)}</a>${
              reference.publisher ? ` - ${escapeHtml(reference.publisher)}` : ''
            }
          </li>
        `
          )
          .join('')}
      </ul>
    </section>
  `;
}

function buildDocument({
  title,
  description,
  canonicalUrl,
  imageUrl,
  keywords = '',
  type,
  body,
  structuredData,
}) {
  const serializedStructuredData = Array.isArray(structuredData)
    ? structuredData
        .map((item) => `<script type="application/ld+json">${JSON.stringify(item)}</script>`)
        .join('\n')
    : `<script type="application/ld+json">${JSON.stringify(structuredData)}</script>`;

  return `<!doctype html>
<html lang="ro">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>${escapeHtml(title)}</title>
  <meta name="description" content="${escapeHtml(description)}">
  <meta name="robots" content="index, follow, max-image-preview:large">
  <meta name="keywords" content="${escapeHtml(keywords)}">
  <link rel="canonical" href="${canonicalUrl}">
  <meta property="og:type" content="${type}">
  <meta property="og:title" content="${escapeHtml(title)}">
  <meta property="og:description" content="${escapeHtml(description)}">
  <meta property="og:url" content="${canonicalUrl}">
  <meta property="og:image" content="${imageUrl}">
  <meta property="og:site_name" content="Bebelul Meu">
  <meta name="twitter:card" content="summary_large_image">
  <meta name="twitter:title" content="${escapeHtml(title)}">
  <meta name="twitter:description" content="${escapeHtml(description)}">
  <meta name="twitter:image" content="${imageUrl}">
  ${serializedStructuredData}
  <style>
    :root {
      color-scheme: light;
      --bg: #f8fafc;
      --paper: #ffffff;
      --paper-soft: #f8fafc;
      --text: #0f172a;
      --muted: #475569;
      --line: #dbe4f0;
      --brand: #2563eb;
      --brand-soft: #dbeafe;
    }
    @media (prefers-color-scheme: dark) {
      :root {
        color-scheme: dark;
        --bg: #0b1220;
        --paper: #111827;
        --paper-soft: rgba(15, 23, 42, 0.78);
        --text: #f8fafc;
        --muted: #cbd5e1;
        --line: rgba(148, 163, 184, 0.22);
        --brand: #93c5fd;
        --brand-soft: rgba(59, 130, 246, 0.18);
      }
    }
    * { box-sizing: border-box; }
    body {
      margin: 0;
      font-family: "Segoe UI", sans-serif;
      background: radial-gradient(circle at top, #eff6ff 0, var(--bg) 38%);
      color: var(--text);
      line-height: 1.7;
    }
    a { color: var(--brand); }
    .page {
      width: min(1100px, calc(100% - 32px));
      margin: 0 auto;
      padding: 40px 0 72px;
    }
    .hero, .card, .article, .cta, .quick-box, .trust-card, .topic-card {
      background: var(--paper);
      border: 1px solid var(--line);
      border-radius: 24px;
      box-shadow: 0 18px 40px rgba(15, 23, 42, 0.06);
    }
    .hero, .card, .article, .cta, .quick-box, .trust-card, .topic-card {
      padding: 24px;
    }
    .hero {
      background: linear-gradient(135deg, var(--paper), var(--brand-soft));
    }
    @media (prefers-color-scheme: dark) {
      body {
        background: radial-gradient(circle at top, rgba(59, 130, 246, 0.14) 0, var(--bg) 38%);
      }
      .hero, .card, .article, .cta, .quick-box, .trust-card, .topic-card {
        box-shadow: 0 18px 44px rgba(0, 0, 0, 0.3);
      }
      .hero,
      .quick-box {
        background: linear-gradient(135deg, rgba(37, 99, 235, 0.16), rgba(17, 24, 39, 0.98));
      }
    }
    .hero h1 {
      margin: 0 0 12px;
      line-height: 1.1;
      font-size: clamp(2rem, 4vw, 3.4rem);
    }
    .hero p, .card p, .quick-box p, .trust-card p, .topic-card p {
      margin: 0;
      color: var(--muted);
    }
    .eyebrow {
      display: inline-block;
      margin: 0 0 14px;
      padding: 6px 12px;
      border-radius: 999px;
      background: var(--brand-soft);
      color: var(--brand);
      font-size: 0.82rem;
      font-weight: 700;
      letter-spacing: 0.04em;
      text-transform: uppercase;
    }
    .topic-grid, .trust-grid, .grid, .chip-row {
      display: grid;
      gap: 20px;
      margin-top: 28px;
    }
    .topic-grid, .trust-grid, .grid {
      grid-template-columns: repeat(auto-fit, minmax(260px, 1fr));
    }
    .topic-card, .card {
      text-decoration: none;
    }
    .topic-head, .footer, .article-meta, .breadcrumbs {
      display: flex;
      flex-wrap: wrap;
      gap: 12px;
      align-items: center;
    }
    .topic-head { justify-content: space-between; }
    .topic-head span {
      padding: 4px 10px;
      border-radius: 999px;
      background: var(--brand-soft);
      color: var(--brand);
      font-weight: 700;
    }
    .card h2 {
      margin: 10px 0 12px;
      line-height: 1.2;
      font-size: 1.35rem;
    }
    .card .meta,
    .article-meta,
    .breadcrumbs {
      color: var(--muted);
      font-size: 0.92rem;
    }
    .footer { margin-top: 16px; }
    .article-page {
      width: min(920px, calc(100% - 32px));
    }
    .quick-box {
      margin-top: 24px;
      background: linear-gradient(135deg, var(--brand-soft), var(--paper));
    }
    .review-box {
      margin-top: 20px;
      display: grid;
      gap: 12px;
      grid-template-columns: repeat(auto-fit, minmax(180px, 1fr));
      color: var(--muted);
    }
    .faq-item {
      padding: 14px 0;
      border-top: 1px solid var(--line);
    }
    .faq-item:first-of-type {
      border-top: 0;
    }
    .content h2,
    .content h3,
    .content h4 {
      margin-top: 2rem;
      line-height: 1.2;
    }
    .content p,
    .content li,
    .content blockquote,
    .content td,
    .content th {
      color: var(--muted);
    }
    .content ul,
    .content ol {
      padding-left: 1.2rem;
    }
    .content table {
      width: 100%;
      border-collapse: collapse;
      margin: 24px 0;
      border-radius: 16px;
      border: 1px solid var(--line);
      overflow: hidden;
    }
    .content th,
    .content td {
      padding: 12px 14px;
      border-bottom: 1px solid var(--line);
      vertical-align: top;
    }
    .content th {
      background: var(--paper-soft);
      color: var(--text);
      text-align: left;
    }
    .content blockquote {
      margin: 24px 0;
      padding: 16px 20px;
      border-left: 4px solid var(--brand);
      background: var(--paper-soft);
      border-radius: 0 16px 16px 0;
    }
    .button {
      display: inline-flex;
      align-items: center;
      justify-content: center;
      min-height: 48px;
      padding: 0 18px;
      border-radius: 999px;
      background: var(--brand);
      color: #fff;
      text-decoration: none;
      font-weight: 700;
      margin-top: 10px;
    }
    .chip-row {
      grid-template-columns: repeat(auto-fit, minmax(160px, 1fr));
    }
    .chip {
      display: inline-block;
      padding: 10px 12px;
      border-radius: 999px;
      background: var(--brand-soft);
      color: var(--brand);
      font-size: 0.9rem;
      font-weight: 700;
      text-align: center;
    }
    @media (max-width: 720px) {
      .page {
        width: min(100% - 20px, 1100px);
        padding: 24px 0 48px;
      }
      .hero, .card, .article, .cta, .quick-box, .trust-card, .topic-card {
        padding: 20px;
        border-radius: 20px;
      }
    }
  </style>
</head>
<body>
${body}
</body>
</html>`;
}

function renderContentBlocks(blocks) {
  return blocks
    .map((block) => {
      switch (block.type) {
        case 'heading': {
          const level = Math.min(Math.max(Number(block.level) || 2, 1), 4);
          return `<h${level}>${escapeHtml(block.content || '')}</h${level}>`;
        }
        case 'paragraph':
          return `<p>${escapeHtml(block.content || '')}</p>`;
        case 'blockquote':
          return `<blockquote>${escapeHtml(block.content || '')}</blockquote>`;
        case 'list': {
          const tag = block.ordered ? 'ol' : 'ul';
          const items = Array.isArray(block.items)
            ? block.items.map((item) => `<li>${escapeHtml(item)}</li>`).join('')
            : '';
          return `<${tag}>${items}</${tag}>`;
        }
        case 'table': {
          const headers = Array.isArray(block.table?.headers)
            ? `<thead><tr>${block.table.headers
                .map((cell) => `<th>${escapeHtml(cell)}</th>`)
                .join('')}</tr></thead>`
            : '';
          const rows = Array.isArray(block.table?.rows)
            ? `<tbody>${block.table.rows
                .map(
                  (row) => `<tr>${row.map((cell) => `<td>${escapeHtml(cell)}</td>`).join('')}</tr>`
                )
                .join('')}</tbody>`
            : '';
          return `<table>${headers}${rows}</table>`;
        }
        case 'divider':
          return '<hr>';
        default:
          return '';
      }
    })
    .join('\n');
}

function ensureDir(targetPath) {
  fs.mkdirSync(targetPath, { recursive: true });
}

function escapeHtml(value) {
  return String(value || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}
