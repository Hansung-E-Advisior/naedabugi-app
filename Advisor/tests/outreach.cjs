const { chromium } = require("playwright-core"),
  assert = require("node:assert/strict"),
  { pathToFileURL } = require("url"),
  fs = require("fs");
(async () => {
  const b = await chromium.launch({ channel: "chrome" });
  try {
    const p = await b.newPage({
      viewport: { width: 375, height: 812 },
      timezoneId: "Asia/Seoul",
    });
    p.setDefaultTimeout(4000);
    const errors = [];
    p.on("pageerror", (e) => errors.push(e.message));
    await p.goto(pathToFileURL(process.cwd() + "/Proposal/roadmap.html").href);
    const click = (s) => p.click(s),
      ans = (i) => p.locator("#experience .answer").nth(i).click();
    await ans(0);
    await ans(0);
    await click("#experience .primary");
    assert(!(await p.innerText("#reachMain")).includes("해봤어요"));
    await p.evaluate(() => {
      plan.rows[0].suggestedOn = "2025-01-01";
      save();
    });
    await p.reload();
    assert.equal(await p.innerText("#reachAction"), "해봤어요 ✓");
    await click("#reachAction");
    assert.equal(await p.evaluate(() => plan.rows[0].state), "완료");
    assert((await p.innerText("#reachMain")).includes("시각디자인트랙"));
    await click("#reachToast button");
    assert.equal(await p.evaluate(() => plan.rows[0].state), "계획");
    await p.locator("#reachMain .tools button").first().click();
    await p.reload();
    assert(!(await p.innerText("#reachMain")).includes("해봤어요"));
    await click("#reachSummary");
    await click("#restoreReach");
    await click("#reachSummary");
    await p.locator("#reachMain").getByText("캘린더 파일 받기").click();
    await p.check("#remRepeat");
    const [dl] = await Promise.all([
      p.waitForEvent("download"),
      click("#remDownload"),
    ]);
    const data = fs.readFileSync(await dl.path(), "utf8");
    assert(
      data.includes("BEGIN:VALARM") &&
        data.includes("COUNT=4") &&
        data.endsWith("END:VCALENDAR\r\n"),
    );
    assert(data.split("\r\n").every((line) => Buffer.byteLength(line) <= 75));
    await click("#reachSummary");
    await p.uncheck("#followExplore");
    await p.reload();
    assert(!(await p.innerText("#reachMain")).includes("해봤어요"));
    await p.evaluate(() => {
      plan.rows.push({
        kind: "전공",
        task: "뷰티캡스톤디자인",
        major: "뷰티디자인학과",
        term: 6,
        state: "계획",
        amount: 0,
        memo: "",
      });
      render();
    });
    assert((await p.innerText("#reachMain")).includes("뷰티필드스터디2"));
    await click("#reachAction");
    assert.equal(await p.inputValue("#cq"), "뷰티필드스터디2(캡스톤디자인)");
    assert.deepEqual(errors, []);
    console.log("outreach ok");
  } finally {
    await b.close();
  }
})().catch((e) => {
  console.log(e.message.slice(0, 300), e.stack.slice(-120));
  process.exitCode = 1;
});
