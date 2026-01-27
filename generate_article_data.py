import json
import os
from pathlib import Path

# Directories
ASSETS_DATA_DIR = Path("src/assets/data")
OUTPUT_DIR = Path("src/app/data/articles")
OUTPUT_DIR.mkdir(parents=True, exist_ok=True)

# Template for article data file
ARTICLE_DATA_TEMPLATE = """import {{ Article }} from '../../models/article.model';

export const ARTICLE_{id}_DATA: Article = {article_json};
"""

# Template for index file
INDEX_TEMPLATE = """// Auto-generated file - do not edit manually
import {{ Article }} from '../../models/article.model';

{imports}

export const ALL_ARTICLES: Article[] = [
{article_list}
];

export function getArticleById(id: number): Article | undefined {{
  return ALL_ARTICLES.find(a => a.id === id);
}}

export function getArticleBySlug(slug: string): Article | undefined {{
  return ALL_ARTICLES.find(a => a.slug === slug);
}}
"""

def generate_article_data_file(article_file):
    """Generate TypeScript data file from article JSON"""
    with open(article_file, 'r', encoding='utf-8') as f:
        article_data = json.load(f)
    
    article_id = article_data['id']
    
    # Remove null values to avoid TypeScript type errors
    def remove_nulls(obj):
        if isinstance(obj, dict):
            return {k: remove_nulls(v) for k, v in obj.items() if v is not None}
        elif isinstance(obj, list):
            return [remove_nulls(item) for item in obj]
        else:
            return obj
    
    article_data = remove_nulls(article_data)
    
    # Convert article data to TypeScript format
    article_json = json.dumps(article_data, ensure_ascii=False, indent=2)
    
    # Generate data file
    data_content = ARTICLE_DATA_TEMPLATE.format(
        id=article_id,
        article_json=article_json
    )
    
    # Write data file
    data_file = OUTPUT_DIR / f"article-{article_id}.data.ts"
    with open(data_file, 'w', encoding='utf-8') as f:
        f.write(data_content)
    
    print(f"✅ Generated: {data_file}")
    
    return {
        'id': article_id,
        'const_name': f"ARTICLE_{article_id}_DATA"
    }

def generate_index_file(articles_info):
    """Generate index.ts file that exports all articles"""
    imports = []
    article_list = []
    
    for art in sorted(articles_info, key=lambda x: x['id']):
        imports.append(f"import {{ {art['const_name']} }} from './article-{art['id']}.data';")
        article_list.append(f"  {art['const_name']},")
    
    index_content = INDEX_TEMPLATE.format(
        imports='\n'.join(imports),
        article_list='\n'.join(article_list)
    )
    
    index_file = OUTPUT_DIR / "index.ts"
    with open(index_file, 'w', encoding='utf-8') as f:
        f.write(index_content)
    
    print(f"\n📝 Index file saved to: {index_file}")

def main():
    print("🚀 Starting article data file generation...\n")
    
    # Find all article JSON files
    article_files = sorted(ASSETS_DATA_DIR.glob("article-*.json"))
    
    if not article_files:
        print("❌ No article JSON files found!")
        return
    
    articles_info = []
    
    # Generate data files
    for article_file in article_files:
        try:
            art_info = generate_article_data_file(article_file)
            articles_info.append(art_info)
        except Exception as e:
            print(f"❌ Error generating data file for {article_file}: {e}")
    
    # Generate index file
    if articles_info:
        generate_index_file(articles_info)
    
    print(f"\n✨ Successfully generated {len(articles_info)} article data files!")
    print(f"📂 Data files location: {OUTPUT_DIR.absolute()}")

if __name__ == "__main__":
    main()
