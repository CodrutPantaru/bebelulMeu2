const fs = require('fs');
const path = require('path');
const { chromium } = require('@playwright/test');

const outDir = process.argv[2]
  ? path.resolve(process.argv[2])
  : path.resolve('marketing', 'pro-launch-screens');
const baseUrl = (process.argv[3] || process.env.BASE_URL || 'http://127.0.0.1:4200').replace(/\/$/, '');

fs.mkdirSync(outDir, { recursive: true });

const childId = 'pro-launch-maria';
const now = new Date();
const today = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 12, 0, 0);

function isoAt(dayOffset, hour, minute = 0) {
  const d = new Date(today);
  d.setDate(d.getDate() + dayOffset);
  d.setHours(hour, minute, 0, 0);
  return d.toISOString();
}

function ymd(dayOffset = 0) {
  return isoAt(dayOffset, 12).slice(0, 10);
}

function birthDateForAge(months) {
  const d = new Date(today);
  d.setMonth(d.getMonth() - months);
  d.setDate(15);
  return d.toISOString();
}

function buildDemoData() {
  const measurements = [];
  const weights = [7750, 7920, 8080, 8230, 8380, 8550, 8680];
  const heights = [67.2, 68.1, 68.8, 69.4, 70.0, 70.5, 71.0];
  const heads = [42.1, 42.5, 42.9, 43.1, 43.4, 43.7, 44.0];

  weights.forEach((weight, index) => {
    const dayOffset = -42 + index * 7;
    measurements.push({
      id: `weight-${index}`,
      childId,
      type: 'weight',
      value: weight,
      date: isoAt(dayOffset, 10),
      ageInMonths: 7 + Math.floor(index / 4),
      percentile: 54 + index,
      interpretation: 'normal',
    });
    measurements.push({
      id: `height-${index}`,
      childId,
      type: 'height',
      value: heights[index],
      date: isoAt(dayOffset, 10, 20),
      ageInMonths: 7 + Math.floor(index / 4),
      percentile: 58 + index,
      interpretation: 'normal',
    });
    measurements.push({
      id: `head-${index}`,
      childId,
      type: 'headCircumference',
      value: heads[index],
      date: isoAt(dayOffset, 10, 40),
      ageInMonths: 7 + Math.floor(index / 4),
      percentile: 51 + index,
      interpretation: 'normal',
    });
  });

  const feedings = [];
  for (let day = -6; day <= 0; day += 1) {
    [6, 9, 12, 15, 18, 21].forEach((hour, index) => {
      feedings.push({
        id: `feed-${day}-${hour}`,
        childId,
        volumeMl: index % 3 === 0 ? 120 : index % 3 === 1 ? 95 : 140,
        preparedVolumeMl: index % 3 === 2 ? 150 : undefined,
        preparedPortions: index % 3 === 2 ? 5 : undefined,
        type: index % 3 === 2 ? 'formula' : index % 3 === 1 ? 'pumped' : 'breastmilk',
        source: index % 3 === 0 ? 'breast' : 'bottle',
        timestamp: isoAt(day, hour, index * 7),
        formulaLotId: index % 3 === 2 ? 'formula-demo-1' : undefined,
      });
    });
  }

  const sleeps = [];
  for (let day = -6; day <= 0; day += 1) {
    sleeps.push({
      id: `sleep-night-${day}`,
      childId,
      date: ymd(day),
      startTime: '20:45',
      endTime: '06:50',
      duration: 605,
      quality: day % 3 === 0 ? 'excellent' : 'good',
      notes: 'Somn de noapte',
      createdAt: isoAt(day, 7),
    });
    sleeps.push({
      id: `sleep-nap-${day}`,
      childId,
      date: ymd(day),
      startTime: '14:20',
      endTime: '15:35',
      duration: 75,
      quality: 'good',
      notes: 'Somn de pranz',
      createdAt: isoAt(day, 15, 35),
    });
  }

  const diaperChanges = [];
  for (let day = -6; day <= 0; day += 1) {
    [7, 10, 13, 16, 19, 22].forEach((hour, index) => {
      diaperChanges.push({
        id: `change-${day}-${hour}`,
        childId,
        diaperId: 'diaper-demo-1',
        consumedFromStock: true,
        type: index % 4 === 0 ? 'poop' : 'wet',
        notes: index % 4 === 0 ? 'normal' : '',
        timestamp: isoAt(day, hour, index * 4),
      });
    });
  }

  const foods = [
    ['Morcov', 'diversificare.categories.vegetables', 'stage2', -24, ['none'], true, false],
    ['Mar copt', 'diversificare.categories.fruits', 'stage2', -18, ['none'], true, false],
    ['Ovaz', 'diversificare.categories.cereals', 'stage2', -12, ['gluten'], false, false],
    ['Banana', 'diversificare.categories.fruits', 'stage2', -8, ['none'], true, false],
  ].map(([name, category, stage, dayOffset, allergens, liked, rejected], index) => ({
    id: `food-${index + 1}`,
    childId,
    name,
    category,
    stage,
    introducedAt: isoAt(dayOffset, 12),
    allergens,
    notes: index === 2 ? 'Urmareste tranzitul' : 'Tolerat bine',
    liked,
    rejected,
    lastTried: isoAt(-index, 12),
    lastModified: isoAt(0, 8),
  }));

  const childTeeth = [
    ['t11', -22, 'Primul incisiv jos'],
    ['t12', -16, 'Al doilea incisiv jos'],
    ['t1', -4, 'Incisiv sus, gingie sensibila'],
  ].map(([toothId, dayOffset, notes], index) => ({
    id: `tooth-${index + 1}`,
    childId,
    toothId,
    isEmerged: true,
    emergedAt: isoAt(dayOffset, 10),
    notes,
    createdAt: isoAt(dayOffset, 10),
    lastModified: isoAt(0, 8),
  }));

  const developments = [
    ['mg_rm_4_gross', true, -55, 'Tine capul mai stabil'],
    ['mf_rm_4_fine', true, -48, 'Prinde jucaria cu ambele maini'],
    ['mg_rm_6', true, -25, 'Sta in sezut cu sprijin'],
    ['mg_rm_7', true, -9, 'Se intoarce dupa jucarie'],
    ['mg_rm_9', false, -3, 'Urmeaza in lunile urmatoare'],
    ['mf_rm_9', false, -3, 'Exerseaza prinderea obiectelor mici'],
  ].map(([milestoneId, isCompleted, dayOffset, notes], index) => ({
    id: `dev-${index + 1}`,
    childId,
    milestoneId,
    isCompleted,
    completedAt: isCompleted ? isoAt(dayOffset, 12) : undefined,
    notes,
    createdAt: isoAt(dayOffset - 8, 12),
    lastModified: isoAt(0, 8),
  }));

  return {
    appLanguage: 'ro',
    babyData: {
      children: [
        {
          id: childId,
          name: 'Maria',
          birthDate: birthDateForAge(8),
          sex: 'female',
          country: 'ro',
          createdAt: isoAt(-60, 9),
          lastModified: isoAt(0, 8),
        },
      ],
      activeChildId: childId,
    },
    measurements,
    feedings,
    sleeps: sleeps.slice().reverse(),
    temperatures: [
      { id: 'temp-1', childId, value: 36.8, unit: 'C', date: isoAt(-4, 18), notes: 'seara' },
      { id: 'temp-2', childId, value: 37.0, unit: 'C', date: isoAt(-2, 9), notes: 'dimineata' },
      { id: 'temp-3', childId, value: 37.4, unit: 'C', date: isoAt(0, 8, 30), notes: 'dupa somn' },
    ],
    diapers: [
      {
        id: 'diaper-demo-1',
        childId,
        size: 'medium',
        brand: 'pampers-premium',
        stockCount: 42,
        initialStock: 72,
        avgDailyUsage: 6,
        lastRestockDate: isoAt(-5, 9),
        price: 85,
        notes: 'Pachet deschis',
        usedBy: [childId],
        lastModified: isoAt(0, 8),
      },
    ],
    diaperChanges,
    formula: [
      {
        id: 'formula-demo-1',
        brand: 'Aptamil',
        variant: '2',
        numberOfPackages: 2,
        packageGrams: 800,
        doseMl: 150,
        stockCount: 18,
        consumedPortions: 10,
        avgDailyUsage: 4,
        lastRestockDate: isoAt(-4, 11),
        notes: 'Cutie deschisa',
        lastModified: isoAt(0, 8),
        usedBy: [childId],
      },
    ],
    medicines: [
      {
        id: 'med-demo-1',
        name: 'Vitamina D',
        producer: 'Demo Pharma',
        dosage: 2,
        openedAt: isoAt(-14, 9),
        shelfLifeDays: 90,
        quantity: 38,
        initialQuantity: 50,
        unit: 'picaturi',
        notes: 'Dupa masa',
        status: 'active',
        lastModified: isoAt(0, 8),
        price: 0,
      },
    ],
    treatments: [
      {
        id: 'treat-demo-1',
        childId,
        condition: 'Raceala usoara',
        medicineName: 'Vitamina D',
        medicineId: 'med-demo-1',
        dosage: '2 picaturi',
        frequency: 'daily',
        startDate: isoAt(-5, 8),
        durationDays: 10,
        notes: 'Administrare dimineata',
        status: 'active',
        createdAt: isoAt(-5, 8),
        lastModified: isoAt(0, 8),
      },
    ],
    treatmentDoses: [
      {
        id: 'dose-demo-1',
        treatmentId: 'treat-demo-1',
        childId,
        takenAt: isoAt(-1, 8),
        dosage: '2 picaturi',
        notes: '',
        skipped: false,
        createdAt: isoAt(-1, 8),
      },
    ],
    foods,
    childDiversificare: [{ childId, startedAt: isoAt(-65, 12), lastModified: isoAt(0, 8) }],
    childTeeth,
    developments,
    vaccineDoneMap: {
      [childId]: [
        { vaccineId: 'hep-b-1', dateAdministered: isoAt(-180, 10) },
        { vaccineId: 'dtpa-1', dateAdministered: isoAt(-120, 10) },
        { vaccineId: 'rotavirus-1', dateAdministered: isoAt(-90, 10) },
      ],
    },
    vaccineEntries: [
      { id: 'hep-b-1', date: ymd(-180), name: 'Hepatita B', status: 'done', notes: 'Administrat' },
      { id: 'dtpa-1', date: ymd(-120), name: 'DTPa-IPV-Hib-HepB', status: 'done', notes: 'Schema nationala' },
      { id: 'rotavirus-1', date: ymd(-90), name: 'Rotavirus', status: 'done', notes: 'Optional' },
    ],
  };
}

