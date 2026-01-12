import json
import re

articles = ['article-3.json', 'article-4.json', 'article-5.json', 'article-6.json', 'article-7.json', 'article-8.json', 'article-9.json']

base_path = r'e:\bebelulMeu\bebelulMeu2\src\assets\data'

for filename in articles:
    filepath = f'{base_path}\\{filename}'
    try:
        # Try different encodings
        content = None
        for encoding in ['utf-8-sig', 'utf-8', 'latin-1', 'cp1252']:
            try:
                with open(filepath, 'r', encoding=encoding) as f:
                    content = f.read()
                break
            except:
                continue
        
        if content is None:
            print(f'✗ {filename}: Cannot read file')
            continue
        
        # Replace text while preserving structure
        content = content.replace('Cu App', 'Mergi în Aplicație')
        content = content.replace('(Pro)', '')
        content = content.replace('(Free)', '')
        
        # Try to parse and reformat
        try:
            data = json.loads(content)
            with open(filepath, 'w', encoding='utf-8') as f:
                json.dump(data, f, indent=2, ensure_ascii=False)
            print(f'✓ {filename} fixed')
        except:
            # If JSON parsing fails, just save the text with replacements
            with open(filepath, 'w', encoding='utf-8') as f:
                f.write(content)
            print(f'≈ {filename} saved (text only)')
            
    except Exception as e:
        print(f'✗ {filename}: {str(e)[:50]}')
