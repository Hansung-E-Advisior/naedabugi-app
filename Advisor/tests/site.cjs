// Site frame and the simplified screens, on a desktop and a phone.
const { chromium } = require("playwright-core"),
  assert = require("node:assert/strict"),
  { pathToFileURL } = require("node:url");
(async () => {
  const browser = await chromium.launch({ channel: "chrome" }),
    url =
      process.env.APP_URL ||
      pathToFileURL(process.cwd() + "/Proposal/roadmap.html").href;
  const visit = async (width, height) => {
    const p = await (
        await browser.newContext({ viewport: { width, height }, locale: "ko-KR" })
      ).newPage(),
      errors = [],
      nav = (i) => p.click('#barNav [data-screen-index="' + i + '"]'),
      active = () => p.evaluate(() => document.activeElement.id);
    p.setDefaultTimeout(8000);
    p.on("pageerror", (e) => errors.push(e.message));
    p.on("dialog", (d) => d.accept());
    await p.goto(url);

    // The start bar carries the year, unit and semester to the track screen.
    assert(await p.isVisible("#welcome"));
    const blue = await p.evaluate(
      () =>
        [...document.querySelectorAll("button")].filter(
          (e) =>
            e.checkVisibility() &&
            getComputedStyle(e).color === "rgb(255, 255, 255)" &&
            getComputedStyle(e).backgroundColor !== "rgba(0, 0, 0, 0)",
        ).length,
    );
    assert.equal(blue, 1, "one main button on the first screen");
    await p.selectOption("#startYear", "2027");
    await p.selectOption("#startUnit", "컴퓨터공학부");
    await p.selectOption("#startTerm", { index: 1 });
    await p.reload();
    assert.equal(await p.inputValue("#startUnit"), "컴퓨터공학부");
    await p.click("#startBar button");
    assert.equal(await p.getAttribute("body", "data-screen"), "majors");
    assert.equal(await p.inputValue("#entryUnit"), "컴퓨터공학부");
    assert.equal(await p.inputValue("#labYear"), "2027");
    assert.equal(await p.inputValue("#standing"), "2");

    // The header stays in view and never covers the target of a jump.
    const bar = await p.locator("#sidebar").boundingBox();
    assert(bar.y === 0 && bar.height <= 101, JSON.stringify(bar));
    await p.locator("#trackOffers button").first().click();
    assert((await p.locator("#pickTitle").boundingBox()).y >= bar.height);

    // The pair is named once and one button opens its plan.
    assert(await p.isHidden("#trackDiagram"));
    assert.equal(await p.locator("#campus button.primary:visible").count(), 1);
    assert.match(await p.innerText("#generate"), /^1학년 2학기 계획 미리 보기$/);
    await p.click("#generate");
    assert.equal(await p.locator("#campus button.primary:visible").count(), 1);
    assert.equal(await p.getAttribute("body", "data-screen"), "majors");

    // A plan stays while looking elsewhere, and goes when conditions change.
    await nav(4);
    await nav(2);
    assert(await p.isVisible("#preview .stage"));
    await p.selectOption("#standing", "1");
    assert.equal(await p.locator("#preview .stage").count(), 0);
    assert.match(await p.innerText("#generate"), /^1학년 1학기/);
    await p.click("#generate");
    await p.click("#saveFirst");

    // Cards list the name, type and credits; details open and stay open.
    const cards = p.locator("#activities .activity");
    assert((await cards.count()) > 3);
    assert(!(await p.innerText("#activities")).includes(" · "));
    assert.equal(await p.locator("#activities .editActivity:visible").count(), 0);
    assert.equal(await p.locator("#activities .nbArt").count(), 0);
    await cards.first().locator("summary").click();
    await cards.first().locator(".markDone").click();
    assert(await cards.first().locator(".editActivity").isVisible());
    assert.equal(
      await p.evaluate(() => document.activeElement.className),
      "markDone todoTick",
    );

    // Records menu: outside click and Escape close it.
    await p.click("#recordTools summary");
    assert(await p.isVisible("#backup"));
    await p.keyboard.press("Escape");
    assert(await p.isHidden("#backup"));
    await p.click("#recordTools summary");
    await p.click("#screenTitle");
    assert(await p.isHidden("#backup"));
    assert(await p.isVisible("#status"));

    // The major finder only finds; planning happens on the track screen.
    await nav(5);
    assert.equal(await p.locator("#advisor #generate, #advisor #begin").count(), 0);
    await p.fill("#job", "웹 개발자");
    await p.click("#rankNow");
    await p.getByText("이 트랙 고르기").first().click();
    assert.equal(await p.inputValue("#first"), "웹공학트랙");

    // Once something is saved, the plan replaces the introduction.
    await p.click(".brand");
    assert(await p.isHidden("#welcome"));
    assert(await p.isVisible("#resumePlan"));
    assert.equal(await active(), "screenTitle");

    // Shared values: three weights, one blue, no coloured side bars.
    for (const i of [5, 2, 1, 0, 3, 4]) {
      await nav(i);
      const seen = await p.evaluate(() => {
        const all = [...document.querySelectorAll("body *")].filter(
          (e) => e.checkVisibility() && !e.closest("svg"),
        );
        const of = (f) => [...new Set(all.map((e) => f(getComputedStyle(e))))];
        return {
          weights: of((s) => s.fontWeight),
          sizes: of((s) => parseFloat(s.fontSize)),
          radii: of((s) => s.borderTopLeftRadius),
          bars: all.filter((e) => {
            const s = getComputedStyle(e);
            return (
              parseFloat(s.borderLeftWidth) > 2 &&
              parseFloat(s.borderRightWidth) < 1
            );
          }).length,
          overflow: document.documentElement.scrollWidth - innerWidth,
        };
      });
      const extra = (list, allowed) => list.filter((x) => !allowed.includes(x));
      assert.deepEqual(extra(seen.weights, ["400", "600", "800"]), [], i + "w");
      assert.deepEqual(extra(seen.sizes, [14, 16, 18, 22, 32]), [], i + "s");
      assert.deepEqual(extra(seen.radii, ["0px", "8px", "14px", "50%"]), [], i + "r");
      assert.equal(seen.bars, 0);
      assert(seen.overflow <= 0);
    }
    // Pictures stay on the start screen and the major cards only.
    for (const i of [1, 3, 4]) {
      await nav(i);
      assert.equal(await p.locator("main .nbArt:visible").count(), 0, i + "art");
    }

    // Trying a major and coming back keeps the list, place and wording.
    await nav(5);
    await p.fill("#job", "데이터 분석");
    await p.click("#rankNow");
    const pick = p
      .locator("#ranks .checkEligibility", { hasText: "이 트랙 고르기" })
      .last();
    await pick.scrollIntoViewIfNeeded();
    const before = await p.evaluate(() => scrollY);
    await pick.click();
    await nav(5);
    await p.waitForTimeout(150);
    assert.equal(await p.getByText("추천을 다시 계산했어요").count(), 0);
    assert(Math.abs((await p.evaluate(() => scrollY)) - before) < 60);

    // The plan button uses the saved pair even while another one is open.
    const saved = await p.evaluate(() => {
      plan.profile = { ...prof(), first: "웹공학트랙", second: "빅데이터트랙" };
      return prof().first;
    });
    await nav(2);
    await p.selectOption("#first", "");
    await nav(0);
    await p.click("#advisorStart");
    assert.equal(await p.inputValue("#first"), saved);
    assert(await p.isVisible("#preview"));
    assert((await p.locator("#preview > *").count()) > 0);

    // Warnings stay outside the folded part; repeated guidance does not.
    await p.evaluate(() => {
      const row = (o) => ({ term: 0, memo: "", kind: "전공", ...o });
      plan.rows = [
        row({ id: "x1", task: "준비 과목", state: "계획", amount: 0,
          preparation: { first: "웹공학트랙", second: "", reason: "B0" } }),
        row({ id: "x2", task: "마친 과목", state: "완료", amount: 3 }),
      ];
      plan.term = 0;
      render();
    });
    await nav(0);
    assert(await p.getByText("아직 채우지 못한 준비용").isVisible());
    assert(await p.locator("#activities").getByText("학점 미확인", { exact: true }).isVisible());
    const credit = p.getByText("성적표 보고 인정 학점 입력", { exact: true });
    assert(!(await credit.isVisible()));
    await p.locator("#activities summary", { hasText: "마친 과목" }).click();
    assert(await credit.isVisible());

    // A long notice is fully readable below the menu.
    const note = await p.evaluate(() => {
      const old = $("status").textContent;
      notice("브라우저 저장 불가 · ‘내 기록’에서 파일로 백업하세요.");
      scrollTo(0, 0);
      const at = (id) => $(id).getBoundingClientRect();
      const seen = {
        gap: at("screenTitle").top - at("status").bottom,
        below: at("status").top - at("siteNav").bottom,
        inside: at("status").left >= 0 && at("status").right <= innerWidth,
      };
      notice(old);
      return seen;
    });
    assert(note.gap >= 0 && note.below >= -2 && note.inside, JSON.stringify(note));

    // Printing shows the report and nothing else.
    await p.evaluate(() => prepareReport());
    await p.emulateMedia({ media: "print" });
    assert(await p.isVisible("#report"));
    for (const id of ["main", "#sidebar", "#siteFoot", "#status"])
      assert(!(await p.locator(id).first().isVisible()), id + " printed");
    await p.emulateMedia({ media: "screen" });
    assert.deepEqual(errors, []);
    await p.context().close();
  };
  await Promise.all([visit(1280, 800), visit(390, 844)]);
  await browser.close();
  console.log("Site frame and simplified screens passed");
})().catch((e) => {
  console.error(e);
  process.exit(1);
});
