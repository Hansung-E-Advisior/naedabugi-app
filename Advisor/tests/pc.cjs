// First-year walkthrough on a desktop: search, save, undo and wording.
const { chromium } = require("playwright-core"),
  assert = require("node:assert/strict"),
  { pathToFileURL } = require("node:url");
(async () => {
  const browser = await chromium.launch({ channel: "chrome" }),
    url =
      process.env.APP_URL ||
      pathToFileURL(process.cwd() + "/Proposal/roadmap.html").href,
    errors = [];
  const open = async () => {
    const p = await (
      await browser.newContext({ viewport: { width: 1280, height: 800 }, locale: "ko-KR" })
    ).newPage();
    p.setDefaultTimeout(8000);
    p.on("pageerror", (e) => errors.push(e.message));
    await p.goto(url);
    return p;
  };
  const nav = (p, i) => p.click('#barNav [data-screen-index="' + i + '"]');
  const inView = (p, id) =>
    p.evaluate((id) => {
      const r = document.getElementById(id).getBoundingClientRect();
      return r.top >= 68 && r.bottom <= innerHeight;
    }, id);

  const search = async () => {
    const p = await open();
    await nav(p, 5);
    const find = async (q) => {
      await p.fill("#job", q);
      await p.click("#rankNow");
      return [await p.innerText("#ranks"), await p.innerText("#rankNote")];
    };
    assert.equal((await find("돈 많이 버는 직업"))[0].trim(), "");
    const [cards, note] = await find("심리 상담");
    assert.match(cards, /상담/);
    assert.match(note, /‘심리’에 맞는 전공은 없어요/);
    for (const q of ["게임 만들기", "웹 개발자", "영상 편집", "패션"]) {
      const [list, text] = await find(q);
      assert(list.trim(), q);
      assert.doesNotMatch(text, /에 맞는 전공은 없어요. 나머지/, q);
      assert.doesNotMatch(list, /진로: [•·]/, q);
    }
    await nav(p, 4);
    for (const q of ["기숙사", "학생증"]) {
      await p.fill("#rq", q);
      await p.press("#rq", "Enter");
      await p.getByText("자료는 아직 없어요").waitFor();
      assert.equal(await p.locator("#refsList details").count(), 0, q);
    }
    await p.fill("#rq", "OT");
    await p.press("#rq", "Enter");
    await p.locator("#refsList details").first().waitFor();
    for (const t of await p.locator("#refsList details").allInnerTexts())
      assert.match(t, /(^|[^A-Za-z])OT([^A-Za-z]|$)/);
    await nav(p, 1);
    await p.fill("#cq", "영어");
    await p.press("#cq", "Enter");
    await p.waitForTimeout(400);
    assert.match(await p.locator("#matches .result").first().innerText(), /영어커뮤니케이션/);
  };

  const plan = async () => {
    const p = await open();
    // Without a unit the student is asked for it, not shown other units' pairs.
    await p.click("#startBar button");
    assert(await inView(p, "entryUnit"));
    assert.equal(await p.evaluate(() => document.activeElement.id), "entryUnit");
    await p.click("#toStart");
    await p.selectOption("#startUnit", "사회과학부");
    await p.click("#startBar button");
    assert.equal(await p.evaluate(() => scrollY), 0);
    assert(await inView(p, "screenTitle"));
    const offer = await p.locator("#trackOffers b", { hasText: "+" }).first().boundingBox();
    assert(offer.y + offer.height < 800, "first pair is named on the first screen: " + offer.y);
    await nav(p, 5);
    await p.fill("#job", "경영");
    await p.click("#rankNow");
    await p.locator("#ranks .checkEligibility", { hasText: "이 트랙 고르기" }).first().click();
    assert(await inView(p, "generate"), "plan button is visible after choosing");
    const chosen = await p.inputValue("#first");
    await p.click("#generate");
    assert.match(await p.innerText(".majorGap"), /전공 과목은 자료에 없어요/);
    assert((await p.locator(".majorGap").boundingBox()).y < 800);
    assert.match(await p.innerText("#preview"), /트랙 신청 전 확인할 것 \d+개/);
    await p.locator("#preview details", { hasText: "다음 학기부터" }).locator("summary").first().click();
    const lines = await p.evaluate(() =>
      [...document.querySelectorAll("#preview .opt span")].map(
        (e) => getComputedStyle(e).textDecorationLine,
      ),
    );
    assert(lines.every((x) => x === "none"));
    await p.click("#saveFirst");
    // The plan keeps the tried track and offers to save it in one step.
    await p.click("#advisorStart");
    assert.equal(await p.inputValue("#first"), chosen);
    assert(await p.locator("#preview .draftTitle").count());
    await nav(p, 0);
    const rows = await p.evaluate(() => JSON.stringify(plan.rows));
    await p.locator(".receipt .keepTrack").click();
    assert.equal(await p.evaluate(() => prof().first), chosen);
    assert.equal(await p.evaluate(() => JSON.stringify(plan.rows)), rows);
    await p.getByText("방금 저장 되돌리기").click();
    assert.equal(await p.evaluate(() => prof().first), "");
    assert.equal(await p.evaluate(() => JSON.stringify(plan.rows)), rows);

    // Deleting is immediate and can be undone, in place.
    const names = () => p.evaluate(() => plan.rows.map((r) => r.id + r.task).join());
    const before = await names();
    await p.locator("#activities .activityMore summary").nth(1).click();
    await p.locator("#activities button:visible", { hasText: "삭제" }).first().click();
    assert.notEqual(await names(), before);
    await p.locator(".removed button").click();
    assert.equal(await names(), before);
    await p.reload();
    assert.equal(await names(), before);
  };

  const home = async () => {
    const p = await open();
    // Start, a real plan, then the exercise, each clearly apart.
    const box = (s) => p.locator(s).boundingBox();
    const [start, sample, card, title] = [
      await box("#welcome"), await box("#planSample"), await box("#sampleCard"), await box("#tryTitle"),
    ];
    assert.equal(Math.round(sample.y - start.y - start.height), 96);
    assert(title.y > card.y + card.height + 80);
    // The sample lists what the planner really suggests for the chosen unit.
    const names = (s) =>
      p.locator(s).allInnerTexts().then((l) => l.map((t) => t.trim()).sort());
    await p.selectOption("#startUnit", "사회과학부");
    assert.match(await p.innerText("#sampleCard"), /사회과학부 예시/);
    assert.match(await p.innerText("#sampleCard"), /학부에 확인하세요/);
    await p.selectOption("#startUnit", "컴퓨터공학부");
    const shown = await names("#sampleCard li b");
    assert.equal(shown.length, 6);
    await p.click("#startBar button");
    await p.selectOption("#first", "웹공학트랙");
    await p.click("#generate");
    await p.click("#saveFirst");
    const planned = await p.evaluate(() =>
      plan.rows.filter((r) => ["전공", "교양"].includes(r.kind)).map((r) => r.task).sort(),
    );
    assert.deepEqual(shown, planned);
    await p.click("#toStart");
    assert(await p.isHidden("#planSample"));
    assert(await p.isHidden("#tryTitle"));
  };

  const later = async () => {
    const p = await open();
    await p.selectOption("#startYear", "2027");
    await nav(p, 3);
    const boxes = await p.locator(".gradAsk button").evaluateAll((l) =>
      l.map((e) => e.getBoundingClientRect()).map((r) => [r.left, r.right]),
    );
    assert(boxes[1][0] - boxes[0][1] >= 8);
    await p.click("#toStart");
    await p.selectOption("#startUnit", "컴퓨터공학부");
    await nav(p, 5);
    await p.fill("#job", "모바일");
    await p.click("#rankNow");
    await p.locator("#ranks .checkEligibility").first().click();
    await p.click("#generate");
    await p.click("#saveFirst");
    await nav(p, 1);
    const first = await p.locator("#matches .result", { hasText: "컴퓨터프로그래밍" }).first().innerText();
    assert.match(first, /컴퓨터공학부 공통/);
    assert.doesNotMatch(first, /웹공학트랙/);
  };
  await Promise.all([search(), plan(), home(), later()]);
  assert.deepEqual(errors, []);
  await browser.close();
  console.log("Desktop walkthrough passed");
})().catch((e) => {
  console.error(e);
  process.exit(1);
});
