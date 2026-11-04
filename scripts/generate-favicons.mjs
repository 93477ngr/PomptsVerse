import fs from 'fs';
import zlib from 'zlib';

// 1. Generate crisp SVG favicon
const svgContent = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64">
  <defs>
    <linearGradient id="pGrad" x1="0%" y1="100%" x2="100%" y2="0%">
      <stop offset="0%" stop-color="#2563eb" />
      <stop offset="50%" stop-color="#4f46e5" />
      <stop offset="100%" stop-color="#8b5cf6" />
    </linearGradient>
    <filter id="shadow" x="-10%" y="-10%" width="120%" height="120%">
      <feDropShadow dx="0" dy="2" stdDeviation="2" flood-opacity="0.3" />
    </filter>
  </defs>
  <rect width="64" height="64" rx="16" fill="url(#pGrad)" />
  <path d="M22 16 h13 c7.18 0 13 4.92 13 11 s-5.82 11 -13 11 h-6 v10 h-7 z m7 7 v8 h6 c3.31 0 6 -1.79 6 -4 s-2.69 -4 -6 -4 z" fill="#ffffff" filter="url(#shadow)" />
  <path d="M48 12 l1.5 3.5 l3.5 1.5 l-3.5 1.5 l-1.5 3.5 l-1.5 -3.5 l-3.5 -1.5 l3.5 -1.5 z" fill="#fbbf24" />