const routes = [
  { slug: 'dashboard', path: '/', scrollY: 0 },
  { slug: 'dashboard-tools', path: '/', scrollY: 520 },
  { slug: 'feeding', path: '/feeding', scrollY: 0 },
  { slug: 'temperature', path: '/temperature', scrollY: 0 },
  { slug: 'treatments', path: '/treatments', scrollY: 0 },
  { slug: 'measurements', path: '/measurements', scrollY: 0 },
  { slug: 'reports', path: '/reports', scrollY: 0 },
  { slug: 'diversificare', path: '/diversificare', scrollY: 0 },
  { slug: 'teething', path: '/teething', scrollY: 0 },
  { slug: 'development', path: '/development', scrollY: 0 },
  { slug: 'diapers', path: '/diapers', scrollY: 260 },
  { slug: 'formula', path: '/formula', scrollY: 140 },
];

async function softWait(page) {
  try {
    await page.waitForLoadState('networkidle', { timeout: 8000 });
  } catch (_err) {
    await page.waitForLoadState('domcontentloaded', { timeout: 8000 });
  }
}

async function main() {
  const browser = await chromium.launch({ headless: true });
  const context = await browser.newContext({
    viewport: { width: 430, height: 932 },
    deviceScaleFactor: 2,
    isMobile: true,
    hasTouch: true,
    locale: 'ro-RO',
    userAgent:
      'Mozilla/5.0 (iPhone; CPU iPhone OS 17_2 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.2 Mobile/15E148 Safari/604.1',
  });

  await context.route('**/*.js', async (route) => {
    const response = await route.fetch();
    const headers = response.headers();
    const url = route.request().url();
    const contentType = headers['content-type'] || '';
    if (!url.endsWith('.js') && !contentType.includes('javascript')) {
      await route.fulfill({ response });
      return;
    }

    let body = await response.text();
    body = body
      .replace(/get hasAuthFeatures\(\) \{\s*return true;\s*\}/g, 'get hasAuthFeatures() { return false; }')
      .replace(/get hasUpgradeFeatures\(\) \{\s*return true;\s*\}/g, 'get hasUpgradeFeatures() { return false; }');

    await route.fulfill({
      response,
      body,
      headers: { ...headers, 'content-length': String(Buffer.byteLength(body)) },
    });
  });

  const data = buildDemoData();
  await context.addInitScript((demo) => {
    localStorage.setItem('app-language', demo.appLanguage);
    localStorage.setItem('enableTestData', 'false');
    localStorage.setItem('hasSeenFreeTrialWelcome', 'true');
    localStorage.setItem('hasSeenAdWelcome', 'true');
    localStorage.setItem(
      'welcome_modal_consent_v1',
      JSON.stringify({
        accepted: true,
        country: 'RO',
        acceptedAt: new Date().toISOString(),
        consentType: 'cookies_and_localization',
      })
    );
    localStorage.setItem('baby_app_data__guest', JSON.stringify(demo.babyData));
    localStorage.setItem('measurements_by_child__guest', JSON.stringify(demo.measurements));
    localStorage.setItem('feedings_by_child__guest', JSON.stringify(demo.feedings));
    localStorage.setItem('sleep_entries__guest', JSON.stringify(demo.sleeps));
    localStorage.setItem('temperatures_by_child__guest', JSON.stringify(demo.temperatures));
    localStorage.setItem('diapers_by_child__guest', JSON.stringify(demo.diapers));
    localStorage.setItem('diaper_changes__guest', JSON.stringify(demo.diaperChanges));
    localStorage.setItem('formula_by_child__guest', JSON.stringify(demo.formula));
    localStorage.setItem('medicines_cabinet__guest', JSON.stringify(demo.medicines));
    localStorage.setItem('treatments__guest', JSON.stringify(demo.treatments));
    localStorage.setItem('treatment_doses__guest', JSON.stringify(demo.treatmentDoses));
    localStorage.setItem('diversificare_foods__guest', JSON.stringify(demo.foods));
    localStorage.setItem('diversificare_records__guest', JSON.stringify(demo.childDiversificare));
    localStorage.setItem('child_teeth__guest', JSON.stringify(demo.childTeeth));
    localStorage.setItem('child_milestones__guest', JSON.stringify(demo.developments));
    localStorage.setItem('vaccines_done_by_child__guest', JSON.stringify(demo.vaccineDoneMap));
    localStorage.setItem('vaccine_entries__guest', JSON.stringify(demo.vaccineEntries));
  }, data);

  const page = await context.newPage();
  page.setDefaultTimeout(20000);

  const manifest = {
    source: baseUrl,
    campaign: 'pro-launch-zero',
    capturedAt: new Date().toISOString(),
    viewport: { width: 430, height: 932, deviceScaleFactor: 2 },
    routes: [],
  };

  for (const route of routes) {
    const url = `${baseUrl}${route.path}`;
    await page.goto(url, { waitUntil: 'domcontentloaded', timeout: 60000 });
    await softWait(page);
    await page.waitForTimeout(1200);
    if (route.scrollY) {
      await page.evaluate((y) => window.scrollTo(0, y), route.scrollY);
      await page.waitForTimeout(600);
    }
    const file = path.join(outDir, `${route.slug}.png`);
    await page.screenshot({ path: file, fullPage: true });
    manifest.routes.push({ ...route, file });
  }

  fs.writeFileSync(path.join(outDir, 'screenshots-manifest.json'), JSON.stringify(manifest, null, 2));
  await browser.close();
  console.log(JSON.stringify(manifest, null, 2));
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
