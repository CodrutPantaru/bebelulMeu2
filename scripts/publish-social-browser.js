#!/usr/bin/env node
/* eslint-disable no-console */
const fs = require('fs');
const path = require('path');
const readline = require('readline');
const { spawnSync } = require('child_process');
const { chromium } = require('@playwright/test');

const ROOT = path.resolve(__dirname, '..');
const RUN_ROOT = path.join(ROOT, 'marketing', 'browser-publish-runs');
const PROFILE_ROOT = process.env.BROWSER_PUBLISH_PROFILE_ROOT
  ? path.resolve(ROOT, process.env.BROWSER_PUBLISH_PROFILE_ROOT)
  : path.join(ROOT, 'marketing', 'browser-profiles');

const LABELS = {
  next: [
    'Next',
    'Înainte',
    'Inainte',
    'Continue',
    'Continuă',
    'Continua',
    'Done',
    'Gata',
  ],
  create: ['Create', 'Creează', 'Creeaza', 'Create reel', 'Creează reel', 'Reel'],
  publish: ['Publish', 'Post', 'Share', 'Distribuie', 'Publică', 'Publica'],
  accept: ['Accept all', 'Allow all cookies', 'Acceptă tot', 'Accepta tot', 'Accept'],
};

function parseArgs(argv) {
  const args = {
    manifest: '',
    platform: '',
    video: '',
    caption: '',
    limit: 0,
    headless: process.env.BROWSER_PUBLISH_HEADLESS === 'true',
    slowMo: Number(process.env.BROWSER_PUBLISH_SLOWMO || 80),
    publishClick: false,
    hold: true,
    interactive: true,
    planOnly: false,
  };

  for (let index = 0; index < argv.length; index += 1) {
    const item = argv[index];
    if (item === '--manifest') args.manifest = argv[++index];
    else if (item === '--platform') args.platform = argv[++index];
    else if (item === '--video') args.video = argv[++index];
    else if (item === '--caption') args.caption = argv[++index] || '';
    else if (item === '--limit') args.limit = Number(argv[++index] || 0);
    else if (item === '--headless') args.headless = true;
    else if (item === '--headed') args.headless = false;
    else if (item === '--slow-mo') args.slowMo = Number(argv[++index] || 80);
    else if (item === '--publish-click') args.publishClick = true;
    else if (item === '--no-hold') args.hold = false;
    else if (item === '--no-interactive') args.interactive = false;
    else if (item === '--plan-only') args.planOnly = true;
    else if (item === '--help' || item === '-h') {
      printHelp();
      process.exit(0);
    }
  }
  return args;
}

function printHelp() {
  console.log(`Usage:
  node scripts/publish-social-browser.js --manifest <batch-manifest>
  node scripts/publish-social-browser.js --platform <facebook|instagram|tiktok> --video <mp4> --caption "..."

Options:
  --publish-click      Click the final Publish/Post/Share button. Default stops before final publish.
  --no-hold            Close browser after staging. Default keeps it open for manual review.
  --headless           Run browser headless.
  --plan-only          Write a browser publish run plan without opening Playwright.
  --limit N            Process only first N items from a manifest.
`);
}

function resolvePath(value) {
  if (!value) return '';
  return path.isAbsolute(value) ? value : path.resolve(ROOT, value);
}

function relative(filePath) {
  return path.relative(ROOT, filePath).replace(/\\/g, '/');
}

function hasCommand(command, args = ['-version']) {
  const result = spawnSync(command, args, { stdio: 'ignore', windowsHide: true });
  return result.status === 0;
}

function videoDimensions(videoPath) {
  if (!hasCommand('ffprobe')) return null;
  const result = spawnSync(
    'ffprobe',
    [
      '-v',
      'error',
      '-select_streams',
      'v:0',
      '-show_entries',
      'stream=width,height',
      '-of',
      'csv=p=0:s=x',
      videoPath,
    ],
    { encoding: 'utf8', windowsHide: true }
  );
  if (result.status !== 0) return null;
  const [width, height] = String(result.stdout || '').trim().split('x').map(Number);
  if (!Number.isFinite(width) || !Number.isFinite(height) || width <= 0 || height <= 0) return null;
  return { width, height, ratio: width / height };
}

