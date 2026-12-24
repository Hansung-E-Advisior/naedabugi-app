const { chromium } = require("playwright-core");
const assert = require("node:assert/strict");
const { pathToFileURL } = require("node:url");
(async () => {
  const browser = await chromium.launch({ channel: "chrome" });
  try {
    const p = await browser.newPage({
      viewport: { width: 1280, height: 768 },
      reducedMotion: "reduce",
    });
    p.setDefaultTimeout(4500);
    const errors = [];
    p.on("pageerror", (e) => errors.push(e.message));
    await p.goto(
      process.env.APP_URL ||
        pathToFileURL(process.cwd() + "/Proposal/roadmap.html").href,
    );
    const nav = (i) => p.click('[data-screen-index="' + i + '"]');
    const toggle = async (selector) => {
      const group = p.locator(selector).first();
      assert.equal(await group.evaluate((e) => e.open), false);
      await group.locator(":scope > summary").focus();
      await p.keyboard.press("Enter");
      assert(await group.evaluate((e) => e.open));
    };
    assert.equal(await p.locator("#experience .answer:visible").count(), 2);
    assert(await p.isVisible("#startBar"));
    await toggle(".sceneHint");
    assert(await p.isVisible(".sceneHint p"));
    await nav(5);
    assert.equal(
      await p.locator("#signals button[aria-pressed]:visible").count(),
      5,
    );
    await p.click("#signals button:last-child");
    assert.equal(
      await p.locator("#signals button[aria-pressed]:visible").count(),
      19,
    );
    await p.getByText("기계·전자", { exact: true }).first().click();
    await p.click("#signals button:last-child");
    assert(await p.isVisible("#signals button[aria-pressed=true]"));
    await p.click("#signals button[aria-pressed=true]");
    await p.fill("#job", "웹 개발자");
    await p.click("#rankNow");
    assert.equal(
      await p.locator("#ranks .checkEligibility:visible").count(),
      3,
    );
    await toggle(".rankReasons");
    await toggle("#matchingPairs");
    assert(await p.isVisible("#matchingPairs .pinGrid"));
    await nav(1);
    await toggle("#courseFilters");
    await toggle(".courseAbout");
    await nav(3);
    await toggle(".graduationGuide");
    assert.match(await p.innerText(".graduationGuide"), /교양필수/);
    assert.deepEqual(errors, []);
    console.log("Desktop disclosures and keyboard paths OK");
  } finally {
    await browser.close();
  }
})();
