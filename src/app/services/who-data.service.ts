import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable, forkJoin, map, shareReplay } from 'rxjs';

export interface WHODataPoint {
  sex: number; // 1 = male, 2 = female
  age: number; // days for weight/length/bmi/hc, months for others
  l: number;   // L parameter (skewness)
  m: number;   // M parameter (median)
  s: number;   // S parameter (coefficient of variation)
}

export interface PercentileResult {
  value: number;
  percentile: number;
  zScore: number;
  interpretation: 'severely-low' | 'low' | 'normal' | 'high' | 'severely-high';
}

export type WHODataType = 
  | 'weight-for-age'        // weianthro.txt
  | 'length-for-age'        // lenanthro.txt
  | 'bmi-for-age'           // bmianthro.txt
  | 'head-circumference'    // hcanthro.txt
  | 'weight-for-length'     // wflanthro.txt
  | 'weight-for-height'     // wfhanthro.txt
  | 'arm-circumference'     // acanthro.txt
  | 'triceps-skinfold'      // tsanthro.txt
  | 'subscapular-skinfold'; // ssanthro.txt

const WHO_FILE_MAP: Record<WHODataType, string> = {
  'weight-for-age': 'weianthro.txt',
  'length-for-age': 'lenanthro.txt',
  'bmi-for-age': 'bmianthro.txt',
  'head-circumference': 'hcanthro.txt',
  'weight-for-length': 'wflanthro.txt',
  'weight-for-height': 'wfhanthro.txt',
  'arm-circumference': 'acanthro.txt',
  'triceps-skinfold': 'tsanthro.txt',
  'subscapular-skinfold': 'ssanthro.txt'
};

@Injectable({
  providedIn: 'root'
})
export class WHODataService {
  private dataCache = new Map<WHODataType, Observable<WHODataPoint[]>>();

  constructor(private http: HttpClient) {}

  /**
   * Load WHO data for a specific type
   */
  private loadData(type: WHODataType): Observable<WHODataPoint[]> {
    if (this.dataCache.has(type)) {
      return this.dataCache.get(type)!;
    }

    const fileName = WHO_FILE_MAP[type];
    const observable = this.http.get(`/assets/WHOData/${fileName}`, { responseType: 'text' })
      .pipe(
        map(text => this.parseWHOData(text)),
        shareReplay(1)
      );

    this.dataCache.set(type, observable);
    return observable;
  }

  /**
   * Parse WHO .txt data into structured format
   */
  private parseWHOData(text: string): WHODataPoint[] {
    const lines = text.split('\n').filter(line => line.trim());
    const data: WHODataPoint[] = [];

    // Skip header line
    for (let i = 1; i < lines.length; i++) {
      const parts = lines[i].split('\t');
      if (parts.length >= 5) {
        data.push({
          sex: parseInt(parts[0]),
          age: parseFloat(parts[1]),
          l: parseFloat(parts[2]),
          m: parseFloat(parts[3]),
          s: parseFloat(parts[4])
        });
      }
    }

    return data;
  }

  /**
   * Calculate z-score using LMS method
   * Formula: Z = ((value/M)^L - 1) / (L * S)
   */
  private calculateZScore(value: number, l: number, m: number, s: number): number {
    if (l === 0) {
      return Math.log(value / m) / s;
    }
    return (Math.pow(value / m, l) - 1) / (l * s);
  }

  /**
   * Convert z-score to percentile
   */
  private zScoreToPercentile(zScore: number): number {
    // Approximation using error function
    const t = 1 / (1 + 0.2316419 * Math.abs(zScore));
    const d = 0.3989423 * Math.exp(-zScore * zScore / 2);
    const probability = d * t * (0.3193815 + t * (-0.3565638 + t * (1.781478 + t * (-1.821256 + t * 1.330274))));
    
    let percentile: number;
    if (zScore >= 0) {
      percentile = (1 - probability) * 100;
    } else {
      percentile = probability * 100;
    }
    
    // Cap percentile at 99.4 to avoid displaying P100 after rounding
    return Math.min(99.4, Math.max(0.1, percentile));
  }

  /**
   * Interpret z-score for health assessment
   * WHO Guidelines:
   * - Z < -3: severely underweight/stunted
   * - Z < -2: underweight/stunted  
   * - Z > +2: risk of overweight
   * - Z > +3: overweight/obese
   */
  private interpretZScore(zScore: number): PercentileResult['interpretation'] {
    if (zScore < -3) return 'severely-low';
    if (zScore < -2) return 'low';
    if (zScore > 2) return 'high';        // Changed from > 3 to > 2 (P97 threshold)
    if (zScore > 3) return 'severely-high';
    return 'normal';
  }

