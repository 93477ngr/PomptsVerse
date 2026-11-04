import fs from 'fs';
import zlib from 'zlib';

// 1. Decode indexed or direct PNG to raw RGBA
function decodePngToRgba(buf) {
  let offset = 8;
  let width = 0;
  let height = 0;
  let colorType = 6;
  let plte = null;
  let trns = null;
  const idatChunks = [];

  while (offset < buf.length) {
    const length = buf.readUInt32BE(offset);
    const type = buf.toString('ascii', offset + 4, offset + 8);
    if (type === 'IHDR') {
      width = buf.readUInt32BE(offset + 8);
      height = buf.readUInt32BE(offset + 12);
      colorType = buf[offset + 17];
    } else if (type === 'PLTE') {
      plte = buf.subarray(offset + 8, offset + 8 + length);
    } else if (type === 'tRNS') {
      trns = buf.subarray(offset + 8, offset + 8 + length);
    } else if (type === 'IDAT') {
      idatChunks.push(buf.subarray(offset + 8, offset + 8 + length));
    }
    offset += 12 + length;
  }

  const decompressed = zlib.inflateSync(Buffer.concat(idatChunks));
  const rgba = Buffer.alloc(width * height * 4);

  if (colorType === 3 && plte) {
    // Indexed color
    const rowSize = width + 1;
    for (let y = 0; y < height; y++) {
      for (let x = 0; x < width; x++) {
        const colorIdx = decompressed[y * rowSize + 1 + x];
        const r = plte[colorIdx * 3];
        const g = plte[colorIdx * 3 + 1];
        const b = plte[colorIdx * 3 + 2];
        const a = trns && colorIdx < trns.length ? trns[colorIdx] : 255;
        const outIdx = (y * width + x) * 4;
        rgba[outIdx] = r;
        rgba[outIdx + 1] = g;
        rgba[outIdx + 2] = b;
        rgba[outIdx + 3] = a;
      }
    }
  } else if (colorType === 6) {
    // RGBA
    const rowSize = width * 4 + 1;
    for (let y = 0; y < height; y++) {
      for (let x = 0; x < width; x++) {
        const inIdx = y * rowSize + 1 + x * 4;
        const outIdx = (y * width + x) * 4;
        rgba[outIdx] = decompressed[inIdx];
        rgba[outIdx + 1] = decompressed[inIdx + 1];
        rgba[outIdx + 2] = decompressed[inIdx + 2];
        rgba[outIdx + 3] = decompressed[inIdx + 3];
      }
    }
  } else {
    throw new Error('Unsupported PNG colorType: ' + colorType);
  }

  return { width, height, rgba };
}

// 2. High quality box downsampler (preserves alpha & smooth edges)
function resizeRgba(src, srcW, srcH, dstW, dstH) {
  const dst = Buffer.alloc(dstW * dstH * 4);
  const xRatio = srcW / dstW;
  const yRatio = srcH / dstH;

  for (let dy = 0; dy < dstH; dy++) {
    const syStart = Math.floor(dy * yRatio);
    const syEnd = Math.min(Math.ceil((dy + 1) * yRatio), srcH);
    for (let dx = 0; dx < dstW; dx++) {
      const sxStart = Math.floor(dx * xRatio);
      const sxEnd = Math.min(Math.ceil((dx + 1) * xRatio), srcW);
      
      let totalR = 0, totalG = 0, totalB = 0, totalA = 0, count = 0;
      for (let sy = syStart; sy < syEnd; sy++) {
        for (let sx = sxStart; sx < sxEnd; sx++) {
          const idx = (sy * srcW + sx) * 4;
          const a = src[idx + 3];
          totalR += src[idx] * (a / 255);
          totalG += src[idx + 1] * (a / 255);
          totalB += src[idx + 2] * (a / 255);
          totalA += a;
          count++;
        }
      }
      const outIdx = (dy * dstW + dx) * 4;
      if (totalA > 0) {
        dst[outIdx] = Math.round((totalR / totalA) * 255);
        dst[outIdx + 1] = Math.round((totalG / totalA) * 255);
        dst[outIdx + 2] = Math.round((totalB / totalA) * 255);
        dst[outIdx + 3] = Math.round(totalA / count);
      } else {
        dst[outIdx] = 0;
        dst[outIdx + 1] = 0;
        dst[outIdx + 2] = 0;
        dst[outIdx + 3] = 0;
      }
    }
  }
  return dst;
}

