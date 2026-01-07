#!/usr/bin/env pwsh
# Quick Setup Script - Securitate Bebelul Meu
# Ruleaza acest script pentru a configura rapid environment-ul

Write-Host "Configurare Securitate - Bebelul Meu" -ForegroundColor Cyan
Write-Host "========================================" -ForegroundColor Cyan
Write-Host ""

# Verifica daca Supabase CLI este instalat
Write-Host "Verificare prerequisite..." -ForegroundColor Yellow
if (-not (Get-Command supabase -ErrorAction SilentlyContinue)) {
    Write-Host "Supabase CLI nu este instalat!" -ForegroundColor Red
    Write-Host "   Instaleaza de la: https://supabase.com/docs/guides/cli" -ForegroundColor Yellow
    exit 1
}

if (-not (Get-Command node -ErrorAction SilentlyContinue)) {
    Write-Host "Node.js nu este instalat!" -ForegroundColor Red
    exit 1
}

Write-Host "Prerequisites OK" -ForegroundColor Green
Write-Host ""

# Verifica daca .env.local exista
if (-not (Test-Path ".env.local")) {
    Write-Host "Creare .env.local..." -ForegroundColor Yellow
    Copy-Item ".env.example" ".env.local"
    Write-Host ".env.local creat din template" -ForegroundColor Green
    Write-Host "Editeaza .env.local cu valorile tale reale!" -ForegroundColor Yellow
    code .env.local
    Write-Host ""
    Write-Host "Apasa Enter dupa ce ai completat .env.local..."
    Read-Host
}

# Instaleaza dependente
Write-Host "Instalare dependente..." -ForegroundColor Yellow
npm install
if ($LASTEXITCODE -ne 0) {
    Write-Host "Instalare dependente esuata!" -ForegroundColor Red
    exit 1
}
Write-Host "Dependente instalate" -ForegroundColor Green
Write-Host ""

# Verifica vulnerabilitati
Write-Host "Verificare vulnerabilitati npm..." -ForegroundColor Yellow
npm audit --audit-level=moderate
Write-Host ""

# Build test
Write-Host "Test build productie..." -ForegroundColor Yellow
npm run build
if ($LASTEXITCODE -ne 0) {
    Write-Host "Build esuat! Verifica erorile de mai sus." -ForegroundColor Red
    exit 1
}
Write-Host "Build OK" -ForegroundColor Green
Write-Host ""

# Configurare Supabase Secrets
Write-Host "Configurare Supabase Secrets" -ForegroundColor Cyan
Write-Host "================================" -ForegroundColor Cyan
Write-Host ""

$setupSecrets = Read-Host "Vrei sa configurezi Supabase secrets acum? (y/n)"

if ($setupSecrets -eq "y" -or $setupSecrets -eq "Y") {
    Write-Host ""
    Write-Host "Configurare CSRF Secret..." -ForegroundColor Yellow
    
    # Genereaza CSRF secret
    $csrfSecret = node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
    supabase secrets set "CSRF_SECRET=$csrfSecret"
    
    Write-Host "CSRF Secret configurat" -ForegroundColor Green
    Write-Host ""
    
    # Stripe
    Write-Host "Configurare Stripe..." -ForegroundColor Yellow
    $stripeKey = Read-Host "Introdu STRIPE_SECRET_KEY (sau apasa Enter pentru a sari)"
    if ($stripeKey) {
        supabase secrets set "STRIPE_SECRET_KEY=$stripeKey"
    }
    
    $stripeWebhook = Read-Host "Introdu STRIPE_WEBHOOK_SECRET (sau apasa Enter pentru a sari)"
    if ($stripeWebhook) {
        supabase secrets set "STRIPE_WEBHOOK_SECRET=$stripeWebhook"
    }
    
    Write-Host ""
    Write-Host "Configurare Stripe Price IDs..." -ForegroundColor Yellow
    $priceMonthly = Read-Host "Introdu STRIPE_PRICE_ID_MONTHLY (sau Enter pentru a sari)"
    if ($priceMonthly) {
        supabase secrets set "STRIPE_PRICE_ID_MONTHLY=$priceMonthly"
    }
    
    $priceQuarterly = Read-Host "Introdu STRIPE_PRICE_ID_QUARTERLY (sau Enter pentru a sari)"
    if ($priceQuarterly) {
        supabase secrets set "STRIPE_PRICE_ID_QUARTERLY=$priceQuarterly"
    }
    
    $priceBiannual = Read-Host "Introdu STRIPE_PRICE_ID_BIANNUAL (sau Enter pentru a sari)"
    if ($priceBiannual) {
        supabase secrets set "STRIPE_PRICE_ID_BIANNUAL=$priceBiannual"
    }
    
    $priceAnnual = Read-Host "Introdu STRIPE_PRICE_ID_ANNUAL (sau Enter pentru a sari)"
    if ($priceAnnual) {
        supabase secrets set "STRIPE_PRICE_ID_ANNUAL=$priceAnnual"
    }
    
    $priceLifetime = Read-Host "Introdu STRIPE_PRICE_ID_LIFETIME (sau Enter pentru a sari)"
    if ($priceLifetime) {
        supabase secrets set "STRIPE_PRICE_ID_LIFETIME=$priceLifetime"
    }
    
    Write-Host ""
    
    # Frontend Origins
    Write-Host "Configurare Frontend Origins..." -ForegroundColor Yellow
    $origins = Read-Host "Introdu domeniile tale (separate prin virgula, ex: https://bebelu.app,https://www.bebelu.app)"
    if ($origins) {
        supabase secrets set "FRONTEND_ORIGINS=$origins"
    }
    
    Write-Host ""
    Write-Host "Secrets configurate" -ForegroundColor Green
}

Write-Host ""
Write-Host "Lista Secrets configurate:" -ForegroundColor Cyan
supabase secrets list

Write-Host ""
Write-Host "Deploy Edge Functions" -ForegroundColor Cyan
Write-Host "========================" -ForegroundColor Cyan
Write-Host ""

$deployFunctions = Read-Host "Vrei sa faci deploy la Edge Functions acum? (y/n)"

if ($deployFunctions -eq "y" -or $deployFunctions -eq "Y") {
    Write-Host ""
    Write-Host "Deploy create-checkout..." -ForegroundColor Yellow
    supabase functions deploy create-checkout --no-verify-jwt
    
    Write-Host ""
    Write-Host "Deploy create-portal-session..." -ForegroundColor Yellow
    supabase functions deploy create-portal-session --no-verify-jwt
    
    Write-Host ""
    Write-Host "Deploy start-trial..." -ForegroundColor Yellow
    supabase functions deploy start-trial --no-verify-jwt
    
    Write-Host ""
    Write-Host "Edge Functions deployed" -ForegroundColor Green
}

Write-Host ""
Write-Host "Setup complet!" -ForegroundColor Green
Write-Host "==================" -ForegroundColor Green
Write-Host ""
Write-Host "Urmatorii pasi:" -ForegroundColor Cyan
Write-Host "1. Verifica POST_DEPLOYMENT_CHECKLIST.md pentru teste" -ForegroundColor White
Write-Host "2. Citeste SECURITY.md pentru documentatie completa" -ForegroundColor White
Write-Host "3. Testeaza aplicatia local cu: npm start" -ForegroundColor White
Write-Host "4. Deploy in productie cand esti gata" -ForegroundColor White
Write-Host ""
Write-Host "Succes!" -ForegroundColor Green
