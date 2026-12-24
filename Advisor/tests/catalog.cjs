const { chromium } = require("playwright-core"),
  { pathToFileURL } = require("url"),
  a = require("node:assert");
(async () => {
  const b = await chromium.launch({ channel: "chrome" });
  try {
    let p = await b.newPage();
    p.setDefaultTimeout(9000);
    p.on("pageerror", (e) => console.error(e.message));
    let accepted = false;
    p.on("dialog", (d) => (accepted ? d.accept() : d.dismiss()));
    await p.goto(pathToFileURL(process.cwd() + "/Proposal/roadmap.html").href);
    await p.click('#barNav [data-screen-index="0"]');
    await p.click("#barNav [data-screen-index='1']");
    for (let [i, n] of [
      [3, 190],
      [4, 90],
      [5, 20],
      [6, 29],
      [7, 121],
    ]) {
      if (!(await p.$eval("#courseFilters", (e) => e.open))) await p.click("#courseFilters summary");
      await p.selectOption("#ctype", { index: i });
      a.equal(await p.evaluate(() => results.length), n);
    }
    if (!(await p.$eval("#courseFilters", (e) => e.open))) await p.click("#courseFilters summary");
    await p.selectOption("#ctype", { index: 3 });
    if (!(await p.$eval("#courseFilters", (e) => e.open))) await p.click("#courseFilters summary");
    await p.selectOption("#offered", { index: 1 });
    a.equal(await p.evaluate(() => results.length), 116);
    if (!(await p.$eval("#courseFilters", (e) => e.open))) await p.click("#courseFilters summary");
    await p.selectOption("#offered", { index: 2 });
    await p.fill("#cq", "V020038");
    a.equal(await p.evaluate(() => results.length), 4);
    a((await p.innerText("#matches")).includes("웹공학트랙"));
    await p.locator("#matches .addCourseRow").first().click();
    a.equal(await p.locator(".activity").count(), 0);
    accepted = true;
    await p.selectOption("#cterm", { index: 3 });
    await p.locator("#matches .addCourseRow").first().click();
    a.equal(await p.locator(".activity").count(), 1);
    await p.click("#barNav [data-screen-index='2']");
    await p.click("#trackDiagram button");
    await p.selectOption("#first", "웹공학트랙");
    a(await p.locator("#second option[value=웹공학트랙]").isDisabled());
    a.equal(await p.inputValue("#second"), "");
    await p.selectOption("#second", "빅데이터트랙");
    await p.click("#trackCommit");
    await p.click("#barNav [data-screen-index='2']");
    let [dl] = await Promise.all([
      p.waitForEvent("download"),
      p.click("#recordTools summary").then(() => p.click("#backup")),
    ]);
    await p.selectOption("#first", "전자트랙");
    await p.setInputFiles("#file", await dl.path());
    await p.waitForFunction(
      () => document.getElementById("first").value === "웹공학트랙",
    );
    console.log(
      await p.evaluate(() => [
        plan.rows[0].code,
        plan.rows[0].major,
        prof().second,
      ]),
    );
    await p.click("#barNav [data-screen-index='4']");
    await p.fill("#rq", "학사편입생");
    a((await p.innerText("#refsList")).includes("편입생 이수체계"));
    console.log("확인 완료");
  } finally {
    await b.close();
  }
})().catch((e) => {
  console.log(e.message.slice(0, 180));
  process.exitCode = 1;
});
