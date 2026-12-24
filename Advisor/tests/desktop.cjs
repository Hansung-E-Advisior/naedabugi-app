const { chromium } = require("playwright-core"),
  assert = require("node:assert/strict"),
  { pathToFileURL } = require("node:url");
(async () => {
  const browser = await chromium.launch({ channel: "chrome" });
  try {
    const p = await browser.newPage({
      reducedMotion: "reduce",
      deviceScaleFactor: 0.5,
    });
    p.setDefaultTimeout(5000);
    const errors = [];
    p.on("pageerror", (e) => errors.push(e.message));
    await p.goto(
      process.env.APP_URL ||
        pathToFileURL(process.cwd() + "/Proposal/roadmap.html").href,
    );
    const nav = (i) => p.click('[data-screen-index="' + i + '"]');
    const check = async (name) => {
      const over = await p.evaluate(() => [
        document.documentElement.scrollWidth - innerWidth,
        ...[
          ...document.querySelectorAll(
            "button,summary,.sceneCover h2,#sidebar",
          ),
        ]
          .filter((e) => e.clientWidth && e.scrollWidth > e.clientWidth + 4)
          .map((e) => e.textContent.slice(0, 20)),
      ]);
      assert.deepEqual(over, [0], name + JSON.stringify(over));
      if (process.env.SHOTS)
        await p.screenshot({ path: process.env.SHOTS + name + ".png" });
    };
    for (const width of [941, 1024, 1280, 1440, 1920]) {
      await p.setViewportSize({ width, height: width >= 1440 ? 900 : 768 });
      await p.click("#toStart");
      assert(await p.isVisible(".dayCampus"));
      await check(width + "home");
      for (let i = 0; i < 6; i++) {
        await nav(i);
        await check(width + "-" + i);
      }
    }
    await p.setViewportSize({ width: 1280, height: 800 });
    await p.fill("#job", "웹 개발자");
    await p.click("#rankNow");
    await check("rank");
    await p.locator("#ranks .checkEligibility").first().click();
    await p.click("#generate");
    await check("draft");
    await p.click("#saveFirst");
    await check("rows");
    await nav(2);
    await p.selectOption("#entryUnit", "컴퓨터공학부");
    await check("pair");
    await p.setViewportSize({ width: 740, height: 820 });
    await p.click("#toStart");
    assert(!(await p.isVisible(".dayCampus")));
    assert.deepEqual(errors, []);
    console.log(
      "7 screens at 5 widths, results, preview, plan and track cards OK",
    );
  } finally {
    await browser.close();
  }
})();
