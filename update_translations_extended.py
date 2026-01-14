#!/usr/bin/env python3
import json
import os

# Define the extended translation structure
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
        "loading": {"ro": "Se încarcă...", "en": "Loading...", "it": "Caricamento..."},
        "error": {"ro": "Eroare", "en": "Error", "it": "Errore"},
        "success": {"ro": "Succes", "en": "Success", "it": "Successo"},
        "language": {"ro": "Limba", "en": "Language", "it": "Lingua"},
        "selectedPlan": {"ro": "Plan selectat", "en": "Selected plan", "it": "Piano selezionato"},
        "termsAndConditions": {"ro": "Termenii și Condițiile", "en": "Terms and Conditions", "it": "Termini e Condizioni"},
        "privacyPolicy": {"ro": "Politica de Confidențialitate", "en": "Privacy Policy", "it": "Informativa sulla Privacy"},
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
    }
}

# Languages to generate
languages = ["ro", "en", "it"]
base_path = "src/assets/i18n"

# Create directory if it doesn't exist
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

print("\n✅ All translation files updated with extended keys!")
