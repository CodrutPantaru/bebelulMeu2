#!/usr/bin/env node

/**
 * Pre-render Articles Script
 * Generates static HTML pages for each article for better SEO
 * Run after Angular build: `npm run build && node scripts/prerender-articles.js`
 */

const fs = require('fs');
const path = require('path');

// Configuration
const ARTICLES_DIR = path.join(__dirname, '../src/assets/data');
const OUTPUT_DIR = path.join(__dirname, '../dist/bebelulMeu2/browser/articles');
const BASE_URL = 'https://bebelulmeu.ro';

// Ensure output directory exists
if (!fs.existsSync(OUTPUT_DIR)) {
  fs.mkdirSync(OUTPUT_DIR, { recursive: true });
  console.log(`✓ Created output directory: ${OUTPUT_DIR}`);
}

// Read all article JSON files
const articleFiles = fs.readdirSync(ARTICLES_DIR)
  .filter(file => file.startsWith('article-') && file.endsWith('.json'))
  .sort((a, b) => {
    const numA = parseInt(a.match(/\d+/)[0]);
    const numB = parseInt(b.match(/\d+/)[0]);
    return numA - numB;
  });

if (articleFiles.length === 0) {
  console.warn('⚠ No article files found');
  process.exit(0);
}

console.log(`\n📄 Found ${articleFiles.length} articles to pre-render\n`);

// Process each article
let successCount = 0;
const failedArticles = [];

articleFiles.forEach(file => {
  try {
    const filePath = path.join(ARTICLES_DIR, file);
    const rawData = fs.readFileSync(filePath, 'utf-8');
    const article = JSON.parse(rawData);
    
    // Validate required fields
    if (!article.slug || !article.title) {
      throw new Error(`Missing slug or title in ${file}`);
    }

    // Generate HTML
    const html = generateArticleHTML(article);
    
    // Save to article-specific folder
    const articleDir = path.join(OUTPUT_DIR, article.slug);
    if (!fs.existsSync(articleDir)) {
      fs.mkdirSync(articleDir, { recursive: true });
    }

    const outputFile = path.join(articleDir, 'index.html');
    fs.writeFileSync(outputFile, html, 'utf-8');

    console.log(`✓ ${article.slug}`);
    successCount++;
  } catch (error) {
    console.error(`✗ Error processing ${file}: ${error.message}`);
    failedArticles.push(file);
  }
});

console.log(`\n✅ Pre-rendered ${successCount}/${articleFiles.length} articles successfully`);
if (failedArticles.length > 0) {
  console.log(`⚠ Failed articles: ${failedArticles.join(', ')}\n`);
}

/**
 * Generate HTML for an article
 * This is a minimal template - actual content loading happens client-side
 */
function generateArticleHTML(article) {
  const canonicalUrl = `${BASE_URL}/resources/${article.slug}`;
  const imageUrl = article.imageUrl || `${BASE_URL}/assets/icons/appIcon-512.png`;
  const description = article.excerpt || article.title;
  const keywords = article.tags ? article.tags.join(', ') : 'articole, bebeluș, ghid părinți';
  const publishedDate = article.publishedDate || new Date().toISOString().split('T')[0];

  return `<!DOCTYPE html>
<html lang="ro">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>${escapeHtml(article.title)} - Bebelul Meu</title>
  <meta name="description" content="${escapeHtml(description)}">
  <meta name="keywords" content="${escapeHtml(keywords)}">
  <meta name="author" content="${escapeHtml(article.author || 'Echipa Bebelul Meu')}">
  
  <!-- Canonical URL -->
  <link rel="canonical" href="${canonicalUrl}">
  
  <!-- Open Graph Tags (Facebook, LinkedIn) -->
  <meta property="og:type" content="article">
  <meta property="og:title" content="${escapeHtml(article.title)}">
  <meta property="og:description" content="${escapeHtml(description)}">
  <meta property="og:image" content="${imageUrl}">
  <meta property="og:url" content="${canonicalUrl}">
  <meta property="og:site_name" content="Bebelul Meu">
  
  <!-- Article-specific OG Tags -->
  <meta property="article:published_time" content="${publishedDate}">
  <meta property="article:author" content="${escapeHtml(article.author || 'Echipa Bebelul Meu')}">
  ${article.tags ? `<meta property="article:tag" content="${article.tags.join('">\\n  <meta property="article:tag" content="')}">` : ''}
  
  <!-- Twitter Card Tags -->
  <meta name="twitter:card" content="summary_large_image">
  <meta name="twitter:title" content="${escapeHtml(article.title)}">
  <meta name="twitter:description" content="${escapeHtml(description)}">
  <meta name="twitter:image" content="${imageUrl}">
  
  <!-- Mobile & Preconnect -->
  <meta name="mobile-web-app-capable" content="yes">
  <meta name="theme-color" content="#3b82f6">
  <link rel="preconnect" href="https://fonts.googleapis.com">
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
  
  <!-- Sitemap reference -->
  <link rel="sitemap" type="application/xml" href="${BASE_URL}/sitemap.xml">
  
  <!-- Redirect to Angular app -->
  <script>
    // Redirect to Angular app which will load the full article
    // This allows crawlers to see content while users get the full app
    window.location.href = '/resources/${article.slug}';
  </script>
  
  <noscript>
    <meta http-equiv="refresh" content="0;url=/resources/${article.slug}">
  </noscript>
</head>
<body>
  <h1>${escapeHtml(article.title)}</h1>
  <p>${escapeHtml(description)}</p>
  <p>Redirecționare în progres...</p>
  <a href="/resources/${article.slug}">Click aici dacă nu ești redirecționat</a>
</body>
</html>`;
}

/**
 * Escape HTML special characters
 */
function escapeHtml(text) {
  if (!text) return '';
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

console.log('Done!\n');
