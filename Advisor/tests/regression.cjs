const { chromium } = require("playwright-core"),
  { pathToFileURL } = require("url"),
  assert = require("node:assert");
(async () => {
  let b = await chromium.launch({ channel: "chrome" });
  try {
    const p = await b.newPage({ viewport: { width: 1180, height: 920 } });
    let errors = [];
    p.on("pageerror", (e) => errors.push(e.message));
    p.setDefaultTimeout(9000);
    await p.goto(pathToFileURL(process.cwd() + "/Proposal/roadmap.html").href);
    await p.click('#barNav [data-screen-index="0"]');
    let click = (id) => p.click("#" + id),
      sel = (id, x) => p.selectOption("#" + id, x),
      state = () =>
        p.evaluate(() => JSON.parse(localStorage.getItem("hsu-road-v1")));
    await click("advisorStart");
    await click("rankNow");
    assert.equal(await p.locator("#ranks>div").count(), 0);
    await p.fill("#job", "웹 개발자");
    await click("rankNow");
    await p.locator("#ranks .checkEligibility").first().click();
    assert.equal(await p.inputValue("#first"), "웹공학트랙");
    await p.evaluate(() => document.getElementById("campus").scrollIntoView());
    await p.screenshot({ path: "Advisor/tests/desktop.png" });
    await sel("second", "빅데이터트랙");
    await click("generate");
    if (!(await p.$eval("#laterTerms", (e) => e.open))) await p.click("#laterTerms summary");
    await click("allTerms");
    await p.check("#includeVision");
    await p.locator("#preview .stage .why summary").first().click();
    await p.locator("#preview .stage .label").first().click();
    await p.keyboard.press("Escape");
    await p.locator("#preview .stage input").first().uncheck();
    await p.check("#saveMajor");
    await click("saveFirst");
    let s = await state();
    assert.equal(s.profile.second, "빅데이터트랙");
    assert(s.vision.includes("웹 개발자"));
    assert(s.rows.every((r) => r.state === "계획"));
    console.log("added", s.rows.length);
    await p.reload();
    await click("advisorStart");
    assert.equal(await p.inputValue("#job"), "웹 개발자");
    await p.click('#barNav [data-screen-index="2"]');
    await click("generate");
    assert.equal(await p.locator("#preview .stage input").count(), 1);
    await p.check("#saveMajor");
    await click("saveFirst");
    await click("advisorStart");
    assert.equal(await p.locator("#preview .stage input").count(), 0);
    await p.evaluate(() => {
      plan.rows = [
        {
          ...plan.rows.find((r) => r.major === "웹공학트랙"),
          state: "인정",
          amount: 3,
          term: 2,
        },
      ];
      $("vision").value = "나의 계획";
      save();
    });
    await p.reload();
    await p.click('#barNav [data-screen-index="5"]');
    assert(await p.isVisible("#advisor"));
    await p.fill("#job", "");
    await click("rankNow");
    assert.equal(await p.innerText("#ranks b:first-of-type"), "웹공학트랙");
    await p.click('#barNav [data-screen-index="2"]');
    await p.selectOption("#begin", { index: 4 });
    await click("generate");
    await p.check("#saveMajor");
    await click("saveFirst");
    s = await state();
    assert(
      s.rows.slice(1).every((r) => r.term >= 4 && r.task !== s.rows[0].task),
    );
    assert.equal(s.rows[0].state, "인정");
    assert.equal(s.vision, "나의 계획");
    await p.evaluate(() => localStorage.removeItem("hsu-road-v1"));
    await p.reload();
    await click("advisorStart");
    let failures = await p.evaluate(() => {
      let fail = [];
      const base = JSON.stringify(plan);
      for (const o of [...$("first").options].filter((x) => findTrack(x.value)?.[2])) {
        loadPlan(JSON.parse(base));
        go(2);
        $("first").value = o.value;
        $("first").onchange();
        $("generate").click();
        if ($("saveMajor")?.disabled) {
          if (
            ![
              "창업트랙",
              "호텔외식경영학과",
              "융합행정학과",
              "비즈니스컨설팅학과",
              "뷰티디자인학과",
              "ICT융합디자인학과",
              "AI소프트웨어학과",
            ].includes(o.value) ||
            !$("preview").querySelector(".stage")
          )
            fail.push(o.value);
          continue;
        }
        if ($("laterTerms").querySelector("input:not(:checked)"))
          $("allTerms").click();
        $("saveMajor")?.click();
        $("saveFirst").click();
        if (
          !plan.rows.length ||
          !validExtra(plan) ||
          plan.rows.some((r) => r.ref && !refs[r.ref][2][r.page - 1]) ||
          new Set(plan.rows.map((r) => canon(r.task))).size !== plan.rows.length
        )
          fail.push(o.value);
      }
      return fail;
    });
    assert.deepEqual(failures, []);
    console.log("62 ok");
    await p.setViewportSize({ width: 375, height: 814 });
    await p.click('#barNav [data-screen-index="5"]');
    await p.fill("#job", "데이터 분석가");
    await click("rankNow");
    await sel("scope", "컴퓨터공학부");
    await click("rankNow");
    console.log(await p.locator("#ranks b").allInnerTexts());
    await p.locator("#ranks .actions button").first().click();
    await click("generate");
    assert.equal(
      await p.evaluate(() => document.documentElement.scrollWidth),
      375,
    );
    assert.deepEqual(errors, []);
  } finally {
    await b.close();
  }
})().catch((e) => {
  console.error(e.message.slice(0, 300), e.stack.slice(-150));
  process.exitCode = 1;
});