  /**
   * Find the closest data point for given sex and age
   */
  private findDataPoint(data: WHODataPoint[], sex: number, age: number): WHODataPoint | null {
    const filtered = data.filter(d => d.sex === sex);
    if (filtered.length === 0) return null;

    // Find closest age
    let closest = filtered[0];
    let minDiff = Math.abs(filtered[0].age - age);

    for (const point of filtered) {
      const diff = Math.abs(point.age - age);
      if (diff < minDiff) {
        minDiff = diff;
        closest = point;
      }
    }

    return closest;
  }

  /**
   * Calculate percentile for a measurement
   * @param type - Type of measurement
   * @param value - Measured value
   * @param sex - 1 for male, 2 for female
   * @param ageInDays - Age in days
   */
  calculatePercentile(
    type: WHODataType,
    value: number,
    sex: 1 | 2,
    ageInDays: number
  ): Observable<PercentileResult | null> {
    return this.loadData(type).pipe(
      map(data => {
        const dataPoint = this.findDataPoint(data, sex, ageInDays);
        if (!dataPoint) return null;

        const zScore = this.calculateZScore(value, dataPoint.l, dataPoint.m, dataPoint.s);
        const percentile = this.zScoreToPercentile(zScore);
        const interpretation = this.interpretZScore(zScore);

        return {
          value,
          percentile,
          zScore,
          interpretation
        };
      })
    );
  }

  /**
   * Get expected value for a given percentile
   * @param type - Type of measurement
   * @param sex - 1 for male, 2 for female
   * @param ageInDays - Age in days
   * @param percentile - Target percentile (0-100)
   */
  getValueForPercentile(
    type: WHODataType,
    sex: 1 | 2,
    ageInDays: number,
    percentile: number
  ): Observable<number | null> {
    return this.loadData(type).pipe(
      map(data => {
        const dataPoint = this.findDataPoint(data, sex, ageInDays);
        if (!dataPoint) return null;

        // Convert percentile to z-score (approximation)
        const p = percentile / 100;
        const zScore = this.percentileToZScore(p);

        // Calculate value from z-score using inverse LMS formula
        // value = M * (1 + L * S * Z)^(1/L)
        const { l, m, s } = dataPoint;
        if (l === 0) {
          return m * Math.exp(s * zScore);
        }
        return m * Math.pow(1 + l * s * zScore, 1 / l);
      })
    );
  }

  /**
   * Convert percentile to z-score (approximation)
   */
  private percentileToZScore(percentile: number): number {
    // Rational approximation (Beasley-Springer-Moro algorithm)
    const p = percentile;
    if (p <= 0 || p >= 1) return 0;

    const a = [2.50662823884, -18.61500062529, 41.39119773534, -25.44106049637];
    const b = [-8.47351093090, 23.08336743743, -21.06224101826, 3.13082909833];
    const c = [0.3374754822726147, 0.9761690190917186, 0.1607979714918209,
               0.0276438810333863, 0.0038405729373609, 0.0003951896511919,
               0.0000321767881768, 0.0000002888167364, 0.0000003960315187];

    const x = p - 0.5;
    let r: number;

    if (Math.abs(x) < 0.42) {
      r = x * x;
      return x * (((a[3] * r + a[2]) * r + a[1]) * r + a[0]) /
             ((((b[3] * r + b[2]) * r + b[1]) * r + b[0]) * r + 1);
    }

    r = p < 0.5 ? p : 1 - p;
    r = Math.log(-Math.log(r));
    let result = c[0];
    for (let i = 1; i < c.length; i++) {
      result += c[i] * Math.pow(r, i);
    }
    return p < 0.5 ? -result : result;
  }

  /**
   * Get median (50th percentile) value for age
   */
  getMedianValue(type: WHODataType, sex: 1 | 2, ageInDays: number): Observable<number | null> {
    return this.loadData(type).pipe(
      map(data => {
        const dataPoint = this.findDataPoint(data, sex, ageInDays);
        return dataPoint ? dataPoint.m : null;
      })
    );
  }

  /**
   * Calculate BMI
   */
  calculateBMI(weightKg: number, heightCm: number): number {
    const heightM = heightCm / 100;
    return weightKg / (heightM * heightM);
  }
}