function instagramSafeVideo(videoPath, runDir) {
  const dimensions = videoDimensions(videoPath);
  if (!dimensions) return videoPath;
  if (dimensions.ratio >= 0.8 && dimensions.ratio <= 16 / 9) return videoPath;
  if (!hasCommand('ffmpeg')) return videoPath;

  const safeDir = path.join(runDir, 'instagram-safe');
  fs.mkdirSync(safeDir, { recursive: true });
  const parsed = path.parse(videoPath);
  const output = path.join(safeDir, `${parsed.name}.4x5.mp4`);
  if (fs.existsSync(output)) return output;

  const filter =
    '[0:v]scale=1080:1350:force_original_aspect_ratio=increase,crop=1080:1350,boxblur=28:2,setsar=1[bg];' +
    '[0:v]scale=1080:1350:force_original_aspect_ratio=decrease,setsar=1[fg];' +
    '[bg][fg]overlay=(W-w)/2:(H-h)/2,format=yuv420p';
  const result = spawnSync(
    'ffmpeg',
    [
      '-y',
      '-i',
      videoPath,
      '-filter_complex',
      filter,
      '-c:v',
      'libx264',
      '-preset',
      'veryfast',
      '-crf',
      '18',
      '-c:a',
      'aac',
      '-b:a',
      '128k',
      '-movflags',
      '+faststart',
      output,
    ],
    { stdio: 'ignore', windowsHide: true }
  );
  return result.status === 0 && fs.existsSync(output) ? output : videoPath;
}

function loadJson(filePath) {
  return JSON.parse(fs.readFileSync(filePath, 'utf8'));
}

function readIfExists(filePath) {
  return fs.existsSync(filePath) ? fs.readFileSync(filePath, 'utf8').trim() : '';
}

