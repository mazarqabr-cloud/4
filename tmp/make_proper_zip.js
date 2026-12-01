const fs = require('fs');
const path = require('path');
const zlib = require('zlib');
const crypto = require('crypto');

const baseDir = '/tmp/review_extract';
const files = [
  '.env.example',
  'docs/DECISIONS.md',
  'docs/SECURITY.md',
  'docs/DATA_RETENTION.md',
  'docs/API_CONTRACTS.md',
  'docs/DEVELOPMENT_RULES.md',
  'docs/database/STAGE_3_1_1_FINAL_DESIGN.md',
  'apps/api/src/app.module.ts',
  'apps/api/src/main.ts',
  'apps/api/src/modules/auth/auth.module.ts',
  'apps/api/package.json',
  'apps/api/tsconfig.json',
  'docker-compose.yml'
];

// Read all file contents
const fileContents = {};
for (const f of files) {
  const fullPath = path.join(baseDir, f);
  if (fs.existsSync(fullPath)) {
    fileContents[f] = fs.readFileSync(fullPath);
  } else {
    console.log('MISSING:', fullPath);
  }
}

// Build ZIP
const parts = [];
let cdOffset = 0;
const centralDir = [];

for (const f of files) {
  if (!fileContents[f]) continue;
  
  const content = fileContents[f];
  const compressed = zlib.deflateSync(content);
  const crc = crc32(content);
  const nameBuf = Buffer.from(f, 'utf-8');
  
  // Local file header
  const header = Buffer.alloc(30);
  header.writeUInt32LE(0x04034b50, 0); // signature
  header.writeUInt16LE(20, 4); // version
  header.writeUInt16LE(0, 6); // flags
  header.writeUInt16LE(8, 8); // method (deflate)
  header.writeUInt16LE(0, 10); // mod time
  header.writeUInt16LE(0, 12); // mod date
  header.writeUInt32LE(crc, 14);
  header.writeUInt32LE(compressed.length, 18);
  header.writeUInt32LE(content.length, 22);
  header.writeUInt16LE(nameBuf.length, 26);
  header.writeUInt16LE(0, 28); // extra length
  
  parts.push(header);
  parts.push(nameBuf);
  parts.push(compressed);
  
  // Central directory entry
  const cdHeader = Buffer.alloc(46);
  cdHeader.writeUInt32LE(0x02014b50, 0); // signature
  cdHeader.writeUInt16LE(20, 4); // version made by
  cdHeader.writeUInt16LE(20, 6); // version needed
  cdHeader.writeUInt16LE(0, 8); // flags
  cdHeader.writeUInt16LE(8, 10); // method
  cdHeader.writeUInt16LE(0, 12); // mod time
  cdHeader.writeUInt16LE(0, 14); // mod date
  cdHeader.writeUInt32LE(crc, 16);
  cdHeader.writeUInt32LE(compressed.length, 20);
  cdHeader.writeUInt32LE(content.length, 24);
  cdHeader.writeUInt16LE(nameBuf.length, 28);
  cdHeader.writeUInt16LE(0, 30); // extra
  cdHeader.writeUInt16LE(0, 32); // comment
  cdHeader.writeUInt16LE(0, 34); // disk start
  cdHeader.writeUInt16LE(0, 36); // internal attr
  cdHeader.writeUInt32LE(0, 38); // external attr
  cdHeader.writeUInt32LE(cdOffset, 42); // local header offset
  
  centralDir.push(cdHeader);
  centralDir.push(nameBuf);
  
  cdOffset += header.length + nameBuf.length + compressed.length;
}

// End of central directory
const eocd = Buffer.alloc(22);
eocd.writeUInt32LE(0x06054b50, 0);
eocd.writeUInt16LE(0, 4); // disk
eocd.writeUInt16LE(0, 6); // disk start
eocd.writeUInt16LE(centralDir.length, 8); // entries on this disk
eocd.writeUInt16LE(centralDir.length, 10); // total entries
eocd.writeUInt32LE(centralDir.reduce((a, b) => a + b.length, 0), 12); // size
eocd.writeUInt32LE(cdOffset, 16); // offset
eocd.writeUInt16LE(0, 20); // comment length

parts.push(...centralDir);
parts.push(eocd);

const zipBuffer = Buffer.concat(parts);
fs.writeFileSync('/workspace/STAGE_3_1_1_REVIEW_PACKAGE.zip', zipBuffer);
console.log('ZIP created:', zipBuffer.length, 'bytes');

function crc32(buf) {
  let crc = 0xFFFFFFFF;
  for (let i = 0; i < buf.length; i++) {
    crc ^= buf[i];
    for (let j = 0; j < 8; j++) {
      crc = (crc >>> 1) ^ (0xEDB88320 & -(crc & 1));
    }
  }
  return (crc ^ 0xFFFFFFFF) >>> 0;
}