const fs = require('fs');
const path = require('path');

const distPath = path.join(__dirname, '..', 'dist', 'bebelulMeu2', 'browser');
const adsIndexPath = path.join(distPath, 'index.ads.html');
const indexPath = path.join(distPath, 'index.html');
const adsRobotsPath = path.join(distPath, 'robots-ads.txt');
const robotsPath = path.join(distPath, 'robots.txt');
const adsSitemapPath = path.join(distPath, 'sitemap-ads.xml');
const sitemapPath = path.join(distPath, 'sitemap.xml');

// Check if index.ads.html exists
if (fs.existsSync(adsIndexPath)) {
  // Remove index.html if it exists
  if (fs.existsSync(indexPath)) {
    fs.unlinkSync(indexPath);
  }
  
  // Rename index.ads.html to index.html
  fs.renameSync(adsIndexPath, indexPath);
  console.log('✓ Renamed index.ads.html to index.html');
} else {
  console.log('✓ index.html already exists, no rename needed');
}

// Check if robots-ads.txt exists
if (fs.existsSync(adsRobotsPath)) {
  // Remove robots.txt if it exists
  if (fs.existsSync(robotsPath)) {
    fs.unlinkSync(robotsPath);
  }
  
  // Rename robots-ads.txt to robots.txt
  fs.renameSync(adsRobotsPath, robotsPath);
  console.log('✓ Renamed robots-ads.txt to robots.txt');
} else {
  console.log('✓ robots.txt already exists, no rename needed');
}

// Check if sitemap-ads.xml exists
if (fs.existsSync(adsSitemapPath)) {
  // Remove sitemap.xml if it exists
  if (fs.existsSync(sitemapPath)) {
    fs.unlinkSync(sitemapPath);
  }
  
  // Rename sitemap-ads.xml to sitemap.xml
  fs.renameSync(adsSitemapPath, sitemapPath);
  console.log('✓ Renamed sitemap-ads.xml to sitemap.xml');
} else {
  console.log('✓ sitemap.xml already exists, no rename needed');
}


