#!/usr/bin/env node

const fs = require('fs');
const path = require('path');
const https = require('https');

const PROJECT_ROOT = path.join(__dirname, '..');
const SITEMAP_PATH = path.join(PROJECT_ROOT, 'public', 'sitemap.xml');
const HOST = 'bebelulmeu.ro';
const KEY = '37cc9cd01ac94291a3e679fcd1a37ddf';
const KEY_FILE_PATH = path.join(PROJECT_ROOT, 'public', `${KEY}.txt`);
const KEY_LOCATION = `https://${HOST}/${KEY}.txt`;
const ENDPOINTS = ['https://www.bing.com/indexnow', 'https://api.indexnow.org/indexnow'];

main().catch((error) => {
  console.error('IndexNow submit failed:', error.message || error);
  process.exitCode = 1;
});

async function main() {
  ensureKeyFile();

  if (!fs.existsSync(SITEMAP_PATH)) {
    throw new Error(`Missing sitemap: ${SITEMAP_PATH}`);
  }

  const urls = readSitemapUrls(SITEMAP_PATH);
  if (!urls.length) {
    throw new Error('No URLs found in sitemap.');
  }

  const payload = JSON.stringify({
    host: HOST,
    key: KEY,
    keyLocation: KEY_LOCATION,
    urlList: urls
  });

  for (const endpoint of ENDPOINTS) {
    const response = await postJson(endpoint, payload);
    console.log(`${endpoint} -> ${response.statusCode}`);
    if (response.statusCode >= 400 && response.body) {
      console.log(response.body);
    }
  }
}

function ensureKeyFile() {
  if (!fs.existsSync(KEY_FILE_PATH)) {
    fs.writeFileSync(KEY_FILE_PATH, KEY, 'utf8');
  } else {
    const current = fs.readFileSync(KEY_FILE_PATH, 'utf8').trim();
    if (current !== KEY) {
      fs.writeFileSync(KEY_FILE_PATH, KEY, 'utf8');
    }
  }
}

function readSitemapUrls(filePath) {
  const sitemap = fs.readFileSync(filePath, 'utf8');
  const matches = [...sitemap.matchAll(/<loc>(.*?)<\/loc>/g)];
  return matches.map((match) => match[1]).filter(Boolean);
}

function postJson(endpoint, body) {
  const url = new URL(endpoint);

  return new Promise((resolve, reject) => {
    const req = https.request(
      {
        method: 'POST',
        hostname: url.hostname,
        path: `${url.pathname}${url.search}`,
        headers: {
          'Content-Type': 'application/json; charset=utf-8',
          'Content-Length': Buffer.byteLength(body)
        }
      },
      (res) => {
        const chunks = [];
        res.on('data', (chunk) => chunks.push(chunk));
        res.on('end', () => {
          resolve({
            statusCode: res.statusCode,
            body: Buffer.concat(chunks).toString('utf8')
          });
        });
      }
    );

    req.on('error', reject);
    req.write(body);
    req.end();
  });
}
