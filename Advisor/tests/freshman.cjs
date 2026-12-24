const season = require("./season.cjs");
const { chromium } = require("playwright-core"),
  assert = require("node:assert/strict"),
  { pathToFileURL } = require("url");
(async () => {
  const b = await chromium.launch({ channel: "chrome" });
  try {
    const p = await b.newPage({ viewport: { width: 1280, height: 800 } }),
      errors = [];
    p.setDefaultTimeout(6000);
    p.on("pageerror", (e) => errors.push(e.message));
    const nav = (name) =>
        p
          .locator("#siteNav")
          .getByRole("link", { name, exact: true })
          .click(),
      pick = (n) => p.locator("#experience .answer").nth(n).click(),
      click = (id) => p.click("#" + id),
      rows = () => p.evaluate(() => plan.rows);
    await p.goto(pathToFileURL(process.cwd() + "/Proposal/roadmap.html").href);
    await pick(0);
    await p.reload();
    assert.equal(await p.locator("#experience .answer").count(), 3);
    await pick(1);
    assert(!(await p.innerText("#experience")).includes("상담할 때"));
    await p
      .getByText(/수업 살펴보기/)
      .first()
      .click();
    assert.equal(await p.inputValue("#cq"), "크리에이티브워크숍");
    await nav("홈");
    await p.locator("#experience .primary").click();
    await pick(0);
    await pick(0);
    assert(!(await p.innerText("#reachMain")).includes("숫자를 비교"));
    await season(p, 1);
    await p.getByText("이 수업 보기", { exact: true }).click();
    assert.equal(await p.inputValue("#cq"), "빅데이터기초");
    assert.equal(await p.locator("#cterm").evaluate((e) => e.selectedIndex), 1);
    await nav("홈");
    await p.getByText("이 전공으로 계획 미리 보기").click();
    assert.equal(await p.locator("#begin").evaluate((e) => e.selectedIndex), 1);
    assert.equal(await p.evaluate(() => prof().first), "");
    assert.match(await p.innerText("#preview"), /체험 수업 「빅데이터기초」/);
    await click("saveFirst");
    let r = await rows();
    assert(r.length && r.every((x) => x.term === 1));
    assert.equal(await p.evaluate(() => prof().first), "");
    await p.locator(".receipt button").click();
    assert.equal((await rows()).length, 0);
    await nav("수업 찾기");
    await p.fill("#cq", "전혀없는과목");
    await p.locator('#found button:has-text("직접 기록하기")').click();
    assert.equal(await p.inputValue("#task"), "전혀없는과목");
    await click("cancel");
    await nav("수업 찾기");
    if (!(await p.$eval("#courseFilters", (e) => e.open))) await p.click("#courseFilters summary");
    await click("clearQuery");
    await p.fill("#cq", "컴퓨터프로그래밍");
    if (!(await p.$eval("#courseFilters", (e) => e.open))) await p.click("#courseFilters summary");
    await p.selectOption("#ctype", { index: 8 });
    await p.locator("#matches .addCourseRow").first().click();
    assert(await p.locator("#matches .addCourseRow").first().isDisabled());
    await p.locator('.courseFeedback button:has-text("계획에서 보기")').click();
    await p.locator(".markDone").first().click();
    assert.equal((await rows())[0].state, "완료");
    await p.locator(".markDone").first().click();
    assert.equal((await rows())[0].state, "계획");
    await nav("홈");
    await p.getByText("이 전공으로 계획 미리 보기").click();
    await p.check("#saveMajor");
    await click("saveFirst");
    assert.equal(await p.evaluate(() => prof().first), "빅데이터트랙");
    await p.locator(".receipt button").click();
    assert.equal(await p.evaluate(() => prof().first), "");
    assert.equal((await rows()).length, 1);
    assert.deepEqual(errors, []);
    console.log("freshman journey ok");
  } finally {
    await b.close();
  }
})().catch((e) => {
  console.error(e.message.slice(0, 300), e.stack.slice(-180));
  process.exitCode = 1;
});
