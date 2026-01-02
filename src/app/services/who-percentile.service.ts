import { Injectable } from '@angular/core';

export interface WHOPercentileData {
  ageMonths: number;
  p3: number;
  p5: number;
  p10: number;
  p25: number;
  p50: number;
  p75: number;
  p90: number;
  p95: number;
  p97: number;
}

@Injectable({
  providedIn: 'root'
})
export class WHOPercentileService {
  private boyHeightMonthly: WHOPercentileData[] = [];
  private boyWeightMonthly: WHOPercentileData[] = [];
  private boyHeadMonthly: WHOPercentileData[] = [];
  private girlHeightMonthly: WHOPercentileData[] = [];
  private girlWeightMonthly: WHOPercentileData[] = [];
  private girlHeadMonthly: WHOPercentileData[] = [];
  
  // WHO Child Growth Standards - Height for age (Boys) cm
  private boyHeightData: WHOPercentileData[] = [
    { ageMonths: 0, p3: 45.4, p5: 46.0, p10: 46.9, p25: 48.3, p50: 49.9, p75: 51.4, p90: 52.8, p95: 53.5, p97: 54.1 },
    { ageMonths: 1, p3: 50.1, p5: 50.8, p10: 51.8, p25: 53.3, p50: 54.9, p75: 56.5, p90: 57.9, p95: 58.6, p97: 59.2 },
    { ageMonths: 2, p3: 54.0, p5: 54.8, p10: 55.8, p25: 57.3, p50: 59.0, p75: 60.6, p90: 62.1, p95: 62.8, p97: 63.4 },
    { ageMonths: 3, p3: 57.3, p5: 58.1, p10: 59.1, p25: 60.7, p50: 62.3, p75: 64.0, p90: 65.5, p95: 66.2, p97: 66.8 },
    { ageMonths: 4, p3: 60.0, p5: 60.8, p10: 61.9, p25: 63.5, p50: 65.2, p75: 67.0, p90: 68.5, p95: 69.3, p97: 69.9 },
    { ageMonths: 5, p3: 62.3, p5: 63.1, p10: 64.2, p25: 65.8, p50: 67.6, p75: 69.4, p90: 71.0, p95: 71.8, p97: 72.4 },
    { ageMonths: 6, p3: 64.1, p5: 65.0, p10: 66.1, p25: 67.8, p50: 69.6, p75: 71.5, p90: 73.1, p95: 73.9, p97: 74.6 },
    { ageMonths: 12, p3: 71.3, p5: 72.3, p10: 73.6, p25: 75.6, p50: 77.9, p75: 80.1, p90: 82.1, p95: 83.2, p97: 84.0 },
    { ageMonths: 24, p3: 80.1, p5: 81.3, p10: 82.7, p25: 85.1, p50: 87.8, p75: 90.6, p90: 92.9, p95: 94.2, p97: 95.1 },
    { ageMonths: 36, p3: 86.9, p5: 88.2, p10: 89.8, p25: 92.5, p50: 95.5, p75: 98.5, p90: 101.1, p95: 102.5, p97: 103.5 },
    { ageMonths: 48, p3: 92.5, p5: 93.9, p10: 95.6, p25: 98.5, p50: 101.8, p75: 105.1, p90: 107.9, p95: 109.4, p97: 110.5 },
    { ageMonths: 60, p3: 97.3, p5: 98.8, p10: 100.6, p25: 103.8, p50: 107.4, p75: 110.9, p90: 113.9, p95: 115.4, p97: 116.6 },
  ];

