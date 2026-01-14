#!/usr/bin/env python3
# -*- coding: utf-8 -*-

with open('src/app/components/landing/landing.html', 'r', encoding='utf-8') as f:
    content = f.read()

# Fix line 19-20: Diaper Assign Modal with corrupted emoji and Romanian
content = content.replace(
    "[title]=\"'AsigneazÄƒ un lot de scutece'\" [icon]=\"'ðŸ\"¦'\"",
    "[title]=\"'landing.assignDiapers' | translate\" [icon]=\"'📦'\""
)

# Also try the version with newline
content = content.replace(
    "[title]=\"'AsigneazÄƒ un lot de scutece'\" [icon]=\"'ðŸ\"¦'\"\n  [theme]=\"'green'\"",
    "[title]=\"'landing.assignDiapers' | translate\" [icon]=\"'📦'\"\n  [theme]=\"'green'\""
)

# Fix line 175-176: No diapers message with corrupted Romanian
content = content.replace(
    "Nu ai loturi de scutece disponibile.",
    "{{ 'landing.noDiaperBatches' | translate }}"
)

content = content.replace(
    "CreeazÄƒ un lot nou Ã®n secÈ›iunea Scutece.",
    "{{ 'landing.createNewInSection' | translate }}"
)

# Fix line 851: Section header
content = content.replace(
    '<span class="text-[9px] font-black text-green-800 uppercase tracking-widest">Scutece</span>',
    '<span class="text-[9px] font-black text-green-800 uppercase tracking-widest">{{ "diapers.title" | translate }}</span>'
)

with open('src/app/components/landing/landing.html', 'w', encoding='utf-8') as f:
    f.write(content)

print("✓ Fixed landing.html")
