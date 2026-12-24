const pick = require("./pick.cjs");
const { chromium } = require("playwright-core");
const assert = require("node:assert/strict"),
  { pathToFileURL } = require("url");
(async () => {
  const b = await chromium.launch({ channel: "chrome" });
  try {
    const p = await b.newPage({ viewport: { width: 390, height: 850 } }),
      errors = [];
    p.on("pageerror", (e) => errors.push(e.message));
    p.setDefaultTimeout(9000);
    await p.goto(pathToFileURL(process.cwd() + "/Proposal/roadmap.html").href);
    await p.click('#barNav [data-screen-index="0"]');
    const click = (id) => p.click("#" + id),
      choose = (m) => pick(p, m);
    const rows = () => p.evaluate(() => plan.rows);
    const fresh = async () => {
      await p.evaluate(() => localStorage.removeItem("hsu-road-v1"));
      await p.reload();
      await click("advisorStart");
    };
    await fresh();
    await choose("뷰티디자인학과");
    await click("generate");
    if (!(await p.$eval("#laterTerms", (e) => e.open))) await p.click("#laterTerms summary");
    await click("allTerms");
    const pre = p
      .locator("#preview label")
      .filter({ hasText: "전공　뷰티필드스터디2" })
      .locator("input");
    await pre.uncheck();
    if (await p.locator("#saveMajor").count()) await p.check("#saveMajor");
    await click("saveFirst");
    assert.equal((await rows()).length, 0);
    await pre.check();
    if (await p.locator("#saveMajor").count()) await p.check("#saveMajor");
    await click("saveFirst");
    const a = await rows();
    assert.equal(a.find((x) => x.task.startsWith("뷰티필드스터디2")).term, 5);
    assert.equal(a.find((x) => x.task === "뷰티캡스톤디자인").term, 6);
    await fresh();
    await choose("웹공학트랙");
    await click("bookPanel summary");
    await p.fill("#baseYear", "2023");
    await p.selectOption("#bookPolicy", "strict");
    await click("generate");
    if (!(await p.$eval("#laterTerms", (e) => e.open))) await p.click("#laterTerms summary");
    await click("allTerms");
    if (await p.locator("#saveMajor").count()) await p.check("#saveMajor");
    await click("saveFirst");
    const actual = (await rows()).filter((r) => r.kind === "전공");
    assert(
      actual.some(
        (x) => x.ref === 9003 && x.term === 6 && x.task.includes("웹공학"),
      ),
    );
    assert(actual.some((x) => x.ref === 118 && x.term === 7));
    assert(actual.every((x) => x.term >= 6));
    await fresh();
    await choose("웹공학트랙");
    await click("generate");
    if (!(await p.$eval("#laterTerms", (e) => e.open))) await p.click("#laterTerms summary");
    await click("allTerms");
    if (await p.locator("#saveMajor").count()) await p.check("#saveMajor");
    await click("saveFirst");
    const w = await rows();
    for (const [n, i] of [
      ["웹 프로그래밍", 3],
      ["웹 서버 프로그래밍", 4],
      ["웹 프레임워크1", 5],
      ["웹 프레임워크2", 6],
      ["클라우드컴퓨팅", 7],
    ])
      assert.equal(w.find((x) => x.task === n)?.term, i, n);
    await fresh();
    await choose("웹공학트랙");
    await click("bookPanel summary");
    const input = async (text) => {
      await p.setInputFiles("#bookFile", {
        name: "fixture.csv",
        mimeType: "text/csv",
        buffer: Buffer.from(text),
      });
    };
    const header = "연도,학기,전공,과목명,과목코드,학점,필수선수과목,출처\n";
    await input(
      header +
        [
          "2026,1,웹공학트랙,테스트기초,X1,3,,검증용",
          "2026,2,웹공학트랙,테스트심화,X2,3,테스트기초,검증용",
          "2026,1,웹공학트랙,동시수강,X3,3,테스트기초,검증용",
          "2026,2,웹공학트랙,웹 프로그래밍,X4,3,,검증용",
          "2027,2,웹공학트랙,순환1,X5,3,순환2,검증용",
          "2027,1,웹공학트랙,순환2,X6,3,순환1,검증용",
        ].join("\n"),
    );
    await p.waitForFunction(() => $("bookStatus").textContent.includes("6행"));
    await input(header + "2026,3,웹공학트랙,오류,X1,3,,검증용");
    await p.waitForFunction(() =>
      $("bookStatus").textContent.includes("기존 자료 유지"),
    );
    await p.selectOption("#bookPolicy", "strict");
    await click("generate");
    if (!(await p.$eval("#laterTerms", (e) => e.open))) await p.click("#laterTerms summary");
    await click("allTerms");
    if (await p.locator("#saveMajor").count()) await p.check("#saveMajor");
    await click("saveFirst");
    const z = (await rows()).filter((r) => r.kind === "전공");
    assert(z.every((r) => r.term < 2));
    assert.equal(z.find((r) => r.task === "테스트심화").term, 1);
    assert.equal(z.find((r) => r.task === "웹 프로그래밍").amount, 3);
    assert(!z.some((x) => /동시수강|순환/.test(x.task)));
    assert.equal(
      await p.evaluate(() => document.documentElement.scrollWidth),
      390,
    );
    await p.reload();
    await click("advisorStart");
    assert.equal(await p.inputValue("#bookPolicy"), "strict");
    assert.equal(
      await p.evaluate(() => catalog.filter((c) => c[3] === 9002).length),
      6,
    );
    assert.deepEqual(errors, []);
    console.log("registration ok");
  } finally {
    await b.close();
  }
})().catch((e) => {
  console.error(e.message.slice(0, 300), e.stack.slice(-150));
  process.exitCode = 1;
});
