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
    const gpa = async (x) => {
      await nav(3);
      await fill("gpa", x);
      await p.keyboard.press("Tab");
    };
    for (const pass of [true, false]) {
      await init();
      const other = await ctx.newPage();
      await other.goto(url);
      if (pass) {
        await setup();
        await sel("CTE0002", "B0 이상");
        await c("trackCommit");
      } else {
        await saveGrade();
        await c("generate");
        await c("saveFirst");
      }
      await season(other, 1);
      if (pass) await p.reload();
      else p = other;
      await nav(2);
      if (!pass) {
        await sel("entryUnit", "컴퓨터공학부");
        await sel("first", "웹공학트랙");
        await sel("second", "빅데이터트랙");
        assert(await p.isDisabled("#trackCommit"));
      } else assert.equal(await val("CTE0002"), "B0 이상");
      assert.equal(await val("CTE0001"), pass ? "B0 이상" : "B0 미만");
      assert.equal(await val("entryUnit"), "컴퓨터공학부");
      assert.equal(await val("standing"), "2");
    }
    console.log("01–02 OK");
    await init();
    for (const x of ["3.4", "4.8", "3.5", ""]) {
      await gpa(x);
      await p.reload();
      await nav(3);
      assert.equal(await val("gpa"), x === "4.8" ? "3.4" : x);
    }
    await setup();
    await nav(4);
    await nav(2);
    await gpa("3.5");
    await nav(2);
    assert.equal(await val("second"), "빅데이터트랙");
    assert.equal(await val("CTE0001"), "B0 이상");
    console.log("03,07 OK");
    await init();
    await nav(5);
    await rank("코딩을 하고 싶어요");
    const ranks = () => p.innerText("#ranks");
    const coding = await ranks();
    assert(coding);
    await rank("저는 코딩을 하고 싶어요");
    assert.equal(await ranks(), coding);
    await rank("그림 그리는 게 좋아요");
    assert.doesNotMatch(await ranks(), /일치한 표현 · .*게/);
    await rank("코딩이랑 그림");
    await has("rankNote", /코딩만 보기/);
    await hit("그림만 보기");
    await has("ranks", /일치 점수/);
    await rank("프로그래머");
    assert.equal(await ranks(), coding);
    await rank("AI");
    const ai = await ranks();
    await rank("인공지능");
    assert.equal(await ranks(), ai);
    await has("rankNote", /대상 제한/);
    await rank("개발자");
    await c("openPlan");
    const second = "빅데이터트랙";
    await sel("second", second);
    assert(!(await p.isVisible("#generate")));
    await nav(5);
    await p.locator("#ranks .checkEligibility").first().click();
    assert(await val("first"));
    await sel("second", second);
    await c("generate");
    await has("preview", /빅데이터트랙/);
    console.log("04,05,13,14 OK");
    await init();
    await nav(5);
    await rank("개발자");
    await hit("일치한 전공 14개 모두 보기");
    await p.locator("#ranks .actions button").nth(4).click();
    const first = await val("first");
    await c("generate");
    await nav(4);
    await p.goBack();
    await nav(3);
    await sel("year", "2027");
    await nav(2);
    assert.equal(await val("first"), first);
    assert.equal(await val("baseYear"), "2027");
    assert.equal(await p.innerText("#preview"), "");
    await nav(5);
    assert.equal(await val("job"), "개발자");
    assert.equal(await p.locator("#ranks>div").count(), 14);
    await init();
    await nav(5);
    await rank("웹 개발자");
    await p.locator("#ranks .checkEligibility").first().click();
    await c("generate");
    await c("saveFirst");
    await nav(5);
    assert.equal(await val("first"), "");
    await c("recentSearch button");
    assert.equal(await val("first"), "웹공학트랙");
    await nav(5);
    assert.equal(await val("job"), "웹 개발자");
    await has("ranks", /웹공학트랙/);
    console.log("08,15 OK");
    for (const rename of [true, false]) {
      await init();
      await course("컴퓨터프로그래밍");
      await edit();
      if (rename) await fill("task", "컴프");
      await sel("state", "인정");
      await fill("amount", "3");
      await c("commit");
      await setup();
      await c("generate");
      await c("saveFirst");
      assert.doesNotMatch(await p.innerText("#activities"), /컴퓨터프로그래밍/);
    }
    console.log("06 OK");
    await init();
    await season(p, 1);
    await has("journeyTracks", /신청 대상/);
    assert(await p.isVisible("#journeyTracks a"));
    await nav(4);
    for (const [q, re] of [
      ["학사일정", /학부학사일정.*20\d\d/],
      ["재수강", /성적평가안내/],
      ["수강신청 정정", /^수강신청 /],
      ["계절학기 재수강", /계절학기/],
    ]) {
      await query(q);
      assert.match(
        await p.locator("#refsList summary").first().innerText(),
        re,
      );
    }
    for (const [q, re] of [
      ["전공 바꾸기", /무엇을/],
      ["트랙 바꾸기", /트랙 변경 검토/],
      ["트랙 변경하고 싶어요", /트랙 변경 검토/],
      ["수강철회", /수강포기/],
      ["수강신청 취소", /수강신청 정정/],
    ]) {
      await query(q);
      await has("refsList", re);
    }
    console.log("10–12,17,18 OK");
    await init();
    await nav(0);
    await c("addItem");
    await p.evaluate(() => {
      document.getElementById("kind").value = "전공";
      document.getElementById("kind").onchange();
      document.getElementById("entryMore").open = true;
    });
    await fill("task", "세미나");
    await sel("state", "인정");
    await fill("amount", "0");
    await c("commit");
    await has("summaryLine", /합계에서 제외/);
    await c("toStart");
    await has("resumePlan", /합계에서 제외/);
    await nav(3);
    await has("progressList", /합계에서 제외/);
    await hit("학점 입력");
    assert(
      await p.locator("#amount").evaluate((e) => e === document.activeElement),
    );
    await p.keyboard.type("3");
    await c("cancel");
    await nav(3);
    await hit("학점 입력");
    assert.equal(await val("amount"), "0");
    await fill("amount", "3");
    await c("commit");
    await c("toStart");
    assert.doesNotMatch(await p.innerText("#resumePlan"), /합계에서 제외/);
    console.log("09,16 OK");
    await init();
    await course("데이터마이닝");
    await edit();
    await fill("task", "데이터마이닝 (관심)");
    await fill("memo", (await val("memo")) + "\n직접 쓴 내용");
    await c("commit");
    await edit();
    await sel("kind", "비교과");
    await fill("amount", "40");
    yes();
    await c("commit");
    await edit();
    assert.equal(await val("memo"), "직접 쓴 내용");
    assert.deepEqual(errors, []);
    console.log("19 OK");
  } finally {
    await browser.close();
  }
})();
