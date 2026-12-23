const { chromium } = require("playwright-core"),
  assert = require("node:assert/strict");
(async () => {
  const browser = await chromium.launch({ channel: "chrome" });
  try {
    const p = await browser.newPage({ viewport: { width: 1280, height: 800 } });
    const errors = [];
    p.on("pageerror", (e) => errors.push(e.message));
    p.on("console", (m) => {
      if (m.type() === "error") errors.push(m.text());
    });
    p.setDefaultTimeout(4000);
    const click = (id) => p.click("#" + id),
      value = (id) => p.inputValue("#" + id),
      nav = (i) => p.click('#barNav button[data-screen-index="' + i + '"]');
    await p.goto(
      require("url").pathToFileURL(process.cwd() + "/Proposal/roadmap.html")
        .href,
    );
    await nav(0);
    await click("planIntro");
    await p.click("#journeyTracks button");
    assert(!(await p.isVisible("#labRoute")));
    await click("noUnit");
    assert.equal(await p.locator("#trackOffers .pinGrid button").count(), 3);
    const titles = () => p.locator("#trackOffers .pinGrid b").allTextContents();
    const before = await titles();
    await p.locator(".offerPages button").last().click();
    assert((await titles()).every((t) => !before.includes(t)));
    await p.locator(".offerPages button").first().click();
    assert.deepEqual(await titles(), before);
    await p.locator("#trackOffers button").first().click();
    await click("backOffers");
    assert.equal(await value("first"), "");
    await p.selectOption("#entryUnit", "컴퓨터공학부");
    await p.locator("#trackOffers button").first().click();
    await click("seeConditions");
    assert.equal(
      await p.evaluate(() => document.activeElement.id),
      "conditionTitle",
    );
    await click("seeCareer");
    await p.selectOption("#entryUnit", "상상력인재학부");
    assert.equal(await value("first"), "");
    assert.equal(await value("second"), "");
    await click("toStart");
    await p.click("#season button:last-child");
    for (let n = 0; n < 2; n++)
      await p.locator("#experience .answer").first().click();
    await p.click("#journeyTracks button");
    assert.equal(await value("standing"), "2");
    await p.selectOption("#entryUnit", "");
    assert.match(await p.innerText("#trackOffers"), /내가 좋아한 활동/);
    await p.selectOption("#entryUnit", "컴퓨터공학부");
    await click("extraTitle");
    await p.selectOption("#labYear", "2027");
    await p.locator("#trackOffers button").first().click();
    await click("fastPreview");
    assert.equal(await value("baseYear"), "2027");
    assert.match(
      await p.locator("#preview .stage").first().innerText(),
      /2027-2/,
    );
    await click("saveFirst");
    assert.match(await p.innerText("#pairTitle"), /내가 담은/);
    await p.reload();
    assert(
      await p.evaluate(
        () =>
          !prof().first &&
          plan.rows.length &&
          plan.rows.every((r) => r.term === 1),
      ),
    );
    for (let i of [0, 1, 2, 3, 4, 5]) {
      await nav(i);
      assert(
        await p.evaluate(
          () => document.documentElement.scrollWidth <= innerWidth,
        ),
        i + " overflow",
      );
    }
    assert.deepEqual(errors, []);
    console.log("novice journey OK");
  } finally {
    await browser.close();
  }
})();
