const { chromium } = require("playwright-core");
const assert = require("node:assert/strict");
const { pathToFileURL } = require("node:url");

(async () => {
  const browser = await chromium.launch({ channel: "chrome" });
  try {
    const p = await browser.newPage({
      viewport: { width: 1280, height: 800 },
      deviceScaleFactor: 0.65,
      reducedMotion: "reduce",
    });
    const errors = [];
    p.on("pageerror", (e) => errors.push(e.message));
    p.setDefaultTimeout(5000);
    await p.goto(
      process.env.APP_URL ||
        pathToFileURL(process.cwd() + "/Proposal/roadmap.html").href,
      { timeout: 25000 },
    );
    const click = (s) => p.locator(s).first().click();
    const nav = (i) => click('#barNav [data-screen-index="' + i + '"]');
    await nav(5);
    await click("#fromGuide .label");
    assert(await p.locator("#experience:focus").count());
    assert(await p.locator("#experience").evaluate(el =>
      el.getBoundingClientRect().top < innerHeight && el.getBoundingClientRect().bottom > 0));
    await nav(5);
    const toggle = p.locator("#signals [aria-expanded]");
    await toggle.click();
    const other = p.locator("#signals [aria-pressed]").nth(7);
    await other.click();
    assert(await p.isVisible("#showInterests"));
    await toggle.click();
    assert(await other.isVisible());
    assert((await p.innerText("#interestSummary")).includes("1개 선택"));
    await p.fill("#job", "웹 개발");
    await click("#interestSummary button");
    assert.equal(await p.inputValue("#job"), "웹 개발");
    assert.equal(await p.locator('#signals [aria-pressed="true"]').count(), 0);
    assert(await p.isHidden("#interestSummary"));
    await p.press("#job", "Escape");
    assert.equal(await p.inputValue("#job"), "");
    await toggle.click();
    await click("#signals button");
    await click("#showInterests");
    await p.waitForSelector("#ranks [data-name]");
    await nav(4);
    assert.equal(await p.locator(".refQuestions button svg").count(), 4);
    await click("#sidebar a");
    assert(await p.isVisible("#startHome"));
    assert.deepEqual(errors, []);
  } finally {
    await browser.close();
  }
})();
