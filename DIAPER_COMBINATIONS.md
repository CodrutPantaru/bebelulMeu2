# Lista Completă - Combinații Scutece

## Pampers & Pampers Premium Care

### Mărime 0 (Micro)
- **Greutate:** <2.5 kg
- **Pampers:** scutece pampers 0
- **Pampers Premium Care:** scutece pampers premium care 0

### Mărime 1
- **Greutate:** 2-5 kg
- **Pampers:** scutece pampers 1
- **Pampers Premium Care:** scutece pampers premium care 1

### Mărime 2
- **Greutate:** 4-8 kg
- **Pampers:** scutece pampers 2
- **Pampers Premium Care:** scutece pampers premium care 2

### Mărime 3
- **Greutate:** 6-10 kg
- **Pampers:** scutece pampers 3
- **Pampers Premium Care:** scutece pampers premium care 3

### Mărime 4
- **Greutate:** 9-14 kg
- **Pampers:** scutece pampers 4
- **Pampers Premium Care:** scutece pampers premium care 4

### Mărime 5
- **Greutate:** 11-16 kg
- **Pampers:** scutece pampers 5
- **Pampers Premium Care:** scutece pampers premium care 5

### Mărime 6
- **Greutate:** 13-18 kg
- **Pampers:** scutece pampers 6
- **Pampers Premium Care:** scutece pampers premium care 6

### Mărime 7
- **Greutate:** 15+ kg
- **Pampers:** scutece pampers 7
- **Pampers Premium Care:** scutece pampers premium care 7

---

## Huggies

### Mărime 1
- **Greutate:** 2-5 kg
- **Query:** scutece huggies 1

### Mărime 2
- **Greutate:** 4-8 kg
- **Query:** scutece huggies 2

### Mărime 3
- **Greutate:** 6-10 kg
- **Query:** scutece huggies 3

### Mărime 4
- **Greutate:** 7-14 kg
- **Query:** scutece huggies 4

### Mărime 5
- **Greutate:** 11-16 kg
- **Query:** scutece huggies 5

### Mărime 6
- **Greutate:** 15-25 kg
- **Query:** scutece huggies 6

### Mărime 6+
- **Greutate:** 25+ kg
- **Query:** scutece huggies 6+

---

## Libero

### Mărime 1
- **Greutate:** 2-5 kg
- **Query:** scutece libero 1

### Mărime 2
- **Greutate:** 3-6 kg
- **Query:** scutece libero 2

### Mărime 3
- **Greutate:** 4-9 kg
- **Query:** scutece libero 3

### Mărime 4
- **Greutate:** 7-18 kg
- **Query:** scutece libero 4

### Mărime 5
- **Greutate:** 11-25 kg
- **Query:** scutece libero 5

### Mărime 6
- **Greutate:** 15-30 kg
- **Query:** scutece libero 6

---

## Format pentru Link-uri Afiliate

### Pentru bebelulmeu.ro (română)
```
scutece {brand} {mărime}
```

### Pentru miobebe.com (italiană)
```
diapers {brand} {mărime}
```

---

## Toate Combinațiile (Format Query)

### Pampers
```
scutece pampers 0
scutece pampers 1
scutece pampers 2
scutece pampers 3
scutece pampers 4
scutece pampers 5
scutece pampers 6
scutece pampers 7
```

### Pampers Premium Care
```
scutece pampers premium care 0
scutece pampers premium care 1
scutece pampers premium care 2
scutece pampers premium care 3
scutece pampers premium care 4
scutece pampers premium care 5
scutece pampers premium care 6
scutece pampers premium care 7
```

### Huggies
```
scutece huggies 1
scutece huggies 2
scutece huggies 3
scutece huggies 4
scutece huggies 5
scutece huggies 6
scutece huggies 6+
```

### Libero
```
scutece libero 1
scutece libero 2
scutece libero 3
scutece libero 4
scutece libero 5
scutece libero 6
```

---

## Total Combinații: 28

- **Pampers:** 8 mărimi (0-7)
- **Pampers Premium Care:** 8 mărimi (0-7)
- **Huggies:** 7 mărimi (1, 2, 3, 4, 5, 6, 6+)
- **Libero:** 6 mărimi (1-6)

---

## Exemple de Link-uri Complete

### eMAG (România)
```
https://click.digi24.ro/redirect.php?bid=10&keyword=scutece%20pampers%203
https://click.digi24.ro/redirect.php?bid=10&keyword=scutece%20huggies%205
https://click.digi24.ro/redirect.php?bid=10&keyword=scutece%20libero%202
```

### Amazon (Italia - pentru miobebe.com)
```
https://www.amazon.it/s?k=diapers+pampers+3&tag=miobebe-21
https://www.amazon.it/s?k=diapers+huggies+5&tag=miobebe-21
https://www.amazon.it/s?k=diapers+libero+2&tag=miobebe-21
```

---

## Note Implementare

1. **Brand Labels:**
   - `pampers` → "Pampers"
   - `pampers-premium` → "Pampers Premium Care"
   - `huggies` → "Huggies"
   - `libero` → "Libero"
   - `other` → Custom brand name

2. **Numeric Size Detection:**
   - Se calculează automat în funcție de greutatea copilului
   - Funcția `getNumericSizeByBrand(weightKg, brand)`

3. **Query Building:**
   - Pattern: `{baseTerm} {brandLabel} {numericSize}`
   - baseTerm = "scutece" (RO) sau "diapers" (IT)

4. **Affiliate Link Building:**
   - România (bebelulmeu.ro): eMAG via Digi24
   - Italia (miobebe.com): Amazon.it