  // WHO Child Growth Standards - Weight for age (Boys) kg
  private boyWeightData: WHOPercentileData[] = [
    { ageMonths: 0, p3: 2.1, p5: 2.3, p10: 2.5, p25: 2.8, p50: 3.3, p75: 3.9, p90: 4.5, p95: 4.8, p97: 5.1 },
    { ageMonths: 1, p3: 3.3, p5: 3.6, p10: 4.0, p25: 4.5, p50: 5.2, p75: 6.0, p90: 6.9, p95: 7.4, p97: 7.9 },
    { ageMonths: 2, p3: 4.4, p5: 4.8, p10: 5.2, p25: 5.9, p50: 6.8, p75: 7.8, p90: 8.9, p95: 9.5, p97: 10.2 },
    { ageMonths: 3, p3: 5.3, p5: 5.7, p10: 6.2, p25: 7.0, p50: 8.1, p75: 9.3, p90: 10.6, p95: 11.4, p97: 12.2 },
    { ageMonths: 4, p3: 6.0, p5: 6.5, p10: 7.0, p25: 8.0, p50: 9.2, p75: 10.6, p90: 12.0, p95: 12.9, p97: 13.8 },
    { ageMonths: 5, p3: 6.6, p5: 7.1, p10: 7.7, p25: 8.8, p50: 10.2, p75: 11.8, p90: 13.5, p95: 14.5, p97: 15.6 },
    { ageMonths: 6, p3: 7.1, p5: 7.6, p10: 8.2, p25: 9.4, p50: 10.9, p75: 12.7, p90: 14.6, p95: 15.8, p97: 17.0 },
    { ageMonths: 12, p3: 8.8, p5: 9.4, p10: 10.2, p25: 11.7, p50: 13.6, p75: 15.7, p90: 18.0, p95: 19.5, p97: 21.1 },
    { ageMonths: 24, p3: 11.3, p5: 12.1, p10: 13.1, p25: 14.9, p50: 17.3, p75: 20.1, p90: 23.3, p95: 25.2, p97: 27.3 },
    { ageMonths: 36, p3: 13.1, p5: 14.0, p10: 15.3, p25: 17.4, p50: 20.3, p75: 23.7, p90: 27.6, p95: 30.2, p97: 33.1 },
    { ageMonths: 48, p3: 14.6, p5: 15.6, p10: 17.1, p25: 19.5, p50: 22.9, p75: 26.9, p90: 31.6, p95: 34.8, p97: 38.3 },
    { ageMonths: 60, p3: 97.3, p5: 98.8, p10: 100.6, p25: 103.8, p50: 107.4, p75: 110.9, p90: 113.9, p95: 115.4, p97: 116.6 },
  ];

  // WHO Child Growth Standards - Height for age (Girls) cm
  private girlHeightData: WHOPercentileData[] = [
    { ageMonths: 0, p3: 44.2, p5: 44.8, p10: 45.7, p25: 47.1, p50: 48.7, p75: 50.2, p90: 51.6, p95: 52.3, p97: 52.9 },
    { ageMonths: 1, p3: 48.9, p5: 49.6, p10: 50.6, p25: 52.1, p50: 53.7, p75: 55.3, p90: 56.7, p95: 57.4, p97: 58.0 },
    { ageMonths: 2, p3: 52.9, p5: 53.7, p10: 54.7, p25: 56.2, p50: 57.9, p75: 59.5, p90: 61.0, p95: 61.7, p97: 62.3 },
    { ageMonths: 3, p3: 56.2, p5: 57.0, p10: 58.0, p25: 59.6, p50: 61.2, p75: 62.9, p90: 64.4, p95: 65.1, p97: 65.7 },
    { ageMonths: 4, p3: 58.9, p5: 59.7, p10: 60.8, p25: 62.4, p50: 64.0, p75: 65.8, p90: 67.3, p95: 68.1, p97: 68.7 },
    { ageMonths: 5, p3: 61.2, p5: 62.0, p10: 63.1, p25: 64.7, p50: 66.4, p75: 68.2, p90: 69.8, p95: 70.6, p97: 71.2 },
    { ageMonths: 6, p3: 63.0, p5: 63.9, p10: 65.0, p25: 66.7, p50: 68.4, p75: 70.3, p90: 72.0, p95: 72.8, p97: 73.5 },
    { ageMonths: 12, p3: 70.1, p5: 71.1, p10: 72.4, p25: 74.5, p50: 76.9, p75: 79.2, p90: 81.3, p95: 82.4, p97: 83.3 },
    { ageMonths: 24, p3: 78.9, p5: 80.1, p10: 81.5, p25: 84.0, p50: 86.8, p75: 89.8, p90: 92.2, p95: 93.6, p97: 94.5 },
    { ageMonths: 36, p3: 85.7, p5: 86.9, p10: 88.6, p25: 91.3, p50: 94.5, p75: 97.6, p90: 100.3, p95: 101.7, p97: 102.7 },
    { ageMonths: 48, p3: 91.3, p5: 92.5, p10: 94.2, p25: 97.1, p50: 100.5, p75: 103.8, p90: 106.7, p95: 108.2, p97: 109.3 },
    { ageMonths: 60, p3: 96.1, p5: 97.3, p10: 99.1, p25: 102.3, p50: 105.9, p75: 109.4, p90: 112.4, p95: 114.0, p97: 115.2 },
  ];

