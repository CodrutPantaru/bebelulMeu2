/**
 * Script pentru generare date de test în localStorage
 * 
 * Instrucțiuni:
 * 1. Deschide aplicația în browser
 * 2. Apasă F12 pentru a deschide DevTools
 * 3. Mergi la tab-ul Console
 * 4. Copiază și rulează acest script
 * 5. Reîmprospătează pagina (F5)
 */

(function generateTestData() {
  console.log('🧪 Generare date de test...');

  // Creează copil de test
  const testChild = {
    id: 'test-child-' + Date.now(),
    name: 'Test Baby',
    birthDate: new Date(2024, 0, 15).toISOString(),
    sex: 'male',
    createdAt: new Date().toISOString(),
    lastModified: new Date().toISOString()
  };

  // Adaugă copilul în baby_app_data (structura aplicației)
  const appDataRaw = localStorage.getItem('baby_app_data__guest') || '{"children":[],"activeChildId":null}';
  const appData = JSON.parse(appDataRaw);
  appData.children.push(testChild);
  appData.activeChildId = testChild.id;
  localStorage.setItem('baby_app_data__guest', JSON.stringify(appData));

  const childId = testChild.id;
  const now = new Date();

  // Generează date de somn pentru ultimele 30 de zile
  const sleepData = [];
  for (let i = 29; i >= 0; i--) {
    const date = new Date(now);
    date.setDate(date.getDate() - i);
    const dateStr = date.toISOString().split('T')[0];

    // Somn nocturn
    const nightStart = new Date(date);
    nightStart.setHours(20 + Math.floor(Math.random() * 3), Math.floor(Math.random() * 60));
    const nightEnd = new Date(nightStart);
    nightEnd.setHours(nightEnd.getHours() + (8 + Math.random() * 2));

    sleepData.push({
      id: `sleep-night-${i}-${Date.now()}`,
      childId,
      date: dateStr,
      startTime: nightStart.toTimeString().substring(0, 5),
      endTime: nightEnd.toTimeString().substring(0, 5),
      quality: ['excellent', 'good', 'fair'][Math.floor(Math.random() * 3)],
      notes: '',
      createdAt: date.toISOString()
    });

    // Somnioare (2-3 pe zi)
    const napsCount = 2 + Math.floor(Math.random() * 2);
    for (let n = 0; n < napsCount; n++) {
      const napStart = new Date(date);
      napStart.setHours(9 + n * 4 + Math.floor(Math.random() * 2), Math.floor(Math.random() * 60));
      const napEnd = new Date(napStart);
      napEnd.setHours(napEnd.getHours() + (1 + Math.random() * 1.5));

      sleepData.push({
        id: `sleep-nap-${i}-${n}-${Date.now()}`,
        childId,
        date: dateStr,
        startTime: napStart.toTimeString().substring(0, 5),
        endTime: napEnd.toTimeString().substring(0, 5),
        quality: 'good',
        notes: '',
        createdAt: date.toISOString()
      });
    }
  }
  localStorage.setItem('sleep_entries__guest', JSON.stringify(sleepData));
  console.log('✅ Create ' + sleepData.length + ' înregistrări de somn');

  // Generează date de hrănire
  const feedingData = [];
  for (let i = 29; i >= 0; i--) {
    const date = new Date(now);
    date.setDate(date.getDate() - i);
    const ageInDays = Math.floor((date.getTime() - new Date(testChild.birthDate).getTime()) / (1000 * 60 * 60 * 24));

    // Număr sesiuni în funcție de vârstă
    // 0-2 luni: 8-10 sesiuni
    // 2-4 luni: 7-9 sesiuni
    // 4-6 luni: 5-7 sesiuni
    // 6+ luni: 4-6 sesiuni (diversificare începută)
    let sessionsCount;
    if (ageInDays < 60) {
      sessionsCount = 8 + Math.floor(Math.random() * 3);
    } else if (ageInDays < 120) {
      sessionsCount = 7 + Math.floor(Math.random() * 3);
    } else if (ageInDays < 180) {
      sessionsCount = 5 + Math.floor(Math.random() * 3);
    } else {
      sessionsCount = 4 + Math.floor(Math.random() * 3);
    }

    for (let s = 0; s < sessionsCount; s++) {
      const feedTime = new Date(date);
      feedTime.setHours(Math.floor(Math.random() * 24), Math.floor(Math.random() * 60));

      // Volumul în funcție de vârstă (ml)
      // 0-1 lună: 60-90ml
      // 1-2 luni: 90-120ml
      // 2-4 luni: 120-150ml
      // 4-6 luni: 150-180ml
      // 6+ luni: 180-210ml
      let baseVolume;
      if (ageInDays < 30) {
        baseVolume = 60 + Math.floor(Math.random() * 30);
      } else if (ageInDays < 60) {
        baseVolume = 90 + Math.floor(Math.random() * 30);
      } else if (ageInDays < 120) {
        baseVolume = 120 + Math.floor(Math.random() * 30);
      } else if (ageInDays < 180) {
        baseVolume = 150 + Math.floor(Math.random() * 30);
      } else {
        baseVolume = 180 + Math.floor(Math.random() * 30);
      }

      const types = ['breastmilk', 'pumped', 'formula'];
      feedingData.push({
        id: `feed-${i}-${s}-${Date.now()}`,
        childId,
        volumeMl: baseVolume,
        type: types[Math.floor(Math.random() * types.length)],
        timestamp: feedTime.toISOString(),
        source: 'bottle'
      });
    }
  }
  localStorage.setItem('feedings_by_child__guest', JSON.stringify(feedingData));
  console.log('✅ Create ' + feedingData.length + ' sesiuni de hrănire');

  // Generează măsurători
  const measurements = [];
  const startWeight = 3500; // grame la naștere
  const startHeight = 50; // cm la naștere
  const startHeadCircumference = 35; // cm la naștere
  const birthDate = new Date(testChild.birthDate);

  // Măsurători săptămânale pentru 30 zile (4-5 măsurători)
  for (let i = 29; i >= 0; i -= 7) {
    const date = new Date(now);
    date.setDate(date.getDate() - i);
    const ageInDays = Math.floor((date.getTime() - birthDate.getTime()) / (1000 * 60 * 60 * 24));
    const ageInMonths = Math.floor(ageInDays / 30.5);

    // Greutate în grame - pattern realist de creștere
    // 0-3 luni: +150-200g/săptămână
    // 3-6 luni: +100-150g/săptămână
    // 6-12 luni: +70-100g/săptămână
    let weight;
    if (ageInDays < 90) {
      weight = startWeight + (ageInDays / 7) * 175 + (Math.random() - 0.5) * 50;
    } else if (ageInDays < 180) {
      weight = startWeight + (90 / 7) * 175 + ((ageInDays - 90) / 7) * 125 + (Math.random() - 0.5) * 50;
    } else {
      weight = startWeight + (90 / 7) * 175 + (90 / 7) * 125 + ((ageInDays - 180) / 7) * 85 + (Math.random() - 0.5) * 50;
    }
    
    measurements.push({
      id: `measure-weight-${i}-${Date.now()}`,
      childId,
      type: 'weight',
      value: Math.round(weight),
      date: date.toISOString(),
      ageInMonths,
      createdAt: date.toISOString()
    });

    // Înălțime în cm - creștere realistă
    // 0-3 luni: +3.5cm/lună
    // 3-6 luni: +2cm/lună  
    // 6-12 luni: +1.5cm/lună
    let height;
    if (ageInDays < 90) {
      height = startHeight + (ageInDays / 30.5) * 3.5 + (Math.random() - 0.5) * 0.3;
    } else if (ageInDays < 180) {
      height = startHeight + 10.5 + ((ageInDays - 90) / 30.5) * 2 + (Math.random() - 0.5) * 0.3;
    } else {
      height = startHeight + 10.5 + 6 + ((ageInDays - 180) / 30.5) * 1.5 + (Math.random() - 0.5) * 0.3;
    }

    measurements.push({
      id: `measure-height-${i}-${Date.now()}`,
      childId,
      type: 'height',
      value: parseFloat(height.toFixed(1)),
      date: date.toISOString(),
      ageInMonths,
      createdAt: date.toISOString()
    });

    // Circumferința capului în cm - creștere realistă
    // 0-3 luni: +2cm/lună
    // 3-6 luni: +1cm/lună
    // 6-12 luni: +0.5cm/lună
    let headCirc;
    if (ageInDays < 90) {
      headCirc = startHeadCircumference + (ageInDays / 30.5) * 2 + (Math.random() - 0.5) * 0.2;
    } else if (ageInDays < 180) {
      headCirc = startHeadCircumference + 6 + ((ageInDays - 90) / 30.5) * 1 + (Math.random() - 0.5) * 0.2;
    } else {
      headCirc = startHeadCircumference + 6 + 3 + ((ageInDays - 180) / 30.5) * 0.5 + (Math.random() - 0.5) * 0.2;
    }

    measurements.push({
      id: `measure-head-${i}-${Date.now()}`,
      childId,
      type: 'headCircumference',
      value: parseFloat(headCirc.toFixed(1)),
      date: date.toISOString(),
      ageInMonths,
      createdAt: date.toISOString()
    });
  }
  localStorage.setItem('measurements_by_child__guest', JSON.stringify(measurements));
  console.log('✅ Create ' + measurements.length + ' măsurători');

  // Generează schimbări de scutec
  const diaperChanges = [];
  for (let i = 29; i >= 0; i--) {
    const date = new Date(now);
    date.setDate(date.getDate() - i);

    // 6-10 scutece pe zi
    const diapersCount = 6 + Math.floor(Math.random() * 5);
    for (let d = 0; d < diapersCount; d++) {
      const changeTime = new Date(date);
      changeTime.setHours(Math.floor(Math.random() * 24), Math.floor(Math.random() * 60));

      const types = ['wet', 'poop', 'dry'];
      diaperChanges.push({
        id: `diaper-${i}-${d}-${Date.now()}`,
        childId,
        type: types[Math.floor(Math.random() * types.length)],
        timestamp: changeTime.toISOString(),
        notes: 'Test data',
        createdAt: changeTime.toISOString()
      });
    }
  }
  localStorage.setItem('diaper_changes__guest', JSON.stringify(diaperChanges));
  console.log('✅ Create ' + diaperChanges.length + ' schimbări de scutec');

  // Generează stoc de scutece
  const diapers = [
    {
      id: 'diaper-stock-1-' + Date.now(),
      type: 'newborn',
      brand: 'pampers',
      stockCount: 50,
      avgDailyUsage: 8,
      notes: 'Stoc test',
      assignedChildren: [childId],
      createdAt: new Date().toISOString()
    },
    {
      id: 'diaper-stock-2-' + Date.now(),
      type: 'small',
      brand: 'huggies',
      stockCount: 40,
      avgDailyUsage: 7,
      notes: 'Stoc test',
      assignedChildren: [],
      createdAt: new Date().toISOString()
    }
  ];
  localStorage.setItem('diapers_by_child__guest', JSON.stringify(diapers));
  console.log('✅ Create ' + diapers.length + ' loturi de scutece');

  console.log('');
  console.log('🎉 Date de test generate cu succes!');
  console.log('📊 Statistici:');
  console.log('   - 1 copil de test: "Test Baby"');
  console.log('   - ' + sleepData.length + ' înregistrări de somn (30 zile)');
  console.log('   - ' + feedingData.length + ' sesiuni de hrănire (30 zile)');
  console.log('   - ' + measurements.length + ' măsurători (înălțime, greutate, circumferință cap)');
  console.log('   - ' + diaperChanges.length + ' schimbări de scutec (30 zile)');
  console.log('   - ' + diapers.length + ' loturi de scutece în stoc');
  console.log('');
  console.log('🔄 Reîmprospătează pagina (F5) pentru a vedea datele');
  console.log('');
  console.log('🗑️ Pentru a șterge datele de test, rulează:');
  console.log('   clearTestData()');

  // Funcție pentru ștergere
  window.clearTestData = function() {
    const confirm = prompt('Ștergi datele de test? Scrie "DA" pentru confirmare:');
    if (confirm === 'DA') {
      const appDataRaw = localStorage.getItem('baby_app_data__guest') || '{"children":[],"activeChildId":null}';
      const appData = JSON.parse(appDataRaw);
      appData.children = appData.children.filter(c => c.name !== 'Test Baby');
      localStorage.setItem('baby_app_data__guest', JSON.stringify(appData));
      
      // Șterge toate datele asociate
      ['sleep_entries__guest', 'feedings_by_child__guest', 'measurements_by_child__guest', 'diaper_changes__guest', 'diapers_by_child__guest'].forEach(key => {
        const data = JSON.parse(localStorage.getItem(key) || '[]');
        const filteredData = data.filter(item => !item.childId || !item.childId.startsWith('test-child-'));
        localStorage.setItem(key, JSON.stringify(filteredData));
      });
      
      console.log('🗑️ Date de test șterse! Reîmprospătează pagina.');
    }
  };
})();
