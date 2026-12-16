import sharp from 'sharp';
import fs from 'fs';

async function convert() {
  if (fs.existsSync('public/logo.png')) {
    await sharp('public/logo.png')
      .webp({ quality: 90 })
      .toFile('public/logo.webp');
    console.log('Created public/logo.webp');
  }

  if (fs.existsSync('public/apple-touch-icon.png')) {
    await sharp('public/apple-touch-icon.png')
      .webp({ quality: 90 })
      .toFile('public/apple-touch-icon.webp');
    console.log('Created public/apple-touch-icon.webp');
  }
}

convert().catch(console.error);
