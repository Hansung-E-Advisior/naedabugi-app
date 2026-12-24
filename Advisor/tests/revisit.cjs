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
  try {
    await init();
    await saveGrade();
    await c("generate");
    await c("saveFirst");
    await c("toStart");
    await p.reload();
    await hit("트랙 조건 다시 확인");
    assert.equal(await val("entryUnit"), "컴퓨터공학부");
    assert.equal(await val("standing"), "2");
    assert.equal(await val("CTE0001"), "B0 미만");
    assert(await p.isDisabled("#trackCommit"));
    for (const attempt of ["", "수강 중"]) {
      await sel("CTE0001", attempt);
      assert(await p.isDisabled("#trackCommit"));
    }
    await sel("CTE0001", "B0 이상");
    await c("trackCommit");
    await c("toStart");
    assert(!/준비용/.test(await p.innerText("#resumePlan")));
    console.log("01 OK");
    await init();
    const one = p,
      two = await ctx.newPage();
    await two.goto(url);
    await nav(3);
    await sel("year", "2027");
    p = two;
    await nav(3);
    await sel("admit", { index: 1 });
    p = one;
    await p.reload();
    await nav(3);
    assert.equal(await val("year"), "2027");
    assert.equal(await val("admit"), "일반편입 3학년");
    console.log("02 OK");
    await init();
    await nav(0);
    for (let i = 0; i < 2; i++) {
      await c("addItem");
      await p.evaluate(() => {
        document.getElementById("kind").value = "전공";
        document.getElementById("kind").onchange();
        document.getElementById("entryMore").open = true;
      });
      await fill("task", "봉사");
      await sel("kind", "비교과");
      await sel("state", "인정");
      await fill("amount", "400");
      await c("commit");
    }
    await nav(3);
    await has("progressList", /800점 확인 대기/);
    assert(!/입력 기준 충족/.test(await p.innerText("#progressList")));
    yes();
    await hit("학교 인정 점수 확인");
    await has("progressList", /400점 확인 대기/);
    await init();
    await nav(1);
    await fill("cq", "상상력 이노베이터");
    await has("matches", /다른 학번 참고용/);
    yes();
    await c("matches .addCourseRow");
    await nav(0);
    await has("activities", /참고용/);
    await init();
    await nav(1);
    await fill("cq", "데이터마이닝");
    await c("matches .addCourseRow");
    await nav(0);
    await edit();
    await fill("task", "데이터마이닝 (관심)");
    await c("commit");
    await nav(1);
    assert(await p.locator("#matches .addCourseRow").first().isDisabled());
    await nav(0);
    assert.equal(await n(), 1);
    console.log("03–05 OK");
    await init();
    await nav(0);
    await add("지난 수업");
    await c("toStart");
    await season(p, 1);
    await has("resumePlan", /지난 학기 미완료/);
    await nav(0);
    await add("교환학생", 2);
    await add("지난 행사", 0, "완료");
    await c("toStart");
    await has("resumePlan", /다음 계획.*교환학생/);
    await init();
    await nav(5);
    for (const q of ["그림", "컴공", "코딩"]) {
      await rank(q);
      await has("ranks", /일치 점수/);
    }
    await hit("코딩 수업 보기");
    assert.equal(await val("cq"), "코딩");
    await nav(5);
    await rank("개발자");
    await hit("일치한 전공 14개 모두 보기");
    assert.equal(await p.locator("#ranks>div").count(), 14);
    assert(await p.locator("#ranks + #matchingPairs").count());
    await hit("처음 3개만 보기");
    console.log("06–10 OK");
    await init();
    await nav(0);
    await add("같은 과목", 0, "인정");
    await add("같은 과목", 1, "인정");
    await nav(3);
    yes();
    await hit("별개 과목으로 인정");
    await hit("중복 검토로 되돌리기");
    await has("progressList", /중복 확인 대기/);
    await init();
    await nav(0);
    await c("addItem");
    await p.evaluate(() => {
      document.getElementById("kind").value = "전공";
      document.getElementById("kind").onchange();
      document.getElementById("entryMore").open = true;
    });
    await fill("task", "첫 과목");
    await sel("state", "인정");
    await fill("amount", "0");
    await c("commit");
    await nav(3);
    await has("gradLabel", /확인 대기 1건/);
    yes();
    await hit("실제 0학점 과목으로 확인");
    await has("gradLabel", /1건을 반영/);
    await nav(4);
    await query("수강신청 방법");
    assert.match(
      await p.locator("#refsList summary").first().innerText(),
      /^수강신청 /,
    );
    await query("전과");
    await has("refsList", /일반전부/);
    await query("학식");
    assert(!/입학식/.test(await p.innerText("#refsList")));
    console.log("11–14 OK");
    await init();
    for (let i = 0; i < 5; i++) await p.getByText(/둘 다 모르겠어요/).click();
    await p.reload();
    await has("experience", /체험 다시 시작/);
    assert(!/둘 다 모르겠어요/.test(await p.innerText("#experience")));
    await hit("체험 다시 시작");
    await has("experience", /둘 다 모르겠어요/);
    await nav(1);
    for (const [q, title] of [
      ["글쓰기", "사고와 표현"],
      ["컴프", "컴퓨터프로그래밍"],
    ]) {
      await fill("cq", q);
      await has("matches", new RegExp(title));
    }
    await nav(0);
    await c("addItem");
    await p.evaluate(() => {
      document.getElementById("kind").value = "전공";
      document.getElementById("kind").onchange();
      document.getElementById("entryMore").open = true;
    });
    await fill("task", "학생회");
    await fill("memo", "초안");
    await nav(1);
    await fill("cq", "데이터마이닝");
    await c("matches .addCourseRow");
    await hit("작성 이어가기");
    assert.equal(await val("task"), "학생회");
    assert.equal(await val("memo"), "초안");
    await c("commit");
    assert.equal(await n(), 2);
    console.log("15–17 OK");
    await nav(4);
    await query("트랙");
    await has("refsList", /전공으로 공부할 분야/);
    await query("기숙사");
    await has("refsList", /홈페이지에서 확인/);
    assert.equal(await val("rq"), "기숙사");
    await query("장학금");
    await has("refsList", /신입생 신청 가능 여부/);
    await query("");
    assert((await p.locator("#refsList details").count()) < 8);
    await c("refsList summary");
    await c("refsList .refLinks button");
    assert(await val("refChoice"));
    assert.deepEqual(errors, []);
    console.log("18–21 OK");
  } finally {
    await browser.close();
  }
})();
