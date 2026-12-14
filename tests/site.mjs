import { chromium } from "playwright-core";
import assert from "node:assert/strict";

const url = process.env.PLAYGROUND_URL || "http://127.0.0.1:4173/";
const browser = await chromium.launch({ channel: process.env.BROWSER || "chrome" });
const errors = [];
try {
  for (const [width, height] of [[320, 640], [390, 844], [1366, 768]]) {
    for (const colorScheme of ["light", "dark"]) {
      const page = await browser.newPage({ viewport: {width, height}, colorScheme, reducedMotion: "reduce" });
      page.setDefaultTimeout(8000);
      page.on("console", message => {
        if (message.type() === "error") errors.push(message.text());
      });
      page.on("pageerror", error => errors.push(error.message));
      page.on("response", response => {
        if (!response.ok() && response.status() >= 400) errors.push(response.status() + " " + response.url());
      });
      const press = key => page.keyboard.press(key);
      const el = selector => page.locator(selector);
      async function tabTo(selector) {
        for (let i = 0; i < 65; i++) {
          if (await page.evaluate(s => document.activeElement.matches(s), selector)) return;
          await press("Tab");
        }
        throw new Error("Could not tab to " + selector);
      }
      const focused = async selector => assert.ok(await el(selector + ":focus").count(), "Expected focus on " + selector);
      await page.goto(url);
      await el(".cm-content").waitFor();
      await page.evaluate(() => document.fonts.ready);
      assert.equal(await el("html").getAttribute("data-theme"), colorScheme);
      const creator = page.getByRole("link", { name: "Nishant Yadav on LinkedIn (opens in a new tab)" });
      assert.ok(await creator.isVisible());
      assert.equal(await creator.getAttribute("href"), "https://www.linkedin.com/in/nishant-sy/");
      assert.equal(await creator.getAttribute("target"), "_blank");
      assert.equal(await creator.getAttribute("rel"), "noopener noreferrer");
      assert.ok(await creator.locator("svg").isVisible());
      assert.ok(await page.evaluate(() => matchMedia("(prefers-reduced-motion: reduce)").matches));
      for (const asset of ["/favicon.svg", "/social.png"]) {
        assert.ok((await page.request.get(new URL(asset, url).href)).ok());
      }
      await press("Tab");
      await focused(".brand");
      if (width < 780) {
        await press("Tab");
        await focused(".menu");
        await press("Enter");
        await press("Tab");
        await focused(".links a:first-child");
        await press("Escape");
        await focused(".menu");
      }
      await tabTo(".theme");
      await press("Space");
      assert.notEqual(await el("html").getAttribute("data-theme"), colorScheme);
      await press("Space");
      await tabTo(".actions a");
      await press("Enter");
      await tabTo(".cm-content");
      const before = await el(".cm-content").innerText();
      await press("Tab");
      await focused(".output");
      await press("Shift+Tab");
      await focused(".cm-content");
      await press("Control+Enter");
      await el(".stamp.success").waitFor();
      assert.equal(await el(".cm-content").innerText(), before);
      assert.equal(await el(".stamp").evaluate(e => getComputedStyle(e).animationName), "none");
      await tabTo(".drawer");
      await press("Enter");
      await el("#inspection td").first().waitFor();
      await press("Tab");
      await press("ArrowRight");
      await el(".tree").waitFor();
      await press("ArrowLeft");
      await press("Shift+Tab");
      await press("Space");
      await tabTo(".topics button");
      for (let i = 0; i < 7; i++) {
        if (i) await press("Tab");
        await press("Enter");
        assert.equal(await el(".topics [aria-pressed=true]").innerText(), await el(".lesson h3").innerText());
        assert.ok(await el(".snippet pre").evaluate(e => e.scrollWidth <= e.clientWidth + 1), "Snippet clipped");
      }
      await tabTo(".try");
      for (let i = 1; i < 6; i++) {
        await press("Tab");
        await focused(".try");
      }
      await press("End");
      await el("footer").waitFor();
      // The decorative waves intentionally extend beyond the header. Check its content.
      const clipped = await page.evaluate(() => [...document.querySelectorAll("body,nav,.intro,main,section,article,.panel,.row,footer")]
        .filter(e => e.scrollWidth > e.clientWidth + 1).map(e => e.className || e.tagName));
      assert.deepEqual(clipped, []);
      assert.equal(await el(".errors .row").count(), 5);
      assert.match(await el("footer").textContent(), /Nishant Yadav/);
      assert.equal(await el("footer a").getAttribute("href"), "https://bhailang.js.org/");
      console.log(width, colorScheme, "keyboard, reduced motion and layout passed");
      await page.close();
    }
  }
  assert.deepEqual(errors, []);
  console.log("No console errors, exceptions or HTTP errors");
} finally {
  await browser.close();
}
