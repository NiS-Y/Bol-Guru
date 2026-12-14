import { chromium } from "playwright-core";
import assert from "node:assert/strict";

// With npm run dev running, use node tests/playground.mjs for a browser smoke test.
const browser = await chromium.launch({ channel: process.env.BROWSER || "chrome" });
try {
  const page = await browser.newPage({ viewport: { width: 1320, height: 1040 }, colorScheme: "light" });
  page.setDefaultTimeout(6000);
  const errors = [];
  page.on("console", message => { if (message.type() === "error") errors.push(message.text()); });
  page.on("pageerror", error => errors.push(error.message));
  await page.goto(process.env.PLAYGROUND_URL || "http://127.0.0.1:5173/");
  const code = page.locator(".cm-content");
  const run = page.locator(".run");
  const stop = page.locator(".stop");
  const wait = text => page.locator(".status", { hasText: text }).waitFor();
  const input = page.locator("input");
  const printed = page.locator(".printed");
  async function edit(body) {
    await code.click();
    await page.keyboard.press("Control+a");
    await page.keyboard.insertText("class shuru\n" + body + "\nchhutti");
    await run.click();
  }
  async function capture(name) {
    await page.evaluate(() => document.fonts.ready);
    await page.evaluate(() => window.scrollTo(0,0));
    assert.ok(await page.evaluate(() => document.body.scrollWidth <= innerWidth));
    if (process.env.SHOTS) {
      const prefix = process.env.SHOTS + "/guru-" + name;
      await page.screenshot({ path: prefix + ".png" });
      await page.screenshot({ path: prefix + "-full.png", fullPage: true });
    }
  }
  await code.waitFor();
  async function checkAlignment() {
    const first = await page.locator(".cm-line").first().boundingBox();
    const number = await page.locator(".cm-lineNumbers").getByText("1", { exact:true }).first().boundingBox();
    assert.ok(Math.abs(first.y - number.y) < 2);
  }
  await capture("desktop-light");
  await page.getByText("Open playground").click();
  await checkAlignment();
  await run.click();
  await wait("Finished");
  assert.deepEqual(await printed.allTextContents(), ["roll number 1", "roll number 2", "roll number 4", "roll number 5", "shabash!"]);
  await page.getByText("Clear", { exact: true }).click();
  assert.equal(await printed.count(), 0);
  assert.match(await code.textContent(), /roll number/);
  await edit('likho "<b>Hello</b>";\nlikho 1 / 0;');
  await wait("Error");
  assert.equal(await printed.textContent(), "<b>Hello</b>");
  assert.equal(await printed.locator("b").count(), 0);
  assert.equal(await page.locator(".error-line").textContent(), "likho 1 / 0;");
  await edit('likho poochho "Naam? ";');
  await input.waitFor();
  assert.ok(await run.isDisabled() && await stop.isEnabled());
  await stop.click();
  await wait("Stopped");
  assert.equal(await input.count(), 0);
  await edit("ratta jab tak (sahi) {}");
  await stop.click();
  await wait("Stopped");
  await edit('likho poochho "A" + poochho "B";');
  await input.fill("12");
  await input.press("Enter");
  await page.getByText("B", { exact:true }).waitFor();
  await input.fill("3");
  await input.press("Enter");
  await wait("Finished");
  assert.equal(await printed.textContent(), "15");
  const edited = await code.textContent();
  page.once("dialog", dialog => dialog.dismiss());
  await page.locator(".lesson .primary").click();
  assert.equal(await code.textContent(), edited);
  page.once("dialog", dialog => dialog.accept());
  await page.locator(".lesson .primary").click();
  assert.match(await code.textContent(), /Namaste/);
  await page.context().grantPermissions(["clipboard-read", "clipboard-write"]);
  for (const topic of await page.locator(".topics button").all()) {
    await topic.click();
    await page.locator(".snippet .copy").click();
    await page.locator(".snippet").getByText("Copied").waitFor();
    const copied = await page.evaluate(() => navigator.clipboard.readText());
    await page.locator(".lesson .primary").click();
    assert.equal(await code.innerText(), copied.replaceAll("\r\n", "\n"));
  }
  assert.equal(await page.locator(".try").count(), 6);
  for (const example of await page.locator(".try").all()) {
    await example.click();
    assert.match(await code.innerText(), /^class shuru[\s\S]+chhutti$/);
  }
  await page.locator(".theme").click();
  await page.reload();
  await code.waitFor();
  assert.equal(await page.locator("html").getAttribute("data-theme"), "dark");
  await capture("desktop-dark");
  await page.setViewportSize({ width:390, height:844 });
  await capture("phone-dark");
  await page.locator(".theme").click();
  await capture("phone-light");
  await page.locator(".menu").click();
  await page.locator(".links a[href='#syntax']").click();
  assert.equal(await page.locator(".links").isVisible(), false);
  await page.locator(".lesson .primary").click();
  await run.click();
  await wait("Finished");
  assert.equal(await printed.textContent(), "Namaste!");
  await checkAlignment();
  assert.ok(await page.evaluate(() => document.body.scrollWidth <= innerWidth));
  await page.evaluate(() => localStorage.removeItem("bol-guru-theme"));
  await page.emulateMedia({ colorScheme:"dark" });
  await page.reload();
  assert.equal(await page.locator("html").getAttribute("data-theme"), "dark");
  assert.deepEqual(errors, []);
  console.log("Browser checks passed");
} finally {
  await browser.close();
}
