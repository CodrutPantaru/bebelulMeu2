#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
Comprehensive i18n translation generator for BebelulMeu app
Generates complete translation files for Romanian, English, and Italian
"""
import json
import os

# Complete translation structure
translations = {
    "common": {
        "email": {"ro": "Email", "en": "Email", "it": "Email"},
        "password": {"ro": "Parolă", "en": "Password", "it": "Password"},
        "confirm_password": {"ro": "Confirmă parola", "en": "Confirm password", "it": "Conferma password"},
        "login": {"ro": "Autentificare", "en": "Login", "it": "Accedi"},
        "register": {"ro": "Creează cont", "en": "Create account", "it": "Crea account"},
        "logout": {"ro": "Deconectare", "en": "Logout", "it": "Esci"},
        "back": {"ro": "Înapoi", "en": "Back", "it": "Indietro"},
        "save": {"ro": "Salvează", "en": "Save", "it": "Salva"},
        "cancel": {"ro": "Anulează", "en": "Cancel", "it": "Annulla"},
        "close": {"ro": "Închide", "en": "Close", "it": "Chiudi"},
        "delete": {"ro": "Șterge", "en": "Delete", "it": "Elimina"},
        "edit": {"ro": "Editează", "en": "Edit", "it": "Modifica"},
        "add": {"ro": "Adaugă", "en": "Add", "it": "Aggiungi"},
        "update": {"ro": "Actualizează", "en": "Update", "it": "Aggiorna"},
        "loading": {"ro": "Se încarcă...", "en": "Loading...", "it": "Caricamento..."},
        "error": {"ro": "Eroare", "en": "Error", "it": "Errore"},
        "success": {"ro": "Succes", "en": "Success", "it": "Successo"},
        "language": {"ro": "Limba", "en": "Language", "it": "Lingua"},
        "selectedPlan": {"ro": "Plan selectat", "en": "Selected plan", "it": "Piano selezionato"},
        "termsAndConditions": {"ro": "Termenii și Condițiile", "en": "Terms and Conditions", "it": "Termini e Condizioni"},
        "privacyPolicy": {"ro": "Politica de Confidențialitate", "en": "Privacy Policy", "it": "Informativa sulla Privacy"},
        "loggingOut": {"ro": "Se deconectează...", "en": "Logging out...", "it": "Disconnessione in corso..."},
        "visitor": {"ro": "Vizitator", "en": "Visitor", "it": "Visitatore"},
        "yes": {"ro": "Da", "en": "Yes", "it": "Sì"},
        "no": {"ro": "Nu", "en": "No", "it": "No"},
        "confirm": {"ro": "Confirmă", "en": "Confirm", "it": "Conferma"},
        "select": {"ro": "Selectează", "en": "Select", "it": "Seleziona"},
        "choose": {"ro": "Alege", "en": "Choose", "it": "Scegli"},
        "show": {"ro": "Afișează", "en": "Show", "it": "Mostra"},
        "hide": {"ro": "Ascunde", "en": "Hide", "it": "Nascondi"},
        "details": {"ro": "Detalii", "en": "Details", "it": "Dettagli"},
        "info": {"ro": "Informații", "en": "Information", "it": "Informazioni"},
        "next": {"ro": "Următorul", "en": "Next", "it": "Successivo"},
        "previous": {"ro": "Anterior", "en": "Previous", "it": "Precedente"},
        "noData": {"ro": "Nu există date", "en": "No data", "it": "Nessun dato"},
        "noRecords": {"ro": "Nu există înregistrări", "en": "No records", "it": "Nessun record"},
        "noChildren": {"ro": "Nu ai adăugat încă copii", "en": "No children added yet", "it": "Nessun bambino aggiunto"},
        "selectChild": {"ro": "Selectează un copil", "en": "Select a child", "it": "Seleziona un bambino"},
        "without": {"ro": "Fără", "en": "Without", "it": "Senza"},
        "seeAll": {"ro": "Vezi toate", "en": "See all", "it": "Vedi tutto"},
        "modify": {"ro": "Modifică", "en": "Modify", "it": "Modifica"}
    },
    "auth": {
        "login": {"ro": "Autentificare", "en": "Login", "it": "Accedi"},
        "register": {"ro": "Creează cont", "en": "Create account", "it": "Crea account"},
        "secureAccess": {"ro": "Accesează datele tale în siguranță", "en": "Access your data securely", "it": "Accedi ai tuoi dati in modo sicuro"},
        "email": {"ro": "Email", "en": "Email", "it": "Email"},
        "password": {"ro": "Parolă", "en": "Password", "it": "Password"},
        "forgotPassword": {"ro": "Ai uitat parola?", "en": "Forgot password?", "it": "Password dimenticata?"},
        "acceptTerms": {"ro": "Accept", "en": "I accept", "it": "Accetto"},
        "and": {"ro": "și", "en": "and", "it": "e"},
        "noAccount": {"ro": "Nu ai cont? Creează unul.", "en": "Don't have an account? Create one.", "it": "Non hai un account? Creane uno."},
        "hasAccount": {"ro": "Ai deja cont? Autentifică-te.", "en": "Already have an account? Sign in.", "it": "Hai già un account? Accedi."},
        "continueAsGuest": {"ro": "Continuă ca oaspete", "en": "Continue as guest", "it": "Continua come ospite"},
        "guestNote": {"ro": "Poți folosi funcționalități de bază fără cont", "en": "You can use basic features without an account", "it": "Puoi usare le funzioni di base senza un account"},
        "email_placeholder": {"ro": "exemplu@email.com", "en": "example@email.com", "it": "esempio@email.com"},
        "password_placeholder": {"ro": "Minim 12 caractere: MAJUSCULE, minuscule, cifre", "en": "Minimum 12 characters: uppercase, lowercase, digits", "it": "Minimo 12 caratteri: maiuscole, minuscole, cifre"},
        "invalid_credentials": {"ro": "Email sau parolă incorecte, sau contul nu a fost confirmat. Verifică emailul pentru link-ul de confirmare.", "en": "Incorrect email or password, or account not confirmed. Check your email for confirmation link.", "it": "Email o password non corretti, o account non confermato. Controlla la tua email per il link di conferma."},
        "network_error": {"ro": "Nu te-am putut conecta. Verifică conexiunea la internet.", "en": "Could not connect. Please check your internet connection.", "it": "Impossibile connettersi. Controlla la tua connessione Internet."},
        "auth_error": {"ro": "A apărut o eroare la autentificare.", "en": "An error occurred during authentication.", "it": "Si è verificato un errore durante l'autenticazione."},
        "create_account_success": {"ro": "Cont creat. Verifică emailul pentru confirmare, apoi autentifică-te.", "en": "Account created. Check your email for confirmation, then sign in.", "it": "Account creato. Controlla la tua email per la conferma, quindi accedi."},
        "forgot_password_title": {"ro": "Recuperează Parola", "en": "Recover Password", "it": "Recupera Password"},
        "forgot_password_description": {"ro": "Vei primi un email cu instrucțiuni pentru resetare", "en": "You will receive an email with reset instructions", "it": "Riceverai un'email con le istruzioni per il ripristino"},
        "forgot_password_sent": {"ro": "Email de resetare trimis! Verifică-ți inboxul.", "en": "Reset email sent! Check your inbox.", "it": "Email di ripristino inviata! Controlla la tua casella di posta."},
        "forgot_password_error": {"ro": "A apărut o eroare la trimiterea emailului.", "en": "An error occurred while sending the email.", "it": "Si è verificato un errore durante l'invio dell'email."},
        "reset_password_title": {"ro": "Resetează Parola", "en": "Reset Password", "it": "Ripristina Password"},
        "reset_password_description": {"ro": "Introducă noua parolă pentru contul tău", "en": "Enter your new password", "it": "Inserisci la tua nuova password"},
        "new_password": {"ro": "Noua parolă", "en": "New password", "it": "Nuova password"},
        "password_requirements": {"ro": "Minim 12 caractere", "en": "Minimum 12 characters", "it": "Minimo 12 caratteri"},
        "password_uppercase": {"ro": "Litere mari (A-Z)", "en": "Uppercase letters (A-Z)", "it": "Lettere maiuscole (A-Z)"},
        "password_lowercase": {"ro": "Litere mici (a-z)", "en": "Lowercase letters (a-z)", "it": "Lettere minuscole (a-z)"},
        "password_digit": {"ro": "Cifre (0-9)", "en": "Digits (0-9)", "it": "Cifre (0-9)"},
        "password_mismatch": {"ro": "⚠️ Parolele nu se potrivesc", "en": "⚠️ Passwords do not match", "it": "⚠️ Le password non corrispondono"},
        "password_too_short": {"ro": "Parola trebuie să aibă cel puțin 12 caractere.", "en": "Password must be at least 12 characters.", "it": "La password deve contenere almeno 12 caratteri."},
        "password_missing_uppercase": {"ro": "Parola trebuie să conțină litere mari (A-Z).", "en": "Password must contain uppercase letters (A-Z).", "it": "La password deve contenere lettere maiuscole (A-Z)."},
        "password_missing_lowercase": {"ro": "Parola trebuie să conțină litere mici (a-z).", "en": "Password must contain lowercase letters (a-z).", "it": "La password deve contenere lettere minuscole (a-z)."},
        "password_missing_digit": {"ro": "Parola trebuie să conțină cifre (0-9).", "en": "Password must contain digits (0-9).", "it": "La password deve contenere cifre (0-9)."},
        "reset_password_success": {"ro": "Parolă resetată cu succes!", "en": "Password reset successfully!", "it": "Password ripristinata con successo!"},
        "backToLogin": {"ro": "Înapoi la autentificare", "en": "Back to login", "it": "Torna all'accesso"}
    },
    "menu": {
        "upgradeToPro": {"ro": "Upgrade la Pro", "en": "Upgrade to Pro", "it": "Passa a Pro"},
        "manageSubscription": {"ro": "Gestionează abonament", "en": "Manage subscription", "it": "Gestisci abbonamento"},
        "monthlyReports": {"ro": "Rapoarte Lunare", "en": "Monthly Reports", "it": "Report Mensili"},
        "exportPdf": {"ro": "Export PDF", "en": "Export PDF", "it": "Esporta PDF"},
        "account": {"ro": "Contul meu", "en": "My Account", "it": "Il mio account"},
        "settings": {"ro": "Setări", "en": "Settings", "it": "Impostazioni"},
        "usefulNumbers": {"ro": "Numere utile", "en": "Useful Numbers", "it": "Numeri utili"},
        "backupGoogleDrive": {"ro": "Backup Google Drive", "en": "Google Drive Backup", "it": "Backup Google Drive"},
        "generateTestData": {"ro": "Generează date de test", "en": "Generate Test Data", "it": "Genera dati di test"},
        "clearTestData": {"ro": "Șterge datele de test", "en": "Clear Test Data", "it": "Cancella dati di test"}
    },
    "badge": {
        "pro": {"ro": "⭐ PRO", "en": "⭐ PRO", "it": "⭐ PRO"},
        "trial": {"ro": "🎁 TRIAL", "en": "🎁 TRIAL", "it": "🎁 TRIAL"},
        "free": {"ro": "🌟 FREE", "en": "🌟 FREE", "it": "🌟 FREE"}
    },
    "treatments": {
        "title": {"ro": "Tratamente", "en": "Treatments", "it": "Trattamenti"},
        "noTreatments": {"ro": "Niciun tratament înregistrat", "en": "No treatments recorded", "it": "Nessun trattamento registrato"},
        "addFirst": {"ro": "Adaugă primul tratament pentru", "en": "Add first treatment for", "it": "Aggiungi primo trattamento per"},
        "newTreatment": {"ro": "Tratament nou", "en": "New treatment", "it": "Nuovo trattamento"},
        "editTreatment": {"ro": "Editează tratament", "en": "Edit treatment", "it": "Modifica trattamento"},
        "deleteTreatment": {"ro": "Șterge tratament?", "en": "Delete treatment?", "it": "Eliminare trattamento?"},
        "deleteMessage": {"ro": "Această acțiune va șterge tratamentul și toate dozele înregistrate.", "en": "This action will delete the treatment and all recorded doses.", "it": "Questa azione eliminerà il trattamento e tutte le dosi registrate."},
        "addTreatment": {"ro": "Adaugă tratament", "en": "Add treatment", "it": "Aggiungi trattamento"},
        "newMedicineDetails": {"ro": "Detalii medicament nou", "en": "New medicine details", "it": "Dettagli nuovo medicinale"},
        "withoutStockConsumption": {"ro": "Fără consum stoc", "en": "Without stock consumption", "it": "Senza consumo scorte"},
        "stockNote": {"ro": "Dacă debifezi, doza se înregistrează fără să scadă stocul.", "en": "If unchecked, dose is recorded without reducing stock.", "it": "Se deselezionato, la dose viene registrata senza ridurre le scorte."}
    },
    "development": {
        "title": {"ro": "Dezvoltare", "en": "Development", "it": "Sviluppo"},
        "selectAgeRange": {"ro": "Selectează Interval de Vârstă", "en": "Select Age Range", "it": "Seleziona Fascia d'Età"},
        "noNotesAdded": {"ro": "Fără note adăugate...", "en": "No notes added...", "it": "Nessuna nota aggiunta..."},
        "addPersonalNotes": {"ro": "Adaugă observații personale...", "en": "Add personal observations...", "it": "Aggiungi osservazioni personali..."}
    },
    "diapers": {
        "title": {"ro": "Scutece", "en": "Diapers", "it": "Pannolini"},
        "noDiapers": {"ro": "Nu ai adăugat scutece încă", "en": "No diapers added yet", "it": "Nessun pannolino aggiunto"},
        "noBatches": {"ro": "Nu există loturi de scutece disponibile.", "en": "No diaper batches available.", "it": "Nessun lotto di pannolini disponibile."},
        "noChildrenAvailable": {"ro": "Nu există copii disponibili. Adaugă un copil mai întâi.", "en": "No children available. Add a child first.", "it": "Nessun bambino disponibile. Aggiungi prima un bambino."},
        "runningOut": {"ro": "Ai rămas fără scutece!", "en": "You're running out of diapers!", "it": "Stai finendo i pannolini!"},
        "noActiveChild": {"ro": "Nu există un copil activ selectat.", "en": "No active child selected.", "it": "Nessun bambino attivo selezionato."}
    },
    "formula": {
        "title": {"ro": "Lapte praf", "en": "Formula", "it": "Latte in polvere"},
        "noFormula": {"ro": "Nu ai adăugat lapte praf încă", "en": "No formula added yet", "it": "Nessun latte in polvere aggiunto"},
        "noBatches": {"ro": "Niciun lot de lapte disponibil.", "en": "No formula batches available.", "it": "Nessun lotto di latte disponibile."},
        "orderInTime": {"ro": "Comandă din timp ca să nu rămâi fără stoc", "en": "Order in time so you don't run out of stock", "it": "Ordina in tempo per non rimanere senza scorte"}
    },
    "diversificare": {
        "title": {"ro": "Diversificare", "en": "Diversification", "it": "Diversificazione"},
        "noFoods": {"ro": "Nu ai adăugat alimente încă", "en": "No foods added yet", "it": "Nessun alimento aggiunto"}
    },
    "medicine": {
        "title": {"ro": "Medicamente", "en": "Medicines", "it": "Medicinali"},
        "noMedicine": {"ro": "Nu ai adăugat medicamente încă", "en": "No medicines added yet", "it": "Nessun medicinale aggiunto"}
    },
    "sleeping": {
        "title": {"ro": "Somn", "en": "Sleep", "it": "Sonno"},
        "noRecordsToday": {"ro": "Fără înregistrări astazi", "en": "No records today", "it": "Nessun record oggi"}
    },
    "feeding": {
        "title": {"ro": "Alimentare", "en": "Feeding", "it": "Alimentazione"},
        "emptyMessage": {"ro": "Nu există înregistrări", "en": "No records", "it": "Nessun record"}
    },
    "timeline": {
        "title": {"ro": "Cronologie", "en": "Timeline", "it": "Cronologia"},
        "noVaccines": {"ro": "Niciun vaccin în această listă", "en": "No vaccines in this list", "it": "Nessun vaccino in questa lista"}
    },
    "teething": {
        "title": {"ro": "Dentiție", "en": "Teething", "it": "Dentizione"},
        "subtitle": {"ro": "Monitorizează toți cei 20 de dinți de lapte. Bifează cercul pentru a marca erupția, apasă pe card pentru detalii.", "en": "Track all 20 baby teeth. Check the circle to mark eruption, tap card for details.", "it": "Monitora tutti i 20 denti da latte. Spunta il cerchio per segnare l'eruzione, tocca la card per i dettagli."},
        "showSection": {"ro": "Arată secțiunea", "en": "Show section", "it": "Mostra sezione"},
        "hideSection": {"ro": "Ascunde secțiunea", "en": "Hide section", "it": "Nascondi sezione"},
        "tapForDetails": {"ro": "Apasă pe rând pentru detalii și marchează erupția din modulul de detalii.", "en": "Tap row for details and mark eruption from details module.", "it": "Tocca la riga per i dettagli e segna l'eruzione dal modulo dettagli."}
    },
    "settings": {
        "title": {"ro": "Setări", "en": "Settings", "it": "Impostazioni"},
        "deleteAccountWarning": {"ro": "Această acțiune nu poate fi anulată. Toate informațiile despre copii, măsurători, alimentație și alte date vor fi șterse definitiv.", "en": "This action cannot be undone. All information about children, measurements, feeding and other data will be permanently deleted.", "it": "Questa azione non può essere annullata. Tutte le informazioni su bambini, misurazioni, alimentazione e altri dati saranno eliminati definitivamente."}
    },
    "backup": {
        "title": {"ro": "Backup Google Drive", "en": "Google Drive Backup", "it": "Backup Google Drive"},
        "saveInfo": {"ro": "Salvează toate informațiile despre bebelusul tău în Google Drive.", "en": "Save all your baby's information to Google Drive.", "it": "Salva tutte le informazioni del tuo bambino su Google Drive."},
        "mergeNote": {"ro": "Datele din Drive vor fi combinate cu cele de pe telefon, păstrând mereu informațiile cele mai recente.", "en": "Drive data will be merged with phone data, always keeping the most recent information.", "it": "I dati di Drive verranno uniti a quelli del telefono, mantenendo sempre le informazioni più recenti."},
        "noLocalChildren": {"ro": "Nu există copii local.", "en": "No local children.", "it": "Nessun bambino locale."},
        "autoMerge": {"ro": "Combinare automată:", "en": "Automatic merge:", "it": "Unione automatica:"},
        "autoMergeNote": {"ro": "Dacă bifeți un copil și de pe telefon și din Drive, datele vor fi combinate automat, păstrându-se mereu cele mai recente informații.", "en": "If you check a child from both phone and Drive, data will be automatically merged, always keeping the most recent information.", "it": "Se selezioni un bambino sia dal telefono che da Drive, i dati verranno uniti automaticamente, mantenendo sempre le informazioni più recenti."},
        "noDriveData": {"ro": "Nu există date salvate în Drive.", "en": "No data saved in Drive.", "it": "Nessun dato salvato su Drive."}
    },
    "install": {
        "title": {"ro": "Instalează aplicația", "en": "Install app", "it": "Installa app"},
        "offlineNote": {"ro": "Datele rămân disponibile fără internet.", "en": "Data remains available without internet.", "it": "I dati rimangono disponibili senza internet."}
    },
    "upgrade": {
        "title": {"ro": "Upgrade la Pro", "en": "Upgrade to Pro", "it": "Passa a Pro"},
        "trialDescription": {"ro": "Fără card. Acces complet la toate funcțiile Pro, inclusiv cronologie, măsurări și diversificare.", "en": "No card required. Full access to all Pro features, including timeline, measurements and diversification.", "it": "Nessuna carta richiesta. Accesso completo a tutte le funzionalità Pro, inclusi cronologia, misurazioni e diversificazione."}
    },
    "resources": {
        "title": {"ro": "Resurse", "en": "Resources", "it": "Risorse"},
        "seeAllArticles": {"ro": "Vezi toate articolele", "en": "See all articles", "it": "Vedi tutti gli articoli"}
    },
    "article": {
        "copiedToClipboard": {"ro": "Articol copiat în clipboard!", "en": "Article copied to clipboard!", "it": "Articolo copiato negli appunti!"},
        "shareNote": {"ro": "Poți să-l pui în WhatsApp, Messenger, etc.", "en": "You can share it on WhatsApp, Messenger, etc.", "it": "Puoi condividerlo su WhatsApp, Messenger, ecc."},
        "linkCopied": {"ro": "Link copiat în clipboard!", "en": "Link copied to clipboard!", "it": "Link copiato negli appunti!"}
    },
    "chart": {
        "noPeriodData": {"ro": "Nu există date pentru această perioadă", "en": "No data for this period", "it": "Nessun dato per questo periodo"}
    },
    "landing": {
        "modifyInfo": {"ro": "Modifică informațiile", "en": "Modify information", "it": "Modifica informazioni"}
    },
    "alerts": {
        "deleteNumber": {"ro": "Sigur vrei să ștergi acest număr?", "en": "Are you sure you want to delete this number?", "it": "Sei sicuro di voler eliminare questo numero?"},
        "resetNumbers": {"ro": "Sigur vrei să resetezi numerele la valorile implicite?", "en": "Are you sure you want to reset numbers to default values?", "it": "Sei sicuro di voler ripristinare i numeri ai valori predefiniti?"},
        "deleteTestData": {"ro": "Șterge copilul de test și toate datele?", "en": "Delete test child and all data?", "it": "Eliminare bambino di test e tutti i dati?"},
        "testDataGenerated": {"ro": "Date de test generate!", "en": "Test data generated!", "it": "Dati di test generati!"},
        "testDataDeleted": {"ro": "Date de test șterse", "en": "Test data deleted", "it": "Dati di test eliminati"},
        "testModeEnabled": {"ro": "Mod test activat. Reîmprospătează pagina.", "en": "Test mode enabled. Refresh page.", "it": "Modalità test abilitata. Aggiorna la pagina."},
        "testModeDisabled": {"ro": "Mod test dezactivat", "en": "Test mode disabled", "it": "Modalità test disabilitata"}
    }
}

# Languages to generate
languages = ["ro", "en", "it"]
base_path = "src/assets/i18n"

# Create directory if doesn't exist
os.makedirs(base_path, exist_ok=True)

# Generate translation files
for lang in languages:
    lang_data = {}
    for section, keys in translations.items():
        lang_data[section] = {}
        for key, translations_dict in keys.items():
            lang_data[section][key] = translations_dict[lang]
    
    file_path = os.path.join(base_path, f"{lang}.json")
    with open(file_path, "w", encoding="utf-8") as f:
        json.dump(lang_data, f, ensure_ascii=False, indent=2)
    print(f"✓ Generated {file_path}")

print(f"\n✅ All translation files updated with comprehensive keys!")
print(f"Total sections: {len(translations)}")
total_keys = sum(len(keys) for keys in translations.values())
print(f"Total keys: {total_keys}")
