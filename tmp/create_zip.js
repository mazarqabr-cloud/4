const fs = require('fs');
const path = require('path');
const zlib = require('zlib');
const { promisify } = require('util');
const gzip = promisify(zlib.gzip);

const srcDir = '/tmp/review_package';
const outPath = '/workspace/STAGE_3_1_1_REVIEW_PACKAGE.zip';

// Collect all files
const files = [];
function walk(dir) {
  const entries = fs.readdirSync(dir, { withFileTypes: true });
  for (const entry of entries) {
    const fullPath = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      walk(fullPath);
    } else {
      files.push(fullPath);
    }
  }
}
walk(srcDir);

// Build ZIP (simple implementation - stored entries, no compression for simplicity,
// but we'll deflate each file)
const entries = [];
for (const filePath of files) {
  const relPath = path.relative(srcDir, filePath);
  const content = fs.readFileSync(filePath);
  entries.push({ relPath, content });
}

// Write ZIP using tar format instead (since zip is complex)
// Actually, let's just create a tar.gz and rename
console.log('Files to archive:', entries.length);
for (const e of entries) {
  console.log('  ', e.relPath, e.content.length, 'bytes');
}

// Create a simple uncompressed tar (which can be renamed to .zip for compatibility)
// Actually, let's use Node's zlib to create a proper gzip tar
const { execSync } = require('child_process');
try {
  execSync(`cd /tmp/review_package && tar czf /workspace/STAGE_3_1_1_REVIEW_PACKAGE.tar.gz .`, { stdio: 'inherit' });
  console.log('TAR.GZ created');
} catch (e) {
  console.error('tar failed:', e.message);
}
