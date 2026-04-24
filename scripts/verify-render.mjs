import { chromium } from "playwright";
import { PNG } from "pngjs";
import fs from "node:fs/promises";

const targets = [
  { name: "desktop", width: 1440, height: 900 },
  { name: "mobile", width: 390, height: 844 }
];

const url = process.env.GAME_URL ?? "http://127.0.0.1:5173/";
const browser = await chromium.launch();

try {
  await fs.mkdir("artifacts", { recursive: true });

  for (const target of targets) {
    const page = await browser.newPage({ viewport: { width: target.width, height: target.height } });
    await page.goto(url, { waitUntil: "networkidle" });
    await page.waitForSelector("#game-canvas");
    await page.waitForTimeout(1200);

    const file = `artifacts/${target.name}.png`;
    const buffer = await page.screenshot({ path: file, fullPage: true });
    const png = PNG.sync.read(buffer);
    const stats = samplePixels(png);

    if (stats.uniqueColors < 35 || stats.brightPixels < 150) {
      throw new Error(
        `${target.name} render looks blank: ${stats.uniqueColors} colors, ${stats.brightPixels} bright pixels`
      );
    }

    const canvasBox = await page.locator("#game-canvas").boundingBox();
    if (!canvasBox || canvasBox.width < target.width * 0.95 || canvasBox.height < target.height * 0.95) {
      throw new Error(`${target.name} canvas is not full viewport`);
    }

    console.log(
      `${target.name}: screenshot=${file}, uniqueColors=${stats.uniqueColors}, brightPixels=${stats.brightPixels}`
    );
    await page.close();
  }
} finally {
  await browser.close();
}

function samplePixels(png) {
  const colors = new Set();
  let brightPixels = 0;
  const stepX = Math.max(1, Math.floor(png.width / 80));
  const stepY = Math.max(1, Math.floor(png.height / 80));

  for (let y = 0; y < png.height; y += stepY) {
    for (let x = 0; x < png.width; x += stepX) {
      const index = (png.width * y + x) * 4;
      const r = png.data[index];
      const g = png.data[index + 1];
      const b = png.data[index + 2];
      const bucket = `${Math.floor(r / 16)}-${Math.floor(g / 16)}-${Math.floor(b / 16)}`;
      colors.add(bucket);
      if (r + g + b > 180) brightPixels += 1;
    }
  }

  return {
    uniqueColors: colors.size,
    brightPixels
  };
}
