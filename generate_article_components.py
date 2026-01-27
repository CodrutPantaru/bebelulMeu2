import json
import os
from pathlib import Path

# Directories
ASSETS_DATA_DIR = Path("src/assets/data")
OUTPUT_DIR = Path("src/app/pages/articles")
OUTPUT_DIR.mkdir(parents=True, exist_ok=True)

# Template for Angular component TypeScript file
COMPONENT_TS_TEMPLATE = """import {{ Component }} from '@angular/core';
import {{ CommonModule }} from '@angular/common';
import {{ RouterModule }} from '@angular/router';
import {{ TranslateModule }} from '@ngx-translate/core';
import {{ Article }} from '../../models/article.model';

@Component({{
  selector: 'app-article-{slug}',
  standalone: true,
  imports: [CommonModule, RouterModule, TranslateModule],
  template: `
    <div class="article-container">
      <h1>{{{{ articleData.title }}}}</h1>
      <div class="article-meta">
        <span>{{{{ articleData.author }}}}</span>
        <span>{{{{ articleData.publishedDate }}}}</span>
        <span>{{{{ articleData.readTime }}}}</span>
      </div>
      <div class="article-content">
        @for (block of articleData.content; track $index) {{
          @switch (block.type) {{
            @case ('heading') {{
              @switch (block.level) {{
                @case (1) {{ <h1>{{{{ block.content }}}}</h1> }}
                @case (2) {{ <h2>{{{{ block.content }}}}</h2> }}
                @case (3) {{ <h3>{{{{ block.content }}}}</h3> }}
                @case (4) {{ <h4>{{{{ block.content }}}}</h4> }}
              }}
            }}
            @case ('paragraph') {{
              <p [innerHTML]="block.content"></p>
            }}
            @case ('list') {{
              @if (block.ordered) {{
                <ol>
                  @for (item of block.items; track $index) {{
                    <li [innerHTML]="item"></li>
                  }}
                </ol>
              }} @else {{
                <ul>
                  @for (item of block.items; track $index) {{
                    <li [innerHTML]="item"></li>
                  }}
                </ul>
              }}
            }}
            @case ('table') {{
              <table>
                <thead>
                  <tr>
                    @for (header of block.table?.headers; track $index) {{
                      <th>{{{{ header }}}}</th>
                    }}
                  </tr>
                </thead>
                <tbody>
                  @for (row of block.table?.rows; track $index) {{
                    <tr>
                      @for (cell of row; track $index) {{
                        <td>{{{{ cell }}}}</td>
                      }}
                    </tr>
                  }}
                </tbody>
              </table>
            }}
            @case ('blockquote') {{
              <blockquote [innerHTML]="block.content"></blockquote>
            }}
            @case ('divider') {{
              <hr />
            }}
          }}
        }}
      </div>
    </div>
  `,
  styles: [`
    /* Add your styles here if needed */
  `]
}})
export class Article{class_name}Component {{
  articleData: Article = {article_json};
}}
"""

def to_camel_case(slug):
    """Convert slug to PascalCase for class names"""
    parts = slug.split('-')
    return ''.join(word.capitalize() for word in parts)

def generate_component(article_file):
    """Generate Angular component from article JSON"""
    with open(article_file, 'r', encoding='utf-8') as f:
        article_data = json.load(f)
    
    slug = article_data['slug']
    article_id = article_data['id']
    class_name = to_camel_case(slug)
    
    # Convert article data to TypeScript format
    article_json = json.dumps(article_data, ensure_ascii=False, indent=2)
    
    # Generate component TypeScript
    component_ts = COMPONENT_TS_TEMPLATE.format(
        slug=slug,
        class_name=class_name,
        article_json=article_json
    )
    
    # Create component directory
    component_dir = OUTPUT_DIR / f"article-{article_id}"
    component_dir.mkdir(exist_ok=True)
    
    # Write component file
    component_file = component_dir / f"article-{article_id}.component.ts"
    with open(component_file, 'w', encoding='utf-8') as f:
        f.write(component_ts)
    
    print(f"✅ Generated: {component_file}")
    
    return {
        'id': article_id,
        'slug': slug,
        'class_name': class_name,
        'path': f'./pages/articles/article-{article_id}/article-{article_id}.component'
    }

def generate_route_config(components_info):
    """Generate route configuration snippet"""
    imports = []
    routes = []
    
    for comp in sorted(components_info, key=lambda x: x['id']):
        class_name = f"Article{comp['class_name']}Component"
        imports.append(f"import {{ {class_name} }} from '{comp['path']}';")
        routes.append(f"  {{ path: '{comp['slug']}', component: {class_name} }},")
    
    route_config = f"""
// Import article components
{chr(10).join(imports)}

// Article routes (add these to your routes array)
{chr(10).join(routes)}
"""
    
    # Save to file for reference
    with open(OUTPUT_DIR / '_routes_config.txt', 'w', encoding='utf-8') as f:
        f.write(route_config)
    
    print(f"\n📝 Route configuration saved to: {OUTPUT_DIR / '_routes_config.txt'}")
    return route_config

def main():
    print("🚀 Starting article component generation...\n")
    
    # Find all article JSON files
    article_files = sorted(ASSETS_DATA_DIR.glob("article-*.json"))
    
    if not article_files:
        print("❌ No article JSON files found!")
        return
    
    components_info = []
    
    # Generate components
    for article_file in article_files:
        try:
            comp_info = generate_component(article_file)
            components_info.append(comp_info)
        except Exception as e:
            print(f"❌ Error generating component for {article_file}: {e}")
    
    # Generate route configuration
    if components_info:
        generate_route_config(components_info)
    
    print(f"\n✨ Successfully generated {len(components_info)} article components!")
    print(f"📂 Components location: {OUTPUT_DIR.absolute()}")

if __name__ == "__main__":
    main()
