#!/usr/bin/env python3
"""
Image Optimization Script for BebelulMeu
Compresses PNG and JPG images to reduce bundle size
"""

import os
import sys
from pathlib import Path
from PIL import Image
import shutil

ASSETS_DIR = Path('src/assets')
BACKUP_DIR = Path('src/assets/.backup')

# Target sizes for optimization
COMPRESSION_QUALITY = 75  # JPEG quality (1-100)
PNG_OPTIMIZE = True

def get_size_mb(filepath):
    """Get file size in MB"""
    return os.path.getsize(filepath) / (1024 * 1024)

def backup_images():
    """Create backup of original images"""
    if not BACKUP_DIR.exists():
        BACKUP_DIR.mkdir(parents=True)
    print("📦 Creating backup of original images...")
    # Backup large images
    for pattern in ['**/*.png', '**/*.jpg', '**/*.jpeg']:
        for file in ASSETS_DIR.glob(pattern):
            if file.stat().st_size > 100 * 1024:  # Only backup files > 100KB
                backup_file = BACKUP_DIR / file.relative_to(ASSETS_DIR)
                backup_file.parent.mkdir(parents=True, exist_ok=True)
                shutil.copy2(file, backup_file)
                print(f"  ✅ Backed up {file.name}")

def optimize_png(input_path, output_path=None):
    """Optimize PNG file"""
    if output_path is None:
        output_path = input_path
    
    try:
        img = Image.open(input_path)
        
        # Convert RGBA to RGB if needed (smaller file)
        if img.mode == 'RGBA':
            # Keep RGBA for transparency
            img.save(output_path, 'PNG', optimize=True)
        else:
            img.save(output_path, 'PNG', optimize=True)
        
        return True
    except Exception as e:
        print(f"    ⚠️  Failed to optimize {input_path}: {e}")
        return False

def optimize_jpeg(input_path, output_path=None, quality=COMPRESSION_QUALITY):
    """Optimize JPEG file"""
    if output_path is None:
        output_path = input_path
    
    try:
        img = Image.open(input_path)
        # Convert to RGB if necessary
        if img.mode != 'RGB':
            img = img.convert('RGB')
        img.save(output_path, 'JPEG', quality=quality, optimize=True)
        return True
    except Exception as e:
        print(f"    ⚠️  Failed to optimize {input_path}: {e}")
        return False

def main():
    print("🖼️  Starting Image Optimization for BebelulMeu\n")
    
    # Backup originals
    backup_images()
    print()
    
    png_files = list(ASSETS_DIR.glob('**/*.png'))
    jpg_files = list(ASSETS_DIR.glob('**/*.{jpg,jpeg}'))
    
    print(f"📊 Found {len(png_files)} PNG files and {len(jpg_files)} JPG files\n")
    
    # Optimize PNGs
    print("📦 Optimizing PNG files...")
    png_optimized = 0
    for png_file in png_files:
        orig_size = get_size_mb(png_file)
        if optimize_png(png_file):
            new_size = get_size_mb(png_file)
            reduction = ((orig_size - new_size) / orig_size * 100) if orig_size > 0 else 0
            print(f"  ✅ {png_file.name}: {orig_size:.2f}MB → {new_size:.2f}MB ({reduction:.1f}% reduction)")
            png_optimized += 1
    
    print()
    
    # Optimize JPEGs
    print("📦 Optimizing JPEG files...")
    jpg_optimized = 0
    for jpg_file in jpg_files:
        orig_size = get_size_mb(jpg_file)
        if optimize_jpeg(jpg_file, quality=COMPRESSION_QUALITY):
            new_size = get_size_mb(jpg_file)
            reduction = ((orig_size - new_size) / orig_size * 100) if orig_size > 0 else 0
            print(f"  ✅ {jpg_file.name}: {orig_size:.2f}MB → {new_size:.2f}MB ({reduction:.1f}% reduction)")
            jpg_optimized += 1
    
    print(f"\n✨ Optimization complete!")
    print(f"   - PNG files optimized: {png_optimized}/{len(png_files)}")
    print(f"   - JPEG files optimized: {jpg_optimized}/{len(jpg_files)}")
    print(f"\n💾 Backups saved to: {BACKUP_DIR}")
    print(f"📖 Run 'npm run build' to rebuild with optimized images\n")

if __name__ == '__main__':
    try:
        main()
    except Exception as e:
        print(f"\n❌ Error: {e}", file=sys.stderr)
        sys.exit(1)
