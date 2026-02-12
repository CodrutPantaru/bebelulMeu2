# AdSense Reapply Checklist (miobebe.com)

Last updated: 2026-02-12

## 1. Content Quality
- [ ] Keep at least 20 substantial articles live (done in codebase; verify after deploy).
- [ ] Check every article has clear title, excerpt, category, read time, author, and publish/review date.
- [ ] Remove or rewrite thin pages (very short pages with little unique value).
- [ ] Ensure article intros answer a clear parent question in first paragraph.

## 2. Trust Pages
- [ ] `/about` is live and indexable.
- [ ] `/contact` is live and includes working email.
- [ ] `/privacy` is live and complete.
- [ ] `/terms` is live and complete.
- [ ] `/medical-disclaimer` is live and clearly states non-medical-advice scope.

## 3. Navigation and Visibility
- [ ] Footer links to legal/trust pages are visible on public landing.
- [ ] Resources page lists all new articles and opens correctly.
- [ ] No dead internal links.

## 4. Crawl and Index
- [ ] Deploy latest `sitemap.xml` (generated from `sitemap-ads.xml` in ads build flow).
- [ ] Submit updated sitemap in Google Search Console.
- [ ] Request indexing for key pages:
  - [ ] `/`
  - [ ] `/resources`
  - [ ] `/about`
  - [ ] `/contact`
  - [ ] `/medical-disclaimer`
  - [ ] 5-10 top resource URLs

## 5. Technical Hygiene
- [ ] Mobile layout has no major overlap/cutoff issues.
- [ ] No blocking popups before content is visible.
- [ ] No major JS errors in browser console on landing/resources/article pages.
- [ ] Ensure ads.txt is valid and accessible at `/ads.txt`.

## 6. Re-apply Timing
- [ ] Wait 7-14 days after deploy and indexing requests.
- [ ] Reapply in AdSense only after Search Console shows fresh crawl activity.
- [ ] Avoid frequent re-submissions without meaningful content changes.

## 7. Quick Verification Commands
- Build ads version:
```powershell
npm run build:ads
```
- Local check for article files:
```powershell
Get-ChildItem src\assets\data\article-*.json
Get-ChildItem src\app\data\articles\article-*.data.ts
```

