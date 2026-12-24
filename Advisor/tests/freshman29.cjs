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
    const hit = (t) => p.getByText(t, { exact: true }).first().click();
    const shot = async (name) => {
      if (process.env.CHECK29)
        await p.screenshot({ path: process.env.CHECK29 + "/" + name + ".png" });
    };

    // 19. Reopening and cancelling must not replace the original answer.
    await click("#tryFirst");
    await click("#experience .answer");
    await hit("아직 모르겠어요");
    const answers = () => p.evaluate(() => structuredClone(plan.explore.done));
    const prior = await answers();
    await hit("같은 상황 다시 풀기");
    assert.match(await p.innerText("#experience"), /이전 답이 바뀌어요/);
    await hit("변경 취소");
    assert.deepEqual(await answers(), prior);
    await hit("같은 상황 다시 풀기");
    await p.locator("#experience .answer").nth(1).click();
    assert.deepEqual(await answers(), prior);
    await hit("아직 모르겠어요");
    assert.notDeepEqual(await answers(), prior);
    const changed = await answers();
    await shot("retry");
    await hit("다음 상황");
    assert.deepEqual(await answers(), changed);

    // 20. Every question has a focused answer, one working reference and a return path.
    await nav(4);
    for (const [i, phrase] of [
      /트랙제/,
      /수강신청 일정/,
      /트랙변경/,
      /졸업/,
    ].entries()) {
      const option = p.locator(".refQuestions button").nth(i);
      await option.click();
      assert.equal(await p.locator(".quickAnswer h3:focus").count(), 1);
      assert.equal(await p.locator("#refsList details").count(), 0);
      if (i === 2) await shot("source");
      await click(".quickAnswer .actions button");
      assert.match(
        (await p.innerText("#docText")).replace(/트랙\s+변경/g, "트랙변경"),
        phrase,
      );
      await click("#closeDoc");
      await hit("전체 자료로 돌아가기");
      assert(await option.evaluate((x) => x === document.activeElement));
      assert((await p.locator("#refsList details").count()) > 0);
    }

    // 18. Two sources with the same course name stay separate but cannot count twice.
    await nav(1);
    await p.fill("#cq", "생성형 AI를 활용한 데이터 분석 기초");
    assert.deepEqual(
      new Set(await p.locator(".courseOrigin").allInnerTexts()),
      new Set(["AI·모빌리티 융합", "AI·비즈니스 융합"]),
    );
    await shot("courses");
    await click("#matches .addCourseRow");
    const duplicate = await p.evaluate(() => {
      const row = plan.rows[0];
      const earned = { ...row, amount: 3, state: "인정" };
      const result = creditReview([
        earned,
        { ...earned, major: "AI·모빌리티 융합", id: "other" },
      ]);
      return [result.accepted.length, result.pending.length];
    });
    assert.deepEqual(duplicate, [1, 1]);

    // 21. Both stages are visible and an ineligible mark retains its warning.
    await nav(2);
    await p.selectOption("#entryUnit", "컴퓨터공학부");
    await p.selectOption("#first", "웹공학트랙");
    await p.selectOption("#second", "빅데이터트랙");
    assert.match(await p.innerText("#planMaker"), /지금 할 일/);
    assert.match(await p.innerText("#conditionTitle"), /성적이 나온 뒤/);
    if (await p.isVisible("#gradeOptions:not([open])")) await p.click("#gradeOptions summary");
    await p.selectOption("#CTE0001", "B0 미만");
    assert.match(await p.innerText("#trackDetail"), /조건이 충족되지/);
    await p.locator("#conditionTitle").evaluate(el => el.scrollIntoView({ block: "center" }));
    await shot("conditions");
    await p.selectOption("#CTE0001", "B0 이상");
    await click("#generate");
    await click("#saveFirst");
    await click("#toStart");
    assert.match(await p.innerText("#todoHelp"), /완료.*다시 눌러 취소.*졸업 점검/);
    await shot("tasks");
    // 16. A ninth item must remain reachable after ticking.
    await p.evaluate(() => {
      for (let i = 0; i < 9; i++)
        plan.rows.push({
          ...plan.rows[0],
          term: 0,
          task: "테스트 " + i,
          id: "test" + i,
          state: "계획",
        });
      save();
      render();
    });
    await click(".todoTick");
    assert(await p.locator(".todoTick[aria-pressed=true]:focus").count());
    await click(".todoTick[aria-pressed=true]");
    assert.equal(await p.locator(".todoTick[aria-pressed=true]").count(), 0);
    assert.deepEqual(errors, []);
    console.log("freshman29 ok");
  } finally {
    await browser.close();
  }
})().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
