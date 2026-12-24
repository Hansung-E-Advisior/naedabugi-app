const pick = require("./pick.cjs");
const { chromium } = require("playwright-core"),
  assert = require("node:assert/strict"),
  { pathToFileURL } = require("node:url");
(async () => {
  const browser = await chromium.launch({ channel: "chrome" });
  const url =
      process.env.APP_URL ||
      pathToFileURL(process.cwd() + "/Proposal/roadmap.html").href,
    shots = process.env.SHOTS,
    errors = [];
  let p, ctx;
  const init = async (width = 1280) => {
    if (ctx) await ctx.close();
    ctx = await browser.newContext({
      viewport: { width, height: 768 },
      locale: "ko-KR",
      timezoneId: "Asia/Seoul",
      reducedMotion: "reduce",
    });
    ctx.setDefaultTimeout(5000);
    ctx.setDefaultNavigationTimeout(30000);
    ctx.on("weberror", (e) => errors.push(e.error().message));
    ctx.on("dialog", (d) => d.accept());
    p = await ctx.newPage();
    await p.goto(url);
  };
  const c = (s) => p.locator(s).first().click(),
    hit = (t) =>
      p.getByText(t, { exact: true }).filter({ visible: true }).first().click(),
    nav = (i) => c('#barNav [data-screen-index="' + i + '"]'),
    text = async (s) =>
      (await p.locator(s).first().innerText()).replace(/\s+/g, " "),
    has = async (s, re) => assert.match(await text(s), re),
    not = async (s, re) => assert.doesNotMatch(await text(s), re),
    shot = async (n) => {
      if (!shots) return;
      await p.mouse.move(1, 1);
      await p.screenshot({ path: shots + "/" + n + ".png" });
    },
    rank = async (q) => {
      await p.fill("#job", q);
      await c("#rankNow");
    },
    top = () =>
      p.$$eval("#ranks > div", (a) =>
        a.slice(0, 3).map((e) => e.dataset.name),
      ),
    results = () =>
      p.$$eval("#matches .result b", (a) => a.map((e) => e.textContent)),
    pickTrack = async (name) => {
      await pick(p, name);
      if (!(await p.locator("#preview .stage").count())) await c("#generate");
    };
  const ok = (n) => console.log(String(n).padStart(2, "0") + " OK");

  // 1. Every track has sourced first-semester courses or a place to ask.
  await init();
  await nav(5);
  await c("#openPlan");
  const empty = await p.evaluate(() => {
    const A = document.getElementById("first");
    return [...A.options]
      .map((o) => o.value)
      .filter((n) => findTrack(n)?.[2])
      .filter((n) => {
        A.value = n;
        A.onchange();
        document.getElementById("generate").click();
        const box = document.getElementById("preview");
        return (
          !/교과 [1-9]/.test(box.textContent) &&
          !box.textContent.includes("학부에 문의하기")
        );
      });
  });
  assert.deepEqual(empty, []);
  await init();
  await nav(5);
  await pickTrack("기계시스템디자인트랙");
  await has("#preview", /사고와 표현/);
  await has("#preview", /대부분 자동으로 신청/);
  await not("#preview", /웹프로그래밍기초/);
  await shot("01");
  await c("#saveFirst");
  const saved = await p.$$eval("#activities .activity", (a) =>
    a.map((e) => e.innerText),
  );
  assert.equal(saved.filter((s) => s.includes("교양")).length, 4);
  assert(!saved.some((s) => /다른 학번/.test(s)));
  ok(1);

  // 2. Required subjects are searchable by their category.
  await init();
  await nav(1);
  for (const q of ["교양필수", "교양 필수"]) {
    await p.fill("#cq", q);
    const list = await results();
    assert(list.slice(0, 5).includes("사고와 표현"));
    assert(list.slice(0, 5).includes("한성 이마기난스"));
    await has("#matches .result", /2026 가이드북/);
  }
  await shot("02");
  await c("#matches .addCourseRow");
  await has("#matches .result", /담음/);
  ok(2);

  // 3. A saved mechanical track does not get computer science examples.
  await init();
  await nav(5);
  await pickTrack("기계시스템디자인트랙");
  await p.check("#saveMajor");
  await c("#saveFirst");
  await nav(1);
  await not("#matches", /웹공학트랙/);
  await has("#matches", /사고와 표현/);
  await not("#matches", /동일 과목 확인 필요/);
  await has("#matches .result", /담음/);
  await shot("03");
  // The default save leaves the major alone but still remembers the preview.
  await init();
  await nav(5);
  await pickTrack("기계시스템디자인트랙");
  await c("#saveFirst");
  assert.equal(await p.evaluate(() => prof().first), "");
  await nav(1);
  await not("#matches", /웹공학트랙/);
  ok(3);

  // 4. The bar fills only with completed work.
  const track = await p.evaluate(() =>
    [...document.styleSheets]
      .flatMap((s) => [...s.cssRules])
      .flatMap((r) => (r.cssRules ? [...r.cssRules] : [r]))
      .filter((r) => r.selectorText?.includes(".common progress::-webkit"))
      .map((r) => r.style.background || r.style.backgroundColor),
  );
  assert.deepEqual(track, ["var(--ice)", "var(--blue)"]);
  await nav(0);
  assert.equal(await p.$eval("#bar", (e) => e.value), 0);
  await shot("04");
  ok(4);

  // 5–7. Search reads words, topics and undecided answers.
  await init();
  await nav(5);
  await rank("의사");
  assert.deepEqual(await top(), []);
  await has("#rankNote", /찾지 못했어요/);
  await shot("05");
  await rank("화가");
  assert(!(await top()).includes("한국어교육트랙"));
  await has("#ranks", /화가/);
  await rank("통계");
  await not("#ranks", /교통계획/);
  ok(5);
  await rank("컴퓨터");
  assert(
    (await top()).every((n) =>
      ["웹공학", "모바일", "빅데이터", "디지털콘텐츠", "SW", "AI소프트"].some(
        (k) => n.includes(k),
      ),
    ),
    String(await top()),
  );
  await shot("06");
  await rank("앱 만들기");
  assert((await top()).includes("모바일소프트웨어트랙"));
  ok(6);
  for (const q of [
    "뭘 하고 싶은지 모르겠어요",
    "뭐 해야 할지 모르겠어",
    "아직 모르겠어요",
  ]) {
    await rank(q);
    await has("#rankNote", /아직 결정하지 않아도 돼요/);
    assert.equal(await p.locator("#rankNote .practiceStart").count(), 1);
  }
  await shot("07");
  await rank("코딩은 좋은데 전공은 모르겠어요");
  assert((await top()).length > 0);
  ok(7);

  // 8. Changing interests refreshes results; a missing track is explained.
  await init();
  await nav(5);
  await hit("웹 개발");
  await c("#rankNow");
  const before = await top();
  await hit("웹 개발");
  await hit("예술·공연");
  await has("#rankNote", /일치한/);
  assert.notDeepEqual(await top(), before);
  await init();
  await nav(5);
  await c("#openPlan");
  assert(!(await p.isVisible("#generate")));
  const box = await p.locator("#first").boundingBox();
  assert(box.y > 0 && box.y + box.height < 768);
  assert.equal(await p.evaluate(() => document.activeElement.id), "first");
  await shot("08");
  ok(8);

  // 9 and 11. School questions.
  await init();
  await nav(4);
  for (const [q, re] of [
    ["수강신청 언제", /2월, 8월 중순/],
    ["수강신청 언제 해요?", /2월, 8월 중순/],
    ["트랙 언제 정해", /2개 학기 이수/],
    ["비교과가 뭐야", /정규 수업 밖/],
    ["학점이 뭐야", /쌓이는 공부량/],
    ["성적 장학금", /학교 공지사항[\s\S]*성적장학금을 받고자/],
  ]) {
    await p.fill("#rq", q);
    await has("#refsList", re);
  }
  await shot("11");
  ok(9);
  ok(11);

  // 10. At most ten controls on a fresh first view, one blue button.
  for (const i of [5, 1, 0, 2]) {
    await init();
    await nav(i);
    const [n, blue] = await p.evaluate(() => {
      const seen = (e) => {
        const r = e.getBoundingClientRect();
        return (
          r.width &&
          r.height &&
          r.top < innerHeight &&
          r.bottom > 0 &&
          e.checkVisibility() &&
          // Every search row repeats the same two controls; count the first row.
          !e.closest("#sidebar,#barNav,#matches .result:not(:first-child)")
        );
      };
      const all = [
        ...document.querySelectorAll(
          "main button,main a,main summary,main select,main input",
        ),
      ].filter(seen);
      return [
        all.map((e) => e.innerText?.trim().slice(0, 16) || e.id),
        all.filter((e) => e.classList.contains("primary")).length,
      ];
    });
    await shot("10-" + i);
    assert(n.length <= 10, i + " " + n.length + " " + n.join("|"));
    assert(blue <= 1, i + " primary " + blue);
  }
  await c("#trackDiagram button");
  assert(await p.isVisible("#first"));
  await nav(0);
  // Wide screens already show all eight semesters.
  if (await p.isVisible("#laterYears")) await c("#laterYears");
  await hit("4학년 1학기");
  await has("#semester", /4학년 1학기/);
  ok(10);

  // 12. Pictures do not repeat across interests.
  await init();
  await nav(5);
  await hit("더 보기");
  const art = await p.$$eval("#signals use", (a) =>
    a.map((e) => e.getAttribute("href")),
  );
  assert.equal(new Set(art).size, 19);
  assert(
    await p.evaluate(
      (list) => list.every((h) => document.querySelector(h)),
      art,
    ),
  );
  await shot("12");
  await rank("기계");
  const ids = await p.$$eval("#ranks use", (a) =>
    a.map((e) => e.getAttribute("href")),
  );
  assert.deepEqual(ids.slice(0, 2), ["#nb-gear", "#nb-robot"]);
  await shot("12b");
  ok(12);

  // 13. One main action after an undecided answer.
  await init();
  await c("#experience .answer");
  await hit("아직 모르겠어요");
  assert.equal(
    await p.locator("#experience button:visible").count(),
    3,
    "three choices",
  );
  await has("#experience", /다음 상황/);
  await has("#experience", /같은 상황 다시 풀기/);
  await shot("13");
  await c("#experience .talkHelp summary");
  await has("#experience", /교수님이나 상담 선생님/);
  ok(13);

  // 14. All practice screens fit a 768px-high laptop.
  await init();
  for (let id = 0; id < 8; id++) {
    await p.evaluate((n) => {
      plan.practice = n % 2 ? { [n - 1]: 0 } : {};
    }, id);
    if (!(await p.locator("#practiceDialog[open]").count()))
      await p.evaluate(() => window.openPractice());
    else await hit("다른 활동 고르기");
    if (await p.locator(".practiceGrid").count() === 0)
      await hit("전체 활동 보기");
    await p.locator(".practiceGrid button").nth(id >> 1).click();
    await c(".practiceOptions button");
    const [a, b] = await p.$eval("#practiceDialog", (e) => [
      e.scrollHeight,
      e.clientHeight,
    ]);
    assert(a <= b, "task " + id + " " + a + ">" + b);
    if (!id) await shot("14");
  }
  ok(14);

  // 15–16. One card per subject; everyday words reach programming.
  await init();
  await nav(1);
  await p.fill("#cq", "컴퓨터프로그래밍");
  assert.equal(
    (await results()).filter((n) => n === "컴퓨터프로그래밍").length,
    1,
  );
  await has("#matches .result", /컴퓨터공학부 공통/);
  await c("#matches .courseAbout summary");
  await p.locator("#matches select").first().selectOption("빅데이터트랙");
  await c("#matches .addCourseRow");
  assert.equal(
    await p.evaluate(() => plan.rows.at(-1).major),
    "빅데이터트랙",
  );
  assert.equal(await p.evaluate(() => plan.rows.at(-1).ref), 9001);
  await not("#matches", /동일 과목 확인 필요/);
  assert(
    await p.evaluate(() =>
      [...courseGroups.values()].every(
        (g) => g.length < 2 || new Set(g.map((x) => unitOf(x[1]))).size === 1,
      ),
    ),
  );
  await shot("15");
  ok(15);
  await p.fill("#cq", "코딩");
  assert((await results()).slice(0, 3).includes("컴퓨터프로그래밍"));
  await shot("16");
  ok(16);

  // 17. Finished work leads to credit entry and then counts.
  await nav(0);
  await c(".markDone");
  await nav(3);
  await has("#gradLabel", /완료 1건 · 학점을 입력/);
  await shot("17");
  await hit("컴퓨터프로그래밍 학점 입력");
  await p.fill(".creditInline input", "3");
  await p.press(".creditInline input", "Enter");
  assert.equal(await p.evaluate(() => plan.rows.at(-1).state), "인정");
  await nav(3);
  await has("#progressList", /3 \/ 130학점/);
  ok(17);

  // 18. A single save button that states what it does.
  await init();
  await nav(5);
  await rank("기계");
  await p.locator("#ranks .checkEligibility").first().click();
  await c("#generate");
  assert.equal(await p.locator("#preview button.primary").count(), 1);
  await has("#saveFirst", /^계획만 · 1학년 1학기에 \d+건 담기$/);
  assert.equal(await p.isChecked("#saveMajor"), false);
  await p.locator("#saveFirst").scrollIntoViewIfNeeded();
  await shot("18");
  await c("#saveFirst");
  assert.equal(await p.evaluate(() => plan.profile?.first || ""), "");
  // Replacing a saved major always needs its own consent.
  await init();
  await nav(5);
  await pickTrack("기계시스템디자인트랙");
  await p.check("#saveMajor");
  await c("#saveFirst");
  const kept = () => p.evaluate(() => prof().first + "/" + plan.rows.length);
  const first = await kept();
  await nav(5);
  await pickTrack("웹공학트랙");
  await p.check("#saveMajor");
  await c("#saveFirst");
  assert.equal(await kept(), first);
  await p.getByText(/대신 .* 전공으로 변경합니다/).click();
  await c("#saveFirst");
  assert.match(await kept(), /^웹공학트랙/);
  ok(18);

  // 19–20. One way into the practice and one name for a track.
  await init();
  await nav(5);
  await c("#rankNow");
  assert.equal(
    await p.getByText(/1분 체험/).filter({ visible: true }).count(),
    1,
  );
  await shot("19");
  ok(19);
  await rank("웹 개발자");
  await not("#campus #advisor", /제[12]전공/);
  await has("#ranks", /이 트랙 고르기/);
  await shot("20");
  ok(20);
  assert.deepEqual(errors, []);
  await browser.close();
  console.log("Freshman 1.9 follow-up passed");
})().catch((e) => {
  console.error(e.message.slice(0, 700), e.stack.split("\n").find((l) => l.includes("freshman19")));
  process.exit(1);
});
