const { chromium } = require("playwright-core"),
  assert = require("node:assert/strict"),
  { pathToFileURL } = require("node:url");
(async () => {
  const browser = await chromium.launch({ channel: "chrome" });
  try {
    const errors = [];
    let p;
    const fresh = async () => {
      p = await browser.newPage({
        viewport: { width: 1280, height: 800 },
        deviceScaleFactor: 0.6,
      });
      p.setDefaultTimeout(3500);
      p.on("pageerror", (e) => errors.push(e.message));
      await p.goto(
        process.env.APP_URL ||
          pathToFileURL(process.cwd() + "/Proposal/roadmap.html").href,
        { timeout: 20000 },
      );
    };
    const nav = (i) => p.click('#barNav [data-screen-index="' + i + '"]'),
      c = (s) => p.locator(s).first().click(),
      text = (s) => p.innerText(s),
      sel = (s, v) => p.selectOption(s, v);
    const shot = async (name) => {
      if (process.env.EVIDENCE)
        await p.screenshot({
          path: process.env.EVIDENCE + "/" + name + ".png",
        });
    };
    await fresh();
    await sel("#startUnit", "사회과학부");
    await sel("#startTerm", { index: 1 });
    await nav(0);
    await c("#addCourse");
    await shot("search");
    assert.match(await text("#found"), /추천 예시/);
    assert.doesNotMatch(await text("#matches"), /컴퓨터공학부|종합설계/);
    assert.equal(await p.locator("#cterm").evaluate((e) => e.selectedIndex), 1);
    await sel("#cterm", { index: 0 });
    await p.fill("#cq", "경제정책 종합설계");
    await shot("level");
    assert.match(await text("#matches"), /4학년/);
    let message = "";
    p.once("dialog", async (d) => {
      message = d.message();
      await d.dismiss();
    });
    await c("#matches .addCourseRow");
    assert.match(message, /4학년/);
    assert.equal(await p.evaluate(() => plan.rows.length), 0);
    await p.fill("#cq", "산업빅데이터활용");
    for (const section of ["A분반", "N분반"])
      assert.match(await text("#matches"), new RegExp(section));
    await p.fill("#cq", "사고와 표현");
    assert.match(await text("#matches"), /24학번/);
    await p.fill("#cq", "토익");
    assert.match(await text("#courseIdeas"), /학교 시간표/);
    await nav(5);
    await p.fill("#job", "선생님");
    await c("#rankNow");
    assert.match(await text("#rankNote"), /한국어교육트랙/);
    await fresh();
    await nav(5);
    await p.fill("#job", "선생님");
    await c("#rankNow");
    await shot("teacher");
    assert.match(await text("#ranks"), /한국어교육트랙/);
    await fresh();
    await sel("#startUnit", "AI소프트웨어학과");
    await shot("plus");
    assert.doesNotMatch(await text("#sampleCard"), /컴퓨터공학부/);
    await c("#sampleCard button");
    assert.equal(await p.inputValue("#cmajor"), "AI소프트웨어학과");
    assert.match(await text("#matches"), /AI소프트웨어학과/);
    await fresh();
    await sel("#startUnit", "상상력인재학부");
    await c("#startBar button");
    await sel("#pairInterest", "웹공학트랙");
    await shot("filter");
    for (const card of await p
      .locator("#trackOffers .pinGrid > div")
      .allInnerTexts())
      assert.match(card, /웹공학트랙/);
    await fresh();
    await sel("#startUnit", "컴퓨터공학부");
    await c("#startBar button");
    await sel("#first", "웹공학트랙");
    await sel("#second", "빅데이터트랙");
    await c("#generate");
    await c("#saveFirst");
    await c("#toStart");
    await require("./season.cjs")(p, 1);
    await shot("home");
    await c(".termActions button");
    await shot("finished");
    await c("#resumePlan .removed button");
    assert.equal(
      await p.evaluate(
        () => plan.rows.filter((r) => r.state === "완료").length,
      ),
      0,
    );
    await c(".termActions button");
    await nav(3);
    await c(".creditBatch");
    await shot("credits");
    const inputs = p.locator(".creditSheet input");
    await inputs.nth(0).fill("3");
    await inputs.nth(1).fill("1.5");
    await c(".creditSheet .primary");
    assert.equal(
      await p.evaluate(
        () => plan.rows.filter((r) => r.state === "인정").length,
      ),
      2,
    );
    await p.getByText("되돌리기", { exact: true }).first().click();
    assert.equal(
      await p.evaluate(
        () => plan.rows.filter((r) => r.state === "인정").length,
      ),
      0,
    );
    await c("#toStart");
    await c(".termActions .primary");
    await shot("preview");
    assert.match(await text("#preview"), /들을 교양/);
    assert.equal(await p.locator("#saveFirst.primary").count(), 0);
    await c("#preview .stage input");
    assert.equal(await p.locator("#saveFirst.primary").count(), 1);
    for (let i = 0; i < 8; i++) {
      await p.keyboard.press("Tab");
      await p.waitForTimeout(60);
      assert(
        await p.evaluate(() => {
          const a = document.activeElement,
            b = document.querySelector(".saveBox");
          return (
            !a.closest(".stage") ||
            a.getBoundingClientRect().bottom <=
              b.getBoundingClientRect().top + 1
          );
        }),
      );
    }
    assert.deepEqual(errors, []);
    console.log("semester ok");
  } finally {
    await browser.close();
  }
})().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
