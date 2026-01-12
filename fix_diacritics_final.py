import json
import re

base_path = r'e:\bebelulMeu\bebelulMeu2\src\assets\data'

# Mapare completă pentru toate caracterele corupte românești
char_fixes = [
    # Diacritice de bază
    ('È™', 'ș'), ('È›', 'ț'), ('Äƒ', 'ă'), ('Ã®', 'î'), ('Ã¢', 'â'),
    ('Å¾', 'ș'), ('Å£', 'ț'), ('Ä±', 'ă'),
    
    # Double encoding issues
    ('â', 'â'), ('Ã', 'Â'), ('Ä', 'Ă'), ('È', 'Ș'), ('Å', 'Ț'),
    ('ââ¢', 'ș'), ('ââº', 'ț'), ('sâÆ', 'să'), ('âÆ', 'ă'),
    ('âÂ®', 'î'), ('âÂ¢', 'â'), ('câÂ¢', 'când'), 
    ('pâÂ¢', 'pâ'), ('mâÂ¢', 'mâ'), ('sâÆ', 'să'),
    ('ââ¢i', 'și'), ('ââºi', 'ți'), ('ââ¢', 'ș'), ('ââº', 'ț'),
    
    # Cuvinte frecvente corupte
    ('Bebeluââ¢', 'Bebeluș'), ('bebeluââ¢', 'bebeluș'),
    ('ââ¢tii', 'știi'), ('recunoââ¢', 'recunoș'), ('funcââº', 'funcț'),
    ('pâÆrin', 'părin'), ('sâÆptâÆmâÂ¢', 'săptămâ'), ('vâÂ¢rst', 'vârst'),
    ('plâÂ¢ns', 'plâns'), ('strâÂ¢n', 'strân'), ('mâÆnâÂ¢nc', 'mânânc'),
    ('dupâÆ', 'după'), ('fâÆrâÆ', 'fără'), ('trebuie', 'trebuie'),
    ('âÅ½n', 'În'), ('âÂ®n', 'în'), ('ââº', 'ț'), ('ââ¢', 'ș'),
    
    # Emojis corupți
    ('â°Å¸', '🔬'), ('â¢Åâ¦', '✅'), ('â¢Å¡Â â¯Â¸Â', '⚠️'),
    ('â¢ÂÂ°', '⏰'), ('â¢âº', '⛔'),
]

articles = ['article-3.json', 'article-4.json', 'article-5.json', 
            'article-6.json', 'article-7.json', 'article-8.json', 'article-9.json']

for article in articles:
    filepath = f'{base_path}\\{article}'
    
    try:
        # Citește fișierul ca bytes
        with open(filepath, 'rb') as f:
            content_bytes = f.read()
        
        # Încearcă să decodeze cu UTF-8
        try:
            content = content_bytes.decode('utf-8')
        except:
            # Dacă nu merge, încearcă latin-1
            content = content_bytes.decode('latin-1')
        
        # Aplică toate corectările
        for wrong, right in char_fixes:
            content = content.replace(wrong, right)
        
        # Scrie înapoi ca UTF-8
        with open(filepath, 'w', encoding='utf-8') as f:
            f.write(content)
        
        print(f'✓ {article}')
        
    except Exception as e:
        print(f'✗ {article}: {str(e)[:80]}')

print('\n✅ Finalizat!')
