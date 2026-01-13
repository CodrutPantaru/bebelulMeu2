import { Injectable, inject } from '@angular/core';
import { StorageService } from './storage.service';
import { SleepService } from './sleep.service';
import { FeedingService } from './feeding.service';
import { MeasurementService } from './measurement.service';
import { DiaperService } from './diaper.service';
import { Child } from '../models/child.model';

@Injectable({
  providedIn: 'root'
})
export class TestDataService {
  private storage = inject(StorageService);
  private sleepService = inject(SleepService);
  private feedingService = inject(FeedingService);
  private measurementService = inject(MeasurementService);
  private diaperService = inject(DiaperService);

  isTestDataEnabled(): boolean {
    return localStorage.getItem('enableTestData') === 'true';
  }

  enableTestData() {
    localStorage.setItem('enableTestData', 'true');
    console.log('✅ Test data mode ENABLED. Refresh page to generate test data.');
  }

  disableTestData() {
    localStorage.removeItem('enableTestData');
    console.log('❌ Test data mode DISABLED');
  }

  generateTestData() {
    if (!this.isTestDataEnabled()) return;

    console.log('🧪 Generating test data...');

    // Create test child if doesn't exist
    let testChild = this.storage.children().find((c: Child) => c.name === 'Test Baby');
    if (!testChild) {
      testChild = {
        id: 'test-child-' + Date.now(),
        name: 'Test Baby',
        birthDate: new Date(2024, 0, 15).toISOString(),
        sex: 'male',
        createdAt: new Date().toISOString(),
        lastModified: new Date().toISOString()
      };
      this.storage.addChild(testChild);
      console.log('✅ Created test child');
    }

    const childId = testChild.id;
    const now = new Date();

    // Generate Sleep data for last 30 days
    for (let i = 29; i >= 0; i--) {
      const date = new Date(now);
      date.setDate(date.getDate() - i);

      // Night sleep
      const nightStart = new Date(date);
      nightStart.setHours(20 + Math.floor(Math.random() * 3), Math.floor(Math.random() * 60));
      const nightEnd = new Date(nightStart);
      nightEnd.setHours(nightEnd.getHours() + (8 + Math.random() * 2));

      this.sleepService.addSleep({
        childId,
        date: date.toISOString().split('T')[0],
        startTime: nightStart.toISOString().split('T')[1].substring(0, 5),
        endTime: nightEnd.toISOString().split('T')[1].substring(0, 5),
        quality: ['excellent', 'good', 'fair'][Math.floor(Math.random() * 3)] as any,
        notes: ''
      });

      // Naps (2-3 per day)
      const napsCount = 2 + Math.floor(Math.random() * 2);
      for (let n = 0; n < napsCount; n++) {
        const napStart = new Date(date);
        napStart.setHours(9 + n * 4 + Math.floor(Math.random() * 2), Math.floor(Math.random() * 60));
        const napEnd = new Date(napStart);
        napEnd.setHours(napEnd.getHours() + (1 + Math.random() * 1.5));

        this.sleepService.addSleep({
          childId,
          date: date.toISOString().split('T')[0],
          startTime: napStart.toISOString().split('T')[1].substring(0, 5),
          endTime: napEnd.toISOString().split('T')[1].substring(0, 5),
          quality: 'good',
          notes: ''
        });
      }
    }
    console.log('✅ Created sleep data');

    // Generate Feeding data
    for (let i = 29; i >= 0; i--) {
      const date = new Date(now);
      date.setDate(date.getDate() - i);

      // 6-8 feeding sessions per day
      const sessionsCount = 6 + Math.floor(Math.random() * 3);
      for (let s = 0; s < sessionsCount; s++) {
        const feedTime = new Date(date);
        feedTime.setHours(Math.floor(Math.random() * 24), Math.floor(Math.random() * 60));

        const types = ['breastmilk', 'pumped', 'formula'] as const;
        this.feedingService.addFeeding({
          childId,
          volumeMl: 60 + Math.floor(Math.random() * 100),
          type: types[Math.floor(Math.random() * types.length)],
          timestamp: feedTime.toISOString(),
          source: 'bottle'
        });
      }
    }
    console.log('✅ Created feeding data');

    // Generate Measurement data
    const startWeight = 3.5;
    const startHeight = 50;
    const startHeadCircumference = 35;

    for (let i = 29; i >= 0; i -= 7) {
      const date = new Date(now);
      date.setDate(date.getDate() - i);

      // Weight (gains ~150g per week)
      const weight = startWeight + (29 - i) * 0.15 / 7 + (Math.random() - 0.5) * 0.1;
      this.measurementService.addMeasurement({
        childId,
        type: 'weight',
        value: parseFloat(weight.toFixed(2)),
        date: date as any,
        ageInMonths: Math.floor((date.getTime() - new Date(testChild.birthDate).getTime()) / (1000 * 60 * 60 * 24 * 30.5))
      });

      // Height (gains ~1cm per week)
      const height = startHeight + (29 - i) * 1 / 7 + (Math.random() - 0.5) * 0.5;
      this.measurementService.addMeasurement({
        childId,
        type: 'height',
        value: parseFloat(height.toFixed(1)),
        date: date as any,
        ageInMonths: Math.floor((date.getTime() - new Date(testChild.birthDate).getTime()) / (1000 * 60 * 60 * 24 * 30.5))
      });

      // Head circumference
      const headCirc = startHeadCircumference + (29 - i) * 0.3 / 7 + (Math.random() - 0.5) * 0.2;
      this.measurementService.addMeasurement({
        childId,
        type: 'headCircumference',
        value: parseFloat(headCirc.toFixed(1)),
        date: date as any,
        ageInMonths: Math.floor((date.getTime() - new Date(testChild.birthDate).getTime()) / (1000 * 60 * 60 * 24 * 30.5))
      });
    }
    console.log('✅ Created measurement data');

    // Generate Diaper data
    for (let i = 29; i >= 0; i--) {
      const date = new Date(now);
      date.setDate(date.getDate() - i);

      // 6-10 diapers per day
      const diapersCount = 6 + Math.floor(Math.random() * 5);
      const types = ['newborn', 'small', 'medium'] as const;
      const brands = ['pampers', 'pampers-premium', 'huggies'] as const;

      for (let d = 0; d < diapersCount; d++) {
        this.diaperService.addDiaper(
          childId,
          types[Math.floor(Math.random() * types.length)],
          brands[Math.floor(Math.random() * brands.length)],
          100,
          8,
          'Test data'
        );
      }
    }
    console.log('✅ Created diaper data');

    // Set active child
    this.storage.setActiveChild(childId);

    console.log('🎉 Test data generation complete!');
  }

  clearTestData() {
    const testChild = this.storage.children().find((c: Child) => c.name === 'Test Baby');
    if (testChild) {
      this.storage.deleteChild(testChild.id);
      console.log('🗑️ Test child deleted');
    }
  }
}
