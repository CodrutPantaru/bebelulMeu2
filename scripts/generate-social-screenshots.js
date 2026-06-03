const fs = require('fs');
const http = require('http');
const path = require('path');
const crypto = require('crypto');
const { spawn, spawnSync } = require('child_process');
const { chromium } = require('playwright');

const root = path.resolve(__dirname, '..');
const baseUrl = process.env.MARKETING_BASE_URL || 'http://127.0.0.1:4300';
const port = Number(new URL(baseUrl).port || 4300);
const customOutputRoot = Boolean(process.env.MARKETING_SCREENSHOT_OUTPUT_ROOT);
const outputRoot = customOutputRoot
  ? path.resolve(root, process.env.MARKETING_SCREENSHOT_OUTPUT_ROOT)
  : path.join(root, 'marketing', 'twitter');
const requestedLanguages = (process.env.MARKETING_SCREENSHOT_LANGS || 'ro,en')
  .split(',')
  .map((lang) => lang.trim())
  .filter(Boolean);
const screenshotSeed =
  process.env.MARKETING_SCREENSHOT_SEED === undefined
    ? null
    : Number.parseInt(process.env.MARKETING_SCREENSHOT_SEED, 10);
const requestedChildProfile = process.env.MARKETING_SCREENSHOT_CHILD_PROFILE || 'auto';
const requestedTargetKeys = (process.env.MARKETING_SCREENSHOT_TARGET_KEYS || '')
  .split(',')
  .map((key) => key.trim())
  .filter(Boolean);
const recordingOutputRoot = process.env.MARKETING_RECORDING_OUTPUT_ROOT
  ? path.resolve(root, process.env.MARKETING_RECORDING_OUTPUT_ROOT)
  : null;
const requestedRecordingKeys = (process.env.MARKETING_RECORDING_KEYS || '')
  .split(',')
  .map((key) => key.trim())
  .filter(Boolean);
const childId = 'promo-child-maria';
const marketingUserId = 'marketing-pro-user';
const supabaseAuthStorageKey = 'sb-onpmkgcrxyfkwpkdqxep-auth-token';
const resolvedChildProfiles = {};

const allTargets = [
  { key: 'overview', route: '/', file: '01-overview' },
  { key: 'feeding', route: '/feeding', file: '07-hranire' },
  { key: 'formula', route: '/formula', file: '08-formula' },
  { key: 'sleep', route: '/sleeping', file: '02-somn' },
  { key: 'medicine', route: '/meds', file: '03-medicamente' },
  { key: 'treatments', route: '/treatments', file: '18-tratamente' },
  { key: 'diapers', route: '/diapers', file: '04-stocuri' },
  { key: 'temperature', route: '/temperature', file: '05-temperatura' },
  { key: 'growth', route: '/measurements', file: '06-crestere' },
  { key: 'timeline', route: '/timeline', file: '21-vaccinuri' },
  { key: 'diversification', route: '/diversificare', file: '22-diversificare' },
  { key: 'teething', route: '/teething', file: '23-dentitie', allowPremiumMarkers: true },
  { key: 'development', route: '/development', file: '24-dezvoltare' },
  { key: 'reports', route: '/reports', file: '25-rapoarte' },
  { key: 'feeding-quick', route: '/', file: '09-hranire-rapida', action: 'quick-feeding', allowModal: true },
  { key: 'feeding-add', route: '/feeding', file: '10-hranire-adauga', action: 'page-add', allowModal: true },
  { key: 'sleep-add', route: '/sleeping', file: '11-somn-adauga', action: 'page-add', allowModal: true },
  { key: 'diapers-quick', route: '/', file: '12-scutece-rapid', action: 'quick-diaper', allowModal: true },
  { key: 'diapers-add', route: '/diapers', file: '13-scutece-adauga', action: 'page-add', allowModal: true },
  { key: 'temperature-add', route: '/temperature', file: '14-temperatura-adauga', action: 'page-add', allowModal: true },
  { key: 'medicine-add', route: '/meds', file: '15-medicament-adauga', action: 'page-add', allowModal: true },
  { key: 'formula-add', route: '/formula', file: '16-lapte-praf-adauga', action: 'page-add', allowModal: true },
  { key: 'growth-add', route: '/measurements', file: '17-crestere-adauga', action: 'page-add', allowModal: true },
  { key: 'treatments-add', route: '/treatments', file: '19-tratamente-adauga', action: 'page-add', allowModal: true },
  { key: 'dose-quick', route: '/', file: '20-doza-rapida', action: 'quick-dose', allowModal: true },
];
const targets =
  requestedTargetKeys.length > 0
    ? allTargets.filter((target) => requestedTargetKeys.includes(target.key))
    : allTargets;

if (requestedTargetKeys.length > 0 && targets.length !== requestedTargetKeys.length) {
  const known = allTargets.map((target) => target.key).join(', ');
  const unknown = requestedTargetKeys
    .filter((key) => !allTargets.some((target) => target.key === key))
    .join(', ');
  throw new Error(`Unknown MARKETING_SCREENSHOT_TARGET_KEYS: ${unknown}. Known keys: ${known}`);
}

const recordingFlows = [
  {
    key: 'feeding',
    route: '/',
    resultRoute: '/feeding',
    file: 'feeding',
    action: 'quick-feeding',
    beforeSaveNeedles: ['biberon', 'lapte matern', 'pumped'],
    saveNeedles: ['hrani', 'hraneste', 'feed', 'salveaza', 'save'],
  },
  {
    key: 'sleep',
    route: '/sleeping',
    resultRoute: '/sleeping',
    file: 'sleep',
    action: 'page-add',
    saveNeedles: ['salveaza', 'save'],
  },
  {
    key: 'diapers',
    route: '/',
    resultRoute: '/diapers',
    file: 'diapers',
    action: 'quick-diaper',
    saveNeedles: ['foloseste', 'use', 'salveaza', 'save'],
  },
  {
    key: 'temperature',
    route: '/temperature',
    resultRoute: '/temperature',
    file: 'temperature',
    action: 'page-add',
    saveNeedles: ['salveaza', 'save'],
  },
  {
    key: 'medicine',
    route: '/meds',
    resultRoute: '/meds',
    file: 'medicine',
    action: 'page-add',
    saveNeedles: ['salveaza', 'adauga', 'save', 'add'],
  },
  {
    key: 'treatments',
    route: '/treatments',
    resultRoute: '/treatments',
    file: 'treatments',
    action: 'page-add',
    saveNeedles: ['adauga tratament', 'adauga', 'add treatment', 'salveaza', 'save'],
  },
  {
    key: 'formula',
    route: '/formula',
    resultRoute: '/formula',
    file: 'formula',
    action: 'page-add',
    saveNeedles: ['salveaza', 'adauga', 'save', 'add'],
  },
  {
    key: 'growth',
    route: '/measurements',
    resultRoute: '/measurements',
    file: 'growth',
    action: 'review-only',
  },
  {
    key: 'timeline',
    route: '/timeline',
    resultRoute: '/timeline',
    file: 'timeline',
    action: 'review-only',
  },
  {
    key: 'diversification',
    route: '/diversificare',
    resultRoute: '/diversificare',
    file: 'diversification',
    action: 'review-only',
  },
  {
    key: 'teething',
    route: '/teething',
    resultRoute: '/teething',
    file: 'teething',
    action: 'review-only',
  },
  {
    key: 'development',
    route: '/development',
    resultRoute: '/development',
    file: 'development',
    action: 'review-only',
  },
  {
    key: 'reports',
    route: '/reports',
    resultRoute: '/reports',
    file: 'reports',
    action: 'review-only',
  },
];
const recordingTargets =
  requestedRecordingKeys.length > 0
    ? recordingFlows.filter((target) => requestedRecordingKeys.includes(target.key))
    : recordingFlows;

if (requestedRecordingKeys.length > 0 && recordingTargets.length !== requestedRecordingKeys.length) {
  const known = recordingFlows.map((target) => target.key).join(', ');
  const unknown = requestedRecordingKeys
    .filter((key) => !recordingFlows.some((target) => target.key === key))
    .join(', ');
  throw new Error(`Unknown MARKETING_RECORDING_KEYS: ${unknown}. Known keys: ${known}`);
}

const romanianMarkers = [
  'Adaugă',
  'ÎNAPOI',
  'Somn',
  'Scutece',
  'Medicamente',
  'Măsurători',
  'Temperatură',
  'Hrană',
  'Greutate',
  'Înălțime',
  'Istoric',
];

romanianMarkers.push(
  'Adaug',
  'Adaugă',
  'Masuratori',
  'Măsurători',
  'Temperatura',
  'Temperatură',
  'Hrana',
  'Hrană',
  'Inaltime',
  'Înălțime',
  'Ore de somn',
  'Scutece rămase',
  'Somn înregistrat'
);

const lockedPremiumMarkers = [
  'PRO',
  'Treci la PRO',
  'Upgrade',
  'Upgrade to PRO',
  'Upgrade to Pro',
  'Deblocheaza',
  'Unlock',
  'Pro only',
  'PRO only',
  'Doar PRO',
  'Start free trial',
  'free trial',
];

function base64Url(buffer) {
  return buffer.toString('base64').replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/g, '');
}

function encryptSecureStorageValue(value) {
  const rawKey = crypto.randomBytes(32);
  const iv = crypto.randomBytes(12);
  const cipher = crypto.createCipheriv('aes-256-gcm', rawKey, iv);
  const encrypted = Buffer.concat([cipher.update(JSON.stringify(value), 'utf8'), cipher.final()]);
  const tag = cipher.getAuthTag();

  return {
    encryptionKey: JSON.stringify({
      kty: 'oct',
      k: base64Url(rawKey),
      alg: 'A256GCM',
      ext: true,
      key_ops: ['encrypt', 'decrypt'],
    }),
    encryptedValue: Buffer.concat([iv, encrypted, tag]).toString('base64'),
  };
}

