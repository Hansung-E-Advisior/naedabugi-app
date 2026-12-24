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
  const hit = (name) => p.getByText(name, { exact: true }).first().click();
  const yes = () => p.once("dialog", (d) => d.accept());
  const edit = async () => {
    const card = p.locator("#activities .activity").first();
    if (!(await card.locator(".activityMore").evaluate((e) => e.open)))
      await card.locator("summary").click();
    await card.locator(".editActivity").click();
  };
  const query = (s) => fill("rq", s);
  const otherTab = async () => {
    const z = await ctx.newPage();
    await z.goto(url);
    return z;
  };
  const course = async (title) => {
    await nav(1);
    await fill("cq", title);
    await c("matches .addCourseRow");
    await nav(0);
  };
  const skip = () =>
    p
      .getByText(/둘 다 모르겠어요/)
      .first()
      .click();
  const evidence = async (name) => {
    if (process.env.CAPTURE_DIR)
      await p.screenshot({
        path: process.env.CAPTURE_DIR + "/" + name + ".png",
      });
  };
  try {
    for (const remove of [false, true]) {
      await init();
      await nav(0);
      await add("상담 일정");
      const a = p,
        z = await otherTab();
      await edit();
      await fill("memo", "질문 목록");
      p = z;
      await nav(0);
      if (remove) {
        await p.locator("#activities .activity summary").first().click();
        yes();
        await hit("삭제");
      } else {
        await edit();
        await fill("task", "변경된 상담 일정");
        await fill("memo", "수요일 3시");
        await c("commit");
      }
      p = a;
      await nav(3);
      await sel("year", "2027");
      await nav(0);
      let message = "";
      p.once("dialog", (d) => {
        message = d.message();
        return d.dismiss();
      });
      await c("commit");
      if (remove) {
        assert.match(message, /삭제/);
        assert.equal(await n(), 0);
        assert.equal(await val("memo"), "질문 목록");
        yes();
        await c("commit");
        assert.equal(await n(), 1);
      } else {
        assert.match(message, /수요일 3시/);
        await p.reload();
        await has("activities", /변경된 상담 일정[\s\S]*수요일 3시/);
      }
    }
    await init();
    let a = p,
      z = await otherTab();
    await c("experience .answer");
    await c("experience .answer");
    p = z;
    await season(p, 1);
    p = a;
    await p.reload();
    await has("experience", /1개 체험 기록/);
    await has("season [aria-pressed=true]", /2학기/);
    await init();
    a = p;
    z = await otherTab();
    for (p of [a, z]) {
      await nav(2);
      await sel("entryUnit", "컴퓨터공학부");
      await sel("standing", "2");
      await sel("first", "웹공학트랙");
      await sel("second", p === a ? "빅데이터트랙" : "모바일소프트웨어트랙");
      await c("pinTrack");
    }
    p = a;
    await p.reload();
    await has("trackPins", /모바일소프트웨어트랙/);
    await has("trackPins", /빅데이터트랙/);
    console.log("01–04 OK");
    await init();
    await saveGrade();
    await c("generate");
    await c("saveFirst");
    await c("toStart");
    await hit("트랙 조건 다시 확인");
    await sel("CTE0001", "B0 이상");
    await sel("CTE0002", "B0 이상");
    await sel("second", "모바일소프트웨어트랙");
    await c("trackCommit");
    await c("toStart");
    await has("resumePlan", /현재 CTE0001 B0 이상/);
    await hit("트랙 조건 다시 확인");
    assert.equal(await val("CTE0001"), "B0 이상");
    await init();
    await course("데이터마이닝");
    await edit();
    await fill("task", "데이터마이닝 (흥미)");
    await sel("state", "인정");
    await fill("amount", "3");
    await c("commit");
    await add("데이터마이닝", 0, "인정");
    await nav(3);
    await has("progressList", /중복 확인 대기/);
    await has("progressList", /3 \/ 130학점/);
    await init();
    await course("데이터마이닝");
    await edit();
    await sel("kind", "비교과");
    await fill("amount", "50");
    yes();
    await c("commit");
    await course("데이터마이닝");
    assert.equal(await n(), 2);
    await has("activities", /50점/);
    await init();
    await nav(3);
    await sel("year", "2023");
    await course("사고와 표현");
    await nav(3);
    await sel("year", "2026");
    await nav(0);
    await has("activities", /참고용/);
    await nav(3);
    await sel("year", "2023");
    await nav(0);
    assert(!/참고용/.test(await p.innerText("#activities")));
    await init();
    await nav(0);
    await c("addItem");
    await p.evaluate(() => {
      document.getElementById("kind").value = "전공";
      document.getElementById("kind").onchange();
      document.getElementById("entryMore").open = true;
    });
    await fill("task", "동아리 회의");
    await nav(1);
    await fill("cq", "데이터마이닝");
    await c("matches .addCourseRow");
    await hit("방금 담기 취소");
    await nav(0);
    assert.equal(await n(), 0);
    assert.equal(await val("task"), "동아리 회의");
    await c("cancel");
    await nav(1);
    await fill("cq", "CTE0001");
    await has("matches", /컴퓨터프로그래밍/);
    await evidence("course");
    console.log("05–10 OK");
    await init();
    await nav(5);
    await rank("코딩");
    await hit("코딩 수업 보기");
    await p.goBack();
    await has("ranks", /일치 점수/);
    await rank("개발자");
    await hit("일치한 전공 14개 모두 보기");
    assert(
      await p
        .locator("#ranks > div")
        .nth(3)
        .evaluate((x) => document.activeElement === x),
    );
    await evidence("more");
    await p.locator("#ranks .actions button").nth(4).click();
    await c("generate");
    const stage = await p.innerText("#preview");
    assert(stage.includes("계획안"));
    await nav(4);
    await p.goBack();
    assert.equal(await p.locator("#ranks>div").count(), 14);
    assert.equal(await p.innerText("#preview"), stage);
    await nav(5);
    await hit("추가 후보 접기");
    assert.equal(await p.locator("#ranks>div").count(), 3);
    await init();
    await nav(1);
    for (const q of ["AI", "영어"]) {
      await fill("cq", q);
      assert(
        !/캡스톤/.test(await p.locator("#matches .result").first().innerText()),
      );
    }
    await fill("cq", "AI");
    if (!(await p.$eval("#courseFilters", (e) => e.open))) await p.click("#courseFilters summary");
    await sel("targetOnly", { index: 1 });
    await c("courseIdeas details summary");
    await has("courseIdeas", /원문/);
    await evidence("intro");
    await nav(4);
    for (const q of [
      "트랙이 뭔가요?",
      "수강신청은 어떻게 하나요?",
      "전공을 바꾸려면?",
      "졸업하려면 몇 학점이 필요한가요?",
    ]) {
      await query("");
      await p.locator("#refsList").getByText(q, { exact: true }).click();
      const result = await p.innerText("#refsList");
      await query(q);
      assert.equal(
        (await p.innerText("#refsList")).split("\n")[0],
        result.split("\n")[0],
      );
    }
    await query("전공을 바꾸려면?");
    await has("refsList", /전과/);
    await has("refsList", /트랙 변경/);
    await evidence("refs");
    await hit("학부·학과 옮기기 · 전과");
    await has("refsList", /일반전부/);
    console.log("11–14, 17 OK");
    await init();
    await nav(5);
    for (const q of ["코딩하고 싶어요", "컴퓨터공학"]) {
      await rank(q);
      await has("ranks", /일치 점수/);
    }
    await rank("개발자");
    await c("openPlan");
    assert(!(await p.isVisible("#generate")));
    await nav(5);
    await p.locator("#ranks .actions button").nth(2).click();
    assert(await p.isEnabled("#generate"));
    await init();
    await c("experience .answer");
    await c("experience .answer");
    await hit("다음 상황");
    for (let i = 0; i < 4; i++) await skip();
    await has("experience", /답한 체험 1개/);
    await c("experience .primary");
    await nav(0);
    await c("activities .markDone");
    await c("toStart");
    await has("experience", /완료 기록 보기/);
    await evidence("complete");
    await init();
    await nav(0);
    for (const [i, x] of [100, 100, 10].entries()) {
      await c("addItem");
      await p.evaluate(() => {
        document.getElementById("kind").value = "전공";
        document.getElementById("kind").onchange();
        document.getElementById("entryMore").open = true;
      });
      await fill("task", "활동 " + i);
      await sel("kind", "비교과");
      await sel("state", "인정");
      await fill("amount", String(x));
      await c("commit");
    }
    await nav(3);
    await has("progressList", /확인 대기 210점/);
    await p.locator("#progressList").scrollIntoViewIfNeeded();
    await evidence("points");
    assert.deepEqual(errors, []);
    console.log("15–16, 18–20 OK");
  } finally {
    await browser.close();
  }
})();
