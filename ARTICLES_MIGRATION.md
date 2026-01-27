# Migrare Articole: De la JSON dinamic la componente hardcodate

## Ce s-a schimbat?

### Înainte
- Articolele erau stocate în fișiere JSON (`src/assets/data/article-*.json`)
- `ArticleService` făcea fetch HTTP pentru a încărca articolele
- Încărcarea era asincronă cu `loadPromise` și `getArticleBySlugWhenReady()`

### Acum
- Articolele sunt stocate ca date TypeScript hardcodate (`src/app/data/articles/`)
- `ArticleService` încarcă direct din `ALL_ARTICLES` importat
- Încărcarea este sincronă și instantanee
- Nu mai există dependență de HttpClient pentru articole

## Beneficii

1. **Performanță**: Nu mai există request-uri HTTP pentru articole
2. **Type Safety**: TypeScript validează structura datelor la compilare
3. **Bundle Size**: Datele sunt incluse în bundle-ul principal (tree-shakeable)
4. **Simplitate**: Cod mai simplu fără gestionare async
5. **Offline**: Articolele funcționează offline din start

## Structura fișierelor

```
src/app/data/articles/
├── article-1.data.ts       # Date pentru articolul 1
├── article-2.data.ts       # Date pentru articolul 2
├── ...                     # ... alte articole
├── article-101.data.ts     # Date pentru articolul 10
└── index.ts                # Export centralizat + helper functions
```

## Cum să adaugi un articol nou

### 1. Creează fișierul JSON (temporar pentru generare)
Creează `src/assets/data/article-N.json` cu structura:

```json
{
  "id": N,
  "title": "Titlu articol",
  "slug": "titlu-articol",
  "excerpt": "Rezumat scurt...",
  "content": [...],
  "category": "Categorie",
  "readTime": "5 min",
  "publishedDate": "2026-01-27",
  "author": "Nume Autor",
  "tags": ["tag1", "tag2"],
  "relatedArticles": [1, 2]
}
```

### 2. Regenerează datele TypeScript
Rulează scriptul de generare:

```bash
python generate_article_data.py
```

Acest script va:
- Citi toate fișierele JSON din `src/assets/data/`
- Genera fișiere `.data.ts` în `src/app/data/articles/`
- Actualiza `index.ts` cu noul articol

### 3. Build & Test
```bash
ng build --configuration development
ng serve
```

## API ArticleService (după migrare)

### Metode disponibile

```typescript
// Obține toate articolele
allArticles(): Article[]

// Caută articol după slug (sincron)
getArticleBySlug(slug: string): Article | undefined

// Obține articole după categorie
getArticlesByCategory(categoryId: string): Article[]

// Obține articole similare
getRelatedArticles(articleId: number): Article[]

// Caută în articole
searchArticles(query: string): Article[]

// Obține categorii
categories(): ArticleCategory[]
```

### Metode eliminate

```typescript
// ❌ Nu mai există (era async)
getArticleBySlugWhenReady(slug: string): Promise<Article | undefined>

// ❌ Nu mai există (era internă)
loadArticles(): Promise<void>
```

## Componente afectate

### ArticleService
- Eliminat: `HttpClient`, `loadPromise`, `isLoaded`
- Adăugat: `import { ALL_ARTICLES } from '../data/articles'`
- Simplificat: Constructor și inițializare

### ArticleDetailComponent
- Schimbat: `await getArticleBySlugWhenReady()` → `getArticleBySlug()`
- Eliminat: `async` din subscribe callback

### ResourcesComponent
- Nicio schimbare necesară (folosea deja API sincron)

## Migrare înapoi (dacă e necesar)

Pentru a reveni la fetch dinamic:

1. Restaurează versiunea anterioară a `ArticleService`
2. Șterge `src/app/data/articles/`
3. Restaurează `ArticleDetailComponent` cu `async`

## Script-uri disponibile

### `generate_article_data.py`
Generează fișiere TypeScript din JSON-uri

**Rulare:**
```bash
python generate_article_data.py
```

**Output:**
- `src/app/data/articles/article-*.data.ts`
- `src/app/data/articles/index.ts`

## Note tehnice

- JSON-urile originale pot fi păstrate pentru referință sau șterse
- Scriptul Python elimină automat valorile `null` pentru compatibilitate TypeScript
- Path-urile relative sunt ajustate automat (`../../models/article.model`)
- Ordinea articolelor în `ALL_ARTICLES` este sortată după ID

## Testare

### Verifică build-ul
```bash
ng build --configuration development
```

### Verifică în browser
```bash
ng serve
```

Navighează la:
- `/resources` - Lista de articole
- `/resources/crestere-dezvoltare-repere-bebelusi` - Articol specific

### Verifică console
Ar trebui să vezi:
```
✅ Loaded 10 articles from hardcoded data
```

## Troubleshooting

### Eroare: "Cannot find module '../data/articles'"
- Verifică că scriptul Python a rulat cu succes
- Verifică că există `src/app/data/articles/index.ts`

### Eroare: "Type 'null' is not assignable to type 'string'"
- Rulează din nou scriptul Python (elimină valorile null automat)
- Verifică că JSON-urile nu au câmpuri cu valori explicite null

### Articolele nu apar
- Verifică console pentru erori
- Verifică că `ALL_ARTICLES.length > 0`
- Verifică că slug-urile sunt corecte

## Data ultimei actualizări
27 ianuarie 2026
