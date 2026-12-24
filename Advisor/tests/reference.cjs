const { chromium } = require("playwright-core"),
  assert = require("node:assert/strict"),
  { pathToFileURL } = require("node:url");
// Patterns adopted from the planners listed in REVIEW-2.1.md.
(async () => {
  const browser = await chromium.launch({ channel: "chrome" }),
    errors = [];
  const ctx = await browser.newContext({
    viewport: { width: 1280, height: 800 },
    reducedMotion: "reduce",
  });
  ctx.setDefaultTimeout(5000);
  ctx.setDefaultNavigationTimeout(30000);
  ctx.on("weberror", (e) => errors.push(e.error().message));
  const p = await ctx.newPage();
  await p.goto(
    process.env.APP_URL ||
      pathToFileURL(process.cwd() + "/Proposal/roadmap.html").href,
  );
  const nav = (i) => p.click('#barNav [data-screen-index="' + i + '"]');
  const rows = () => p.evaluate(() => plan.rows.map((r) => r.state));

  // Recommendation cards name courses; the score is secondary.
  await nav(5);
  await p.fill("#job", "데이터 분석");
  await p.click("#rankNow");
  assert.equal(await p.locator("#ranks .rankCourses").count(), 3);
  assert.match(await p.innerText("#ranks .rankReasons summary"), /일치 점수/);
  await p.locator("#ranks .checkEligibility").first().click();
  await p.click("#generate");
  await p.click("#saveFirst");

  // The semester board shows what is in each semester.
  const names = await p.locator("#terms button").first().innerText();
  assert.match(names, /웹프로그래밍기초[\s\S]*외 \d+건/);
  const tops = await p.$$eval("#terms button:not(.later)", (a) =>
    a.map((e) => e.getBoundingClientRect().top),
  );
  assert.equal(new Set(tops).size, 1);
  for (const row of await p.locator("#activities .activity").all()) {
    // Closed cards show the name, type and credits with one control.
    assert((await row.boundingBox()).height < 100);
    assert.equal(await row.locator("button:visible").count(), 1);
    assert(!(await row.innerText()).includes(" · "));
  }

  // Four or more search results fit the first view.
  await nav(1);
  await p.fill("#cq", "데이터");
  const seen = await p.$$eval(
    "#matches .result .addCourseRow",
    (a) => a.filter((e) => e.getBoundingClientRect().bottom < innerHeight).length,
  );
  assert(seen >= 4, "visible results " + seen);
  await p.locator("#matches .courseAbout summary").first().click();
  assert.match(
    await p.locator("#matches .result").first().innerText(),
    /미확인|편성/,
  );

  // Planned credits are shown apart from recognised ones.
  await nav(3);
  const total = p.locator("#progressList .meter").first();
  assert.match(await total.innerText(), /인정 0학점/);
  assert.match(await total.innerText(), /계획 \d+학점/);
  assert.equal(await total.locator("progress").evaluate((e) => e.value), 0);

  // Returning students see and tick this semester's list first.
  await p.click("#toStart");
  const count = (await rows()).length;
  assert.equal(await p.locator(".todoList li").count(), Math.min(count, 8));
  const list = await p.locator("#resumePlan").boundingBox(),
    quiz = await p.locator("#experience").boundingBox();
  assert(list.y < quiz.y);
  await p.locator("#resumePlan .todoTick").first().click();
  assert.equal((await rows()).filter((s) => s === "완료").length, 1);
  assert.match(await p.innerText("#resumePlan b"), /1\/\d+ 완료/);
  await p.reload();
  assert.equal((await rows()).filter((s) => s === "완료").length, 1);
  await p.locator('#resumePlan .todoTick[aria-pressed="true"]').click();
  assert.equal((await rows()).filter((s) => s === "완료").length, 0);

  // Finishing the semester keeps its own count and names the next plan apart.
  await p.evaluate(() => {
    plan.rows.push({ ...plan.rows[0], id: "next", term: 1, task: "다음 학기 과목" });
    save();
  });
  await p.reload();
  for (let i = 0; i < count; i++)
    await p.locator('.todoTick[aria-pressed="false"]').first().click();
  const done = await p.innerText("#resumePlan");
  assert.match(done, /\(1학년 1학기\) (\d+)\/\1 완료/);
  assert.match(done, /다음 계획 · 1학년 2학기 · 다음 학기 과목/);

  // Every visible control is at least 24px high and avoids registrar jargon.
  for (const i of [0, 1, 2, 3, 4, 5]) {
    await nav(i);
    const [small, words] = await p.evaluate(() => [
      [...document.querySelectorAll("button,summary,select,input,main a")]
        .filter((e) => e.checkVisibility())
        .map((e) => (e.type === "checkbox" && e.closest("label")) || e)
        .filter((e) => {
          const h = e.getBoundingClientRect().height;
          return h && h < 24;
        })
        .map((e) => e.innerText || e.id),
      document.querySelector("main").innerText,
    ]);
    assert.deepEqual(small, [], "screen " + i);
    assert.doesNotMatch(words, /귀속|합산 보류|선수 조건 미확인/);
  }

  // A tick in one tab keeps the other tab's change.
  const other = await ctx.newPage();
  await other.goto(p.url());
  await p.click("#toStart");
  await p.reload();
  await other.evaluate(() => {
    plan.rows.push({ ...plan.rows[0], id: "tab-b", term: 2, task: "다른 탭 활동" });
    save();
  });
  const tick = p.locator(".todoTick").first(),
    before = await tick.getAttribute("aria-pressed"),
    name = await tick.getAttribute("aria-label");
  await tick.click();
  const merged = await p.evaluate(
    () => JSON.parse(localStorage.getItem("hsu-road-v1")).rows,
  );
  assert(merged.some((r) => r.task === "다른 탭 활동"));
  assert.equal(
    merged.find((r) => r.term === 0 && name === r.task + (r.kind === "비교과" ? " 활동 완료" : " 이수 완료")).state === "완료",
    before === "false",
  );

  // Personal notes stay whole, and notes saved with earlier wording still split.
  await nav(1);
  await p.fill("#cq", "컴퓨터구조");
  p.on("dialog", (d) => d.accept());
  await p.locator("#matches .addCourseRow").first().click();
  const notes = await p.evaluate(() => {
    const row = plan.rows.find((r) => r.sourceKey && r.courseMemo && r.ref),
      old = structuredClone(row);
    old.memo = old.courseMemo
      .replaceAll("열리는지 확인 필요", "개설 미확인")
      .replaceAll("먼저 들을 과목 확인 필요", "선수 조건 미확인");
    delete old.courseMemo;
    delete old.separateMemo;
    const plain = personalMemo(old);
    old.memo += "\n내 메모";
    const mine = personalMemo(old);
    row.separateMemo = true;
    row.memo = "직접 쓴 긴 메모 ".repeat(30);
    plan.term = row.term;
    save();
    render();
    return [plain, mine];
  });
  assert.deepEqual(notes, ["", "내 메모"]);
  await nav(0);
  assert(
    await p.$$eval("#activities p", (a) =>
      a.some(
        (e) =>
          e.textContent.startsWith("직접 쓴 긴 메모") &&
          e.scrollWidth <= e.clientWidth,
      ),
    ),
  );
  assert.deepEqual(errors, []);
  await browser.close();
  console.log("Reference patterns passed");
})().catch((e) => {
  console.error(e);
  process.exit(1);
});
