const assert = require("node:assert/strict");
const path = require("node:path");
const { test } = require("node:test");
const { chromium } = require("playwright");

test("the extension changes only the layout on ERDCloud", async (t) => {
  const extensionPath = path.resolve(__dirname, "..");
  const context = await chromium.launchPersistentContext("", {
    channel: "chromium",
    args: [
      `--disable-extensions-except=${extensionPath}`,
      `--load-extension=${extensionPath}`,
    ],
  });
  t.after(() => context.close());

  await context.route("**/*", (route) => route.fulfill({
    contentType: "text/html",
    body: `
      <div class="erd-ads-area" style="width: 240px; min-width: 240px"></div>
      <div class="wrapContentERD" style="width: 500px">
        <div class="erdWrap" style="width: 240px"></div>
      </div>
    `,
  }));

  const page = context.pages()[0];
  const cases = [
    ["https://erdcloud.com/", "0px", "500px"],
    ["https://www.erdcloud.com/", "0px", "500px"],
    ["https://example.com/", "240px", "240px"],
  ];

  for (const [url, adWidth, wrapWidth] of cases) {
    await t.test(url, async () => {
      await page.goto(url);
      const widths = await page.evaluate(() => ({
        ad: getComputedStyle(document.querySelector(".erd-ads-area")).width,
        wrap: getComputedStyle(document.querySelector(".wrapContentERD .erdWrap")).width,
      }));
      assert.deepEqual(widths, { ad: adWidth, wrap: wrapWidth });

      await page.evaluate(() => {
        const canvas = document.createElement("canvas");
        canvas.id = "erdCanvas";
        canvas.width = 640;
        document.body.append(canvas);
      });
      const canvas = page.locator("#erdCanvas");
      assert.equal(await canvas.getAttribute("width"), "640");

      await canvas.evaluate((element) => { element.width = 800; });
      assert.equal(await canvas.getAttribute("width"), "800");
    });
  }
});