  // WHO Child Growth Standards - Weight for age (Girls) kg
  private girlWeightData: WHOPercentileData[] = [
    { ageMonths: 0, p3: 2.0, p5: 2.2, p10: 2.4, p25: 2.7, p50: 3.2, p75: 3.7, p90: 4.3, p95: 4.6, p97: 4.8 },
    { ageMonths: 1, p3: 3.1, p5: 3.4, p10: 3.8, p25: 4.3, p50: 4.9, p75: 5.6, p90: 6.4, p95: 6.9, p97: 7.3 },
    { ageMonths: 2, p3: 4.2, p5: 4.5, p10: 5.0, p25: 5.6, p50: 6.4, p75: 7.3, p90: 8.3, p95: 8.9, p97: 9.5 },
    { ageMonths: 3, p3: 5.0, p5: 5.4, p10: 5.9, p25: 6.7, p50: 7.7, p75: 8.8, p90: 10.0, p95: 10.8, p97: 11.5 },
    { ageMonths: 4, p3: 5.7, p5: 6.1, p10: 6.7, p25: 7.6, p50: 8.8, p75: 10.0, p90: 11.4, p95: 12.3, p97: 13.1 },
    { ageMonths: 5, p3: 6.3, p5: 6.8, p10: 7.4, p25: 8.4, p50: 9.6, p75: 11.0, p90: 12.6, p95: 13.6, p97: 14.5 },
    { ageMonths: 6, p3: 6.7, p5: 7.3, p10: 7.9, p25: 9.0, p50: 10.4, p75: 11.9, p90: 13.6, p95: 14.8, p97: 15.9 },
    { ageMonths: 12, p3: 8.4, p5: 9.0, p10: 9.8, p25: 11.2, p50: 13.0, p75: 15.0, p90: 17.2, p95: 18.6, p97: 20.1 },
    { ageMonths: 24, p3: 10.7, p5: 11.5, p10: 12.5, p25: 14.2, p50: 16.4, p75: 18.9, p90: 21.8, p95: 23.6, p97: 25.6 },
    { ageMonths: 36, p3: 12.5, p5: 13.4, p10: 14.7, p25: 16.8, p50: 19.5, p75: 22.7, p90: 26.5, p95: 29.1, p97: 32.0 },
    { ageMonths: 48, p3: 14.0, p5: 15.0, p10: 16.5, p25: 18.9, p50: 22.2, p75: 26.1, p90: 30.6, p95: 33.8, p97: 37.3 },
    { ageMonths: 60, p3: 15.3, p5: 16.5, p10: 18.1, p25: 20.7, p50: 24.4, p75: 28.8, p90: 33.9, p95: 37.5, p97: 41.6 },
  ];