// 3. Encode RGBA Buffer to standard PNG
function encodeRgbaToPng(rgba, width, height) {
  const rowSize = width * 4 + 1;
  const raw = Buffer.alloc(rowSize * height);
  for (let y = 0; y < height; y++) {
    raw[y * rowSize] = 0; // Filter: None
    for (let x = 0; x < width; x++) {
      const inIdx = (y * width + x) * 4;
      const outIdx = y * rowSize + 1 + x * 4;
      raw[outIdx] = rgba[inIdx];
      raw[outIdx + 1] = rgba[inIdx + 1];
      raw[outIdx + 2] = rgba[inIdx + 2];
      raw[outIdx + 3] = rgba[inIdx + 3];
    }
  }
  const compressed = zlib.deflateSync(raw, { level: 9 });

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

  return Buffer.concat([
    sig,
    makeChunk('IHDR', ihdr),
    makeChunk('IDAT', compressed),
    makeChunk('IEND', Buffer.alloc(0))
  ]);
}

// 4. Generate standard multi-resolution ICO file (wrapping 48x48 PNG)
function createIco(pngBuffer) {
  const icoHeader = Buffer.alloc(6);
  icoHeader.writeUInt16LE(0, 0); // Reserved
  icoHeader.writeUInt16LE(1, 2); // Type 1 = ICO
  icoHeader.writeUInt16LE(1, 4); // 1 Image

  const icoEntry = Buffer.alloc(16);
  icoEntry.writeUInt8(48, 0);  // Width (0 = 256, 48 = 48)
  icoEntry.writeUInt8(48, 1);  // Height
  icoEntry.writeUInt8(0, 2);   // Color palette
  icoEntry.writeUInt8(0, 3);   // Reserved
  icoEntry.writeUInt16LE(1, 4); // Color planes
  icoEntry.writeUInt16LE(32, 6); // Bits per pixel
  icoEntry.writeUInt32LE(pngBuffer.length, 8); // Image byte size
  icoEntry.writeUInt32LE(22, 12); // Offset to image data (6 header + 16 entry = 22)

  return Buffer.concat([icoHeader, icoEntry, pngBuffer]);
}

// Read the official source logo
const logoFile = 'public/logo.png';
if (!fs.existsSync(logoFile)) {
  console.error('Error: public/logo.png does not exist');
  process.exit(1);
}

const logoRaw = fs.readFileSync(logoFile);
const decoded = decodePngToRgba(logoRaw);
console.log(`Decoded source logo: ${decoded.width}x${decoded.height}`);

// Generate favicon-48x48.png (Google Search exact specification)
const rgba48 = resizeRgba(decoded.rgba, decoded.width, decoded.height, 48, 48);
const png48 = encodeRgbaToPng(rgba48, 48, 48);
fs.writeFileSync('public/favicon-48x48.png', png48);
console.log('Generated public/favicon-48x48.png (' + png48.length + ' bytes)');

// Generate apple-touch-icon.png (180x180)
const rgba180 = resizeRgba(decoded.rgba, decoded.width, decoded.height, 180, 180);
const png180 = encodeRgbaToPng(rgba180, 180, 180);
fs.writeFileSync('public/apple-touch-icon.png', png180);
console.log('Generated public/apple-touch-icon.png (' + png180.length + ' bytes)');

// Generate favicon.png (512x512 PWA icon)
const rgba512 = resizeRgba(decoded.rgba, decoded.width, decoded.height, 512, 512);
const png512 = encodeRgbaToPng(rgba512, 512, 512);
fs.writeFileSync('public/favicon.png', png512);
console.log('Generated public/favicon.png (' + png512.length + ' bytes)');

// Generate favicon.ico wrapping the 48x48 PNG
const ico = createIco(png48);
fs.writeFileSync('public/favicon.ico', ico);
console.log('Generated public/favicon.ico (' + ico.length + ' bytes)');

// Generate favicon.svg embedding the crisp official logo as high-res vector wrapper
const b64 = logoRaw.toString('base64');
const svgContent = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${decoded.width} ${decoded.height}" width="100%" height="100%">
  <image href="data:image/png;base64,${b64}" width="${decoded.width}" height="${decoded.height}" />
</svg>`;
fs.writeFileSync('public/favicon.svg', svgContent);
console.log('Generated public/favicon.svg (' + svgContent.length + ' bytes)');
