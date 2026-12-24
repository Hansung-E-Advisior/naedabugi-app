const { chromium } = require("playwright-core"),
  assert = require("node:assert/strict"),
  { pathToFileURL } = require("url");
(async () => {
  const b = await chromium.launch({ channel: "chrome" });
  try {
    const p = await b.newPage({ viewport: { width: 1366, height: 900 } }),
      errors = [];
    p.on("pageerror", (e) => errors.push(e.message));
    p.setDefaultTimeout(4000);
    await p.goto(pathToFileURL(process.cwd() + "/Proposal/roadmap.html").href);
    const nav = (name) =>
        p
          .locator("#siteNav")
          .getByRole("link", { name, exact: true })
          .click(),
      click = (id) => p.click("#" + id);
    const check = async (screen) => {
      assert.equal(await p.getAttribute("body", "data-screen"), screen);
      assert.equal(await p.locator("nav [aria-current=page]").count(), 1);
      assert.equal(await p.isVisible("#plannerBody"), screen === "plan");
      assert.equal(await p.isVisible("#demoMore"), screen === "majors");
      assert.equal(
        await p.evaluate(() => document.documentElement.scrollWidth),
        1366,
      );
    };
    await check("today");
    await p.locator("#experience .answer").first().click();
    await p.locator("#experience .answer").first().click();
    await p.getByText("이 트랙으로 계획 미리 보기").click();
    await check("majors");
    assert.equal(await p.inputValue("#first"), "시각디자인트랙");
    assert.equal(await p.evaluate(() => prof().first), "");
    await click("generate");
    await p.check("#saveMajor");
    await click("saveFirst");
    await check("plan");
    assert.equal(await p.evaluate(() => prof().first), "시각디자인트랙");
    await nav("졸업 점검");
    await check("graduation");
    await click("addCredit");
    await check("plan");
    assert.equal(await p.inputValue("#state"), "인정");
    await p.fill("#task", "테스트 과목");
    await p.fill("#amount", "3");
    await click("commit");
    assert(!(await p.isVisible("#edit")));
    await nav("졸업 점검");
    assert((await p.innerText("#progressList")).includes("3 / 130"));
    await nav("수업 찾기");
    await check("courses");
    await p.fill("#cq", "웹 프로그래밍");
    await nav("트랙 설계");
    await check("majors");
    await p.goBack();
    await check("courses");
    assert.equal(await p.inputValue("#cq"), "웹 프로그래밍");
    await nav("학교 자료");
    await check("library");
    await nav("홈");
    await check("today");
    await nav("학기 계획");
    await click("addItem");
    await p.evaluate(() => {
      document.getElementById("kind").value = "전공";
      document.getElementById("kind").onchange();
      document.getElementById("entryMore").open = true;
    });
    await p.fill("#task", "나의 활동");
    await click("cancel");
    assert(!(await p.isVisible("#edit")));
    await nav("전공 탐색");
    await check("explore");
    await p.reload();
    await check("explore");
    assert.deepEqual(errors, []);
    console.log("desktop navigation ok");
  } finally {
    await b.close();
  }
})().catch((e) => {
  console.error(e.message.slice(0, 280), e.stack.slice(-150));
  process.exitCode = 1;
});