  // WHO Child Growth Standards - Head circumference for age (Girls) cm
  private girlHeadData: WHOPercentileData[] = [
    { ageMonths: 0, p3: 31.0, p5: 31.5, p10: 32.2, p25: 33.0, p50: 33.9, p75: 34.8, p90: 35.6, p95: 36.1, p97: 36.6 },
    { ageMonths: 1, p3: 34.6, p5: 35.2, p10: 35.9, p25: 36.8, p50: 37.9, p75: 38.9, p90: 39.8, p95: 40.4, p97: 40.9 },
    { ageMonths: 2, p3: 37.0, p5: 37.7, p10: 38.4, p25: 39.5, p50: 40.7, p75: 41.8, p90: 42.8, p95: 43.4, p97: 43.9 },
    { ageMonths: 3, p3: 38.7, p5: 39.4, p10: 40.2, p25: 41.3, p50: 42.6, p75: 43.8, p90: 44.9, p95: 45.5, p97: 46.1 },
    { ageMonths: 6, p3: 41.5, p5: 42.3, p10: 43.2, p25: 44.6, p50: 46.1, p75: 47.5, p90: 48.7, p95: 49.4, p97: 50.0 },
    { ageMonths: 12, p3: 43.9, p5: 44.8, p10: 45.8, p25: 47.4, p50: 49.1, p75: 50.7, p90: 52.2, p95: 53.1, p97: 53.9 },
    { ageMonths: 24, p3: 45.8, p5: 46.7, p10: 47.8, p25: 49.5, p50: 51.4, p75: 53.2, p90: 54.8, p95: 55.7, p97: 56.5 },
    { ageMonths: 36, p3: 46.9, p5: 47.8, p10: 48.9, p25: 50.6, p50: 52.6, p75: 54.5, p90: 56.1, p95: 57.0, p97: 57.8 },
    { ageMonths: 48, p3: 47.6, p5: 48.5, p10: 49.6, p25: 51.3, p50: 53.4, p75: 55.3, p90: 57.0, p95: 57.9, p97: 58.7 },
    { ageMonths: 60, p3: 48.2, p5: 49.1, p10: 50.2, p25: 52.0, p50: 54.1, p75: 56.0, p90: 57.7, p95: 58.6, p97: 59.4 },
  ];
  private boyHeadData: WHOPercentileData[] = [
    { ageMonths: 0, p3: 31.6, p5: 32.1, p10: 32.8, p25: 33.6, p50: 34.5, p75: 35.4, p90: 36.2, p95: 36.7, p97: 37.2 },
    { ageMonths: 1, p3: 35.3, p5: 35.9, p10: 36.6, p25: 37.5, p50: 38.6, p75: 39.6, p90: 40.5, p95: 41.1, p97: 41.6 },
    { ageMonths: 2, p3: 37.8, p5: 38.5, p10: 39.2, p25: 40.3, p50: 41.5, p75: 42.6, p90: 43.6, p95: 44.2, p97: 44.7 },
    { ageMonths: 3, p3: 39.6, p5: 40.3, p10: 41.1, p25: 42.3, p50: 43.6, p75: 44.8, p90: 45.9, p95: 46.5, p97: 47.1 },
    { ageMonths: 6, p3: 42.3, p5: 43.1, p10: 44.0, p25: 45.4, p50: 46.9, p75: 48.3, p90: 49.5, p95: 50.2, p97: 50.8 },
    { ageMonths: 12, p3: 44.9, p5: 45.8, p10: 46.8, p25: 48.4, p50: 50.1, p75: 51.8, p90: 53.3, p95: 54.2, p97: 55.0 },
    { ageMonths: 24, p3: 47.1, p5: 48.0, p10: 49.1, p25: 50.9, p50: 52.8, p75: 54.6, p90: 56.2, p95: 57.1, p97: 57.9 },
    { ageMonths: 36, p3: 48.2, p5: 49.1, p10: 50.2, p25: 52.1, p50: 54.1, p75: 56.0, p90: 57.6, p95: 58.5, p97: 59.3 },
    { ageMonths: 48, p3: 48.9, p5: 49.8, p10: 50.9, p25: 52.8, p50: 54.9, p75: 56.8, p90: 58.5, p95: 59.4, p97: 60.2 },
    { ageMonths: 60, p3: 49.5, p5: 50.4, p10: 51.5, p25: 53.4, p50: 55.5, p75: 57.5, p90: 59.2, p95: 60.1, p97: 60.9 },
  ];

