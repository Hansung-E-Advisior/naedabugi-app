const { chromium } = require("playwright-core"),
  assert = require("node:assert/strict"),
  { pathToFileURL } = require("url");
(async () => {
  const b = await chromium.launch({ channel: "chrome" });
  try {
    const p = await b.newPage({ viewport: { width: 1360, height: 900 } }),
      errors = [];
    p.on("pageerror", (e) => errors.push(e.message));
    p.setDefaultTimeout(7000);
    const click = (id) => p.click("#" + id),
      sel = (id, v) => p.selectOption("#" + id, v),
      txt = (id) => p.innerText("#" + id);
    await p.goto(pathToFileURL(process.cwd() + "/Proposal/roadmap.html").href);
    const cases = await p.evaluate(() => {
      const v = (a, b, route = "융합전공Ⅰ") => ({
        ...prof(),
        first: a,
        second: b,
        route,
      });
      const c = {
        entryUnit: "컴퓨터공학부",
        shift: "주간",
        standing: "2",
        CTE0001: "B0 이상",
        CTE0002: "B0 이상",
      };
      const web = "웹공학트랙",
        big = "빅데이터트랙",
        biz = "기업경영트랙",
        game = "게임그래픽디자인트랙",
        ai = "AI응용학과",
        own = "자기설계전공",
        base = v(web, big);
      const inspect = (a, b, params = {}, k) =>
        TR.inspect(v(a, b, k), { ...c, ...params }, base);
      const blocked = (...args) => !!inspect(...args).errors.length;
      return {
        regular: !blocked(web, big),
        outside: blocked(biz, web),
        art: blocked("동양화전공", web, { entryUnit: TR.P.free }),
        free: !blocked(web, biz, { entryUnit: TR.P.free }),
        self: !blocked(own, web, {
          entryUnit: TR.P.free,
          selfGrade: "이수 중",
        }),
        selfFail: blocked(own, web, {
          entryUnit: TR.P.free,
          selfGrade: "미이수",
        }),
        cross: inspect(web, game).facts.some((t) => t.includes("교차")),
        night: !blocked(web, "UX/UI디자인트랙", { shift: "야간" }),
        dayFail: blocked(game, web, { entryUnit: "ICT디자인학부" }),
        future: blocked("융합행정학과", biz, { entryUnit: "융합행정학과" }),
        startFail: blocked("창업트랙", biz, { entryUnit: TR.P.free }),
        startYes: !blocked(web, "창업트랙"),
        global: blocked("SW융합학과", ai, { entryUnit: "SW융합학과" }),
        unavailable: blocked(web, "SW융합학과"),
        both: inspect(web, big).codes.length === 2,
        one: inspect(big, "모바일소프트웨어트랙").codes.length === 1,
        gradeFail: blocked(web, biz, { CTE0002: "B0 미만" }),
        quota: inspect(web, ai).notes.some((t) => t.includes("14명")),
        changeTime: blocked(web, biz, { trackMode: "change", standing: "8" }),
        change: !blocked(biz, big, { trackMode: "change", standing: "4" }),
        transfer: TR.inspect(
          v(biz, big),
          { ...c, trackMode: "change", standing: "4" },
          v(web, "UX/UI디자인트랙"),
        ).errors.some((t) => t.includes("전부")),
        wrongRoute: blocked(web, big, {}, "융합전공Ⅱ"),
        rightRoute: !blocked(ai, big, { entryUnit: ai }, "융합전공Ⅱ"),
        single: !blocked(ai, "", { entryUnit: ai }, "창의융합대학 심화"),
        job: TR.pair(web, "융합보안학과").career.includes("웹보안"),
        route: TR.targets(v(ai, big, "융합전공Ⅱ")).join(",") === "57,21",
        old: !TR.inspect(
          { ...base, year: "2022" },
          { ...c, CTE0002: "B0 미만" },
        ).errors.length,
      };
    });
    assert.deepEqual(
      Object.keys(cases).filter((k) => !cases[k]),
      [],
    );
    await p.click('#barNav [data-screen-index="2"]');
    await sel("entryUnit", "컴퓨터공학부");
    await click("extraTitle");
    await sel("shift", "주간");
    await sel("standing", "2");
    assert((await p.locator("#trackOffers button").count()) >= 2);
    await sel("first", "웹공학트랙");
    await sel("second", "빅데이터트랙");
    if (await p.isVisible("#gradeOptions:not([open])")) await p.click("#gradeOptions summary");
    await sel("CTE0001", "B0 이상");
    await sel("CTE0002", "B0 미만");
    assert(await p.isDisabled("#trackCommit"));
    await click("generate");
    assert(await p.isDisabled("#saveMajor"));
    await p.click('#barNav [data-screen-index="2"]');
    await p.getByText("미리 보기 닫기", { exact: true }).click();
    await sel("CTE0002", "B0 이상");
    await p.check("#pinContext");
    await click("pinTrack");
    assert.match(await p.innerText("#trackPins"), /B0 이상/);
    await sel("second", "융합보안학과");
    await click("pinTrack");
    assert.equal(await p.locator("#trackPins .pinGrid>div").count(), 2);
    await sel("second", "빅데이터트랙");
    await click("trackCommit");
    await click("changeTrack");
    assert.equal(await p.inputValue("#trackMode"), "change");
    await p.click('#barNav [data-screen-index="0"]');
    await click("choose");
    assert.equal(await p.inputValue("#trackMode"), "choose");
    await p.click('#barNav [data-screen-index="0"]');
    await p.evaluate(() => {
      plan.rows = ["웹공학트랙", "빅데이터트랙"].map((major, i) => ({
        major,
        task: ["웹 프로그래밍", "빅데이터기초"][i],
        state: "인정",
        kind: "전공",
        area: "필수",
        amount: 3,
        memo: "",
        term: 3,
      }));
      save();
      render();
    });
    await p.reload();
    await p.click('#barNav [data-screen-index="2"]');
    assert.equal(await p.inputValue("#entryUnit"), "컴퓨터공학부");
    await sel("standing", "4");
    await sel("trackMode", "change");
    await sel("second", "기업경영트랙");
    assert((await txt("trackImpact")).includes("6 → 3학점"));
    assert((await txt("trackImpact")).includes("빅데이터기초"));
    assert.equal(await p.evaluate(() => prof().second), "빅데이터트랙");
    await click("trackCommit");
    await p.click('#barNav [data-screen-index="3"]');
    const grad = await txt("progressList");
    assert(grad.includes("3 / 78학점"));
    assert(grad.includes("6 / 130학점"));
    assert(grad.includes("일반선택 예상"));
    assert.equal(await p.evaluate(() => plan.rows[1].major), "빅데이터트랙");
    assert.deepEqual(errors, []);
    console.log(
      "track policy",
      Object.keys(cases).length,
      "+ UI, save, impact OK",
    );
  } finally {
    await b.close();
  }
})().catch((e) => {
  console.error(e.message.slice(0, 300), e.stack.slice(-200));
  process.exitCode = 1;
});