function loadLocalEnv() {
  for (const file of ['.env.local', '.env']) {
    const envPath = path.join(ROOT, file);
    if (!fs.existsSync(envPath)) continue;
    for (const line of fs.readFileSync(envPath, 'utf8').split(/\r?\n/)) {
      const trimmed = line.trim();
      if (!trimmed || trimmed.startsWith('#') || !trimmed.includes('=')) continue;
      const [key, ...rest] = trimmed.split('=');
      if (!process.env[key]) process.env[key] = rest.join('=').replace(/^["']|["']$/g, '');
    }
  }
}

function captionForRun(runDir, lang) {
  const caption = readIfExists(path.join(runDir, `caption.${lang}.txt`));
  const hashtags = readIfExists(path.join(runDir, `hashtags.${lang}.txt`));
  if (caption && hashtags && !caption.includes(hashtags)) return `${caption}\n\n${hashtags}`;
  return caption || hashtags;
}

function itemFromOutput(output, platform, lang) {
  const video = resolvePath(output.video);
  const runDir = resolvePath(output.runDir || path.dirname(video));
  return {
    name: output.name || path.basename(video, path.extname(video)),
    platform,
    video,
    runDir,
    caption: captionForRun(runDir, lang),
    sourceMetadata: output.metadata || '',
  };
}

function itemsFromManifest(manifestPath) {
  const manifest = loadJson(manifestPath);
  const platform = String(manifest.platform || 'facebook');
  const lang = String(manifest.language || 'ro');
  return (manifest.jobs || [])
    .filter((item) => item && item.video)
    .map((item) => itemFromOutput(item, platform, lang));
}

function directItem(args) {
  const video = resolvePath(args.video);
  return {
    name: path.basename(video, path.extname(video)),
    platform: args.platform,
    video,
    runDir: path.dirname(video),
    caption: args.caption,
  };
}

async function promptEnter(message, interactive) {
  if (!interactive) return;
  console.log(message);
  const rl = readline.createInterface({ input: process.stdin, output: process.stdout });
  await new Promise((resolve) => rl.question('Apasa Enter cand esti gata...', resolve));
  rl.close();
}

async function clickByLabels(page, labels, timeout = 2500) {
  for (const label of labels) {
    const exact = new RegExp(`^\\s*${escapeRegExp(label)}\\s*$`, 'i');
    const button = page.getByRole('button', { name: exact }).first();
    try {
      await button.click({ timeout });
      return true;
    } catch {}

    const link = page.getByRole('link', { name: exact }).first();
    try {
      await link.click({ timeout });
      return true;
    } catch {}

    const text = page.getByText(exact).first();
    try {
      await text.click({ timeout });
      return true;
    } catch {}
  }
  return false;
}

function escapeRegExp(value) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

async function acceptCookies(page) {
  await clickByLabels(page, LABELS.accept, 1200);
}

async function setVideoFile(page, videoPath, extraClicks = []) {
  for (const click of extraClicks) {
    await clickByLabels(page, click, 1200);
    const input = page.locator('input[type="file"]').last();
    if (await input.count()) {
      await input.setInputFiles(videoPath);
      return true;
    }
  }

  const input = page.locator('input[type="file"]').last();
  await input.waitFor({ state: 'attached', timeout: 45000 });
  await input.setInputFiles(videoPath);
  return true;
}

async function fillCaption(page, caption) {
  if (!caption) return false;
  const selectors = [
    'textarea[aria-label*="caption" i]',
    'textarea[placeholder*="caption" i]',
    'textarea',
    '[contenteditable="true"][aria-label*="caption" i]',
    '[contenteditable="true"][data-e2e*="caption" i]',
    '[contenteditable="true"]',
  ];

  for (const selector of selectors) {
    const target = page.locator(selector).first();
    if (!(await target.count())) continue;
    try {
      await target.click({ timeout: 3000 });
      await page.keyboard.press(process.platform === 'darwin' ? 'Meta+A' : 'Control+A');
      await page.keyboard.press('Backspace');
      await target.fill(caption, { timeout: 3000 });
      return true;
    } catch {
      try {
        await page.keyboard.type(caption, { delay: 8 });
        return true;
      } catch {}
    }
  }
  return false;
}

async function clickNextSeveral(page, count) {
  for (let index = 0; index < count; index += 1) {
    const clicked = await clickByLabels(page, LABELS.next, 6000);
    if (!clicked) return index;
    await page.waitForTimeout(1800);
  }
  return count;
}

async function maybeFinalClick(page, args) {
  if (!args.publishClick) return 'manual-review';
  const clicked = await clickByLabels(page, LABELS.publish, 10000);
  return clicked ? 'publish-clicked' : 'publish-button-not-found';
}

async function openFacebookComposer(page) {
  const url =
    process.env.META_BUSINESS_REELS_URL ||
    process.env.FACEBOOK_REELS_COMPOSER_URL ||
    'https://business.facebook.com/latest/reels_composer';
  await page.goto(url, { waitUntil: 'domcontentloaded', timeout: 90000 });
}

async function publishFacebook(page, item, args) {
  await openFacebookComposer(page);
  await acceptCookies(page);
  await setVideoFile(page, item.video, [LABELS.create, ['Add video', 'Adaugă video', 'Adauga video', 'Upload']]);
  await page.waitForTimeout(4000);
  await fillCaption(page, item.caption);
  await clickNextSeveral(page, 2);
  return maybeFinalClick(page, args);
}

async function publishInstagram(page, item, args) {
  item.video = instagramSafeVideo(item.video, item.runDir);
  await page.goto('https://www.instagram.com/', { waitUntil: 'domcontentloaded', timeout: 90000 });
  await acceptCookies(page);
  await clickByLabels(page, LABELS.create, 8000);
  await setVideoFile(page, item.video, [['Select from computer', 'Selectează de pe computer', 'Upload']]);
  await page.waitForTimeout(2500);
  await clickNextSeveral(page, 2);
  await fillCaption(page, item.caption);
  return maybeFinalClick(page, args);
}

async function publishTikTok(page, item, args) {
  await page.goto('https://www.tiktok.com/upload', { waitUntil: 'domcontentloaded', timeout: 90000 });
  await acceptCookies(page);
  await setVideoFile(page, item.video, [['Select video', 'Selectează video', 'Upload']]);
  await page.waitForTimeout(5000);
  await fillCaption(page, item.caption);
  return maybeFinalClick(page, args);
}

async function stageItem(page, item, args, runDir) {
  if (!fs.existsSync(item.video)) throw new Error(`Video missing: ${item.video}`);
  if (!['facebook', 'instagram', 'tiktok'].includes(item.platform)) {
    throw new Error(`Unsupported platform for browser publishing: ${item.platform}`);
  }

  const status =
    item.platform === 'facebook'
      ? await publishFacebook(page, item, args)
      : item.platform === 'instagram'
        ? await publishInstagram(page, item, args)
        : await publishTikTok(page, item, args);

  const screenshot = path.join(runDir, `${safeName(item.platform)}-${safeName(item.name)}.png`);
  await page.screenshot({ path: screenshot, fullPage: true });
  return { ...item, video: relative(item.video), runDir: relative(item.runDir), status, screenshot: relative(screenshot) };
}

function safeName(value) {
  return String(value).replace(/[^a-z0-9._-]+/gi, '-').replace(/^-+|-+$/g, '').slice(0, 80);
}

async function runBrowser(items, args, runDir) {
  const grouped = new Map();
  for (const item of items) {
    if (!grouped.has(item.platform)) grouped.set(item.platform, []);
    grouped.get(item.platform).push(item);
  }

  const results = [];
  for (const [platform, platformItems] of grouped.entries()) {
    const profileDir = path.join(PROFILE_ROOT, platform);
    fs.mkdirSync(profileDir, { recursive: true });
    const context = await chromium.launchPersistentContext(profileDir, {
      headless: args.headless,
      slowMo: args.slowMo,
      viewport: { width: 1365, height: 900 },
      acceptDownloads: true,
    });
    const page = context.pages()[0] || (await context.newPage());
    page.setDefaultTimeout(25000);

    try {
      await promptEnter(
        `Se deschide ${platform}. Daca nu esti logat, autentifica-te in browser si apoi continua.`,
        args.interactive,
      );
      for (const item of platformItems) {
        try {
          console.log(`Staging ${platform}: ${item.name}`);
          results.push(await stageItem(page, item, args, runDir));
          if (!args.publishClick) {
            await promptEnter(
              `Am incarcat clipul si caption-ul pentru ${item.name}. Verifica in browser; nu apas Publish automat.`,
              args.interactive,
            );
          }
        } catch (error) {
          const screenshot = path.join(runDir, `${safeName(platform)}-${safeName(item.name)}-error.png`);
          try {
            await page.screenshot({ path: screenshot, fullPage: true });
          } catch {}
          results.push({
            ...item,
            video: relative(item.video),
            runDir: relative(item.runDir),
            status: 'error',
            error: String(error && error.message ? error.message : error),
            screenshot: relative(screenshot),
          });
        }
      }
      if (args.hold && !args.headless) {
        await promptEnter(`Browserul ${platform} ramane deschis pentru verificare.`, args.interactive);
      }
    } finally {
      if (!args.hold || args.headless) await context.close();
    }
  }
  return results;
}

function writeRun(runDir, args, items, results) {
  const output = {
    createdAt: new Date().toISOString(),
    mode: args.planOnly ? 'plan-only' : 'playwright-browser',
    publishClick: args.publishClick,
    items: results || items.map((item) => ({ ...item, video: relative(item.video), runDir: relative(item.runDir), status: 'planned' })),
  };
  const outputPath = path.join(runDir, 'manifest.json');
  fs.writeFileSync(outputPath, `${JSON.stringify(output, null, 2)}\n`, 'utf8');
  return outputPath;
}

async function main() {
  loadLocalEnv();
  const args = parseArgs(process.argv.slice(2));
  let items;
  if (args.manifest) {
    items = itemsFromManifest(resolvePath(args.manifest));
  } else if (args.platform && args.video) {
    items = [directItem(args)];
  } else {
    printHelp();
    throw new Error('Use --manifest or both --platform and --video.');
  }

  if (args.limit > 0) items = items.slice(0, args.limit);
  const runDir = path.join(RUN_ROOT, new Date().toISOString().replace(/[:.]/g, '-'));
  fs.mkdirSync(runDir, { recursive: true });

  const results = args.planOnly ? null : await runBrowser(items, args, runDir);
  const outputPath = writeRun(runDir, args, items, results);
  console.log(`Browser publish run: ${relative(outputPath)}`);
  for (const item of results || items) {
    console.log(`- ${item.platform} ${item.name}: ${item.status || 'planned'}`);
  }
}

main().catch((error) => {
  console.error(error.stack || error.message || error);
  process.exitCode = 1;
});
