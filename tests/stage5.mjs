import { chromium } from "playwright-core";
import assert from "node:assert/strict";

const browser = await chromium.launch({ channel: process.env.BROWSER || "chrome" });
try {
  const page = await browser.newPage({
    viewport: { width: 1320, height: 1080 }, colorScheme: "light", reducedMotion: "reduce",
  });
  const errors = [];
  page.on("console", message => { if (message.type() === "error") errors.push(message.text()); });
  page.on("pageerror", e => errors.push(e.message));
  page.setDefaultTimeout(7000);
  await page.goto((process.env.PLAYGROUND_URL || "http://127.0.0.1:5173/") + "#playground");
  const el = selector => page.locator(selector);
  const state = status => page.getByRole("status").filter({ hasText: status }).first().waitFor();
  async function edit(body) {
    await el(".cm-content").click();
    await page.keyboard.press("Control+a");
    await page.keyboard.insertText("class shuru\n" + body + "\nchhutti");
  }
  async function capture(name) {
    await page.evaluate(() => document.fonts.ready);
    await el("#playground").evaluate(e => e.scrollIntoView());
    await page.mouse.move(0,0);
    assert.ok(await page.evaluate(() => document.body.scrollWidth <= innerWidth));
    if (process.env.SHOTS) await page.screenshot({ path: process.env.SHOTS + "/stage5-" + name + ".png" });
  }
  await el(".cm-content").waitFor();
  assert.equal(await el(".drawer").getAttribute("aria-expanded"), "false");
  await el(".drawer").press("Enter");
  await el("td").first().waitFor();
  await el("#tab-Tokens").press("ArrowRight");
  await el(".tree").getByText("Program", { exact: true }).waitFor();
  await edit("likho 1");
  await el("#inspection .problem").waitFor();
  assert.match(await el("#inspection").innerText(), /Line 2/);
  await capture("syntax-error");
  await el("#tab-AST").press("ArrowLeft");
  await el("td").first().waitFor();
  await edit('maan lo naam = "Riya";\nmaan lo marks = 75;\nlikho "Namaste, ", naam;\nmarks += 5;\nlikho "Marks: ", marks;');
  await el("#inspection").getByText("marks", { exact: true }).first().waitFor();
  await el(".next").focus();
  for (let i = 0; i < 5; i++) {
    await page.keyboard.press("Enter");
    await state("Paused");
    assert.ok(await el(".next").evaluate(button => button === document.activeElement));
  }
  assert.equal(await el(".printed").innerText(), "Namaste, Riya");
  assert.deepEqual(await el(".variables dd").allTextContents(), ['"Riya"', "80"]);
  assert.match(await el(".current-line").innerText(), /Marks/);
  await capture("tokens");
  await el(".theme").click();
  await el("#tab-AST").click();
  await el(".tree").waitFor();
  await capture("ast");
  await page.setViewportSize({ width:390, height:900 });
  await capture("phone-dark");
  await el(".theme").click();
  await capture("phone-light");
  await edit("likho 9;");
  await state("Ready");
  assert.equal(await el(".current-line,.printed,.variables").count(), 0);
  await el(".drawer").click();
  await edit('maan lo x = poochho "Number?";\nlikho x;\nlikho 1 / 0;');
  await el(".auto").click();
  await el("input").waitFor();
  await el(".auto").click();
  await el("input").fill("12");
  await el("input").press("Enter");
  await state("Paused");
  assert.equal(await el(".variables dd").innerText(), "12");
  await el(".next").click();
  await state("Paused");
  await el(".next").click();
  await state("Error");
  assert.equal(await el(".printed").innerText(), "12");
  assert.match(await el(".error-line").innerText(), /1 \/ 0/);
  await edit("maan lo n = 0;\nratta jab tak (sahi) {\n n += 1;\n}");
  await el(".auto").click();
  await el(".variables dd").waitFor();
  await el(".auto").click();
  await state("Paused");
  const line = await el(".current-line").innerText();
  await page.waitForTimeout(5200);
  assert.equal(await el(".current-line").innerText(), line);
  await el(".next").click();
  await state("Paused");
  await el(".stop").click();
  await state("Stopped");
  assert.equal(await el(".current-line,.variables").count(), 0);
  await edit('likho poochho "Hello";');
  await el(".auto").click();
  await el("input").waitFor();
  await edit("likho 7;");
  await state("Ready");
  assert.equal(await el("input,.variables,.current-line").count(), 0);
  await el(".auto").click();
  await state("Finished");
  assert.equal(await el(".printed").innerText(), "7");
  assert.deepEqual(errors, []);
  console.log("Stage 5 browser checks passed");
} finally {
  await browser.close();
}