  constructor() {
    this.boyHeightMonthly = this.buildMonthlyData(this.boyHeightData);
    this.boyWeightMonthly = this.buildMonthlyData(this.boyWeightData);
    this.boyHeadMonthly = this.buildMonthlyData(this.boyHeadData);
    this.girlHeightMonthly = this.buildMonthlyData(this.girlHeightData);
    this.girlWeightMonthly = this.buildMonthlyData(this.girlWeightData);
    this.girlHeadMonthly = this.buildMonthlyData(this.girlHeadData);
  }

  getHeightPercentiles(ageMonths: number, sex: 'male' | 'female' = 'male'): WHOPercentileData | null {
    const data = sex === 'male' ? this.boyHeightMonthly : this.girlHeightMonthly;
    return this.getMonthlyValue(data, ageMonths);
  }

  getWeightPercentiles(ageMonths: number, sex: 'male' | 'female' = 'male'): WHOPercentileData | null {
    const data = sex === 'male' ? this.boyWeightMonthly : this.girlWeightMonthly;
    return this.getMonthlyValue(data, ageMonths);
  }

  getHeadCircumferencePercentiles(ageMonths: number, sex: 'male' | 'female' = 'male'): WHOPercentileData | null {
    const data = sex === 'male' ? this.boyHeadMonthly : this.girlHeadMonthly;
    return this.getMonthlyValue(data, ageMonths);
  }

  getPercentiles(type: 'height' | 'weight' | 'headCircumference', ageMonths: number, sex: 'male' | 'female' = 'male'): WHOPercentileData | null {
    switch (type) {
      case 'height':
        return this.getHeightPercentiles(ageMonths, sex);
      case 'weight':
        return this.getWeightPercentiles(ageMonths, sex);
      case 'headCircumference':
        return this.getHeadCircumferencePercentiles(ageMonths, sex);
    }
  }

  // Build monthly data (0-60 luni) prin interpolare liniară între punctele OMS disponibile
  private buildMonthlyData(base: WHOPercentileData[]): WHOPercentileData[] {
    const monthly: WHOPercentileData[] = [];
    for (let m = 0; m <= 60; m++) {
      monthly.push(this.interpolateData(base, m));
    }
    return monthly;
  }

  private interpolateData(base: WHOPercentileData[], ageMonths: number): WHOPercentileData {
    // dacă există punct exact, îl returnăm
    const exact = base.find(b => b.ageMonths === ageMonths);
    if (exact) return exact;

    // găsim perechea (lower, upper) care încadrează vârsta
    let lower = base[0];
    let upper = base[base.length - 1];

    for (let i = 0; i < base.length - 1; i++) {
      const current = base[i];
      const next = base[i + 1];
      if (current.ageMonths <= ageMonths && ageMonths <= next.ageMonths) {
        lower = current;
        upper = next;
        break;
      }
    }

    // dacă e în afara intervalului, clamp la capete
    if (ageMonths <= lower.ageMonths) return lower;
    if (ageMonths >= upper.ageMonths) return upper;

    const t = (ageMonths - lower.ageMonths) / (upper.ageMonths - lower.ageMonths);
    const fields: (keyof WHOPercentileData)[] = ['p3', 'p5', 'p10', 'p25', 'p50', 'p75', 'p90', 'p95', 'p97'];

    const result: WHOPercentileData = { ageMonths, p3: 0, p5: 0, p10: 0, p25: 0, p50: 0, p75: 0, p90: 0, p95: 0, p97: 0 };
    for (const f of fields) {
      const lv = lower[f];
      const uv = upper[f];
      result[f] = lv + (uv - lv) * t;
    }
    return result;
  }

  private getMonthlyValue(table: WHOPercentileData[], ageMonths: number): WHOPercentileData | null {
    if (!table || table.length === 0) return null;
    const clamped = Math.max(0, Math.min(60, Math.round(ageMonths)));
    return table[clamped] ?? null;
  }
}
