const { chromium } = require("playwright-core");
const assert = require("node:assert/strict");
const { pathToFileURL } = require("node:url");

(async () => {
  const browser = await chromium.launch({ channel: "chrome" });
  try {
    const p = await browser.newPage({
      viewport: { width: 1280, height: 800 },
      deviceScaleFactor: 0.65,
      reducedMotion: "reduce",
    });
    const errors = [];
    p.on("pageerror", (e) => errors.push(e.message));
    p.setDefaultTimeout(5000);
    await p.goto(
      process.env.APP_URL ||
        pathToFileURL(process.cwd() + "/Proposal/roadmap.html").href,
      { timeout: 25000 },
    );
    const click = (s) => p.locator(s).first().click();
    const nav = (i) => click('#barNav [data-screen-index="' + i + '"]');
    // PR 6. Work through the same route as the freshman review.
    const body = s => p.innerText(s);
    const first = s => p.locator(s).first();
    const rows = () => p.evaluate(() => plan.rows.length);
    await p.selectOption("#startUnit","컴퓨터공학부");
    await click("#tryFirst");
    assert(await p.isVisible("#experience .answer"));
    await click("#experience .answer");
    await p.getByText("아직 모르겠어요",{exact:true}).first().click();
    assert.match(await body("#journey"), /1개 체험함/);
    assert(await p.isVisible(".undecided .primary"));
    await nav(5);
    await p.fill("#job","공대");
    await p.press("#job","Enter");
    assert.equal(await p.locator("#advisor .practiceStart:visible").count(),1);
    assert(!await p.isVisible("#fromGuide .label"));
    await p.fill("#job","");
    await click("#signals [aria-expanded]");
    await click("#signals button");
    assert.match(await body("#foldChoices"), /1개 선택/);
    await click("#foldChoices");
    await click("#rankNow");
    const names = () => p.locator("#ranks [data-name]").evaluateAll(ns=>ns.map(n=>n.dataset.name));
    const before = await names();
    assert(before.length);
    await p.reload();
    assert.deepEqual(await names(),before);
    assert.match(await body("#ranks"), /활동 예시/);
    await click("#interestSummary button");
    await p.reload();
    assert.equal(await p.locator('#signals [aria-pressed=true]').count(),0);
    await p.fill("#job","웹 개발자");
    await p.press("#job","Enter");
    assert(await p.isVisible("#rankNote:focus"));
    await p.keyboard.press("Tab");
    assert(await p.isVisible("#rankNote :focus, #ranks :focus"));
    await nav(2);
    await p.selectOption("#entryUnit","컴퓨터공학부");
    assert.match(await body("#trackOffers"), /활동 예시/);
    await click("#trackOffers .pinGrid button");
    assert(await p.isVisible("#gradeOptions:not([open])"));
    await click("#generate");
    assert.match(await body("#saveFirst"), /계획만/);
    await click("#saveMajor");
    assert.match(await body("#saveFirst"), /트랙 저장/);
    await click("#saveMajor");
    await click("#saveFirst");
    assert.equal(await p.locator("#terms button").count(),8);
    await click("#toStart");
    const tick=first(".todoTick");
    const id=await tick.getAttribute("data-row");
    await tick.click();
    assert.equal(await tick.getAttribute("data-row"),id);
    assert.match(await body(".todoList"), /이수 완료/);
    const count=await rows();
    await nav(3);
    await click("#addCredit");
    await p.fill(".creditInline input","3");
    await p.press(".creditInline input","Enter");
    assert.equal(await rows(),count);
    await nav(3);
    assert.match(await body(".totalCredits"), /인정 3/);
    await nav(4);
    await click(".refQuestions button");
    await p.goBack();
    assert(await p.isVisible(".refQuestions button:focus"));
    await p.goBack();
    assert(await p.isVisible("#progressList"));
    await nav(1);
    await p.fill("#cq","엑셀");
    const alt=first("#courseIdeas button:has-text('검색 ·')");
    const n=(await alt.innerText()).match(/(\d+)건/)[1];
    await alt.click();
    assert((await body("#found")).includes(n+"건"));
    await click("#confirmedOnly");
    assert.equal(await p.getAttribute("#confirmedOnly","aria-pressed"),"true");
    assert(await p.locator(".addCourseRow").evaluateAll(bs=>bs.every(b=>
      book.info(b._course).times.includes(book.exact(document.querySelector("#cterm").selectedIndex)))));
    await click("#confirmedOnly");
    await p.selectOption("#cterm",{index:1});
    await p.fill("#cq","zzzzzz");
    await click("#courseIdeas button:has-text('검색어만 지우기')");
    assert.equal(await p.locator("#cterm").evaluate(e=>e.selectedIndex),1);
    await click("#recordTools summary");
    assert.match(await body("#fileTools"),/브라우저에만/);
    assert.deepEqual(errors,[]);
  } finally {
    await browser.close();
  }
})();
