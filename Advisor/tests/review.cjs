const pick = require("./pick.cjs");
const season = require("./season.cjs");
const { chromium } = require("playwright-core"),
  assert = require("node:assert/strict"),
  { pathToFileURL } = require("node:url");
(async () => {
  const browser = await chromium.launch({ channel: "chrome" });
  const url =
      process.env.APP_URL ||
      pathToFileURL(process.cwd() + "/Proposal/roadmap.html").href,
    errors = [];
  let p, ctx;
  const init = async () => {
    if (ctx) await ctx.close();
    ctx = await browser.newContext({
      viewport: { width: 1366, height: 768 },
      locale: "ko-KR",
      timezoneId: "Asia/Seoul",
    });
    ctx.setDefaultTimeout(6000);
    ctx.setDefaultNavigationTimeout(30000);
    ctx.on("weberror", (e) => errors.push(e.error().message));
    p = await ctx.newPage();
    await p.goto(url);
  };
  const c = (s) =>
      p
        .locator("#" + s)
        .first()
        .click(),
    sel = (s, v) => p.selectOption("#" + s, v),
    nav = (i) => c('barNav [data-screen-index="' + i + '"]'),
    fill = (id, t) => p.fill("#" + id, t),
    val = (id) => p.inputValue("#" + id),
    has = async (id, re) => assert.match(await p.innerText("#" + id), re),
    openCard = () =>
      p.locator("#activities .activity").first().evaluate((e) => {
        if (!e.querySelector(".activityMore").open)
          e.querySelector("summary").click();
      }),
    n = async () => p.locator("#activities .activity").count();
  const add = async (name, term = 0, state = "계획") => {
    await c("addItem");
    await p.evaluate(() => {
      document.getElementById("kind").value = "전공";
      document.getElementById("kind").onchange();
      document.getElementById("entryMore").open = true;
    });
    await fill("task", name);
    await sel("term", { index: term });
    await fill("amount", "3");
    await sel("state", state);
    await c("commit");
  };
  const rank = async (q) => {
    await fill("job", q);
    await c("rankNow");
  };
  const saveGrade = async () => {
    await nav(2);
    await sel("entryUnit", "컴퓨터공학부");
    await sel("standing", "2");
    await sel("first", "웹공학트랙");
    await sel("second", "빅데이터트랙");
    if (await p.isVisible("#gradeOptions:not([open])")) await p.click("#gradeOptions summary");
    await sel("CTE0001", "B0 미만");
  };
  try {
    await init();
    await nav(0);
    const first = p,
      second = await ctx.newPage();
    await second.goto(url + "#plan");
    await add("첫 탭 과목");
    p = second;
    await add("둘째 탭 과목");
    for (p of [first, second]) {
      await p.reload();
      assert.equal(await n(), 2);
    }
    p = second;
    await openCard();
    await c("activities .editActivity");
    await fill("memo", "두 번째 탭 변경");
    p = first;
    await openCard();
    await c("activities .editActivity");
    await fill("memo", "첫 번째 탭 변경");
    await c("commit");
    p = second;
    let conflict = "";
    p.once("dialog", (d) => {
      conflict = d.message();
      return d.dismiss();
    });
    await c("commit");
    assert.match(conflict, /같은 활동/);
    await has("activities", /첫 번째 탭 변경/);
    await c("addItem");
    await p.evaluate(() => {
      document.getElementById("kind").value = "전공";
      document.getElementById("kind").onchange();
      document.getElementById("entryMore").open = true;
    });
    await fill("task", "작성 중");
    await fill("memo", "보존");
    await openCard();
    await p.getByText("삭제", { exact: true }).first().click();
    assert.equal(await val("task"), "작성 중");
    assert.equal(await val("memo"), "보존");
    p.once("dialog", (d) => d.accept());
    const download = p.waitForEvent("download");
    await c("recordTools summary");
    await c("backup");
    await download;
    await has("status", /작성 중 1건 제외/);
    await nav(3);
    await c("addCredit");
    assert.equal(await val("state"), "계획");
    assert.equal(await val("task"), "작성 중");
    await c("cancel");
    await c("activities .markDone");
    await openCard();
    await c("activities .editActivity");
    await fill("memo", "새 메모");
    await c("commit");
    assert.equal(
      await p.getAttribute("#activities .markDone", "aria-pressed"),
      "true",
    );
    await c("addItem");
    await p.evaluate(() => {
      document.getElementById("kind").value = "전공";
      document.getElementById("kind").onchange();
      document.getElementById("entryMore").open = true;
    });
    await fill("task", "학점 확인");
    await sel("state", "인정");
    await sel("kind", "비교과");
    await fill("amount", "180");
    await sel("kind", "교양");
    assert.equal(await val("amount"), "");
    await fill("amount", "300");
    await c("commit");
    assert(await p.isVisible("#edit"));
    await has("amountHelp", /큰 값/);
    await fill("amount", "12");
    await p.check("#bulkCredit");
    p.once("dialog", (d) => d.accept());
    await c("commit");
    await has("summaryLine", /12학점/);
    console.log("01–04, 22–23, 27 OK");
    await init();
    await saveGrade();
    assert(await p.isDisabled("#trackCommit"));
    await p.check("#pinContext");
    await c("pinTrack");
    await p.reload();
    await c("trackPins button");
    assert.equal(await val("CTE0001"), "B0 미만");
    assert.equal(await val("entryUnit"), "컴퓨터공학부");
    assert(await p.isDisabled("#trackCommit"));
    await c("generate");
    await c("saveFirst");
    await c("toStart");
    await has("resumePlan", /준비용.*컴퓨터프로그래밍/);
    await c("resumePlan button");
    assert(await p.isVisible("#trackSettings"));
    await init();
    for (let i = 0; i < 2; i++) await p.getByText(/둘 다 모르겠어요/).click();
    await c("experience .skipAlternative button");
    await has("resumePlan", /5분 관찰/);
    await c("resumePlan>button");
    await c("activities .markDone");
    await c("toStart");
    await has("resumePlan", /완료/);
    await init();
    for (let i = 0; i < 2; i++) {
      await c("experience .answer");
      await p.locator("#experience .answer").nth(1).click();
      if (!i) await c("experience .primary");
    }
    await has("experience", /1:1 상담/);
    console.log("05–06, 08, 13, 29 OK");
    await init();
    await nav(5);
    await rank("개발자");
    const best = () =>
      p.$$eval("#ranks > div", (all) => all[0]?.dataset.name || "");
    assert(await best());
    await rank("웹 개발자");
    assert.equal(await best(), "웹공학트랙");
    await rank("없는직무입니다");
    assert.equal(await best(), "");
    await rank("인공지능");
    assert(await best());
    // Searching never chooses a major.
    await nav(2);
    assert.equal(await val("first"), "");
    await pick(p, "SW융합학과");
    await c("generate");
    assert.equal(await p.locator("#saveMajor").count(), 0);
    await c("saveFirst");
    assert(!(await p.isVisible("#changeTrack")));
    await init();
    await nav(5);
    await rank("웹 개발자");
    await p
      .locator("#ranks button")
      .filter({ hasText: "이 트랙 고르기" })
      .first()
      .click();
    await sel("entryUnit", "컴퓨터공학부");
    assert.equal(await val("first"), "웹공학트랙");
    await init();
    await nav(5);
    await rank("웹 개발자");
    await p.locator("#ranks .checkEligibility").first().click();
    await c("generate");
    if (!(await p.$eval("#laterTerms", (e) => e.open))) await p.click("#laterTerms summary");
    await c("allTerms");
    if (!(await p.$eval("#laterTerms", (e) => e.open))) await p.click("#laterTerms summary");
    await c("allTerms");
    await p.check("#saveMajor");
    await has("saveFirst", /전공만 저장/);
    if (!(await p.$eval("#laterTerms", (e) => e.open))) await p.click("#laterTerms summary");
    await c("allTerms");
    await p.check("#saveMajor");
    await c("saveFirst");
    await c("toStart");
    await has("resumePlan b", /이번 학기 할 일.*1학년 1학기.*\d+\/\d+ 완료/);
    console.log("07, 09–12, 28 OK");
    await init();
    await nav(1);
    assert(!/24학번/.test(await p.innerText("#matches")));
    await fill("cq", "데이터");
    if (!(await p.$eval("#courseFilters", (e) => e.open))) await p.click("#courseFilters summary");
    await sel("offered", { index: 1 });
    assert.match(
      await p.locator("#matches .result").first().innerText(),
      /교육과정 1학년/,
    );
    if (!(await p.$eval("#courseFilters", (e) => e.open))) await p.click("#courseFilters summary");
    await c("clearQuery");
    if (!(await p.$eval("#courseFilters", (e) => e.open))) await p.click("#courseFilters summary");
    await sel("cmajor", "교양");
    if (!(await p.$eval("#courseFilters", (e) => e.open))) await p.click("#courseFilters summary");
    await sel("targetOnly", { index: 1 });
    await has("courseIdeas", /미표기/);
    await fill("cq", "사고와 표현");
    await c('found button:has-text("직접 기록하기")');
    assert.equal(await val("kind"), "교양");
    await c("cancel");
    await nav(1);
    if (!(await p.$eval("#courseFilters", (e) => e.open))) await p.click("#courseFilters summary");
    await c("clearQuery");
    await fill("cq", "컴퓨터프로그래밍");
    await c("matches .addCourseRow");
    assert.equal(
      await p.getByText("✓ 담음", { exact: true }).count(),
      1,
    );
    assert(!/동일 과목 확인 필요/.test(await p.innerText("#matches")));
    await c('matches .courseFeedback button:has-text("계획에서 보기")');
    await openCard();
    await c("activities .editActivity");
    await sel("term", { index: 2 });
    await c("commit");
    await has("activities", /현재 배치 · 2027-1/);
    await nav(3);
    await sel("year", "2027");
    await nav(0);
    await has("activities", /현재 배치 · 2028-1/);
    await c("toStart");
    await season(p, 1);
    await nav(0);
    // Wide screens already show all eight semesters.
    if (await p.isVisible("#laterYears")) await c("laterYears");
    await p.locator("#terms button").nth(4).click();
    await c("addCourse");
    await fill("cq", "데이터");
    await nav(4);
    await nav(1);
    assert.equal(await val("cterm"), "3학년 1학기");
    await nav(4);
    await fill("rq", "트랙 변경");
    await has("refsList", /3~7학기/);
    await p.getByText("변경 기준 원문 보기").click();
    await has("docText", /트랙\s*변경/);
    await p.getByText("167쪽 전체 보기").click();
    await has("docText", /트랙\s*선택/);
    await c("closeDoc");
    await fill("rq", "졸업요건");
    await has("refsList", /2027학번.*미확인/);
    await fill("rq", "아무자료없어요");
    assert(!/전공 추천/.test(await p.innerText("#refsList")));
    console.log("14–20, 24–26 OK");
    await init();
    await nav(0);
    await add("재수강 과목", 0, "인정");
    await add("재수강 과목", 1, "인정");
    await has("summaryLine", /인정 입력 3학점.*대기 3학점/);
    await nav(2);
    await sel("entryUnit", "컴퓨터공학부");
    await sel("standing", "2");
    await c("extraTitle");
    await sel("labYear", "2027");
    await c("trackOffers button");
    await c("generate");
    await c("saveFirst");
    await has("ruleAlert summary", /2027년 모의 계획/);
    assert.equal(await p.locator("#ruleAlert summary").count(), 1);
    assert.deepEqual(errors, []);
    console.log("21, 30 OK");
  } finally {
    await browser.close();
  }
})();
