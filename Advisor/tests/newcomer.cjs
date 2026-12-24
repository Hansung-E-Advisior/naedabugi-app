// 2.3: fifteen points found by using 2.2 as a first-year student.
const { chromium } = require("playwright-core"),
  assert = require("node:assert/strict"),
  { pathToFileURL } = require("node:url");
(async () => {
  const browser = await chromium.launch({ channel: "chrome" });
  const url =
    process.env.APP_URL ||
    pathToFileURL(process.cwd() + "/Proposal/roadmap.html").href;
  const errors = [];
  async function visit(year, width) {
    const ctx = await browser.newContext({
      viewport: { width, height: 800 },
      locale: "ko-KR",
      timezoneId: "Asia/Seoul",
      reducedMotion: "reduce",
    });
    ctx.setDefaultTimeout(8000);
    ctx.on("weberror", (e) => errors.push(e.error().message));
    ctx.on("dialog", (d) => d.accept());
    const p = await ctx.newPage();
    await p.goto(url);
    const text = async (s) =>
        (await p.locator(s).first().innerText()).replace(/\s+/g, " "),
      nav = (i) => p.click('#barNav [data-screen-index="' + i + '"]'),
      saved = () =>
        p.evaluate(() => JSON.parse(localStorage.getItem("hsu-road-v1")));

    // 1. The year is asked in the start bar and kept.
    await p.selectOption("#startYear", year);
    assert.equal((await saved()).profile.year, year);

    // 2, 11. Admission details stay and each department is listed once.
    await nav(2);
    const units = await p.locator("#entryUnit option").allInnerTexts();
    assert.equal(units.length, new Set(units).size);
    await p.selectOption("#entryUnit", "컴퓨터공학부");
    await p.selectOption("#shift", { label: "주간" }, { force: true }).catch(async () => {
      await p.click("#trackExtra summary");
      await p.selectOption("#shift", { label: "주간" });
    });
    await p.reload();
    assert(await p.isHidden("#askYear"));
    assert.equal(await p.inputValue("#entryUnit"), "컴퓨터공학부");
    assert.equal(await p.inputValue("#shift"), "주간");
    assert.equal(await p.inputValue("#labYear"), year);

    // 6, 13. Required courses come along, and the caution is said once.
    await p
      .locator('#trackOffers button:has-text("이 조합 살펴보기")')
      .first()
      .click();
    await p.click("#generate");
    const draft = await text("#preview");
    assert.match(draft, new RegExp(year + "-1"));
    assert.match(draft, /교양 사고와 표현/);
    assert.doesNotMatch(draft, /열리는지 확인 필요|먼저 들을 과목 확인 필요/);
    assert.equal(await p.locator("#preview .planCheck").count(), 1);
    if (year === "2027") {
      assert.match(draft, /2026학번 기준이에요/);
      assert.doesNotMatch(draft, /자동 신청 대상/);
    } else assert.match(await p.textContent("#preview"), /자동 신청 대상/);
    await p.click("#saveFirst");

    // 12, 15. Credits per semester, and names instead of bars.
    assert.match(await text("#termCredits"), /담은 학점 10 \(학점 미확인 2과목\)/);
    assert(await p.locator(".termNames small").first().isVisible());
    assert(await p.locator(".termChart").first().isHidden());
    assert.equal(
      await p.$eval("#recordTools", (e) => e.open),
      false,
    );

    // 5. Graduation says what was left out.
    await nav(3);
    const progress = await text("#progressList");
    assert.match(progress, /학점 미확인 2과목은 아래 합계에서 제외/);
    assert.equal(/2026학번 기준 참고/.test(progress), year === "2027");
    assert.doesNotMatch(progress, /표시하지 않습니다/);
    assert.match(
      await text("#gradLabel"),
      year === "2027" ? /2027학번 졸업 기준은 아직/ : /졸업 목표예요/,
    );

    // 4. What was just added is shown as added.
    await nav(1);
    const states = await p.locator(".addCourseRow").allInnerTexts();
    assert(states.filter((t) => t === "✓ 담음").length >= 6);
    assert(!states.includes("동일 과목 확인 필요"));

    // 8, 10. An empty search offers a way out, and everyday words work.
    await p.fill("#cq", "채플");
    await p.click('#found button:has-text("전체 보기")');
    assert.match(await text("#found"), /[1-9][\d,]*건/);
    await p.fill("#cq", "글쓰기");
    assert.match(await text("#matches .result"), /사고와 표현/);
    await p.fill("#cq", "컴프");
    assert.match(await text("#matches .result"), /컴퓨터프로그래밍/);

    // 7. With no track saved or tried the button starts at the interest question.
    await nav(0);
    await p.evaluate(() => delete plan.recentSearch);
    await p.click("#advisorStart");
    assert.equal(await p.evaluate(() => scrollY), 0);
    assert.equal(await p.evaluate(() => document.activeElement.id), "job");

    // 9. A document with the exact title comes first.
    await nav(4);
    await p.fill("#rq", "휴학");
    assert.match(await text("#refsList summary"), /^휴학 \(/);
    await p.fill("#rq", "도서관");
    assert.match(await text("#refsList"), /^‘도서관’만 다룬 자료는 없어요/);
    assert.equal(
      await p.evaluate(() => document.documentElement.scrollWidth),
      width,
    );
    await ctx.close();
  }

  async function first() {
    const ctx = await browser.newContext({ viewport: { width: 1280, height: 800 } });
    ctx.setDefaultTimeout(8000);
    const p = await ctx.newPage();
    const nav = (i) => p.click('#barNav [data-screen-index="' + i + '"]');
    await p.goto(url);
    // 1. Older students go to the full list.
    assert((await p.locator("#startYear option").count()) > 5);
    await p.selectOption("#startYear", "2019");
    await nav(3);
    assert.equal(await p.inputValue("#year"), "2019");
    await p.selectOption("#year", "2026");

    // 3, 14. One notice per added course, matching how it is enrolled.
    await nav(1);
    const add = async (name) => {
      await p.fill("#cq", name);
      await p.locator(".addCourseRow").first().click();
      return p.locator(".courseFeedback").innerText();
    };
    const auto = await add("사고와 표현");
    assert.match(auto, /자동으로 신청/);
    assert.doesNotMatch(auto, /따로 해야/);
    assert.match(await p.innerText("#found"), /검색 결과/);
    assert.deepEqual(await p.locator("#courseShelf button:visible").allTextContents(), ["편성 확인만", "내 학년 권장"]);
    await p.click('.courseFeedback button:has-text("방금 담기 취소")');
    assert.match(await p.innerText("#found"), /취소했어요/);
    await p.locator(".addCourseRow").first().click();
    assert.match(await p.innerText("#found"), /검색 결과/);
    assert.match(await add("데이터마이닝"), /따로 해야/);

    // 10. Hobby words reach a related major.
    await nav(5);
    const names = async (q) => {
      await p.fill("#job", q);
      await p.press("#job", "Enter");
      return p
        .locator("#ranks > *")
        .evaluateAll((list) => list.map((e) => e.dataset.name));
    };
    assert((await names("유튜버")).some((n) => /영상/.test(n)));
    await names("요리");
    assert.match(await p.innerText("#rankNote"), /호텔외식경영학과/);
    // With a department chosen it is named, never offered as a second track.
    await nav(2);
    await p.selectOption("#entryUnit", "컴퓨터공학부");
    await nav(5);
    await names("요리");
    const advice = await p.innerText("#rankNote");
    assert.match(advice, /호텔외식경영학과도 관련 있어요/);
    assert.doesNotMatch(advice, /조합 확인 · 호텔외식경영학과/);

    // 7. With a saved major the button opens its plan.
    await p.evaluate(() => {
      const saved = JSON.parse(localStorage.getItem("hsu-road-v1"));
      saved.profile.first = "웹공학트랙";
      saved.profile.second = "빅데이터트랙";
      localStorage.setItem("hsu-road-v1", JSON.stringify(saved));
    });
    await p.reload();
    await nav(0);
    await p.click("#advisorStart");
    assert.match(
      await p.innerText("#preview h3"),
      /웹공학트랙 \+ 빅데이터트랙/,
    );
    await ctx.close();
  }
  await Promise.all([visit("2026", 1280), visit("2027", 390), first()]);
  assert.deepEqual(errors, []);
  await browser.close();
  console.log("newcomer ok");
})().catch((e) => {
  console.error(e);
  process.exit(1);
});
