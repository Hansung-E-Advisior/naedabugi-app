const pick = require("./pick.cjs");
const season = require("./season.cjs");
const { chromium } = require("playwright-core"),
  assert = require("node:assert/strict"),
  { pathToFileURL } = require("node:url");
(async () => {
  const b = await chromium.launch({ channel: "chrome" });
  try {
    const p = await b.newPage({ viewport: { width: 1366, height: 768 } }),
      errors = [];
    p.on("pageerror", (e) => errors.push(e.message));
    p.setDefaultTimeout(5500);
    const url =
      process.env.APP_URL ||
      pathToFileURL(process.cwd() + "/Proposal/roadmap.html").href;
    const click = (id) => p.click("#" + id),
      nav = (i) => p.click('[data-screen-index="' + i + '"]'),
      val = (id) => p.inputValue("#" + id),
      has = async (id, re) => assert.match(await p.innerText("#" + id), re);
    await p.goto(url);
    assert(!(await p.isVisible("#backup")));
    await season(p, 1);
    await click("journeyTracks button");
    assert.equal(await val("standing"), "2");
    await p.reload();
    await nav(1);
    assert.equal(await val("cterm"), "1학년 2학기");
    assert((await p.locator("#matches .result").count()) < 10);
    await p.fill("#cq", "컴퓨터프로그래밍");
    assert.match(
      await p.locator("#matches .result").first().innerText(),
      /학부 권장/,
    );
    await p.fill("#cq", "데이터");
    if (!(await p.$eval("#courseFilters", (e) => e.open))) await p.click("#courseFilters summary");
    await p.selectOption("#targetOnly", { index: 1 });
    assert(
      await p.evaluate(() =>
        results.every((c) => book.info(c).slots.includes(1)),
      ),
    );
    await nav(5);
    await nav(2);
    assert.equal(await val("begin"), "1학년 2학기");
    await nav(5);
    await click("rankNow");
    await has("rankNote", /예시/);
    await p.fill("#job", "인공지능");
    await p.press("#job", "Enter");
    await has("ranks", /외국인/);
    await p.fill("#job", "개발자");
    await p.press("#job", "Enter");
    assert(!/순위/.test(await p.innerText("#ranks")));
    await pick(p, "웹공학트랙");
    await click("bookPanel summary");
    await p.fill("#baseYear", "2027");
    await click("generate");
    assert.equal(await p.locator("#laterTerms input:checked").count(), 0);
    assert(!(await p.isChecked("#includeVision")));
    await p
      .locator("#preview label")
      .filter({ hasText: "졸업 점검도" })
      .locator("input")
      .check();
    await click("saveFirst");
    await nav(3);
    assert.equal(await val("year"), "2027");
    await has("progressList", /소속 학부에 문의/);
    await click("toStart");
    await click("resumePlan button");
    await nav(4);
    await p.fill("#rq", "트랙 신청");
    await has("refsList", /일반 학생.*\s+[\s\S]*자기설계/);
    await p.fill("#rq", "전공 추천");
    await p.locator("#refsList").getByText("전공 탐색 열기").click();
    await nav(0);
    for (let i = 0; i < 2; i++) {
      await click("addItem");
      await p.evaluate(() => {
        document.getElementById("kind").value = "전공";
        document.getElementById("kind").onchange();
        document.getElementById("entryMore").open = true;
      });
      await p.fill("#task", "인쇄 확인 과목");
      await p.fill("#amount", "3");
      await p.selectOption("#state", "인정");
      await click("commit");
    }
    await has("summaryLine", /인정 입력 3학점.*대기 3학점/);
    await p.pdf(process.env.PDF_PATH ? { path: process.env.PDF_PATH } : {});
    await has("report", /인쇄 확인 과목/);
    assert(!(await p.textContent("#report")).includes("가상 예시"));
    const prints = await p.evaluate(() => {
      const output = [];
      const original = window.print;
      window.print = () => {
        window.dispatchEvent(new Event("beforeprint"));
        output.push($("report").textContent);
        window.dispatchEvent(new Event("afterprint"));
      };
      $("planPrint").click();
      go(2);
      $("print").click();
      go(0);
      window.print = original;
      return output;
    });
    assert.match(prints[0], /인쇄 확인 과목/);
    assert.match(prints[1], /가상 예시/);
    await nav(3);
    p.once("dialog", (d) => d.accept());
    await p.getByText("별개 과목으로 인정", { exact: true }).click();
    await nav(0);
    await has("summaryLine", /인정 입력 6학점/);
    const backup = await p.evaluate(() =>
      JSON.stringify({ ...plan, rows: [] }),
    );
    let warning;
    p.once("dialog", (d) => {
      warning = d.message();
      return d.dismiss();
    });
    await p.setInputFiles("#file", {
      name: "test.json",
      mimeType: "application/json",
      buffer: Buffer.from(backup),
    });
    await p.waitForFunction(() => $("file").value === "");
    assert.match(warning, /활동 0건/);
    await has("summaryLine", /6학점/);
    await click("addItem");
    await p.evaluate(() => {
      document.getElementById("kind").value = "전공";
      document.getElementById("kind").onchange();
      document.getElementById("entryMore").open = true;
    });
    await p.fill("#task", "아직 작성 중");
    const prompt = p.waitForEvent("dialog");
    await p.evaluate(() => setTimeout(() => location.reload(), 100));
    const d = await prompt;
    assert.equal(d.type(), "beforeunload");
    await d.dismiss();
    assert.equal(await val("task"), "아직 작성 중");
    await click("cancel");
    await p.evaluate(() => localStorage.clear());
    await p.goto(url + "#today");
    await p.reload();
    for (let n = 0; n < 5; n++) {
      await p.locator("#experience .answer").first().click();
      await p.locator("#experience .answer").nth(1).click();
      if (n < 4) await click("experience .primary");
    }
    await has("experience", /5분 관찰/);
    await p.locator("#experience .sample button").first().click();
    await has("resumePlan", /5분/);
    const linked = await p.evaluate(() => {
      const results = [];
      for (const [index, scene] of experienceData.entries())
        for (const [pick, [, major]] of scene.choices.entries()) {
          plan.explore = {
            term: 0,
            index,
            done: { [index]: { pick, like: 0 } },
          };
          $("toStart").click();
          const button = [...$("experience").querySelectorAll("button")].find(
            (b) => b.textContent.includes("이 트랙으로 계획"),
          );
          button.click();
          if (!$("preview").textContent.includes("체험 수업 「"))
            results.push(major);
        }
      return results;
    });
    assert.deepEqual(linked, []);
    assert.deepEqual(errors, []);
    console.log("신입생 개선 회귀 점검 통과");
  } finally {
    await b.close();
  }
})();
