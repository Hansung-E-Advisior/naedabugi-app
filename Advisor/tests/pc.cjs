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
    // With no unit, start from interests. Keep the unit picker on direct track navigation.
    assert.equal(await p.innerText("#startBar button"), "전공 둘러보기");
    await p.click("#startBar button");
    assert(await inView(p, "job"));
    assert.equal(await p.evaluate(() => document.activeElement.id), "job");
    await nav(p, 2);
    assert(await inView(p, "entryUnit"));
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
    assert.match(await p.innerText(".receipt"), /트랙은 아직 미정/);
    assert((await p.innerText(".keepTrack")).includes(chosen));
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
  const nextSteps = async () => {
    // A second-semester start still gets courses to choose from.
    let p = await open();
    await p.selectOption("#startUnit", "컴퓨터공학부");
    await p.selectOption("#startTerm", { index: 1 });
    assert.match(await p.innerText("#sampleCard"), /1학년 2학기/);
    await p.click("#startBar button");
    await p.selectOption("#first", "웹공학트랙");
    await p.selectOption("#second", "빅데이터트랙");
    await p.click("#generate");
    assert.match(await p.innerText("#preview .stage"), /한성 이마기난스/);
    assert.equal(
      await p.locator("#preview .stage .opt", { hasText: "사고와 표현" }).first().locator("input").isChecked(),
      false,
    );
    assert(await inView(p, "saveFirst"), "save stays beside the plan");
    await p.locator("#laterTerms summary").first().click();
    assert.match(await p.innerText(".planSofar"), /과목 \d+개, 확인된 학점 \d+학점/);
    // First-semester foundations already saved: electives take their place.
    await p.evaluate(() => {
      for (const task of ["웹프로그래밍기초", "컴퓨터프로그래밍"])
        plan.rows.push({ term: 0, kind: "전공", task, state: "계획", amount: 0, memo: "", major: "웹공학트랙", id: "f" + task });
      save();
      render();
    });
    await p.click("#generate");
    assert.match(await p.innerText("#preview .stage"), /생활속의 빅데이터/);
    assert.match(await p.innerText(".majorGap"), /전공 과목은 자료에 없어요/);
    // Last semester is closed in one step and can be undone.
    await nav(p, 0);
    await p.locator("#terms button").first().click();
    const board = await p.$$eval("#terms button", (a) =>
      a.map((e) => Math.round(e.getBoundingClientRect().top)),
    );
    assert.equal(board.length, 8);
    assert.equal(new Set(board).size, 1, "eight semesters on one row");
    const labels = await p.$$eval("#terms button", (a) =>
      a.map((e) => {
        const range = document.createRange();
        range.selectNode([...e.childNodes].find((n) => n.nodeType === 3));
        return Math.round(range.getBoundingClientRect().top);
      }),
    );
    assert(Math.max(...labels) - Math.min(...labels) <= 2, "labels align: " + labels);
    await p.click(".finishTerm");
    assert.equal(await p.locator('.markDone[aria-pressed="true"]').count(), 2);
    await p.locator(".removed button").click();
    assert.equal(await p.locator('.markDone[aria-pressed="true"]').count(), 0);
    await p.locator("#terms button").nth(2).click();
    assert.match(await p.innerText("#termCredits"), /아직 정할 과목/);

    // A track outside the unit goes to the second slot.
    p = await open();
    await p.selectOption("#startUnit", "컴퓨터공학부");
    await p.locator("#experience .answer").first().click();
    await p.getByText("더 해보고 싶어요").click();
    await p.getByText("이 트랙으로 계획 미리 보기").click();
    assert.equal(await p.inputValue("#first"), "");
    assert.equal(await p.inputValue("#second"), "시각디자인트랙");
    assert(await p.getByText("제2트랙으로 넣었어요").isVisible());
    assert(await inView(p, "first"), "first track choice is in view");
    await p.selectOption("#first", "웹공학트랙");
    assert.equal(await p.inputValue("#second"), "시각디자인트랙");
    await p.click("#generate");
    assert.doesNotMatch(await p.innerText("#preview"), /선택 제한/);
    await p.getByText("← 체험으로 돌아가기").click();
    assert(await p.isVisible("#openExperienceCourse"));
    // Saved tracks fold the trial away until it is asked for.
    await p.evaluate(() => {
      plan.profile = { ...prof(), first: "웹공학트랙", second: "빅데이터트랙" };
      save();
    });
    await p.click("#toStart");
    assert(!(await p.isVisible("#experience")));
    await p.click("#tryAgain");
    assert(await p.isVisible("#experience"));

    // Direct entry: type first, save button in view, credits typed in the row.
    p = await open();
    await nav(p, 0);
    await p.click("#addItem");
    assert(await inView(p, "commit"));
    await p.fill("#task", "동아리 면접");
    await p.click("#commit");
    assert.equal(await p.locator(".activity").count(), 0);
    await p.selectOption("#kind", "교외활동");
    await p.click("#commit");
    assert.doesNotMatch(await p.innerText("#activities"), /학점/);
    await p.click("#addItem");
    await p.fill("#task", "교양 수업");
    await p.selectOption("#kind", "교양");
    await p.click("#commit");
    await p.locator(".activity", { hasText: "교양 수업" }).locator(".markDone").click();
    await nav(p, 3);
    await p.click(".creditNext");
    await p.fill(".creditInline input", "30");
    await p.press(".creditInline input", "Enter");
    assert.match(await p.innerText("#summaryLine"), /인정 입력 0학점/);
    await p.fill(".creditInline input", "3");
    await p.press(".creditInline input", "Enter");
    assert.match(await p.innerText("#summaryLine"), /인정 입력 3학점/);
    await p.reload();
    await nav(p, 0);
    assert.match(await p.innerText("#summaryLine"), /인정 입력 3학점/);
  };

  await Promise.all([nextSteps(), search(), plan(), home(), later()]);
  assert.deepEqual(errors, []);
  await browser.close();
  console.log("Desktop walkthrough passed");
})().catch((e) => {
  console.error(e);
  process.exit(1);
});
