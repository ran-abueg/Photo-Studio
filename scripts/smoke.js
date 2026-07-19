// Booth smoke test: landing → booth → fake camera → capture 4 → review → editor → export
const { chromium } = require("playwright");
const path = require("path");

const SHOTS = path.join(__dirname, "..", ".smoke-shots");

(async () => {
  const browser = await chromium.launch({
    channel: "msedge",
    args: [
      "--use-fake-ui-for-media-stream",
      "--use-fake-device-for-media-stream",
    ],
  });
  const ctx = await browser.newContext({
    viewport: { width: 1440, height: 900 },
    permissions: ["camera"],
  });
  const page = await ctx.newPage();
  const errors = [];
  page.on("pageerror", (e) => errors.push(`pageerror: ${e.message}`));
  page.on("console", (m) => {
    if (m.type() === "error") errors.push(`console: ${m.text()}`);
  });

  // 1. Landing
  await page.goto("http://localhost:3001", { waitUntil: "networkidle" });
  await page.screenshot({ path: `${SHOTS}/1-landing.png`, fullPage: true });
  console.log("landing title:", await page.title());

  // 2. Booth — camera ready?
  await page.getByRole("link", { name: "Enter the booth" }).click();
  await page.waitForURL("**/booth");
  const shutter = page.getByRole("button", { name: "Start capture" });
  await shutter.waitFor({ state: "visible" });
  // wait for camera ready (button enabled)
  await page.waitForFunction(
    () => !document.querySelector('button[aria-label="Start capture"]').disabled,
    null,
    { timeout: 15000 },
  );
  await page.screenshot({ path: `${SHOTS}/2-booth-ready.png` });
  console.log("camera ready, starting sequence");

  // 3. Capture sequence (~4 * (3s + pauses) ≈ 20s)
  await shutter.click();
  await page.getByRole("button", { name: "Style my strip" }).waitFor({
    state: "visible",
    timeout: 40000,
  });
  await page.screenshot({ path: `${SHOTS}/3-review.png` });
  console.log("review reached, 4 photos captured");

  // 4. Editor
  await page.getByRole("button", { name: "Style my strip" }).click();
  await page.locator("canvas").first().waitFor({ state: "visible", timeout: 20000 });
  await page.waitForTimeout(1500); // let images render into konva
  await page.screenshot({ path: `${SHOTS}/4-editor.png` });

  // apply a filter + theme + sticker
  await page.getByRole("button", { name: "Noir", exact: true }).click();
  await page.getByRole("button", { name: "Film frame" }).click();
  await page.getByRole("button", { name: "Add ✨ sticker" }).click();
  await page.getByRole("button", { name: "Add text" }).click();
  await page.waitForTimeout(800);
  await page.screenshot({ path: `${SHOTS}/5-editor-styled.png` });
  console.log("filter/theme/sticker/text applied");

  // 5. Download PNG → verify export dimensions
  const [download] = await Promise.all([
    page.waitForEvent("download", { timeout: 20000 }),
    page.getByRole("button", { name: "Download PNG" }).click(),
  ]);
  const file = `${SHOTS}/exported-strip.png`;
  await download.saveAs(file);
  const { execSync } = require("child_process");
  const fs = require("fs");
  const buf = fs.readFileSync(file);
  // PNG IHDR: width @16, height @20
  const w = buf.readUInt32BE(16);
  const h = buf.readUInt32BE(20);
  console.log(`exported PNG: ${w}x${h} (${(buf.length / 1024 / 1024).toFixed(2)}MB)`);

  // 6. Share flow — should now succeed against the live Supabase project
  await page.getByRole("button", { name: "Get share link" }).click();
  await page.getByText("Your strip is live").waitFor({ state: "visible", timeout: 30000 });
  const shareUrl = await page.locator("input[readonly]").inputValue();
  console.log("share link:", shareUrl);
  await page.screenshot({ path: `${SHOTS}/6-share-success.png` });

  // 6b. Visit the share page like a stranger (fresh context = no state)
  const anon = await browser.newContext();
  const anonPage = await anon.newPage();
  const resp = await anonPage.goto(shareUrl, { waitUntil: "networkidle" });
  console.log("share page status:", resp.status());
  const ogImage = await anonPage
    .locator('meta[property="og:image"]')
    .getAttribute("content");
  console.log("og:image:", ogImage);
  const imgOk = await anonPage.evaluate(async () => {
    const img = document.querySelector("img");
    return img && img.naturalWidth > 0
      ? `${img.naturalWidth}x${img.naturalHeight}`
      : "IMAGE FAILED";
  });
  console.log("strip image on share page:", imgOk);
  await anonPage.screenshot({ path: `${SHOTS}/6b-share-page.png` });
  await anon.close();

  // 7. 404 share page
  await page.goto("http://localhost:3001/s/nonexist00");
  await page.screenshot({ path: `${SHOTS}/7-share-404.png` });

  console.log("page errors:", errors.length ? errors : "none");
  await browser.close();
})().catch((e) => {
  console.error("SMOKE FAILED:", e.message);
  process.exit(1);
});
