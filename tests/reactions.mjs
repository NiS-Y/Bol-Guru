import assert from "node:assert/strict";
import { chromium } from "playwright-core";

const browser = await chromium.launch({ channel: process.env.BROWSER || "chrome" });
try {
  const page = await browser.newPage({ viewport: { width: 1280, height: 780 }, colorScheme: "light", reducedMotion: "no-preference" });
  const errors = [];
  page.on("pageerror", error => errors.push(error.message));
  page.on("console", message => { if (message.type() === "error") errors.push(message.text()); });
  page.setDefaultTimeout(10000);
  await page.goto((process.env.PLAYGROUND_URL || "http://127.0.0.1:5173/") + "#playground");
  const el = selector => page.locator(selector);
  const stamp = el(".stamp");
  const state = name => el(".status[data-state=" + name + "]").waitFor();
  async function edit(body) {
    await el(".cm-content").click();
    await page.keyboard.press("Control+a");
    await page.keyboard.insertText("class shuru\n" + body + "\nchhutti");
  }
  async function capture(name) {
    await page.evaluate(() => document.fonts.ready);
    await el("#playground").evaluate(node => node.scrollIntoView());
    await page.mouse.move(0, 0);
    if (process.env.SHOTS) await page.screenshot({ path: process.env.SHOTS + "/teacher-" + name + ".png" });
  }
  await el(".cm-content").waitFor();
  await page.evaluate(() => {
    window.stamps = 0;
    document.addEventListener("animationstart", e => {
      if (e.animationName === "stamp-in") window.stamps++;
    });
  });
  await edit('  maan lo marks = 80;\n  likho "Marks: ", marks;\n  likho marks / 0;');
  await el(".run").click();
  await state("Error");
  assert.equal(await stamp.innerText(), "Kar di na galti!");
  assert.equal(await el(".printed").innerText(), "Marks: 80");
  assert.match(await el(".output .problem").innerText(), /Line 4, column 15[\s\S]*Zero se divide[\s\S]*Cannot divide/);
  assert.equal(await el(".reaction[aria-live=polite][aria-atomic=true] .stamp").count(), 1);
  assert.equal(await el('[role=log] .stamp, [role=alert] .stamp').count(), 0);
  await stamp.evaluate(node => Promise.all(node.getAnimations().map(a => a.finished)));
  await capture("error");
  assert.equal(await page.evaluate(() => window.stamps), 1);
  await page.emulateMedia({ reducedMotion: "reduce" });
  await el(".auto").click();
  await state("Paused");
  assert.equal(await stamp.count(), 0);
  await state("Error");
  assert.equal(await stamp.innerText(), "Phir wahi galti!");
  await el(".theme").click();
  await edit('  maan lo marks = 80;\n  likho "Marks: ", marks;\n  likho "Grade: A";');
  await el(".auto").click();
  await state("Finished");
  assert.equal(await stamp.innerText(), "Shabash!");
  assert.equal(await stamp.evaluate(node => getComputedStyle(node).animationName), "none");
  await capture("success");
  await page.getByText("Clear", { exact:true }).click();
  assert.equal(await stamp.count(), 0);
  await page.setViewportSize({ width: 360, height: 800 });
  await edit('likho poochho "Naam?";');
  await el(".run").click();
  await state("Waiting");
  assert.equal(await stamp.count(), 0);
  await el(".stop").click();
  await state("Stopped");
  assert.equal(await stamp.count(), 0);
  await edit("likho 5;");
  await el(".run").click();
  await state("Finished");
  assert.equal(await stamp.innerText(), "Shabash!");
  await el(".theme").click();
  for (const name of ["a", "b", "c"]) {
    await edit("likho " + name + ";");
    await el(".run").click();
    await state("Error");
    assert.ok(await el(".output").evaluate(node => node.scrollWidth <= node.clientWidth));
  }
  assert.equal(await stamp.innerText().then(text => text.replaceAll("\n", " ")), "Copy check ho gayi, gadbad mil gayi!");
  assert.equal(await page.evaluate(() => window.stamps), 1);
  assert.deepEqual(errors, []);
  console.log("Reaction checks passed");
} finally {
  await browser.close();
}
