const assert = require("node:assert/strict");
const path = require("node:path");
const { test } = require("node:test");
const { chromium } = require("playwright");

test("canvas lifecycle edge cases", async (t) => {
  const extension = path.resolve(__dirname, "..");
  const context = await chromium.launchPersistentContext("", {
    channel: "chromium",
    args: [
      `--disable-extensions-except=${extension}`,
      `--load-extension=${extension}`,
    ],
  });
  t.after(() => context.close());
  await context.route("**/*", (route) => route.fulfill({
    contentType: "text/html",
    body: '<main><canvas id="erdCanvas" width="640"></canvas></main>',
  }));

  const page = context.pages()[0];
  const canvas = page.locator("#erdCanvas");
  const openEditor = () => page.goto("https://www.erdcloud.com/");

  await t.test("replacing the canvas preserves the replacement width", async () => {
    await openEditor();
    assert.equal(await canvas.getAttribute("width"), "640");
    await canvas.evaluate((oldCanvas) => {
      const replacement = document.createElement("canvas");
      replacement.id = oldCanvas.id;
      replacement.width = 1000;
      oldCanvas.replaceWith(replacement);
    });
    assert.equal(await canvas.getAttribute("width"), "1000");
  });

  await t.test("keeps pixels drawn immediately after canvas insertion", async () => {
    await openEditor();
    await canvas.evaluate((oldCanvas) => {
      const replacement = document.createElement("canvas");
      replacement.id = oldCanvas.id;
      replacement.width = 640;
      oldCanvas.replaceWith(replacement);
      replacement.getContext("2d").fillRect(0, 0, 1, 1);
    });
    assert.equal(await canvas.getAttribute("width"), "640");
    const pixel = await canvas.evaluate((element) =>
      Array.from(element.getContext("2d").getImageData(0, 0, 1, 1).data));
    assert.deepEqual(pixel, [0, 0, 0, 255]);
  });

});
