#!/usr/bin/env node

/**
 * Image Optimization Script
 * Compresses and converts PNG/JPG images to WebP
 * Reduces bundle size significantly
 */

const fs = require('fs');
const path = require('path');
const imagemin = require('imagemin');
const imageminPngquant = require('imagemin-pngquant');
const imageminMozjpeg = require('imagemin-mozjpeg');
const imageminWebp = require('imagemin-webp');

const ASSETS_DIR = 'src/assets';
const OUTPUT_DIR = 'src/assets/optimized';

async function optimizeImages() {
  try {
    // Create output directory if it doesn't exist
    if (!fs.existsSync(OUTPUT_DIR)) {
      fs.mkdirSync(OUTPUT_DIR, { recursive: true });
    }

    console.log('🖼️  Starting image optimization...\n');

    // Optimize PNGs
    console.log('📦 Optimizing PNG files...');
    const pngFiles = await imagemin([`${ASSETS_DIR}/**/*.png`], {
      destination: OUTPUT_DIR,
      plugins: [
        imageminPngquant({
          quality: [0.6, 0.8],
          speed: 1,
        }),
      ],
    });

    console.log(`✅ Optimized ${pngFiles.length} PNG files\n`);

    // Optimize JPGs
    console.log('📦 Optimizing JPG files...');
    const jpgFiles = await imagemin([`${ASSETS_DIR}/**/*.{jpg,jpeg}`], {
      destination: OUTPUT_DIR,
      plugins: [
        imageminMozjpeg({
          quality: 75,
          progressive: true,
        }),
      ],
    });

    console.log(`✅ Optimized ${jpgFiles.length} JPG files\n`);

    // Convert to WebP
    console.log('📦 Converting images to WebP format...');
    const webpFiles = await imagemin([`${ASSETS_DIR}/**/*.{png,jpg,jpeg}`], {
      destination: OUTPUT_DIR,
      plugins: [
        imageminWebp({
          quality: 75,
        }),
      ],
    });

    console.log(`✅ Created ${webpFiles.length} WebP files\n`);

    // Print results
    console.log('📊 Optimization Summary:');
    console.log(`   - PNG files processed: ${pngFiles.length}`);
    console.log(`   - JPG files processed: ${jpgFiles.length}`);
    console.log(`   - WebP files created: ${webpFiles.length}`);
    console.log(`\n✨ Images optimized! Check src/assets/optimized/\n`);

  } catch (error) {
    console.error('❌ Error optimizing images:', error);
    process.exit(1);
  }
}

optimizeImages();
