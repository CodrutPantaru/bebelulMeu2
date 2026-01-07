# Bebelul Meu 👶

Aplicație PWA pentru monitorizarea dezvoltării bebelușilor, cu funcționalități de tracking pentru vaccinuri, măsurători, hrănire, tratamente și multe altele.

## 🔒 Securitate

Această aplicație implementează măsuri avansate de securitate pentru protejarea datelor medicale sensibile:

- ✅ Criptare AES-GCM pentru localStorage
- ✅ Environment variables pentru chei API
- ✅ Content Security Policy strict
- ✅ Rate limiting pe Edge Functions
- ✅ CSRF protection
- ✅ HTTPS obligatoriu
- ✅ Row Level Security în Supabase

**📚 Pentru detalii complete:** [SECURITY.md](SECURITY.md)

## 🚀 Quick Start

### Prerequisite

- Node.js 18+ și npm
- Angular CLI 21+
- Supabase CLI (pentru Edge Functions)
- Git

### Instalare

```bash
# Clone repository
git clone https://github.com/your-username/bebelul-meu.git
cd bebelulMeu2

# Instalează dependențe
npm install

# Configurare environment (IMPORTANT!)
cp .env.example .env.local
# Editează .env.local cu valorile tale

# Build și rulare
npm start
```

### Setup Rapid cu Script

```powershell
# Windows PowerShell
.\setup-security.ps1
```

Acest script va:
1. ✅ Verifica prerequisite
2. ✅ Instala dependențe
3. ✅ Crea .env.local
4. ✅ Configura Supabase secrets
5. ✅ Deploy Edge Functions

## Development server

To start a local development server, run:

```bash
ng serve
```

Once the server is running, open your browser and navigate to `http://localhost:4200/`. The application will automatically reload whenever you modify any of the source files.

## Code scaffolding

Angular CLI includes powerful code scaffolding tools. To generate a new component, run:

```bash
ng generate component component-name
```

For a complete list of available schematics (such as `components`, `directives`, or `pipes`), run:

```bash
ng generate --help
```

## Building

To build the project run:

```bash
ng build
```

This will compile your project and store the build artifacts in the `dist/` directory. By default, the production build optimizes your application for performance and speed.

## Running unit tests

To execute unit tests with the [Vitest](https://vitest.dev/) test runner, use the following command:

```bash
ng test
```

## Running end-to-end tests

For end-to-end (e2e) testing, run:

```bash
ng e2e
```

Angular CLI does not come with an end-to-end testing framework by default. You can choose one that suits your needs.

## Additional Resources

For more information on using the Angular CLI, including detailed command references, visit the [Angular CLI Overview and Command Reference](https://angular.dev/tools/cli) page.
