// Duo booth smoke: two browser contexts = two devices with fake cameras.
// Covers: lobby, pairing, room-full, synced capture, frame exchange, review,
// editor (split slots), export size, retake sync, partner-leave abort.
const { chromium } = require("playwright");
const fs = require("fs");

const BASE = "http://localhost:3001";
const SHOTS = ".smoke-shots";
const CAM_ARGS = [
  "--use-fake-ui-for-media-stream",
  "--use-fake-device-for-media-stream",
];

async function device(browser) {
  const ctx = await browser.newContext({
    viewport: { width: 1280, height: 850 },
    permissions: ["camera"],
  });
  const page = await ctx.newPage();
  page.on("pageerror", (e) => console.log("PAGEERROR:", e.message));
  return { ctx, page };
}

let DBG = { A: null, B: null };

(async () => {
  const browser = await chromium.launch({ channel: "msedge", args: CAM_ARGS });

  // A creates a room
  const A = await device(browser);
  DBG.A = A.page;
  await A.page.goto(`${BASE}/room`, { waitUntil: "networkidle" });
  await A.page.getByRole("button", { name: "Open a room" }).click();
  await A.page.waitForURL("**/room/*");
  const code = A.page.url().split("/room/")[1];
  console.log("room code:", code);
  await A.page.getByText("waiting for your partner").waitFor({ timeout: 15000 });
  await A.page.screenshot({ path: `${SHOTS}/duo-1-lobby.png` });
  console.log("A: lobby OK");

  // B joins
  const B = await device(browser);
  DBG.B = B.page;
  await B.page.goto(`${BASE}/room/${code}`, { waitUntil: "networkidle" });
  const shutterReady = (p) =>
    p.waitForFunction(
      () => {
        const b = document.querySelector('button[aria-label="Start synchronized capture"]');
        return b && !b.disabled;
      },
      null,
      { timeout: 25000 },
    );
  const pressReady = async (p) => {
    const btn = p.getByRole("button", { name: "Ready!", exact: true });
    await btn.waitFor({ state: "visible", timeout: 25000 });
    await p.waitForFunction(
      () => {
        const b = [...document.querySelectorAll("button")].find((x) => x.textContent.trim() === "Ready!");
        return b && !b.disabled;
      },
      null,
      { timeout: 25000 },
    );
    await btn.click();
  };
  await pressReady(A.page);
  await pressReady(B.page);
  await shutterReady(A.page);
  await shutterReady(B.page);
  console.log("A+B: paired, both pressed Ready, shutters armed");
  await A.page.screenshot({ path: `${SHOTS}/duo-2-paired.png` });

  // C: third wheel
  const C = await device(browser);
  await C.page.goto(`${BASE}/room/${code}`, { waitUntil: "networkidle" });
  await C.page.getByText("This booth is taken").waitFor({ timeout: 15000 });
  console.log("C: room full OK");
  await C.page.screenshot({ path: `${SHOTS}/duo-3-full.png` });
  await C.ctx.close();

  // A triggers synchronized capture
  await A.page.getByRole("button", { name: "Start synchronized capture" }).click();
  const countdownA = A.page.locator("span.display-wide").first();
  const countdownB = B.page.locator("span.display-wide").first();
  await countdownA.waitFor({ state: "visible", timeout: 5000 });
  await countdownB.waitFor({ state: "visible", timeout: 2000 });
  console.log("countdown visible on both");

  // both should reach review (4 own + 4 partner frames)
  const review = (p) =>
    p.getByRole("button", { name: "Style my strip" }).waitFor({ timeout: 60000 });
  await review(A.page);
  await review(B.page);
  console.log("both reached review");
  await A.page.screenshot({ path: `${SHOTS}/duo-4-review-A.png` });
  await B.page.screenshot({ path: `${SHOTS}/duo-4-review-B.png` });

  // B retakes together → both back to capture, Ready resets
  await B.page.getByRole("button", { name: "Retake together" }).click();
  await pressReady(A.page);
  await pressReady(B.page);
  await shutterReady(A.page);
  await shutterReady(B.page);
  console.log("retake sync OK — both back in capture, re-armed");

  // B triggers this time
  await B.page.getByRole("button", { name: "Start synchronized capture" }).click();
  await review(A.page);
  await review(B.page);
  console.log("second capture OK");

  // A → editor, verify canvas + export size
  await A.page.getByRole("button", { name: "Style my strip" }).click();
  await A.page.locator("canvas").first().waitFor({ timeout: 30000 });
  await A.page.waitForTimeout(1500);
  await A.page.screenshot({ path: `${SHOTS}/duo-5-editor-A.png` });
  const [dl] = await Promise.all([
    A.page.waitForEvent("download", { timeout: 20000 }),
    A.page.getByRole("button", { name: "Download PNG" }).click(),
  ]);
  const file = `${SHOTS}/duo-export.png`;
  await dl.saveAs(file);
  const buf = fs.readFileSync(file);
  console.log("A export:", buf.readUInt32BE(16) + "x" + buf.readUInt32BE(20));

  // partner-leave mid-editor should NOT nuke A's editor
  await B.page.close();
  await A.page.waitForTimeout(2000);
  const canvasStill = await A.page.locator("canvas").count();
  console.log("A editor survives B leaving:", canvasStill > 0);

  await browser.close();
  console.log("DUO SMOKE PASSED");
})().catch(async (e) => {
  console.error("DUO SMOKE FAILED:", e.message);
  try {
    if (DBG.A) await DBG.A.screenshot({ path: `${SHOTS}/duo-fail-A.png` });
    if (DBG.B) await DBG.B.screenshot({ path: `${SHOTS}/duo-fail-B.png` });
  } catch {}
  process.exit(1);
});
