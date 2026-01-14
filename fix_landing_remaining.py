import re

# Read the file
with open('src/app/components/landing/landing.html', 'r', encoding='utf-8') as f:
    content = f.read()

# Fix the Diaper Assign Modal title - search for the corrupted text
patterns = [
    (r"\[title\]=\"'Asigne[^']*'\"", "[title]=\"'landing.assignDiapers' | translate\""),
    (r"\[title\]=\"'[^']*un lot de scutece'\"", "[title]=\"'landing.assignDiapers' | translate\""),
]

for pattern, replacement in patterns:
    content = re.sub(pattern, replacement, content)

# Fix the icon emoji for diaper modal - look for corrupted emoji
content = re.sub(r"\[icon\]=\"'[^']*'\" *\n *\[theme\]=\"'green'\" *\[closeLabel\]", "[icon]=\"'📦'\"\n  [theme]=\"'green'\" [closeLabel]", content)

# Fix the no diapers message
content = content.replace("Nu ai loturi de scutece disponibile.", "{{ 'landing.noDiaperBatches' | translate }}")

# Fix the create new section message  
content = re.sub(r"Creează un lot nou în secțiunea Scutece\.", "{{ 'landing.createNewInSection' | translate }}", content)

# Fix the section header
content = content.replace('<span class="text-[9px] font-black text-green-800 uppercase tracking-widest">Scutece</span>', 
                         '<span class="text-[9px] font-black text-green-800 uppercase tracking-widest">{{ "diapers.title" | translate }}</span>')

# Write back
with open('src/app/components/landing/landing.html', 'w', encoding='utf-8') as f:
    f.write(content)

print("Fixed landing.html hardcoded strings")
