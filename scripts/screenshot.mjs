// Usage: npm run shot -- <name>   (dev server must be running on :3000)
// Opens the app, taps to unlock audio, mashes random keys, saves
// docs/screenshots/<name>.png at 1280x800.
import { chromium } from "playwright";
import { mkdir } from "node:fs/promises";

const name = process.argv[2] ?? "latest";
const url = process.env.APP_URL ?? "http://localhost:3000";
const keys = "asdfghjklqwertyuiopzxcvbnm1234567890".split("");

const browser = await chromium.launch({
  args: ["--autoplay-policy=no-user-gesture-required", "--use-angle=swiftshader", "--enable-unsafe-swiftshader"],
});
const page = await browser.newPage({ viewport: { width: 1280, height: 800 } });
const errors = [];
page.on("pageerror", (e) => errors.push(e.message));
page.on("console", (m) => m.type() === "error" && errors.push(m.text()));

await page.goto(url, { waitUntil: "networkidle" });
await page.waitForSelector("canvas");
await page.mouse.click(640, 400);
await page.waitForTimeout(1500); // samples + models load

for (let i = 0; i < 10; i++) {
  await page.keyboard.press(keys[Math.floor(Math.random() * keys.length)]);
  await page.waitForTimeout(120);
}
await page.waitForTimeout(1000);

await mkdir("docs/screenshots", { recursive: true });
const file = `docs/screenshots/${name}.png`;
await page.screenshot({ path: file });
await browser.close();

console.log(`Saved ${file}`);
if (errors.length) console.log("Page errors:\n" + errors.join("\n"));
