const fs = require('fs');
const path = require('path');
const zlib = require('zlib');
const { promisify } = require('util');
const deflate = promisify(zlib.deflateRaw);

const srcDir = '/tmp/review_package';
const outPath = '/workspace/STAGE_3_1_1_REVIEW_PACKAGE.zip';

// Collect all files (relative paths)
const files = [];
function walk(dir, base = '') {
  const entries = fs.readdirSync(dir, { withFileTypes: true });
  for (const entry of entries) {
    const fullPath = path.join(dir, entry.name);
    const relPath = base ? path.join(base, entry.name) : entry.name;
    if (entry.isDirectory()) {
      walk(fullPath, relPath);
    } else {
      files.push({ fullPath, relPath });
    }
  }
}
walk(srcDir);

// ZIP local file header signature: 0x04034b50
// ZIP central directory header signature: 0x02014b50
// ZIP end of central directory signature: 0x06054b50

function uint32LE(n) {
  const b = Buffer.alloc(4);
  b.writeUInt32LE(n, 0);
  return b;
}
function uint16LE(n) {
  const b = Buffer.alloc(2);
  b.writeUInt16LE(n, 0);
  return b;
}

async function buildZip() {
  const localHeaders = [];
  const centralDirs = [];
  let offset = 0;

  for (const { fullPath, relPath } of files) {
    const content = fs.readFileSync(fullPath);
    const compressed = await deflate(content);
    const relBuf = Buffer.from(relPath, 'utf8');

    // Local file header
    const lfh = Buffer.concat([
      Buffer.from([0x50, 0x4b, 0x03, 0x04]), // signature
      uint16LE(20), // version needed
      uint16LE(0),  // general purpose bit flag
      uint16LE(8),  // compression method (deflate)
      uint16LE(0),  // last mod time
      uint16LE(0),  // last mod date
      uint32LE(0),  // crc32 (placeholder, will fix)
      uint32LE(compressed.length), // compressed size
      uint32LE(content.length),    // uncompressed size
      uint16LE(relBuf.length),     // filename length
      uint16LE(0),                 // extra field length
      relBuf,
      compressed,
    ]);

    // CRC32
    const crc = require('crypto').createHash('md5').update(content).digest(); // placeholder
    // Actually compute CRC32 properly
    const crc32 = require('zlib').crc32 || ((buf) => {
      // Simple CRC32 implementation
      let crc = 0xFFFFFFFF;
      for (let i = 0; i < buf.length; i++) {
        crc ^= buf[i];
        for (let j = 0; j < 8; j++) {
          crc = (crc >>> 1) ^ (0xEDB88320 & -(crc & 1));
        }
      }
      return (crc ^ 0xFFFFFFFF) >>> 0;
    })(content);

    // Rebuild lfh with correct CRC
    const lfh2 = Buffer.concat([
      Buffer.from([0x50, 0x4b, 0x03, 0x04]),
      uint16LE(20),
      uint16LE(0),
      uint16LE(8),
      uint16LE(0),
      uint16LE(0),
      uint32LE(crc32),
      uint32LE(compressed.length),
      uint32LE(content.length),
      uint16LE(relBuf.length),
      uint16LE(0),
      relBuf,
      compressed,
    ]);

    localHeaders.push(lfh2);

    // Central directory header
    const cdh = Buffer.concat([
      Buffer.from([0x50, 0x4b, 0x01, 0x02]), // signature
      uint16LE(20), // version made by
      uint16LE(20), // version needed
      uint16LE(0),  // flags
      uint16LE(8),  // compression method
      uint16LE(0),  // time
      uint16LE(0),  // date
      uint32LE(crc32),
      uint32LE(compressed.length),
      uint32LE(content.length),
      uint16LE(relBuf.length),
      uint16LE(0),  // extra
      uint16LE(0),  // comment
      uint16LE(0),  // disk start
      uint16LE(0),  // internal attrs
      uint32LE(0),  // external attrs
      uint32LE(offset), // relative offset of local header
      relBuf,
    ]);

    centralDirs.push(cdh);
    offset += lfh2.length;
  }

  const centralDirStart = offset;
  const centralDirData = Buffer.concat(centralDirs);
  const centralDirSize = centralDirData.length;
  const numEntries = files.length;

  // End of central directory
  const eocd = Buffer.concat([
    Buffer.from([0x50, 0x4b, 0x05, 0x06]), // signature
    uint16LE(0), // disk number
    uint16LE(0), // disk with central dir
    uint16LE(numEntries), // entries on this disk
    uint16LE(numEntries), // total entries
    uint32LE(centralDirSize),
    uint32LE(centralDirStart),
    uint16LE(0), // comment length
  ]);

  const zipBuffer = Buffer.concat([...localHeaders, centralDirData, eocd]);
  fs.writeFileSync(outPath, zipBuffer);
  console.log('ZIP created:', outPath, zipBuffer.length, 'bytes');
  console.log('Entries:', numEntries);
}

buildZip().catch(err => {
  console.error('Error:', err);
  process.exit(1);
});