function buildMarketingSession() {
  const now = Math.floor(Date.now() / 1000);
  const isoNow = new Date().toISOString();
  const appMetadata = {
    provider: 'email',
    providers: ['email'],
    plan: 'pro',
    plan_status: 'active',
    stripe_customer_id: 'cus_marketing_demo',
  };

  return {
    access_token: 'marketing-demo-access-token',
    refresh_token: 'marketing-demo-refresh-token',
    expires_in: 60 * 60 * 24 * 365,
    expires_at: now + 60 * 60 * 24 * 365,
    token_type: 'bearer',
    user: {
      id: marketingUserId,
      aud: 'authenticated',
      role: 'authenticated',
      email: 'demo@bebelul-meu.app',
      email_confirmed_at: isoNow,
      phone: '',
      confirmed_at: isoNow,
      last_sign_in_at: isoNow,
      app_metadata: appMetadata,
      raw_app_meta_data: appMetadata,
      user_metadata: {
        full_name: 'Marketing Demo',
        trial_status: 'expired',
      },
      raw_user_meta_data: {
        full_name: 'Marketing Demo',
        trial_status: 'expired',
      },
      identities: [],
      created_at: isoNow,
      updated_at: isoNow,
    },
  };
}

function normalizeText(value) {
  return String(value || '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/\s+/g, ' ')
    .trim()
    .toLowerCase();
}

async function clickElementContaining(page, needles, preferredSelector = 'button,[role="button"],a') {
  const clicked = await page.evaluate(
    ({ needles, preferredSelector }) => {
      const normalize = (value) =>
        String(value || '')
          .normalize('NFD')
          .replace(/[\u0300-\u036f]/g, '')
          .replace(/\s+/g, ' ')
          .trim()
          .toLowerCase();
      const normalizedNeedles = needles.map(normalize);
      const candidates = Array.from(document.querySelectorAll(preferredSelector)).filter((element) => {
        const rect = element.getBoundingClientRect();
        const style = window.getComputedStyle(element);
        return rect.width > 0 && rect.height > 0 && style.visibility !== 'hidden' && style.display !== 'none';
      });
      const target = candidates.find((element) => {
        const text = normalize(`${element.textContent || ''} ${element.getAttribute('aria-label') || ''}`);
        return normalizedNeedles.some((needle) => text.includes(needle));
      });
      if (!target) return false;
      target.scrollIntoView({ block: 'center', inline: 'center' });
      target.click();
      return true;
    },
    { needles, preferredSelector }
  );

  if (clicked) {
    await page.waitForTimeout(700);
  }
  return clicked;
}

async function clickPageFooterAdd(page) {
  const clicked = await page.evaluate(() => {
    const buttons = Array.from(document.querySelectorAll('app-page-footer button')).filter((element) => {
      const rect = element.getBoundingClientRect();
      const style = window.getComputedStyle(element);
      return rect.width > 0 && rect.height > 0 && style.visibility !== 'hidden' && style.display !== 'none';
    });
    const addButton = buttons[buttons.length - 1];
    if (!addButton) return false;
    addButton.scrollIntoView({ block: 'center', inline: 'center' });
    addButton.click();
    return true;
  });

  if (clicked) {
    await page.waitForTimeout(700);
  }
  return clicked;
}

async function waitForModalOrChange(page) {
  await page
    .waitForFunction(
      () =>
        Boolean(
          document.querySelector('app-modal-layout') ||
            document.querySelector('[role="dialog"]') ||
            document.querySelector('.fixed.inset-0')
        ),
      { timeout: 2500 }
    )
    .catch(() => {});
  await page.evaluate(() => document.fonts?.ready);
  await page.waitForTimeout(300);
}

async function prepareTarget(page, target) {
  if (!target.action) return true;

  let clicked = false;
  if (target.action === 'page-add') {
    clicked = await clickPageFooterAdd(page);
  } else if (target.action === 'quick-feeding') {
    clicked = await clickElementContaining(page, ['hrana', 'hranire', 'feed']);
  } else if (target.action === 'quick-diaper') {
    clicked = await clickElementContaining(page, ['scutec', 'diaper']);
  } else if (target.action === 'quick-dose') {
    clicked = await clickElementContaining(page, ['doza noua', 'doza', 'dose']);
  }

  if (clicked) {
    await waitForModalOrChange(page);
  }
  return clicked;
}

async function installMarketingPointer(page) {
  await page.evaluate(() => {
    if (window.__marketingTapAt && window.__marketingDragAt) return;

    const style = document.createElement('style');
    style.id = 'marketing-pointer-style';
    style.textContent = `
      .marketing-pointer-layer {
        position: fixed;
        inset: 0;
        z-index: 2147483647;
        pointer-events: none;
      }
      .marketing-pointer-dot {
        position: fixed;
        width: 34px;
        height: 34px;
        margin-left: -17px;
        margin-top: -17px;
        border-radius: 999px;
        background: rgba(255, 255, 255, 0.92);
        border: 3px solid rgba(12, 173, 173, 0.94);
        box-shadow: 0 8px 24px rgba(15, 23, 42, 0.22);
        transform: scale(0.94);
      }
      .marketing-pointer-ripple {
        position: fixed;
        width: 34px;
        height: 34px;
        margin-left: -17px;
        margin-top: -17px;
        border-radius: 999px;
        border: 4px solid rgba(12, 173, 173, 0.42);
        animation: marketing-ripple 520ms ease-out forwards;
      }
      @keyframes marketing-ripple {
        from { opacity: 0.85; transform: scale(0.75); }
        to { opacity: 0; transform: scale(2.8); }
      }
    `;
    document.head.appendChild(style);

    const layer = document.createElement('div');
    layer.className = 'marketing-pointer-layer';
    document.body.appendChild(layer);

    window.__marketingTapAt = (x, y) => {
      const ripple = document.createElement('div');
      ripple.className = 'marketing-pointer-ripple';
      ripple.style.left = `${x}px`;
      ripple.style.top = `${y}px`;
      const dot = document.createElement('div');
      dot.className = 'marketing-pointer-dot';
      dot.style.left = `${x}px`;
      dot.style.top = `${y}px`;
      layer.appendChild(ripple);
      layer.appendChild(dot);
      window.setTimeout(() => dot.remove(), 430);
      window.setTimeout(() => ripple.remove(), 620);
    };

    window.__marketingDragAt = (x, startY, endY) => {
      const dot = document.createElement('div');
      dot.className = 'marketing-pointer-dot';
      dot.style.left = `${x}px`;
      dot.style.top = `${startY}px`;
      dot.style.transition = 'top 620ms cubic-bezier(0.2, 0.7, 0.2, 1), opacity 220ms ease';
      layer.appendChild(dot);
      window.requestAnimationFrame(() => {
        dot.style.top = `${endY}px`;
      });
      window.setTimeout(() => {
        dot.style.opacity = '0';
      }, 680);
      window.setTimeout(() => dot.remove(), 980);
    };
  });
}

async function tapAt(page, x, y, waitMs = 850) {
  await installMarketingPointer(page);
  await page.evaluate(({ x, y }) => window.__marketingTapAt?.(x, y), { x, y });
  await page.waitForTimeout(190);
  await page.touchscreen.tap(x, y).catch(async () => {
    await page.mouse.click(x, y);
  });
  await page.waitForTimeout(waitMs);
}

async function findElementPoint(page, needles, preferredSelector = 'button,[role="button"],a') {
  return page.evaluate(
    ({ needles, preferredSelector }) => {
      const normalize = (value) =>
        String(value || '')
          .normalize('NFD')
          .replace(/[\u0300-\u036f]/g, '')
          .replace(/\s+/g, ' ')
          .trim()
          .toLowerCase();
      const normalizedNeedles = needles.map(normalize);
      const candidates = Array.from(document.querySelectorAll(preferredSelector)).filter((element) => {
        const rect = element.getBoundingClientRect();
        const style = window.getComputedStyle(element);
        return rect.width > 0 && rect.height > 0 && style.visibility !== 'hidden' && style.display !== 'none';
      });
      const target = candidates.find((element) => {
        const text = normalize(`${element.textContent || ''} ${element.getAttribute('aria-label') || ''}`);
        return normalizedNeedles.some((needle) => text.includes(needle));
      });
      if (!target) return null;
      target.scrollIntoView({ block: 'center', inline: 'center' });
      const rect = target.getBoundingClientRect();
      return { x: rect.left + rect.width / 2, y: rect.top + rect.height / 2 };
    },
    { needles, preferredSelector }
  );
}

async function tapElementContaining(page, needles, preferredSelector = 'button,[role="button"],a') {
  const point = await findElementPoint(page, needles, preferredSelector);
  if (!point) return false;
  await tapAt(page, point.x, point.y);
  return true;
}

async function tapFeedingType(page, type) {
  const labelsByType = {
    pumped: ['lapte matern (biberon)', 'breast milk (bottle)', 'pumped milk', 'pumped'],
    breastmilk: ['san', 'sân', 'breast'],
    formula: ['lapte praf', 'formula'],
  };
  const point = await page.evaluate(
    ({ labels }) => {
      const normalize = (value) =>
        String(value || '')
          .normalize('NFD')
          .replace(/[\u0300-\u036f]/g, '')
          .replace(/\s+/g, ' ')
          .trim()
          .toLowerCase();
      const normalizedLabels = labels.map(normalize);
      const buttons = Array.from(document.querySelectorAll('button,[role="button"]')).filter((element) => {
        const rect = element.getBoundingClientRect();
        const style = window.getComputedStyle(element);
        return (
          rect.width > 0 &&
          rect.height > 0 &&
          style.visibility !== 'hidden' &&
          style.display !== 'none' &&
          !element.disabled
        );
      });
      const target = buttons.find((element) => {
        const text = normalize(`${element.textContent || ''} ${element.getAttribute('aria-label') || ''}`);
        return normalizedLabels.some((label) => text.includes(label));
      });
      if (!target) return null;
      target.scrollIntoView({ block: 'center', inline: 'center' });
      const rect = target.getBoundingClientRect();
      return { x: rect.left + rect.width / 2, y: rect.top + rect.height / 2 };
    },
    { labels: labelsByType[type] || [] }
  );
  if (!point) return false;
  await tapAt(page, point.x, point.y);
  return true;
}

async function tapExactButton(page, labels) {
  const point = await page.evaluate(
    ({ labels }) => {
      const normalize = (value) =>
        String(value || '')
          .normalize('NFD')
          .replace(/[\u0300-\u036f]/g, '')
          .replace(/\s+/g, ' ')
          .trim()
          .toLowerCase();
      const normalizedLabels = labels.map(normalize);
      const buttons = Array.from(document.querySelectorAll('button,[role="button"]')).filter((element) => {
        const rect = element.getBoundingClientRect();
        const style = window.getComputedStyle(element);
        return (
          rect.width > 0 &&
          rect.height > 0 &&
          style.visibility !== 'hidden' &&
          style.display !== 'none' &&
          !element.disabled
        );
      });
      const target = buttons.find((element) => {
        const text = normalize(`${element.textContent || ''} ${element.getAttribute('aria-label') || ''}`);
        return normalizedLabels.some((label) => text === label || text === `${label} g` || text === `${label}g`);
      });
      if (!target) return null;
      target.scrollIntoView({ block: 'center', inline: 'center' });
      const rect = target.getBoundingClientRect();
      return { x: rect.left + rect.width / 2, y: rect.top + rect.height / 2 };
    },
    { labels }
  );
  if (!point) return false;
  await tapAt(page, point.x, point.y);
  return true;
}

async function findVisibleControlPoint(page, selector, index = 0) {
  return page.evaluate(
    ({ selector, index }) => {
      const controls = Array.from(document.querySelectorAll(selector)).filter((element) => {
        const rect = element.getBoundingClientRect();
        const style = window.getComputedStyle(element);
        return (
          rect.width > 0 &&
          rect.height > 0 &&
          style.visibility !== 'hidden' &&
          style.display !== 'none' &&
          !element.disabled &&
          !element.readOnly
        );
      });
      const target = controls[index] || null;
      if (!target) return null;
      target.scrollIntoView({ block: 'center', inline: 'center' });
      const rect = target.getBoundingClientRect();
      return { x: rect.left + rect.width / 2, y: rect.top + Math.min(rect.height / 2, 30) };
    },
    { selector, index }
  );
}

async function typeVisibleControl(page, selector, value, index = 0, delay = 82) {
  const point = await findVisibleControlPoint(page, selector, index);
  if (!point) return false;
  await tapAt(page, point.x, point.y, 100);
  await page.waitForTimeout(160);
  const focused = await page.evaluate(
    ({ selector, index }) => {
      const controls = Array.from(document.querySelectorAll(selector)).filter((element) => {
        const rect = element.getBoundingClientRect();
        const style = window.getComputedStyle(element);
        return (
          rect.width > 0 &&
          rect.height > 0 &&
          style.visibility !== 'hidden' &&
          style.display !== 'none' &&
          !element.disabled &&
          !element.readOnly
        );
      });
      const target = controls[index] || null;
      if (!target) return false;
      target.focus();
      if (typeof target.select === 'function') target.select();
      const proto =
        target instanceof HTMLTextAreaElement
          ? HTMLTextAreaElement.prototype
          : target instanceof HTMLInputElement
            ? HTMLInputElement.prototype
            : null;
      const setter = proto ? Object.getOwnPropertyDescriptor(proto, 'value')?.set : null;
      if (setter) setter.call(target, '');
      else target.value = '';
      target.dispatchEvent(new Event('input', { bubbles: true }));
      target.dispatchEvent(new Event('change', { bubbles: true }));
      return true;
    },
    { selector, index }
  );
  if (!focused) return false;
  await page.keyboard.type(String(value), { delay });
  await page.waitForTimeout(300);
  await page.evaluate(
    ({ selector, index, value }) => {
      const controls = Array.from(document.querySelectorAll(selector)).filter((element) => {
        const rect = element.getBoundingClientRect();
        const style = window.getComputedStyle(element);
        return (
          rect.width > 0 &&
          rect.height > 0 &&
          style.visibility !== 'hidden' &&
          style.display !== 'none' &&
          !element.disabled &&
          !element.readOnly
        );
      });
      const target = controls[index] || null;
      if (!target || String(target.value ?? '') === String(value)) return;
      const proto =
        target instanceof HTMLTextAreaElement
          ? HTMLTextAreaElement.prototype
          : target instanceof HTMLInputElement
            ? HTMLInputElement.prototype
            : null;
      const setter = proto ? Object.getOwnPropertyDescriptor(proto, 'value')?.set : null;
      if (setter) setter.call(target, String(value));
      else target.value = String(value);
      target.dispatchEvent(new Event('input', { bubbles: true }));
      target.dispatchEvent(new Event('change', { bubbles: true }));
    },
    { selector, index, value: String(value) }
  );
  return true;
}

async function setNaturalRecordingFields(page, flow) {
  if (flow.key === 'feeding') {
    await tapFeedingType(page, 'pumped');
    await page.waitForTimeout(260);
    await typeVisibleControl(page, 'input[type="number"]', '120');
    return;
  }

  if (flow.key === 'diapers') {
    await tapElementContaining(page, ['scaun', 'poop']);
    await page.waitForTimeout(220);
    await typeVisibleControl(page, 'input[type="text"]', 'normal');
    return;
  }

  if (flow.key === 'sleep') {
    await typeVisibleControl(page, 'textarea', 'somn de pranz');
    return;
  }

  if (flow.key === 'temperature') {
    await typeVisibleControl(page, 'input[type="text"]', '37.4');
    await typeVisibleControl(page, 'textarea', 'dupa somn');
    return;
  }

  if (flow.key === 'medicine') {
    const medicineDemo = await page.evaluate(() => {
      const readList = (key) => {
        try {
          return JSON.parse(localStorage.getItem(key) || '[]');
        } catch {
          return [];
        }
      };
      const medicines = [
        ...readList('medicines_cabinet__marketing-pro-user'),
        ...readList('medicines_cabinet__guest'),
      ];
      const match = medicines.find((item) => /ser fiziologic|saline/i.test(String(item.name || ''))) || medicines[0] || {};
      return {
        name: match.name || 'Ser fiziologic',
        quantity: match.quantity || 20,
        shelfLifeDays: match.shelfLifeDays || 14,
        notes: match.notes || 'pentru nas infundat',
      };
    });
    await typeVisibleControl(page, 'input[type="text"]', medicineDemo.name);
    await typeVisibleControl(page, 'input[type="number"]', String(medicineDemo.quantity), 0);
    await typeVisibleControl(page, 'input[type="number"]', String(medicineDemo.shelfLifeDays), 1);
    await typeVisibleControl(page, 'textarea', String(medicineDemo.notes).toLowerCase());
    return;
  }

  if (flow.key === 'treatments') {
    await typeVisibleControl(page, 'input[type="text"]', 'Nas infundat');
    await tapElementContaining(page, ['continua', 'continue']);
    await waitForModalOrChange(page);
    await page.waitForTimeout(500);
    await typeVisibleControl(page, 'input[type="text"]', 'Ser fiziologic');
    await typeVisibleControl(page, 'input[type="number"]', '20', 0);
    await typeVisibleControl(page, 'textarea', 'pentru nas infundat');
    await typeVisibleControl(page, 'input[type="number"]', '1', 2);
    await typeVisibleControl(page, 'input[type="number"]', '5', 3);
    await typeVisibleControl(page, 'textarea', 'conform recomandarii medicului', 1);
    return;
  }

  if (flow.key === 'formula') {
    await typeVisibleControl(page, 'input[type="text"]', 'Aptamil');
    await tapExactButton(page, ['2']);
    await tapExactButton(page, ['800', '800g', '800 g']);
    await page.waitForTimeout(220);
    await typeVisibleControl(page, 'input[type="number"]', '6', 1);
    await typeVisibleControl(page, 'textarea', 'cutie deschisa');
    return;
  }

  if (flow.key === 'growth') {
    await typeVisibleControl(page, 'input[type="text"]', '72');
    await typeVisibleControl(page, 'textarea', 'control lunar');
  }
}

async function tapPageFooterAdd(page) {
  const point = await page.evaluate(() => {
    const buttons = Array.from(document.querySelectorAll('app-page-footer button')).filter((element) => {
      const rect = element.getBoundingClientRect();
      const style = window.getComputedStyle(element);
      return rect.width > 0 && rect.height > 0 && style.visibility !== 'hidden' && style.display !== 'none';
    });
    const addButton = buttons[buttons.length - 1];
    if (!addButton) return null;
    addButton.scrollIntoView({ block: 'center', inline: 'center' });
    const rect = addButton.getBoundingClientRect();
    return { x: rect.left + rect.width / 2, y: rect.top + rect.height / 2 };
  });
  if (!point) return false;
  await tapAt(page, point.x, point.y);
  return true;
}

async function prepareRecordingAction(page, flow) {
  if (flow.action === 'review-only') return true;
  if (flow.action === 'page-add') return tapPageFooterAdd(page);
  if (flow.action === 'quick-feeding') return tapElementContaining(page, ['hrana', 'hranire', 'feed']);
  if (flow.action === 'quick-diaper') return tapElementContaining(page, ['scutec', 'diaper']);
  if (flow.action === 'quick-dose') return tapElementContaining(page, ['doza noua', 'doza', 'dose']);
  return false;
}

async function closeModalIfVisible(page) {
  return tapElementContaining(page, ['inchide', 'anuleaza', 'close', 'cancel']);
}

async function scrollPrimaryContainer(page, deltaY = 460) {
  return page.evaluate(({ deltaY }) => {
    const viewportWidth = window.innerWidth || document.documentElement.clientWidth || 390;
    const viewportHeight = window.innerHeight || document.documentElement.clientHeight || 844;
    const isVisible = (element) => {
      if (!element) return false;
      const rect = element.getBoundingClientRect();
      const style = window.getComputedStyle(element);
      return (
        rect.width >= Math.min(260, viewportWidth * 0.65) &&
        rect.height >= 180 &&
        rect.bottom > 80 &&
        rect.top < viewportHeight - 40 &&
        style.visibility !== 'hidden' &&
        style.display !== 'none'
      );
    };
    const scrollRoom = (element) => Math.max(0, element.scrollHeight - element.clientHeight);
    const isDocumentScroller = (element) =>
      element === document.scrollingElement || element === document.documentElement || element === document.body;
    const hasRealOverflow = (element) => {
      if (isDocumentScroller(element)) return true;
      const overflowY = window.getComputedStyle(element).overflowY;
      return ['auto', 'scroll', 'overlay'].includes(overflowY);
    };
    const scoreElement = (element) => {
      const rect = element.getBoundingClientRect();
      const text = `${element.tagName || ''} ${element.id || ''} ${element.className || ''} ${element.getAttribute?.('role') || ''}`.toLowerCase();
      let score = scrollRoom(element);
      if (hasRealOverflow(element)) score += 1200;
      if (text.includes('main') || text.includes('content') || text.includes('page')) score += 900;
      if (text.includes('overflow') || text.includes('scroll')) score += 700;
      if (text.includes('history') || text.includes('list') || text.includes('timeline')) score += 500;
      if (rect.top <= 120 && rect.bottom >= viewportHeight * 0.65) score += 350;
      if (isDocumentScroller(element)) score += 120;
      return score;
    };

    const elements = [
      document.scrollingElement,
      document.documentElement,
      document.body,
      ...document.querySelectorAll('main,ion-content,[role="main"],.overflow-y-auto,.overflow-auto,[class*="overflow-y"],[class*="scroll"],app-root *'),
    ].filter((element, index, list) => element && list.indexOf(element) === index);

    const visibleScrollable = elements.filter((element) => isVisible(element) && scrollRoom(element) > 16);
    const realOverflowCandidates = visibleScrollable.filter(hasRealOverflow);
    const candidates = (realOverflowCandidates.length ? realOverflowCandidates : visibleScrollable).sort(
      (a, b) => scoreElement(b) - scoreElement(a)
    );
    const target = candidates[0] || document.scrollingElement || document.documentElement || document.body;
    const before = target.scrollTop || window.scrollY || 0;
    if (isDocumentScroller(target)) {
      window.scrollBy({ top: deltaY, left: 0, behavior: 'smooth' });
    } else {
      target.scrollBy({ top: deltaY, left: 0, behavior: 'smooth' });
    }
    return new Promise((resolve) => {
      window.setTimeout(() => {
        const after = target.scrollTop || window.scrollY || 0;
        resolve({
          before,
          after,
          changed: Math.abs(after - before) > 8,
          tagName: target.tagName || 'WINDOW',
          className: String(target.className || '').slice(0, 100),
        });
      }, 520);
    });
  }, { deltaY });
}

async function humanScroll(page, options = {}) {
  const deltaY = options.deltaY || 460;
  const direction = deltaY >= 0 ? 1 : -1;
  const x = options.x || 210;
  const startY = direction > 0 ? 650 : 360;
  const endY = direction > 0 ? 330 : 660;
  await installMarketingPointer(page);
  await page.evaluate(
    ({ x, startY, endY }) => window.__marketingDragAt?.(x, startY, endY),
    { x, startY, endY }
  );
  await page.waitForTimeout(120);
  await page.mouse.move(x, Math.min(720, startY));
  await page.mouse.wheel(0, deltaY).catch(() => {});
  const result = await scrollPrimaryContainer(page, deltaY);
  if (!result.changed) {
    await page.evaluate(({ deltaY }) => window.scrollBy({ top: deltaY, left: 0, behavior: 'smooth' }), { deltaY });
    await page.waitForTimeout(420);
  }
  await page.waitForTimeout(options.waitMs || 760);
  return result;
}

async function tapRecordingResultCard(page, needles) {
  return tapElementContaining(
    page,
    needles,
    'button,[role="button"],a,article,li,[data-testid],section,div'
  );
}

async function goToRecordingRoute(page, route, labels = []) {
  if (labels.length > 0) {
    const tapped = await tapElementContaining(page, labels, 'button,[role="button"],a,nav a,app-footer a,app-page-footer a');
    if (tapped) {
      await page.waitForTimeout(900);
      return;
    }
  }
  await openRecordingRoute(page, route);
}

async function startSecondaryAction(page, labels) {
  const clicked = await tapElementContaining(page, labels, 'button,[role="button"],a,app-page-footer button');
  if (!clicked) return false;
  await waitForModalOrChange(page);
  await page.waitForTimeout(760);
  return true;
}

async function closeSecondaryAction(page) {
  await closeModalIfVisible(page);
  await page.keyboard.press('Escape').catch(() => {});
  await page.waitForTimeout(550);
}

async function exploreBeforeRecordingAction(page, flow) {
  if (flow.key === 'feeding') {
    await humanScroll(page, { deltaY: 250, x: 220, waitMs: 420 });
    await humanScroll(page, { deltaY: -180, x: 205, waitMs: 360 });
    return;
  }

  if (flow.key === 'sleep') {
    await humanScroll(page, { deltaY: 360, x: 214, waitMs: 520 });
    await humanScroll(page, { deltaY: -240, x: 205, waitMs: 440 });
    return;
  }

  if (flow.key === 'diapers') {
    await humanScroll(page, { deltaY: 220, x: 218, waitMs: 420 });
    await humanScroll(page, { deltaY: -160, x: 205, waitMs: 360 });
    return;
  }

  if (flow.key === 'temperature') {
    await humanScroll(page, { deltaY: 330, x: 218, waitMs: 500 });
    await humanScroll(page, { deltaY: -220, x: 204, waitMs: 420 });
    return;
  }

  if (flow.key === 'medicine') {
    await tapRecordingResultCard(page, ['ser fiziologic', 'cabinet', 'stoc']);
    await page.waitForTimeout(520);
    await closeSecondaryAction(page);
    await humanScroll(page, { deltaY: 300, x: 220, waitMs: 480 });
    return;
  }

  if (flow.key === 'treatments') {
    await tapRecordingResultCard(page, ['tratament', 'nas infundat', 'activ']);
    await page.waitForTimeout(520);
    await closeSecondaryAction(page);
    await humanScroll(page, { deltaY: 300, x: 212, waitMs: 480 });
    return;
  }

  if (flow.key === 'formula') {
    await tapRecordingResultCard(page, ['aptamil', 'stoc', 'portii']);
    await page.waitForTimeout(500);
    await closeSecondaryAction(page);
    await humanScroll(page, { deltaY: 300, x: 218, waitMs: 480 });
    return;
  }

  if (flow.key === 'growth') {
    await humanScroll(page, { deltaY: 320, x: 214, waitMs: 500 });
    await humanScroll(page, { deltaY: -220, x: 204, waitMs: 420 });
    return;
  }

  if (flow.key === 'timeline') {
    await tapRecordingResultCard(page, ['viitoare', 'upcoming', 'toate', 'all']);
    await page.waitForTimeout(500);
    await humanScroll(page, { deltaY: 520, x: 214, waitMs: 650 });
    return;
  }

  if (flow.key === 'diversification') {
    await tapRecordingResultCard(page, ['morcov', 'banana', 'placut', 'liked']);
    await page.waitForTimeout(500);
    await humanScroll(page, { deltaY: 560, x: 214, waitMs: 650 });
    return;
  }

  if (flow.key === 'teething') {
    await tapRecordingResultCard(page, ['incisiv', 'erupt', 'soon', 'curand']);
    await page.waitForTimeout(500);
    await humanScroll(page, { deltaY: 560, x: 214, waitMs: 650 });
    return;
  }

  if (flow.key === 'development') {
    await tapRecordingResultCard(page, ['6', '9', 'motor', 'limbaj']);
    await page.waitForTimeout(500);
    await humanScroll(page, { deltaY: 560, x: 214, waitMs: 650 });
    return;
  }

  if (flow.key === 'reports') {
    await tapRecordingResultCard(page, ['hranire', 'scutece', 'somn', 'temperatura']);
    await page.waitForTimeout(500);
    await humanScroll(page, { deltaY: 560, x: 214, waitMs: 650 });
  }
}

async function reviewRecordingResult(page, flow) {
  await page.waitForTimeout(500);

  if (flow.key === 'feeding') {
    await humanScroll(page, { deltaY: 520, x: 220 });
    await tapRecordingResultCard(page, ['120', 'biberon', 'lapte', 'ml']);
    await page.waitForTimeout(650);
    await goToRecordingRoute(page, '/formula', ['lapte praf', 'formula']);
    await tapRecordingResultCard(page, ['aptamil', 'stoc', 'portii']);
    await humanScroll(page, { deltaY: 260, x: 214, waitMs: 520 });
    return;
  }

  if (flow.key === 'sleep') {
    await humanScroll(page, { deltaY: 430, x: 215 });
    await tapRecordingResultCard(page, ['somn de pranz', 'somn', 'istoric']);
    await humanScroll(page, { deltaY: -230, x: 205, waitMs: 520 });
    await tapRecordingResultCard(page, ['grafic', 'total', 'ore']);
    await page.waitForTimeout(600);
    return;
  }

  if (flow.key === 'diapers') {
    await humanScroll(page, { deltaY: 500, x: 210 });
    await tapRecordingResultCard(page, ['normal', 'scaun', 'scutec', 'stoc']);
    await page.waitForTimeout(700);
    if (await startSecondaryAction(page, ['adauga', 'pachet', 'stoc', 'add'])) {
      await typeVisibleControl(page, 'input[type="number"]', '48');
      await page.waitForTimeout(520);
      await closeSecondaryAction(page);
    }
    return;
  }

  if (flow.key === 'temperature') {
    await humanScroll(page, { deltaY: 470, x: 220 });
    await tapRecordingResultCard(page, ['37.4', 'dupa somn', 'temperatura']);
    await page.waitForTimeout(760);
    await humanScroll(page, { deltaY: -260, x: 206, waitMs: 520 });
    await tapRecordingResultCard(page, ['grafic', 'evolutie', 'istoric']);
    await page.waitForTimeout(620);
    return;
  }

  if (flow.key === 'medicine') {
    await tapRecordingResultCard(page, ['ser fiziologic', 'cabinet', 'stoc']);
    await page.waitForTimeout(520);
    await humanScroll(page, { deltaY: 520, x: 220 });
    await goToRecordingRoute(page, '/treatments', ['tratamente', 'tratament']);
    await tapRecordingResultCard(page, ['nas infundat', 'ser fiziologic', 'activ']);
    await page.waitForTimeout(720);
    return;
  }

  if (flow.key === 'treatments') {
    await tapRecordingResultCard(page, ['nas infundat', 'tratament', 'ser fiziologic']);
    await page.waitForTimeout(600);
    await humanScroll(page, { deltaY: 520, x: 212 });
    await goToRecordingRoute(page, '/', ['acasa', 'home']);
    await startSecondaryAction(page, ['doza noua', 'doza', 'dose']);
    await page.waitForTimeout(720);
    await closeSecondaryAction(page);
    return;
  }

  if (flow.key === 'formula') {
    await tapRecordingResultCard(page, ['aptamil', '800', 'cutie']);
    await page.waitForTimeout(600);
    await humanScroll(page, { deltaY: 500, x: 218 });
    await goToRecordingRoute(page, '/feeding', ['hrana', 'hranire', 'feeding']);
    if (await startSecondaryAction(page, ['adauga', 'masa', 'hrana', 'feed'])) {
      await tapFeedingType(page, 'formula');
      await typeVisibleControl(page, 'input[type="number"]', '90');
      await page.waitForTimeout(560);
      await closeSecondaryAction(page);
    }
    return;
  }

  if (flow.key === 'growth') {
    await humanScroll(page, { deltaY: 420, x: 214 });
    await tapRecordingResultCard(page, ['71', 'control recent', 'inaltime', 'masuratori']);
    await page.waitForTimeout(760);
    await humanScroll(page, { deltaY: -260, x: 205, waitMs: 520 });
    await tapRecordingResultCard(page, ['greutate', 'percentile', 'grafic']);
    await page.waitForTimeout(640);
    return;
  }

  if (flow.key === 'timeline') {
    await tapRecordingResultCard(page, ['viitoare', 'upcoming', 'optional', 'vaccin']);
    await page.waitForTimeout(620);
    await humanScroll(page, { deltaY: 520, x: 214 });
    await tapRecordingResultCard(page, ['marcheaza', 'done', 'familie', 'doctor']);
    await page.waitForTimeout(680);
    return;
  }

  if (flow.key === 'diversification') {
    await tapRecordingResultCard(page, ['morcov', 'banana', 'ou', 'alergen']);
    await page.waitForTimeout(620);
    await humanScroll(page, { deltaY: 520, x: 214 });
    await tapRecordingResultCard(page, ['placut', 'refuzat', 'recomandari']);
    await page.waitForTimeout(680);
    return;
  }

  if (flow.key === 'teething') {
    await tapRecordingResultCard(page, ['calendar', 'incisiv', 'erupt']);
    await page.waitForTimeout(620);
    await humanScroll(page, { deltaY: 520, x: 214 });
    await tapRecordingResultCard(page, ['detalii', 'igiena', 'recomandari']);
    await page.waitForTimeout(680);
    return;
  }

  if (flow.key === 'development') {
    await tapRecordingResultCard(page, ['progres', 'motor', 'limbaj']);
    await page.waitForTimeout(620);
    await humanScroll(page, { deltaY: 520, x: 214 });
    await tapRecordingResultCard(page, ['sfaturi', 'note', 'dezvoltare']);
    await page.waitForTimeout(680);
    return;
  }

  if (flow.key === 'reports') {
    await tapRecordingResultCard(page, ['hranire', 'scutece', 'somn']);
    await page.waitForTimeout(620);
    await humanScroll(page, { deltaY: 520, x: 214 });
    await tapRecordingResultCard(page, ['temperatura', 'dezvoltare', 'dentitie']);
    await page.waitForTimeout(680);
    return;
  }

  await humanScroll(page);
}

async function completeRecordingConnectedFlow(page, flow) {
  await page.waitForTimeout(420);

  if (flow.key === 'feeding') {
    await page.waitForTimeout(650);
    return;
  }

  if (flow.key === 'sleep') {
    await page.waitForTimeout(650);
    return;
  }

  if (flow.key === 'diapers') {
    await page.waitForTimeout(650);
    return;
  }

  if (flow.key === 'temperature') {
    await page.waitForTimeout(650);
    return;
  }

  if (flow.key === 'medicine') {
    await goToRecordingRoute(page, '/', ['acasa', 'home']);
    await startSecondaryAction(page, ['doza noua', 'doza', 'dose']);
    await page.waitForTimeout(620);
    await closeSecondaryAction(page);
    return;
  }

  if (flow.key === 'treatments') {
    await page.waitForTimeout(520);
    return;
  }

  if (flow.key === 'formula') {
    await page.waitForTimeout(650);
    return;
  }

  if (flow.key === 'growth') {
    await page.waitForTimeout(650);
    return;
  }

  if (flow.key === 'timeline') {
    await page.waitForTimeout(650);
    return;
  }

  if (flow.key === 'diversification') {
    await page.waitForTimeout(650);
    return;
  }

  if (flow.key === 'teething') {
    await page.waitForTimeout(650);
    return;
  }

  if (flow.key === 'development') {
    await page.waitForTimeout(650);
    return;
  }

  if (flow.key === 'reports') {
    await goToRecordingRoute(page, '/temperature', ['temperatura', 'temperature']);
    await tapRecordingResultCard(page, ['37.4', 'grafic', 'istoric', 'temperature']);
    await humanScroll(page, { deltaY: 300, x: 214, waitMs: 520 });
  }
}

async function openRecordingRoute(page, route) {
  await page.goto(`${baseUrl}${route}`, { waitUntil: 'networkidle', timeout: 45000 });
  await page.evaluate(() => document.fonts?.ready);
  await page.evaluate(() => window.scrollTo(0, 0));
  await page.locator('body').waitFor({ state: 'visible', timeout: 10000 });
  await installMarketingPointer(page);
  await page.waitForTimeout(950);
}

async function runRecordingFlow(page, flow) {
  await openRecordingRoute(page, flow.route);
  await exploreBeforeRecordingAction(page, flow);
  if (flow.action === 'review-only') {
    await reviewRecordingResult(page, flow);
    await completeRecordingConnectedFlow(page, flow);
    await page.waitForTimeout(1100);
    return;
  }
  const actionReady = await prepareRecordingAction(page, flow);
  if (!actionReady) {
    throw new Error(`${flow.key}: could not start action ${flow.action}`);
  }
  await waitForModalOrChange(page);
  await page.waitForTimeout(950);

  await setNaturalRecordingFields(page, flow);
  await page.waitForTimeout(650);
  const saved = await tapElementContaining(page, flow.saveNeedles || ['salveaza', 'save']);
  if (!saved) {
    await closeModalIfVisible(page);
  }
  await page.waitForTimeout(1200);

  await openRecordingRoute(page, flow.resultRoute || flow.route);
  await reviewRecordingResult(page, flow);
  await completeRecordingConnectedFlow(page, flow);
  await page.waitForTimeout(1100);
}

function buildSecureAuthSeed() {
  const encryptedAuth = encryptSecureStorageValue(JSON.stringify(buildMarketingSession()));

  return {
    _enc_key: encryptedAuth.encryptionKey,
    [`_sec_${supabaseAuthStorageKey}`]: encryptedAuth.encryptedValue,
  };
}

function scopedSeed(baseKey, value) {
  const encoded = JSON.stringify(value);
  return {
    [`${baseKey}__guest`]: encoded,
    [`${baseKey}__${marketingUserId}`]: encoded,
  };
}

function requestUrl(url, timeoutMs = 3000) {
  return new Promise((resolve) => {
    const req = http.get(url, (res) => {
      res.resume();
      resolve(res.statusCode && res.statusCode < 500);
    });
    req.on('error', () => resolve(false));
    req.setTimeout(timeoutMs, () => {
      req.destroy();
      resolve(false);
    });
  });
}

async function waitForServer(url, timeoutMs = 90000) {
  const startedAt = Date.now();
  while (Date.now() - startedAt < timeoutMs) {
    if (await requestUrl(url)) return true;
    await new Promise((resolve) => setTimeout(resolve, 1500));
  }
  return false;
}

async function ensureServer() {
  if (await requestUrl(baseUrl)) {
    return { process: null, started: false };
  }

  const command = process.platform === 'win32' ? 'cmd.exe' : 'npx';
  const args =
    process.platform === 'win32'
      ? [
          '/c',
          'npx',
          'ng',
          'serve',
          '--configuration',
          'development',
          '--host',
          '127.0.0.1',
          '--port',
          String(port),
        ]
      : [
          'ng',
          'serve',
          '--configuration',
          'development',
          '--host',
          '127.0.0.1',
          '--port',
          String(port),
        ];

  const child = spawn(command, args, {
    cwd: root,
    stdio: ['ignore', 'pipe', 'pipe'],
    windowsHide: true,
  });

  child.stdout.on('data', (data) => {
    const text = data.toString();
    if (/Local|Application bundle generation complete|Error/i.test(text)) {
      process.stdout.write(text);
    }
  });
  child.stderr.on('data', (data) => process.stderr.write(data.toString()));

  const ready = await waitForServer(baseUrl);
  if (!ready) {
    child.kill();
    throw new Error(`Angular dev server did not become ready at ${baseUrl}`);
  }

  return { process: child, started: true };
}

function stopServer(server) {
  if (!server.started || !server.process) return;

  if (process.platform === 'win32') {
    spawnSync('taskkill', ['/pid', String(server.process.pid), '/T', '/F'], {
      stdio: 'ignore',
      windowsHide: true,
    });
    return;
  }

  server.process.kill('SIGTERM');
}

function localDate(offsetDays = 0) {
  const date = new Date();
  date.setDate(date.getDate() + offsetDays);
  return date.toISOString().slice(0, 10);
}

function iso(offsetDays = 0, time = '12:00') {
  return new Date(`${localDate(offsetDays)}T${time}:00`).toISOString();
}

function monthsAgo(count) {
  const date = new Date();
  date.setMonth(date.getMonth() - count);
  return date.toISOString().slice(0, 10);
}

function duration(start, end) {
  const [startHour, startMinute] = start.split(':').map(Number);
  const [endHour, endMinute] = end.split(':').map(Number);
  let startTotal = startHour * 60 + startMinute;
  let endTotal = endHour * 60 + endMinute;
  if (endTotal < startTotal) endTotal += 24 * 60;
  return endTotal - startTotal;
}

function sleepEntry(id, day, startTime, endTime, quality, notes) {
  return {
    id,
    childId,
    date: localDate(day),
    startTime,
    endTime,
    duration: duration(startTime, endTime),
    quality,
    notes,
    createdAt: iso(day, endTime),
  };
}

function createSeededRandom(seed) {
  let state = seed >>> 0;
  if (state === 0) state = 0x9e3779b9;
  return () => {
    state = (state * 1664525 + 1013904223) >>> 0;
    return state / 0x100000000;
  };
}

function pick(rng, values) {
  return values[Math.floor(rng() * values.length)];
}

function intBetween(rng, min, max) {
  return min + Math.floor(rng() * (max - min + 1));
}

function varyNumber(rng, value, spread, min, max) {
  if (!rng) return value;
  const next = value + intBetween(rng, -spread, spread);
  return Math.max(min, Math.min(max, next));
}

function varyDecimal(rng, value, spread, min, max) {
  if (!rng) return value;
  const next = value + (rng() * 2 - 1) * spread;
  return Number(Math.max(min, Math.min(max, next)).toFixed(1));
}

function shiftTime(time, minutes) {
  const [hour, minute] = time.split(':').map(Number);
  const total = (hour * 60 + minute + minutes + 24 * 60) % (24 * 60);
  return `${String(Math.floor(total / 60)).padStart(2, '0')}:${String(total % 60).padStart(2, '0')}`;
}

function clockTime(value) {
  const date = new Date(value);
  return `${String(date.getHours()).padStart(2, '0')}:${String(date.getMinutes()).padStart(2, '0')}`;
}

function normalizeChildProfile(value) {
  const profile = String(value || 'auto').trim().toLowerCase();
  if (['boy', 'male', 'baiat'].includes(profile)) return 'boy';
  if (['girl', 'female', 'fata'].includes(profile)) return 'girl';
  return 'auto';
}

function resolveChildProfile(lang, rng) {
  const requested = normalizeChildProfile(requestedChildProfile);
  const resolved = requested === 'auto' ? (rng && rng() < 0.5 ? 'boy' : 'girl') : requested;
  const names = {
    ro: {
      boy: ['Matei', 'David', 'Luca', 'Noah', 'Andrei', 'Teodor'],
      girl: ['Maria', 'Sofia', 'Ana', 'Mara', 'Eva', 'Ilinca'],
    },
    en: {
      boy: ['Matei', 'David', 'Luca', 'Noah', 'Leo', 'Theo'],
      girl: ['Emma', 'Sofia', 'Mia', 'Mara', 'Eva', 'Ana'],
    },
  };
  const languageNames = names[lang] || names.ro;
  const name = rng ? pick(rng, languageNames[resolved]) : languageNames[resolved][0];

  return {
    requested,
    resolved,
    name,
    sex: resolved === 'boy' ? 'male' : 'female',
  };
}

function buildSeed(lang) {
  const isEnglish = lang === 'en';
  const rng = Number.isFinite(screenshotSeed)
    ? createSeededRandom(screenshotSeed + (isEnglish ? 7919 : 0))
    : null;
  const profileRng = Number.isFinite(screenshotSeed)
    ? createSeededRandom((screenshotSeed ^ 0x6d2b79f5) >>> 0)
    : null;
  const childProfile = resolveChildProfile(lang, profileRng);
  resolvedChildProfiles[lang] = childProfile;
  const babyAgeMonths = rng ? intBetween(rng, 6, 13) : 8;
  const child = {
    id: childId,
    name: childProfile.name,
    birthDate: monthsAgo(babyAgeMonths),
    sex: childProfile.sex,
    country: isEnglish ? 'en' : 'ro',
    createdAt: iso(-240),
    lastModified: iso(0),
  };

  const sleepEntries = [
    sleepEntry(
      'sleep-1',
      0,
      '21:10',
      '06:35',
      'excellent',
      isEnglish ? 'Night sleep' : 'Somn nocturn'
    ),
    sleepEntry(
      'sleep-2',
      0,
      '09:05',
      '10:15',
      'good',
      isEnglish ? 'Morning nap' : 'Somn dimineata'
    ),
    sleepEntry(
      'sleep-3',
      0,
      '13:30',
      '15:05',
      'good',
      isEnglish ? 'Afternoon nap' : 'Somn dupa-amiaza'
    ),
    sleepEntry(
      'sleep-4',
      -1,
      '21:40',
      '06:10',
      'good',
      isEnglish ? 'Short wake-up' : 'O trezire scurta'
    ),
    sleepEntry('sleep-5', -1, '09:20', '10:00', 'fair', isEnglish ? 'Short nap' : 'Somn scurt'),
    sleepEntry('sleep-6', -1, '12:45', '14:35', 'excellent', isEnglish ? 'Long nap' : 'Somn lung'),
    sleepEntry(
      'sleep-7',
      -2,
      '21:25',
      '06:45',
      'excellent',
      isEnglish ? 'Calm night' : 'Noapte linistita'
    ),
    sleepEntry(
      'sleep-8',
      -2,
      '09:10',
      '10:05',
      'good',
      isEnglish ? 'Morning nap' : 'Somn dimineata'
    ),
    sleepEntry(
      'sleep-9',
      -2,
      '13:50',
      '15:25',
      'good',
      isEnglish ? 'Afternoon nap' : 'Somn dupa-amiaza'
    ),
  ];

  if (rng) {
    sleepEntries.forEach((entry) => {
      entry.startTime = shiftTime(entry.startTime, intBetween(rng, -18, 18));
      entry.endTime = shiftTime(entry.endTime, intBetween(rng, -18, 18));
      entry.duration = duration(entry.startTime, entry.endTime);
    });
  }

  const feedings = [
    ['07:15', 170],
    ['10:00', 145],
    ['12:35', 210],
    ['15:40', 160],
    ['18:30', 180],
    ['21:05', 150],
  ].map(([time, volume], index) => ({
    id: `feed-${index + 1}`,
    childId,
    volumeMl: volume,
    preparedVolumeMl: volume,
    preparedPortions: Math.ceil(volume / 30),
    type: 'formula',
    timestamp: iso(0, time),
    source: 'bottle',
    notes: index === 0 ? (isEnglish ? 'First feed of the day' : 'Prima masa a zilei') : '',
  }));

  if (rng) {
    feedings.forEach((feeding) => {
      const volume = varyNumber(rng, feeding.volumeMl, 28, 90, 260);
      feeding.volumeMl = volume;
      feeding.preparedVolumeMl = volume;
      feeding.preparedPortions = Math.ceil(volume / 30);
      feeding.timestamp = iso(0, shiftTime(clockTime(feeding.timestamp), intBetween(rng, -14, 14)));
    });
  }

  const measurements = [
    ['m-w-0', 'weight', 3300, -230, 0, isEnglish ? 'At birth' : 'La nastere'],
    ['m-h-0', 'height', 50, -230, 0, isEnglish ? 'At birth' : 'La nastere'],
    ['m-w-2', 'weight', 5400, -170, 2, isEnglish ? '2 month checkup' : 'Control 2 luni'],
    ['m-h-2', 'height', 58, -170, 2, isEnglish ? '2 month checkup' : 'Control 2 luni'],
    ['m-w-4', 'weight', 6900, -110, 4, isEnglish ? '4 month checkup' : 'Control 4 luni'],
    ['m-h-4', 'height', 64, -110, 4, isEnglish ? '4 month checkup' : 'Control 4 luni'],
    ['m-w-8', 'weight', 8700, -8, 8, isEnglish ? 'Recent checkup' : 'Control recent'],
    ['m-h-8', 'height', 71, -8, 8, isEnglish ? 'Recent checkup' : 'Control recent'],
    ['m-head-8', 'headCircumference', 44, -8, 8, isEnglish ? 'Recent checkup' : 'Control recent'],
  ].map(([id, type, value, day, ageInMonths, notes]) => ({
    id,
    childId,
    type,
    value,
    date: iso(day),
    ageInMonths,
    notes,
  }));

  if (rng) {
    measurements.forEach((measurement) => {
      if (measurement.type === 'weight') {
        measurement.value = varyNumber(rng, measurement.value, measurement.value > 5000 ? 360 : 90, 2900, 11000);
      } else if (measurement.type === 'height') {
        measurement.value = varyNumber(rng, measurement.value, 2, 48, 80);
      } else if (measurement.type === 'headCircumference') {
        measurement.value = varyDecimal(rng, measurement.value, 0.8, 39, 48);
      }
      if (measurement.id.endsWith('-8')) {
        measurement.ageInMonths = babyAgeMonths;
      }
    });
  }

  const temperatures = [
    ['temp-1', 36.8, -3, '08:00', isEnglish ? 'Morning' : 'Dimineata'],
    ['temp-2', 37.4, -2, '19:30', isEnglish ? 'After vaccine' : 'Dupa vaccin'],
    ['temp-3', 38.2, -1, '22:10', isEnglish ? 'Mild fever' : 'Febra usoara'],
    ['temp-4', 37.1, 0, '07:45', isEnglish ? 'Going down' : 'In scadere'],
  ].map(([id, value, day, time, notes]) => ({
    id,
    childId,
    value,
    unit: 'C',
    date: iso(day, time),
    notes,
  }));

  if (rng) {
    temperatures.forEach((entry) => {
      entry.value = varyDecimal(rng, entry.value, 0.35, 36.4, 38.6);
      entry.date = iso(0, shiftTime(clockTime(entry.date), intBetween(rng, -16, 16)));
    });
  }

  const medicines = [
    {
      id: 'med-vitamina-d3',
      name: 'Vitamin D3',
      producer: 'Pediatric',
      dosage: 1,
      openedAt: iso(-18, '09:00'),
      shelfLifeDays: 365,
      quantity: 76,
      initialQuantity: 100,
      unit: 'picaturi',
      notes: isEnglish ? '1 drop in the morning' : '1 picatura dimineata',
      status: 'active',
      lastModified: iso(0),
      price: 38,
    },
    {
      id: 'med-ser-fiziologic',
      name: isEnglish ? 'Saline solution' : 'Ser fiziologic',
      producer: 'BabyCare',
      dosage: 1,
      openedAt: iso(-3, '10:00'),
      shelfLifeDays: 14,
      quantity: 18,
      initialQuantity: 20,
      unit: 'doze',
      notes: isEnglish ? 'For stuffy nose' : 'Pentru nas infundat',
      status: 'active',
      lastModified: iso(0),
      price: 18,
    },
  ];

  if (rng) {
    medicines.forEach((medicine) => {
      medicine.quantity = varyNumber(rng, medicine.quantity, 9, 8, medicine.initialQuantity);
      medicine.price = varyNumber(rng, medicine.price, 5, 14, 90);
    });
  }

  const diapers = [
    {
      id: 'diaper-premium-active',
      childId,
      size: 'medium',
      brand: 'pampers-premium',
      stockCount: 38,
      initialStock: 72,
      avgDailyUsage: 6,
      lastRestockDate: iso(-6),
      price: 78,
      notes: isEnglish ? 'Active pack' : 'Pachet activ',
      usedBy: [childId],
      lastModified: iso(0),
    },
    {
      id: 'diaper-backup',
      childId,
      size: 'large',
      brand: 'huggies',
      stockCount: 64,
      initialStock: 64,
      avgDailyUsage: 6,
      lastRestockDate: iso(-1),
      price: 82,
      notes: isEnglish ? 'Backup pack' : 'Rezerva pentru luna urmatoare',
      usedBy: [],
      lastModified: iso(-1),
    },
  ];

  if (rng) {
    diapers.forEach((diaper) => {
      diaper.stockCount = varyNumber(rng, diaper.stockCount, 13, 8, diaper.initialStock);
      diaper.avgDailyUsage = varyNumber(rng, diaper.avgDailyUsage, 1, 4, 8);
      diaper.price = varyNumber(rng, diaper.price, 8, 55, 110);
    });
  }

  const diaperChanges = Array.from({ length: 8 }, (_, index) => ({
    id: `diaper-change-${index + 1}`,
    childId,
    diaperId: 'diaper-premium-active',
    consumedFromStock: true,
    type: index % 3 === 0 ? 'poop' : 'wet',
    notes: index === 0 ? 'Normal' : '',
    timestamp: iso(
      index < 4 ? 0 : -1,
      ['07:50', '10:15', '12:40', '16:20', '08:10', '11:30', '14:50', '20:30'][index]
    ),
  }));

  const formula = [
    {
      id: 'formula-active',
      brand: 'Aptamil',
      variant: '2',
      doseMl: 180,
      stockCount: 42,
      consumedPortions: 18,
      avgDailyUsage: 6,
      lastRestockDate: localDate(-4),
      notes: isEnglish ? 'Opened box' : 'Cutie deschisa',
      lastModified: iso(0),
      usedBy: [childId],
    },
  ];

  if (rng) {
    formula.forEach((item) => {
      item.doseMl = varyNumber(rng, item.doseMl, 20, 120, 240);
      item.stockCount = varyNumber(rng, item.stockCount, 10, 12, 60);
      item.consumedPortions = varyNumber(rng, item.consumedPortions, 6, 6, 38);
      item.avgDailyUsage = varyNumber(rng, item.avgDailyUsage, 1, 4, 8);
    });
  }

  const treatments = [
    {
      id: 'treat-raceala',
      childId,
      condition: isEnglish ? 'Mild cold' : 'Raceala usoara',
      medicineName: isEnglish ? 'Saline solution' : 'Ser fiziologic',
      medicineId: 'med-ser-fiziologic',
      dosage: isEnglish ? '1 dose' : '1 doza',
      frequency: 'three-times-daily',
      startDate: localDate(-2),
      durationDays: 4,
      notes: isEnglish ? 'As recommended by doctor' : 'Conform recomandarii medicului',
      status: 'active',
      createdAt: iso(-2),
      lastModified: iso(0),
    },
  ];

  const treatmentDoses = [
    ['dose-1', -1, '08:00'],
    ['dose-2', -1, '16:00'],
    ['dose-3', 0, '08:00'],
  ].map(([id, day, time]) => ({
    id,
    treatmentId: 'treat-raceala',
    childId,
    takenAt: iso(day, time),
    dosage: isEnglish ? '1 dose' : '1 doza',
    notes: '',
    skipped: false,
    createdAt: iso(day, time),
  }));

  const childTeeth = ['t11', 't12', 't1', 't2', 't3'].map((toothId, index) => ({
    id: `tooth-${toothId}`,
    childId,
    toothId,
    isEmerged: true,
    emergedAt: iso(-90 + index * 18),
    notes: index === 4 ? (isEnglish ? 'Recently noticed' : 'Observat recent') : '',
    createdAt: iso(-95 + index * 18),
    lastModified: iso(-20 + index),
  }));

  const childMilestones = [
    ['mg_rm_6', true, isEnglish ? 'Turns easily both ways' : 'Se intoarce usor pe ambele parti'],
    ['mg_rm_7', true, isEnglish ? 'Sits with support' : 'Sta in sezut cu sprijin'],
    ['mf_rm_9', false, isEnglish ? 'Practicing pincer grasp' : 'Exerseaza prinderea cu doua degete'],
    ['lang_rm_15', false, ''],
    ['sc_rm_18', false, ''],
  ].map(([milestoneId, isCompleted, notes], index) => ({
    id: `milestone-${milestoneId}`,
    childId,
    milestoneId,
    isCompleted,
    completedAt: isCompleted ? iso(-35 + index * 8) : undefined,
    notes,
    createdAt: iso(-90 + index * 8),
    lastModified: iso(-6 + index),
  }));

  const diversificareFoods = [
    ['food-carrot', isEnglish ? 'Carrot puree' : 'Piure de morcov', 'vegetables', 'stage1', true, false, []],
    ['food-banana', isEnglish ? 'Banana' : 'Banana', 'fruits', 'stage2', true, false, []],
    ['food-egg', isEnglish ? 'Boiled egg' : 'Ou fiert', 'eggs', 'stage3', false, false, ['eggs']],
    ['food-yogurt', isEnglish ? 'Yogurt' : 'Iaurt', 'dairy', 'stage4', false, true, ['lactose']],
  ].map(([id, name, category, stage, liked, rejected, allergens], index) => ({
    id,
    childId,
    name,
    category,
    stage,
    introducedAt: iso(-28 + index * 6),
    allergens,
    notes: liked
      ? isEnglish
        ? 'Accepted well'
        : 'Acceptat bine'
      : rejected
        ? isEnglish
          ? 'Rejected today'
          : 'Refuzat azi'
        : isEnglish
          ? 'Try again later'
          : 'Reincercam mai tarziu',
    liked,
    rejected,
    lastTried: iso(-2 + index),
    lastModified: iso(-1 + index),
  }));

  const optionalVaccines = [
    {
      id: 'optional-flu',
      childId,
      name: isEnglish ? 'Flu vaccine' : 'Vaccin antigripal',
      diseases: isEnglish ? 'Seasonal flu' : 'Gripa sezoniera',
      administration: 'injection',
      location: 'familyDoctor',
      dueDate: localDate(14),
      ageInMonths: babyAgeMonths,
      isOptional: true,
      painLevel: 3,
    },
  ];

  const vaccineDoneMap = {
    [childId]: [
      { vaccineId: 'bcg', dateAdministered: localDate(-220) },
      { vaccineId: 'hep-b', dateAdministered: localDate(-220) },
    ],
  };

  return {
    ...buildSecureAuthSeed(),
    'app-language': lang,
    hasSeenFreeTrialWelcome: 'true',
    notificationBannerDismissed: 'true',
    iosInstallBannerDismissed: 'true',
    welcome_modal_consent_v1: JSON.stringify({
      accepted: true,
      country: isEnglish ? 'US' : 'RO',
      acceptedAt: iso(0),
      consentType: 'cookies_and_localization',
    }),
    adblockChecked: 'true',
    ...scopedSeed('baby_app_data', { children: [child], activeChildId: childId }),
    ...scopedSeed('sleep_entries', sleepEntries),
    ...scopedSeed('feedings_by_child', feedings),
    ...scopedSeed('measurements_by_child', measurements),
    ...scopedSeed('temperatures_by_child', temperatures),
    ...scopedSeed('medicines_cabinet', medicines),
    ...scopedSeed('diapers_by_child', diapers),
    ...scopedSeed('diaper_changes', diaperChanges),
    ...scopedSeed('formula_by_child', formula),
    ...scopedSeed('treatments', treatments),
    ...scopedSeed('treatment_doses', treatmentDoses),
    ...scopedSeed('child_teeth', childTeeth),
    ...scopedSeed('child_milestones', childMilestones),
    ...scopedSeed('diversificare_foods', diversificareFoods),
    ...scopedSeed('diversificare_records', [{ childId, startedAt: iso(-45), lastModified: iso(0) }]),
    ...scopedSeed('optional_vaccines', optionalVaccines),
    ...scopedSeed('vaccines_done_by_child', vaccineDoneMap),
  };
}

async function captureLanguage(lang) {
  const browser = await chromium.launch({ headless: true });
  const context = await browser.newContext({
    viewport: { width: 430, height: 932 },
    deviceScaleFactor: 2,
    isMobile: true,
    hasTouch: true,
  });

  await context.addInitScript((seed) => {
    localStorage.clear();
    for (const [key, value] of Object.entries(seed)) {
      localStorage.setItem(key, value);
    }
  }, buildSeed(lang));

  const page = await context.newPage();
  const failures = [];

  for (const target of targets) {
    const dir = path.join(outputRoot, target.file);
    fs.mkdirSync(dir, { recursive: true });
    const output = path.join(dir, `screenshot.${lang}.png`);

    await page.goto(`${baseUrl}${target.route}`, { waitUntil: 'networkidle', timeout: 45000 });
    await page.evaluate(() => document.fonts?.ready);
    await page.evaluate(() => window.scrollTo(0, 0));
    await page.locator('body').waitFor({ state: 'visible', timeout: 10000 });
    const actionReady = await prepareTarget(page, target);
    await page
      .waitForFunction(
        (markers) => {
          const text = (document.body.innerText || '').replace(/\s+/g, ' ').trim();
          return markers.every((marker) => !text.includes(marker));
        },
        lockedPremiumMarkers,
        { timeout: 10000 }
      )
      .catch(() => {});

    const check = await page.evaluate(
      (markers) => {
        const text = (document.body.innerText || '').replace(/\s+/g, ' ').trim();
        return {
          text,
          textLength: text.length,
          overflow: document.documentElement.scrollWidth > window.innerWidth + 2,
          width: document.documentElement.scrollWidth,
          viewport: window.innerWidth,
          hasModal: !!document.querySelector('[role="dialog"]'),
          romanianMarkers: markers.romanian.filter((marker) => text.includes(marker)),
          lockedPremiumMarkers: markers.locked.filter((marker) => text.includes(marker)),
          proRibbons: document.querySelectorAll('.pro-ribbon, .locked, .pro-cta').length,
        };
      },
      { romanian: romanianMarkers, locked: lockedPremiumMarkers }
    );

    if (check.textLength < 30) failures.push(`${lang} ${target.route}: page text is too short`);
    if (check.overflow)
      failures.push(`${lang} ${target.route}: overflow ${check.width} > ${check.viewport}`);
    if (target.action && !actionReady) {
      failures.push(`${lang} ${target.key}: could not prepare ${target.action}`);
    }
    if (check.hasModal && !target.allowModal) failures.push(`${lang} ${target.route}: modal is visible`);
    if (check.lockedPremiumMarkers.length > 0 && !target.allowPremiumMarkers) {
      failures.push(
        `${lang} ${target.route}: locked/pro markers visible: ${check.lockedPremiumMarkers.join(
          ', '
        )}`
      );
    }
    if (check.proRibbons > 0 && !target.allowPremiumMarkers) {
      failures.push(`${lang} ${target.route}: locked premium UI elements visible`);
    }
    if (lang === 'en' && check.romanianMarkers.length > 0) {
      failures.push(
        `${lang} ${target.route}: Romanian UI markers visible: ${check.romanianMarkers.join(', ')}`
      );
    }

    await page.screenshot({ path: output, fullPage: false });
    if (lang === 'ro') {
      fs.copyFileSync(output, path.join(dir, 'screenshot.png'));
    }
    console.log(`saved ${path.relative(root, output)}`);
  }

  await browser.close();
  return failures;
}

function writeManifest() {
  if (!customOutputRoot) return;

  const manifest = {
    seed: Number.isFinite(screenshotSeed) ? screenshotSeed : null,
    baseUrl,
    languages: requestedLanguages,
    childProfile: {
      requested: requestedChildProfile,
      resolvedByLanguage: resolvedChildProfiles,
    },
    targets: {},
  };

  for (const target of targets) {
    manifest.targets[target.key] = {
      route: target.route,
      file: target.file,
    };
    for (const lang of requestedLanguages) {
      const output = path.join(outputRoot, target.file, `screenshot.${lang}.png`);
      if (fs.existsSync(output)) {
        manifest.targets[target.key][lang] = path.relative(root, output).replace(/\\/g, '/');
      }
    }
  }

  fs.mkdirSync(outputRoot, { recursive: true });
  fs.writeFileSync(path.join(outputRoot, 'manifest.json'), `${JSON.stringify(manifest, null, 2)}\n`);
}

function hasCommand(command, args = ['-version']) {
  const result = spawnSync(command, args, {
    stdio: 'ignore',
    windowsHide: true,
  });
  return result.status === 0;
}

function transcodeRecording(input, output) {
  if (!hasCommand('ffmpeg')) return false;
  const result = spawnSync(
    'ffmpeg',
    [
      '-y',
      '-i',
      input,
      '-vf',
      'fps=24,scale=430:932:force_original_aspect_ratio=increase,crop=430:932,format=yuv420p',
      '-an',
      '-c:v',
      'libx264',
      '-preset',
      'veryfast',
      '-crf',
      '18',
      output,
    ],
    {
      stdio: 'ignore',
      windowsHide: true,
    }
  );
  return result.status === 0 && fs.existsSync(output);
}

async function recordLanguage(lang) {
  const browser = await chromium.launch({ headless: true });
  const failures = [];

  for (const flow of recordingTargets) {
    const dir = path.join(recordingOutputRoot, flow.file);
    const rawDir = path.join(dir, 'raw');
    fs.mkdirSync(rawDir, { recursive: true });
    const context = await browser.newContext({
      viewport: { width: 430, height: 932 },
      deviceScaleFactor: 2,
      isMobile: true,
      hasTouch: true,
      recordVideo: {
        dir: rawDir,
        size: { width: 430, height: 932 },
      },
    });

    await context.addInitScript((seed) => {
      localStorage.clear();
      for (const [key, value] of Object.entries(seed)) {
        localStorage.setItem(key, value);
      }
    }, buildSeed(lang));

    const page = await context.newPage();
    const video = page.video();
    let recordingPath = null;
    try {
      await runRecordingFlow(page, flow);
    } catch (error) {
      failures.push(error instanceof Error ? error.message : String(error));
    } finally {
      await page.waitForTimeout(350).catch(() => {});
      await context.close();
      if (video) {
        const rawPath = await video.path();
        const webmOutput = path.join(dir, `recording.${lang}.webm`);
        fs.copyFileSync(rawPath, webmOutput);
        const mp4Output = path.join(dir, `recording.${lang}.mp4`);
        recordingPath = transcodeRecording(webmOutput, mp4Output) ? mp4Output : webmOutput;
      }
    }

    if (recordingPath) {
      console.log(`recorded ${path.relative(root, recordingPath)}`);
    }
  }

  await browser.close();
  return failures;
}

function writeRecordingManifest() {
  const manifest = {
    seed: Number.isFinite(screenshotSeed) ? screenshotSeed : null,
    baseUrl,
    languages: requestedLanguages,
    childProfile: {
      requested: requestedChildProfile,
      resolvedByLanguage: resolvedChildProfiles,
    },
    recordings: {},
  };

  for (const flow of recordingTargets) {
    manifest.recordings[flow.key] = {
      route: flow.route,
      resultRoute: flow.resultRoute,
      file: flow.file,
    };
    for (const lang of requestedLanguages) {
      const mp4 = path.join(recordingOutputRoot, flow.file, `recording.${lang}.mp4`);
      const webm = path.join(recordingOutputRoot, flow.file, `recording.${lang}.webm`);
      const output = fs.existsSync(mp4) ? mp4 : fs.existsSync(webm) ? webm : null;
      if (output) {
        manifest.recordings[flow.key][lang] = path.relative(root, output).replace(/\\/g, '/');
      }
    }
  }

  fs.mkdirSync(recordingOutputRoot, { recursive: true });
  fs.writeFileSync(path.join(recordingOutputRoot, 'manifest.json'), `${JSON.stringify(manifest, null, 2)}\n`);
}

(async () => {
  const server = await ensureServer();
  const failures = [];

  try {
    if (recordingOutputRoot) {
      for (const lang of requestedLanguages) {
        failures.push(...(await recordLanguage(lang)));
      }
      writeRecordingManifest();
    } else {
      for (const lang of requestedLanguages) {
        failures.push(...(await captureLanguage(lang)));
      }
      writeManifest();
    }
  } finally {
    stopServer(server);
  }

  if (failures.length > 0) {
    console.error(failures.join('\n'));
    process.exit(1);
  }

  console.log(recordingOutputRoot ? 'Marketing recordings OK.' : 'Social screenshots OK.');
})();
