import json
import os

base_path = r'e:\bebelulMeu\bebelulMeu2\src\assets\data'

# Map pentru corectarea caracterelor corupte
corrections = {
    'È™': 'ș',
    'È›': 'ț', 
    'Äƒ': 'ă',
    'Ã®': 'î',
    'Ã¢': 'â',
    'Ã': 'Î',
    'Å¾': 'ș',
    'Å£': 'ț',
    'BebeluÈ™': 'Bebeluș',
    'sÄƒ': 'să',
    'È™i': 'și',
    'È›i': 'ți',
    'Äƒ ': 'ă ',
    'plÃ¢ns': 'plâns',
    'mÃ¢ncare': 'mâncare',
    'sÃ¢n': 'sân',
    'copilul tÄƒu': 'copilul tău',
    'VÃ¢rf': 'Vârf',
    'vÃ¢rstÄƒ': 'vârstă',
    'pÃ¢nÄƒ': 'până',
    'cÃ¢nd': 'când',
    'Ã®n': 'în',
    'Ã®ntre': 'între',
    'pentru': 'pentru',
    'dupÄƒ': 'după',
    'fÄƒrÄƒ': 'fără',
    'trebuie': 'trebuie',
    'dureazÄƒ': 'durează',
    'face': 'face',
}

articles = [
    'article-3.json',
    'article-4.json', 
    'article-5.json',
    'article-6.json',
    'article-7.json',
    'article-8.json',
    'article-9.json'
]

for article_file in articles:
    filepath = os.path.join(base_path, article_file)
    
    try:
        # Citește cu diferite encoding-uri
        content = None
        for encoding in ['utf-8', 'latin-1', 'cp1252', 'iso-8859-1']:
            try:
                with open(filepath, 'r', encoding=encoding) as f:
                    content = f.read()
                break
            except:
                continue
        
        if not content:
            print(f'✗ {article_file}: Nu pot citi fișierul')
            continue
        
        # Aplică toate corecțiile
        for wrong, right in corrections.items():
            content = content.replace(wrong, right)
        
        # Salvează cu UTF-8
        with open(filepath, 'w', encoding='utf-8') as f:
            f.write(content)
        
        print(f'✓ {article_file} corectat')
        
    except Exception as e:
        print(f'✗ {article_file}: {str(e)}')

print('\n✅ Toate articolele au fost procesate!')
