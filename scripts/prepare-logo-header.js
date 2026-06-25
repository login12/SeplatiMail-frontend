/* eslint-disable @typescript-eslint/no-require-imports */
const path = require('path');
const fs = require('fs');
const sharp = require('sharp');

const appDir = path.join(__dirname, '..', 'app');
const input = [
  path.join(appDir, 'logo.png'),
  path.join(appDir, 'logo-header.png'),
].find((candidate) => fs.existsSync(candidate));
const output = path.join(__dirname, '..', 'app', 'logo-header.png');

async function main() {
  if (!input) {
    throw new Error('No logo source found. Expected app/logo.png or app/logo-header.png.');
  }

  const image = sharp(input).ensureAlpha();
  const metadata = await image.metadata();
  const { data } = await image.raw().toBuffer({ resolveWithObject: true });

  const width = metadata.width;
  const height = metadata.height;
  const channels = 4;
  let minX = width;
  let minY = height;
  let maxX = 0;
  let maxY = 0;

  for (let y = 0; y < height; y += 1) {
    for (let x = 0; x < width; x += 1) {
      const index = (y * width + x) * channels;
      const red = data[index];
      const green = data[index + 1];
      const blue = data[index + 2];
      const alpha = data[index + 3];
      const diff = Math.max(red, green, blue) - Math.min(red, green, blue);
      const isBackground = alpha === 0 || (red > 225 && green > 225 && blue > 225 && diff < 24);

      if (isBackground) {
        data[index + 3] = 0;
        continue;
      }

      minX = Math.min(minX, x);
      minY = Math.min(minY, y);
      maxX = Math.max(maxX, x);
      maxY = Math.max(maxY, y);
    }
  }

  const padding = 4;
  const left = Math.max(0, minX - padding);
  const top = Math.max(0, minY - padding);
  const extractWidth = Math.min(width - left, maxX - minX + 1 + padding * 2);
  const extractHeight = Math.min(height - top, maxY - minY + 1 + padding * 2);

  await sharp(data, { raw: { width, height, channels } })
    .extract({ left, top, width: extractWidth, height: extractHeight })
    .resize({ width: 192, height: 192, fit: 'contain' })
    .png()
    .toFile(output);

  console.log(`Generated ${path.relative(process.cwd(), output)}`);
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
