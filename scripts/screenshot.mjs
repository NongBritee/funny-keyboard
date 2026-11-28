// Usage: npm run shot -- <name>   (dev server must be running on :3000)
// Saves docs/screenshots/<name>-start.png (start screen, once loaded) and
// docs/screenshots/<name>-play.png (after pressing Play and mashing keys),
// both at 1280x800.
import { chromium } from "playwright";
import { mkdir } from "node:fs/promises";

const name = process.argv[2] ?? "latest";
const url = process.env.APP_URL ?? "http://localhost:3000";
const keys = "asdfghjklqwertyuiopzxcvbnm1234567890".split("");
const dir = "docs/screenshots";

// Use the real GPU when we can (software WebGL is too slow for the animations);
// set SHOT_GL=swiftshader to force software rendering (e.g. on CI).
const gl =
  process.env.SHOT_GL === "swiftshader" || process.platform !== "win32"
    ? ["--use-angle=swiftshader", "--enable-unsafe-swiftshader"]
    : ["--use-angle=d3d11", "--enable-gpu", "--ignore-gpu-blocklist"];
const browser = await chromium.launch({
  args: ["--autoplay-policy=no-user-gesture-required", ...gl],
});
const page = await browser.newPage({ viewport: { width: 1280, height: 800 } });
const errors = [];
page.on("pageerror", (e) => errors.push(e.message));
page.on("console", (m) => m.type() === "error" && errors.push(m.text()));

await mkdir(dir, { recursive: true });
await page.goto(url, { waitUntil: "networkidle" });

// Start screen, after samples + models have loaded.
const play = page.getByRole("button", { name: /play/i });
await play.waitFor();
await page.waitForFunction(() => {
  const b = [...document.querySelectorAll("button")].find((x) => /play/i.test(x.textContent ?? ""));
  return b && !b.disabled;
}, null, { timeout: 30000 });
await page.waitForTimeout(400);
await page.screenshot({ path: `${dir}/${name}-start.png` });

// Play: press the button, then mash keys and tap a couple of spots.
await play.click({ force: true }); // the button gently "breathes", so skip the stability wait
await page.waitForTimeout(500);
for (let i = 0; i < 9; i++) {
  await page.keyboard.press(keys[Math.floor(Math.random() * keys.length)]);
  await page.waitForTimeout(110);
}
await page.mouse.click(300, 520);
await page.mouse.click(980, 300);
await page.waitForTimeout(650);
await page.screenshot({ path: `${dir}/${name}-play.png` });

await browser.close();
console.log(`Saved ${dir}/${name}-start.png and ${dir}/${name}-play.png`);
if (errors.length) console.log("Page errors:\n" + errors.join("\n"));
