# WHO Growth Standards Integration

## Overview
The app now uses real WHO (World Health Organization) growth standards data for calculating percentiles and assessing child growth measurements.

## Data Source
- **Source**: [WHO Anthro GitHub Repository](https://github.com/WorldHealthOrganization/anthro/tree/master/data-raw/growthstandards)
- **Format**: Tab-delimited text files (.txt)
- **Location**: `src/assets/WHOData/`
- **Method**: LMS (Lambda-Mu-Sigma) method for percentile calculation

## Available Data Files

### Primary Growth Indicators
1. **weianthro.txt** - Weight-for-age (0-5 years)
   - Used for tracking weight percentiles by age
   - Range: 0-1856 days (0-5 years)

2. **lenanthro.txt** - Length/height-for-age (0-5 years)
   - Used for tracking height percentiles by age
   - Range: 0-1856 days (0-5 years)

3. **bmianthro.txt** - BMI-for-age (0-5 years)
   - Body Mass Index percentiles by age
   - Calculated as: weight(kg) / height(m)²

4. **hcanthro.txt** - Head circumference-for-age (0-5 years)
   - Critical for monitoring brain development
   - Range: 0-1856 days (0-5 years)

### Weight-for-Length/Height
5. **wflanthro.txt** - Weight-for-length (0-2 years)
   - For children 45-110 cm in length
   - Used when child is measured lying down

6. **wfhanthro.txt** - Weight-for-height (2-5 years)
   - For children 65-120 cm in height
   - Used when child is measured standing

### Additional Measurements
7. **acanthro.txt** - Arm circumference-for-age
   - Upper arm circumference indicator
   - Used for nutritional assessment

8. **tsanthro.txt** - Triceps skinfold-for-age
   - Body fat indicator
   - Requires specialized equipment

9. **ssanthro.txt** - Subscapular skinfold-for-age
   - Body fat indicator
   - Requires specialized equipment

## LMS Method

The WHO data uses the LMS method where each age/length point has three parameters:

- **L (Lambda)**: Skewness/power transformation
- **M (Mu)**: Median value
- **S (Sigma)**: Coefficient of variation

### Z-Score Calculation Formula
```
Z = ((value/M)^L - 1) / (L * S)
```

For L = 0 (rare cases):
```
Z = ln(value/M) / S
```

### Percentile Conversion
Z-score is converted to percentile using the cumulative distribution function (CDF) of the standard normal distribution.

## Implementation

### Service: `WHODataService`

Located at: `src/app/services/who-data.service.ts`

#### Key Methods

1. **calculatePercentile()**
   ```typescript
   calculatePercentile(
     type: WHODataType,
     value: number,
     sex: 1 | 2,  // 1=male, 2=female
     ageInDays: number
   ): Observable<PercentileResult | null>
   ```
   
   Returns:
   - `percentile`: 0-100 (e.g., 45.2 = 45.2th percentile)
   - `zScore`: Standard deviations from median (e.g., -1.5)
   - `interpretation`: Health assessment category
   - `value`: Original measurement value

2. **getValueForPercentile()**
   ```typescript
   getValueForPercentile(
     type: WHODataType,
     sex: 1 | 2,
     ageInDays: number,
     percentile: number  // 0-100
   ): Observable<number | null>
   ```
   
   Returns expected value for a given percentile (useful for predictions).

3. **getMedianValue()**
   ```typescript
   getMedianValue(
     type: WHODataType,
     sex: 1 | 2,
     ageInDays: number
   ): Observable<number | null>
   ```
   
   Returns the 50th percentile (median) value.

4. **calculateBMI()**
   ```typescript
   calculateBMI(weightKg: number, heightCm: number): number
   ```
   
   Helper method for BMI calculation.

### Data Types

```typescript
type WHODataType = 
  | 'weight-for-age'
  | 'length-for-age'
  | 'bmi-for-age'
  | 'head-circumference'
  | 'weight-for-length'
  | 'weight-for-height'
  | 'arm-circumference'
  | 'triceps-skinfold'
  | 'subscapular-skinfold';
```

### Interpretation Categories

The service categorizes measurements into 5 categories based on WHO guidelines:

1. **severely-low**: Below P3 (Z-score < -3)
   - Requires medical attention
   - Severe growth deficiency

2. **low**: P3-P10 (Z-score -3 to -2)
   - Below normal range
   - Monitor closely

3. **normal**: P10-P90 (Z-score -2 to +2)
   - Healthy growth range
   - Most children fall here

4. **high**: P90-P97 (Z-score +2 to +3)
   - Above normal range
   - Monitor for overweight

5. **severely-high**: Above P97 (Z-score > +3)
   - Requires medical attention
   - Potential health concerns

## Integration in Measurements Component

### Adding a Measurement

When a user adds a new measurement:

1. **Calculate age in days** from birth date to measurement date
2. **Determine sex** from child profile (1=male, 2=female)
3. **Map measurement type** to WHO data type:
   - `height` → `length-for-age`
   - `weight` → `weight-for-age`
   - `headCircumference` → `head-circumference`
4. **Call WHO service** to calculate percentile
5. **Save measurement** with percentile, z-score, and interpretation
6. **Show toast** with percentile result and interpretation

### Displaying Results

Each measurement in the history shows:
- Original value (e.g., "6500 g")
- Date and age in months
- **Percentile badge** with color coding:
  - 🔴 Red: severely-low or severely-high
  - 🟠 Orange: low or high
  - 🟢 Green: normal

Example badge: `📊 P45` (45th percentile, normal)

## Translations

Percentile interpretations are translated in 3 languages:

### Romanian (ro.json)
```json
"percentileInfo": "Percentila {{percentile}}% - {{interpretation}}",
"interpretation": {
  "severely-low": "Sub normal (sub P3)",
  "low": "Limită inferioară (P3-P10)",
  "normal": "Normal",
  "high": "Limită superioară (P90-P97)",
  "severely-high": "Peste normal (peste P97)"
}
```

### English (en.json)
```json
"percentileInfo": "{{percentile}}th percentile - {{interpretation}}",
"interpretation": {
  "severely-low": "Below normal (under P3)",
  "low": "Lower limit (P3-P10)",
  "normal": "Normal",
  "high": "Upper limit (P90-P97)",
  "severely-high": "Above normal (over P97)"
}
```

### Italian (it.json)
```json
"percentileInfo": "Percentile {{percentile}}% - {{interpretation}}",
"interpretation": {
  "severely-low": "Sotto la norma (sotto P3)",
  "low": "Limite inferiore (P3-P10)",
  "normal": "Normale",
  "high": "Limite superiore (P90-P97)",
  "severely-high": "Sopra la norma (oltre P97)"
}
```

## Data Accuracy

- **Age precision**: Days (not months) for accurate percentile calculation
- **Sex-specific**: Separate curves for boys and girls
- **WHO standards**: Based on international growth standards
- **LMS method**: Statistical method for smooth percentile curves
- **Continuous percentiles**: Not limited to P3, P50, P97 - any percentile from 0-100

## Performance Optimization

1. **Caching**: Loaded WHO data files are cached in memory using RxJS `shareReplay(1)`
2. **Lazy loading**: Files are only loaded when needed
3. **Small file size**: Text files are compressed and efficient
4. **Fast lookup**: Binary search could be added for very large datasets

## Future Enhancements

### Potential Additions

1. **Growth velocity charts**
   - Track rate of growth over time
   - Identify growth spurts or delays

2. **Predictive analytics**
   - Project future growth based on current trajectory
   - Alert parents to potential issues

3. **Multi-point analysis**
   - Trend analysis over multiple measurements
   - Crossing percentile lines detection

4. **Export features**
   - Generate PDF growth reports
   - Share with healthcare providers

5. **Advanced visualizations**
   - Interactive percentile curves
   - Overlay child's data on WHO charts
   - Growth charts (already partially implemented)

## Medical Disclaimer

⚠️ **Important**: This tool is for informational purposes only. Percentile results should not replace professional medical advice. Always consult with a pediatrician for:
- Growth concerns
- Measurements outside normal range
- Rapid percentile changes
- Any health-related questions

## References

1. [WHO Child Growth Standards](https://www.who.int/tools/child-growth-standards)
2. [WHO Anthro Software](https://www.who.int/tools/child-growth-standards/software)
3. [LMS Method Documentation](https://www.cdc.gov/growthcharts/percentile_data_files.htm)
4. [Growth Chart Training](https://www.cdc.gov/growthcharts/training/index.htm)

## License

WHO data is used in accordance with WHO's data sharing policies. The original data source is:

**World Health Organization (WHO)**
- Repository: https://github.com/WorldHealthOrganization/anthro
- License: See WHO repository for licensing details

---

Last updated: January 15, 2026
