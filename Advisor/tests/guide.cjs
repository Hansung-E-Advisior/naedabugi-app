const season = require("./season.cjs");
const { chromium } = require("playwright-core"),
  assert = require("node:assert/strict"),
  { pathToFileURL } = require("url");
(async () => {
  const b = await chromium.launch({ channel: "chrome" });
  try {
    const p = await b.newPage({ viewport: { width: 375, height: 812 } });
    p.setDefaultTimeout(2500);
    const errors = [];
    p.on("pageerror", (e) => errors.push(e.message));
    await p.goto(pathToFileURL(process.cwd() + "/Proposal/roadmap.html").href);
    const click = (s) => p.click(s),
      ans = (i) => p.locator("#experience .answer").nth(i).click();
    assert(await p.isVisible("#startHome"));
    assert(!(await p.isVisible("#campus")));
    await p.click("#weekMore summary");
    await p.fill("#firstNote", "즐거웠던 시간");
    await ans(0);
    await ans(1);
    assert(!(await p.innerText("#experience")).includes("시각디자인트랙"));
    await click("#experience .primary");
    await ans(0);
    await ans(0);
    assert((await p.innerText("#experience")).includes("빅데이터트랙"));
    await click("#experience .primary");
    await p.reload();
    assert.equal(await p.inputValue("#firstNote"), "즐거웠던 시간");
    assert.equal(await p.evaluate(() => plan.rows.length), 1);
    assert(await p.locator("#experience button:disabled").count());
    await p.getByText("학교 가이드북에서 살펴보기").click();
    assert(await p.isVisible("#reader"));
    await p.keyboard.press("Escape");
    await season(p, 1);
    assert.equal(await p.inputValue("#firstNote"), "");
    await p.click("#weekMore summary");
    await click("#schoolSteps .primary");
    assert.equal(await p.evaluate(() => plan.rows[1].term), 1);
    assert.equal(
      await p.evaluate(() => document.documentElement.scrollWidth),
      375,
    );
    await p.click('#barNav [data-screen-index="0"]');
    assert(await p.isVisible("#campus"));
    assert.equal(await p.evaluate(() => prof().first), "");
    await p.evaluate(() => localStorage.removeItem("hsu-view-v1"));
    await p.evaluate(() => {
      delete plan.explore;
      save();
    });
    await p.reload();
    assert(await p.isVisible("#campus"));
    await click("#toStart");
    assert.deepEqual(errors, []);
    console.log("guide ok");
  } finally {
    await b.close();
  }
})().catch((e) => {
  console.log(e.message.slice(0, 300));
  process.exitCode = 1;
});
