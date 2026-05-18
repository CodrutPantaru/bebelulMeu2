const fs = require('fs');
const http = require('http');
const path = require('path');
const crypto = require('crypto');
const { spawn, spawnSync } = require('child_process');
const { chromium } = require('playwright');

const root = path.resolve(__dirname, '..');
const baseUrl = process.env.MARKETING_BASE_URL || 'http://127.0.0.1:4300';
const port = Number(new URL(baseUrl).port || 4300);
const childId = 'promo-child-maria';
const marketingUserId = 'marketing-pro-user';
const supabaseAuthStorageKey = 'sb-onpmkgcrxyfkwpkdqxep-auth-token';

const targets = [
  { route: '/', file: '01-overview' },
  { route: '/sleeping', file: '02-somn' },
  { route: '/meds', file: '03-medicamente' },
  { route: '/diapers', file: '04-stocuri' },
  { route: '/temperature', file: '05-temperatura' },
  { route: '/measurements', file: '06-crestere' },
];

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

function buildSeed(lang) {
  const isEnglish = lang === 'en';
  const child = {
    id: childId,
    name: 'Maria',
    birthDate: monthsAgo(8),
    sex: 'female',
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
    ...scopedSeed('vaccines_done_by_child', { [childId]: [] }),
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
    const dir = path.join(root, 'marketing', 'twitter', target.file);
    fs.mkdirSync(dir, { recursive: true });
    const output = path.join(dir, `screenshot.${lang}.png`);

    await page.goto(`${baseUrl}${target.route}`, { waitUntil: 'networkidle', timeout: 45000 });
    await page.evaluate(() => document.fonts?.ready);
    await page.evaluate(() => window.scrollTo(0, 0));
    await page.locator('body').waitFor({ state: 'visible', timeout: 10000 });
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
    if (check.hasModal) failures.push(`${lang} ${target.route}: modal is visible`);
    if (check.lockedPremiumMarkers.length > 0) {
      failures.push(
        `${lang} ${target.route}: locked/pro markers visible: ${check.lockedPremiumMarkers.join(
          ', '
        )}`
      );
    }
    if (check.proRibbons > 0) {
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

(async () => {
  const server = await ensureServer();
  const failures = [];

  try {
    for (const lang of ['ro', 'en']) {
      failures.push(...(await captureLanguage(lang)));
    }
  } finally {
    stopServer(server);
  }

  if (failures.length > 0) {
    console.error(failures.join('\n'));
    process.exit(1);
  }

  console.log('Social screenshots OK.');
})();
