const fs = require('fs');
const path = require('path');

const distPath = path.join(__dirname, '..', 'dist', 'bebelulMeu2', 'browser');
const adsIndexPath = path.join(distPath, 'index.ads.html');
const indexPath = path.join(distPath, 'index.html');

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
