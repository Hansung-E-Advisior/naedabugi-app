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
  try {
    const setup = async () => {
      await saveGrade();
      await sel("CTE0001", "B0 이상");
    };
    const course = async (name) => {
      await nav(1);
      await fill("cq", name);
      await c("matches .addCourseRow");
      await nav(0);
    };
    const snap = async (name) => {
      if (process.env.EVIDENCE)
        await p.screenshot({
          path: process.env.EVIDENCE + "/" + name + ".png",
        });
    };
    const text = (id) => p.innerText("#" + id),
      inside = (id, q) =>
        p
          .locator("#" + id + " button")
          .filter({ hasText: q })
          .first()
          .click();
    const checkDraft = async () => {
      for (const [id, value] of Object.entries({
        entryUnit: "컴퓨터공학부",
        standing: "2",
        first: "웹공학트랙",
        second: "빅데이터트랙",
      }))
        assert.equal(await val(id), value, id);
    };
    await init();
    await nav(5);
    await rank("웹 개발자");
    await p.locator("#ranks .checkEligibility").first().click();
    await c("generate");
    await c("saveFirst");
    await c("addItem");
    await p.evaluate(() => {
      document.getElementById("kind").value = "전공";
      document.getElementById("kind").onchange();
      document.getElementById("entryMore").open = true;
    });
    await fill("task", "팀 과제");
    await fill("memo", "목요일까지");
    await hit("방금 저장 되돌리기");
    assert.equal(await val("task"), "팀 과제");
    assert.equal(await val("memo"), "목요일까지");
    await c("commit");
    assert.equal(await n(), 1);
    await has("activities", /목요일까지/);
    console.log("01 OK");
    await init();
    const a = p;
    p = await ctx.newPage();
    await p.goto(url);
    const b = p;
    await setup();
    await sel("CTE0002", "B0 이상");
    p = a;
    await saveGrade();
    await c("generate");
    await c("saveFirst");
    p = b;
    await c("trackCommit");
    await checkDraft();
    assert.equal(await val("CTE0001"), "B0 미만");
    assert(await p.isDisabled("#trackCommit"));
    await init();
    await setup();
    await sel("CTE0002", "B0 이상");
    await nav(3);
    await sel("year", "2027");
    await nav(2);
    await checkDraft();
    assert.equal(await val("labYear"), "2027");
    assert.equal(await val("CTE0001"), "B0 이상");
    console.log("02–03 OK");
    await init();
    await course("컴퓨터프로그래밍");
    await edit();
    await sel("state", "인정");
    await fill("amount", "3");
    await c("commit");
    await nav(5);
    await rank("웹 개발자");
    const old = await text("ranks");
    await nav(0);
    await edit();
    await fill("task", "컴프");
    await c("commit");
    await nav(5);
    await rank("웹 개발자");
    assert.equal(await text("ranks"), old);
    await init();
    await nav(5);
    await rank("웹 개발자는 싫어요");
    assert.equal(await p.locator("#ranks > div").count(), 0);
    await rank("웹 개발자");
    assert.equal(
      await p.locator("#ranks > div").first().getAttribute("data-name"),
      "웹공학트랙",
    );
    console.log("04–05 OK");
    await init();
    await c("experience .answer");
    await hit("아직 모르겠어요");
    await nav(5);
    await c("rankNow");
    await has("rankNote", /크리에이티브워크숍/);
    await inside("rankNote", "체험 예시 수업");
    await has("matches", /크리에이티브워크숍/);
    await init();
    await c("experience .answer");
    await c("experience .answer");
    await hit("이 트랙으로 계획 미리 보기");
    await has("saveFirst", /1학년 1학기에 \d+건 담기/);
    await has("preview", /사고와 표현/);
    await init();
    await setup();
    await sel("CTE0002", "B0 이상");
    await c("trackCommit");
    await nav(5);
    await rank("그림");
    await has("rankNote", /제2트랙 후보/);
    await has("rankNote", /웹공학트랙/);
    await inside("rankNote", "조합 확인 ·");
    assert.equal(await val("first"), "웹공학트랙");
    console.log("06–08 OK");
    await init();
    await nav(1);
    await fill("cq", "프로그래밍");
    assert(!(await text("matches")).startsWith("교수진 예시"));
    if (!(await p.$eval("#courseFilters", (e) => e.open))) await p.click("#courseFilters summary");
    await sel("ctype", { index: 2 });
    await c("matches .addCourseRow");
    await nav(0);
    await edit();
    await sel("state", "인정");
    await fill("amount", "3");
    await c("commit");
    await nav(3);
    await has("gradLabel", /확인 대기/);
    yes();
    await hit("성적표와 대조했어요");
    await has("progressList", /3 \/ 130학점/);
    await init();
    await nav(0);
    for (const title of ["기초", "세미나"]) {
      await c("addItem");
      await p.evaluate(() => {
        document.getElementById("kind").value = "전공";
        document.getElementById("kind").onchange();
        document.getElementById("entryMore").open = true;
      });
      await fill("task", title);
      await sel("state", "인정");
      await fill("amount", "0");
      await c("commit");
    }
    await c("toStart");
    await hit("세미나 학점 입력");
    assert.equal(await val("task"), "세미나");
    await fill("amount", "3");
    await c("commit");
    await c("toStart");
    await hit("확인 대기 목록 보기");
    await has("progressList", /기초 · 학점 미입력/);
    console.log("09–10 OK");
    await init();
    await nav(4);
    await query("성적 이의 신청");
    assert.match(
      await p.locator("#refsList summary").first().innerText(),
      /성적평가안내/,
    );
    for (const [word, re] of [
      ["수강취소", /정정 이후/],
      ["수강포기 기간", /학부 학사일정/],
      ["전공 선택", /처음 두 트랙/],
      ["트랙 바꾸고 싶어요", /트랙 변경 검토/],
      ["국가장학금", /학교 공지 열기/],
    ]) {
      await query(word);
      await has("refsList", re);
    }
    console.log("11–13,22 OK");
    await init();
    await snap("home");
    await nav(5);
    await rank("공대");
    assert.equal(await text("ranks"), "");
    await hit("공대 1분 체험");
    await snap("menu");
    await hit("숫자로 비교하기");
    await hit("11:50 · 4명");
    await snap("practice");
    await hit("다시 해볼래요");
    await inside("practiceBody", "다른 상황 해보기");
    await hit("3층 · 5석");
    await hit("다시 해볼래요");
    await has("practiceBody", /빅데이터트랙/);
    await snap("compare");
    await c("practiceClose");
    await p.reload();
    await nav(2);
    await c("noUnit");
    await c("practiceTracks");
    await has("practiceBody", /빅데이터트랙/);
    await inside("practiceBody", "수업과 개설");
    await has("matches", /빅데이터기초/);
    await hit("← 체험 결과");
    await inside("practiceBody", "진로와 계획");
    await has("preview", /빅데이터트랙/);
    await hit("← 체험 결과");
    await c("practiceBody summary");
    await c("practiceBody details button");
    await c("practiceBody .practiceOptions button");
    await inside("practiceBody", "아직 모르겠어요");
    assert.doesNotMatch(await text("practiceBody"), /빅데이터트랙/);
    for (const [name, track] of [
      ["작동 규칙 만들기", "웹공학트랙"],
      ["동선 바꾸기", "산업공학트랙"],
      ["눈에 띄게 표현하기", "시각디자인트랙"],
    ]) {
      await init();
      await c("practiceHome");
      await hit(name);
      for (let i = 0; i < 2; i++) {
        if (i) await inside("practiceBody", "다른 상황 해보기");
        await c("practiceBody .practiceOptions button");
        await inside("practiceBody", "다시 해볼래요");
      }
      await has("practiceBody", new RegExp(track));
    }

    await init();
    await c("practiceHome");
    await hit("동선 바꾸기");
    await hit("출구 옆");
    await inside("practiceBody", "아직 모르겠어요");
    assert.doesNotMatch(await text("practiceBody"), /트랙/);
    await c("practiceClose");
    console.log("14–15 OK");
    await nav(5);
    await rank("저는 아직 잘 모르겠어요");
    await has("rankNote", /결정하지 않아도/);
    await rank("개발자가 되고 싶어요");
    await has("rankNote", /14개/);
    await rank("코딩이나 그림");
    await has("rankNote", /코딩만 보기/);
    await rank("그림 그리기");
    await has("ranks", /일치 점수/);
    await rank("AI 개발자");
    const ai = await text("ranks");
    await rank("인공지능 개발자");
    assert.equal(await text("ranks"), ai);
    await rank("파이썬");
    await inside("rankNote", "수업 2건 보기");
    assert.equal(await val("cq"), "파이썬");
    await fill("cq", "웹 개발자");
    await inside("courseIdeas", "전공 탐색");
    await has("ranks", /웹공학트랙/);
    console.log("16–20 OK");
    await init();
    await course("데이터마이닝");
    await edit();
    assert.equal(await val("memo"), "");
    await has("courseOrigin", /가이드북/);
    await fill("memo", "팀 과제");
    await sel("kind", "비교과");
    await fill("amount", "40");
    yes();
    await c("commit");
    await edit();
    assert.equal(await val("memo"), "팀 과제");
    assert(await p.isHidden("#courseOrigin"));
    assert.deepEqual(errors, []);
    console.log("21 OK");
  } finally {
    await browser.close();
  }
})();
