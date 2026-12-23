const { chromium } = require("playwright-core"),
  assert = require("node:assert/strict"),
  { pathToFileURL } = require("node:url");
(async () => {
  const browser = await chromium.launch({ channel: "chrome" });
  try {
    for (const width of [1366, 375]) {
      const p = await browser.newPage({
        viewport: { width, height: 800 },
        reducedMotion: "reduce",
      });
      const errors = [];
      p.on("pageerror", (e) => errors.push(e.message));
      p.setDefaultTimeout(4800);
      await p.goto(
        process.env.APP_URL ||
          pathToFileURL(process.cwd() + "/Proposal/roadmap.html").href,
      );
      const snap = async (n) => {
        assert(
          await p.evaluate(
            () => document.documentElement.scrollWidth <= innerWidth,
          ),
          n + " overflow",
        );
        if (process.env.SHOTS && width === 1366)
          await p.screenshot({ path: process.env.SHOTS + n + ".png" });
      };
      const press = async (locator) => {
        await locator.focus();
        await p.keyboard.press("Enter");
      };
      const answer = () => press(p.locator("#experience .answer").first());
      await snap("welcome");
      await answer();
      await press(p.getByText("← 다시 고르기"));
      await answer();
      await answer();
      await snap("picked");
      await press(p.locator("#openExperienceCourse"));
      await press(p.getByText("← 체험으로 돌아가기"));
      assert(
        await p
          .locator("#openExperienceCourse")
          .evaluate((e) => e === document.activeElement),
      );
      await p.keyboard.press("Enter");
      const add = p.locator("#matches .addCourseRow").first();
      await press(add);
      await snap("added");
      assert(
        await p
          .locator(".courseFeedback")
          .evaluate((e) => e === document.activeElement),
      );
      await press(p.getByText("방금 담기 취소"));
      assert(await add.isEnabled());
      assert.equal(await p.evaluate(() => plan.rows.length), 0);
      await press(add);
      await press(p.locator(".courseFeedback button").first());
      assert(
        await p
          .locator("#activities .activity")
          .first()
          .evaluate((e) => e === document.activeElement),
      );
      await press(p.locator("#toStart"));
      await press(p.locator("#resumePlan button"));
      assert(
        await p
          .locator("#activities .activity")
          .first()
          .evaluate((e) => e === document.activeElement),
      );
      assert.deepEqual(errors, []);
      await p.close();
    }
    console.log("Keyboard and return navigation OK");
  } finally {
    await browser.close();
  }
})();