</svg>`;

fs.writeFileSync('public/favicon.svg', svgContent);
console.log('Generated public/favicon.svg');

// 2. Pure Node.js PNG encoder
function createPng(width, height, getPixel) {
  const rowSize = width * 4 + 1;
  const raw = Buffer.alloc(rowSize * height);
  for (let y = 0; y < height; y++) {
    raw[y * rowSize] = 0;
    for (let x = 0; x < width; x++) {
      const [r, g, b, a] = getPixel(x, y, width, height);
      const idx = y * rowSize + 1 + x * 4;
      raw[idx] = r;
      raw[idx + 1] = g;
      raw[idx + 2] = b;
      raw[idx + 3] = a;
    }
  }
  const compressed = zlib.deflateSync(raw);

  const crc32 = (buf) => {
    let table = new Uint32Array(256);
    for (let i = 0; i < 256; i++) {
      let c = i;
      for (let k = 0; k < 8; k++) c = ((c & 1) ? (0xEDB88320 ^ (c >>> 1)) : (c >>> 1));
      table[i] = c >>> 0;
    }
    let c = 0 ^ (-1);
    for (let i = 0; i < buf.length; i++) c = (c >>> 8) ^ table[(c ^ buf[i]) & 0xFF];
    return (c ^ (-1)) >>> 0;
  };

  const makeChunk = (type, data) => {
    const len = Buffer.alloc(4);
    len.writeUInt32BE(data.length, 0);
    const typeBuf = Buffer.from(type, 'ascii');
    const crcBuf = Buffer.alloc(4);
    const toCrc = Buffer.concat([typeBuf, data]);
    crcBuf.writeUInt32BE(crc32(toCrc), 0);
    return Buffer.concat([len, typeBuf, data, crcBuf]);
  };

  const sig = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]);
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(width, 0);
  ihdr.writeUInt32BE(height, 4);
  ihdr[8] = 8;
  ihdr[9] = 6;
  ihdr[10] = 0;
  ihdr[11] = 0;
  ihdr[12] = 0;

  return Buffer.concat([sig, makeChunk('IHDR', ihdr), makeChunk('IDAT', compressed), makeChunk('IEND', Buffer.alloc(0))]);
}

// Pixel shader for PromptsOne logo: gradient background + white "P" + yellow spark
function getLogoPixel(x, y, w, h) {
  const nx = x / w;
  const ny = y / h;
  const cx = 0.5;
  const cy = 0.5;

  // Rounded rectangle distance
  const r = 0.22;
  const dx = Math.max(Math.abs(nx - cx) - (0.5 - r), 0);
  const dy = Math.max(Math.abs(ny - cy) - (0.5 - r), 0);
  const dist = Math.sqrt(dx * dx + dy * dy);

  if (dist > r) {
    return [0, 0, 0, 0]; // transparent outside rounded rect
  }

  // Linear gradient: #2563eb (37, 99, 235) to #8b5cf6 (139, 92, 246)
  const gradT = (nx + (1 - ny)) / 2;
  let rCol = Math.round(37 + (139 - 37) * gradT);
  let gCol = Math.round(99 + (92 - 99) * gradT);
  let bCol = Math.round(235 + (246 - 235) * gradT);

  // Sparkle star at top-right (center around nx: 0.78, ny: 0.22)
  const sx = Math.abs(nx - 0.78);
  const sy = Math.abs(ny - 0.22);
  if ((sx < 0.08 && sy < 0.02) || (sy < 0.08 && sx < 0.02) || (sx + sy < 0.05)) {
    return [251, 191, 36, 255]; // amber spark
  }

  // Draw Letter 'P'
  // Stem: x from 0.32 to 0.43, y from 0.24 to 0.76
  const inStem = nx >= 0.32 && nx <= 0.43 && ny >= 0.24 && ny <= 0.76;

  // Top horizontal bar: x from 0.32 to 0.56, y from 0.24 to 0.35
  const inTopBar = nx >= 0.32 && nx <= 0.56 && ny >= 0.24 && ny <= 0.35;

  // Middle horizontal bar: x from 0.32 to 0.56, y from 0.44 to 0.55
  const inMidBar = nx >= 0.32 && nx <= 0.56 && ny >= 0.44 && ny <= 0.55;

  // Loop curve: center at (0.56, 0.395), outer radius ~0.155, inner radius ~0.045, right half only
  const cdx = nx - 0.56;
  const cdy = ny - 0.395;
  const loopDist = Math.sqrt(cdx * cdx + cdy * cdy);
  const inLoop = cdx >= 0 && loopDist <= 0.155 && loopDist >= 0.045 && ny >= 0.24 && ny <= 0.55;

  if (inStem || inTopBar || inMidBar || inLoop) {
    return [255, 255, 255, 255]; // white letter P
  }

  return [rCol, gCol, bCol, 255];
}

const png48 = createPng(48, 48, getLogoPixel);
fs.writeFileSync('public/favicon-48x48.png', png48);
console.log('Generated public/favicon-48x48.png');

const png180 = createPng(180, 180, getLogoPixel);
fs.writeFileSync('public/apple-touch-icon.png', png180);
console.log('Generated public/apple-touch-icon.png');

const png512 = createPng(512, 512, getLogoPixel);
fs.writeFileSync('public/favicon.png', png512);
console.log('Generated public/favicon.png');

// 3. Generate standard ICO file wrapping the 48x48 PNG (PNG-in-ICO standard)
function createIco(pngBuffer) {
  const icoHeader = Buffer.alloc(6);
  icoHeader.writeUInt16LE(0, 0); // Reserved
  icoHeader.writeUInt16LE(1, 2); // Type 1 = ICO
  icoHeader.writeUInt16LE(1, 4); // 1 Image

  const icoEntry = Buffer.alloc(16);
  icoEntry.writeUInt8(48, 0);  // Width
  icoEntry.writeUInt8(48, 1);  // Height
  icoEntry.writeUInt8(0, 2);   // Color palette (0 = no palette)
  icoEntry.writeUInt8(0, 3);   // Reserved
  icoEntry.writeUInt16LE(1, 4); // Color planes
  icoEntry.writeUInt16LE(32, 6); // Bits per pixel
  icoEntry.writeUInt32LE(pngBuffer.length, 8); // Image byte size
  icoEntry.writeUInt32LE(22, 12); // Offset to image data (6 header + 16 entry = 22)

  return Buffer.concat([icoHeader, icoEntry, pngBuffer]);
}

const icoData = createIco(png48);
fs.writeFileSync('public/favicon.ico', icoData);
console.log('Generated public/favicon.ico');
