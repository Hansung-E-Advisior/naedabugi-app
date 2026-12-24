// Regression cases for the nine desktop paths in PR #7.
const { chromium } = require("playwright-core");
const assert = require("node:assert/strict");
const { pathToFileURL } = require("node:url");
(async () => {
  const browser = await chromium.launch({channel:"chrome"});
  const errors = [];
  let p;
  async function fresh(width=1280,height=800) {
    if (p) await p.context().close();
    p = await browser.newPage({viewport:{width,height},reducedMotion:"reduce"});
    p.on("pageerror",e=>errors.push(e.message));
    p.setDefaultTimeout(5000);
    await p.goto(process.env.APP_URL || pathToFileURL(process.cwd()+"/Proposal/roadmap.html").href);
  }
  const first = s => p.locator(s).first();
  const click = s => first(s).click();
  const nav = i => click('#barNav [data-screen-index="'+i+'"]');
  const shot = async name => {
    if(process.env.SHOTS) await p.screenshot({path:process.env.SHOTS+"/"+name+".png"});
  };
  try {
    await fresh();
    await p.selectOption("#startUnit","컴퓨터공학부");
    await click("#tryFirst");
    await click("#experience .answer");
    await p.getByText("더 해보고 싶어요",{exact:true}).first().click();
    await click("#openExperienceCourse");
    assert.match(await p.innerText("#matches"),/내 필수 여부 확인/);
    await p.goBack();
    await p.waitForFunction(()=>{
      const el=document.querySelector("#openExperienceCourse");
      return el===document.activeElement && el.getBoundingClientRect().bottom<innerHeight;
    });
    await shot("return");
    await p.getByText("함께 배울 전공 찾기").click();
    assert.equal(await p.locator(".firstExamples button").count(),2);
    await click(".firstExamples button");
    assert.equal(await p.inputValue("#second"),"시각디자인트랙");
    assert(await p.isVisible("#saveFirst"));
    assert.equal(await p.evaluate(()=>prof().first),"");

    await fresh();
    await nav(5);
    await p.fill("#job","공대");
    await click("#rankNow");
    const task=await p.innerText("#practiceHint");
    await p.reload();
    assert.equal(await p.innerText("#practiceHint"),task);
    await p.fill("#job","");
    await click("#signals button:nth-child(2)");
    await p.fill("#job","게임");
    await click("#rankNow");
    assert.equal(await p.locator(".resultConditions button").count(),2);
    const examples=await p.locator(".rankCourses").allTextContents();
    assert.equal(examples.length,new Set(examples).size);
    await p.fill("#job","");
    assert(await p.isVisible("#job:focus"));
    assert(await p.isVisible("#ranks [data-name]"));
    await click("#ranks .checkEligibility");
    const choice=await p.inputValue("#first");
    assert(choice);
    await p.reload();
    assert.equal(await p.inputValue("#first"),choice);
    await p.goBack();
    assert(await p.isVisible("#ranks [data-name]"));
    await click("#ranks .checkEligibility");
    await click("#backOffers");
    await p.reload();
    assert.equal(await p.inputValue("#first"),"");

    await fresh();
    await nav(1);
    await p.selectOption("#cterm",{index:1});
    await p.reload();
    assert.equal(await p.locator("#cterm").evaluate(e=>e.selectedIndex),1);
    await click("#confirmedOnly");
    await click("#yearOnly");
    assert(await p.locator(".addCourseRow").count());
    assert(await p.locator(".addCourseRow").evaluateAll(bs=>bs.every(b=>
      book.info(b._course).slots.some(s=>s<2))));
    assert.equal(await p.getAttribute("#confirmedOnly","aria-pressed"),"false");
    await click("#confirmedOnly");
    await p.fill("#cq","데이터");
    await click("#matches .addCourseRow");
    await p.fill("#cq","영어");
    await p.fill("#cq","데이터");
    await click("#matches .sameSource button");
    assert.equal(await p.evaluate(()=>plan.term),1);
    await nav(4);
    await click(".refQuestions button");
    await click(".quickAnswer button:has-text('전체 자료')");
    await p.waitForSelector(".refQuestions button:focus");
    await p.goBack();
    assert(await p.isVisible("#terms"));

    await fresh(1024,700);
    await p.selectOption("#startUnit","컴퓨터공학부");
    await click("#startBar button");
    await first("#trackOffers .pinGrid b").press("Enter");
    await click("#generate");
    await click(".checkAmounts");
    assert(await p.isVisible("#preview .stage input:focus"));
    await click("#saveMajor");
    await click("#saveFirst");
    await shot("saved");
    assert(await first("#activities summary").evaluate(e=>e.getBoundingClientRect().bottom<=innerHeight));
    await p.reload();
    assert(await p.isVisible(".lastBatch summary"));
    await shot("saved-reload");
    assert(await first("#activities summary").evaluate(e=>e.getBoundingClientRect().bottom<=innerHeight));
    await click("#toStart");
    await click(".todoTick");
    await p.locator(".todoTick").nth(1).click();
    await nav(3);
    await click("#addCredit");
    assert(await p.isHidden("#addCredit"));
    await first(".creditSheet input").fill("3");
    await nav(4);
    await nav(3);
    assert.equal(await first(".creditSheet input").inputValue(),"3");
    assert.match(await p.innerText(".totalCredits"),/인정 0/);
    await click(".creditSheet button[type=button]");
    await click("#addCredit");
    assert.equal(await first(".creditSheet input").inputValue(),"");
    assert.deepEqual(errors,[]);
  } finally { await browser.close(); }
})();
