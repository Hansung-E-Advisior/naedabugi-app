const { chromium } = require("playwright-core"),
  assert = require("node:assert/strict"),
  { pathToFileURL } = require("node:url");
// The seven findings listed in REVIEW-2.2.md.
(async () => {
  const browser = await chromium.launch({ channel: "chrome" }),
    url =
      process.env.APP_URL ||
      pathToFileURL(process.cwd() + "/Proposal/roadmap.html").href,
    errors = [];
  const ctx = await browser.newContext({
    viewport: { width: 1280, height: 800 },
    reducedMotion: "reduce",
  });
  ctx.setDefaultTimeout(5000);
  ctx.setDefaultNavigationTimeout(30000);
  ctx.on("weberror", (e) => errors.push(e.error().message));
  ctx.on("dialog", (d) => d.accept());
  const p = await ctx.newPage();
  await p.goto(url);
  const nav = (i) => p.click('#barNav [data-screen-index="' + i + '"]'),
    title = () => p.innerText("#screenTitle"),
    hash = () => p.evaluate(() => location.hash),
    active = () =>
      p.evaluate(() => document.activeElement.id || document.activeElement.className);

  const openFilters = async () => {
    if (!(await p.$eval("#courseFilters", (e) => e.open)))
      await p.click("#courseFilters summary");
  };

  // 1. The skip link moves focus and keeps the screen.
  await p.keyboard.press("Tab");
  assert.equal(await active(), "skip");
  await p.keyboard.press("Enter");
  assert.equal(await active(), "experience");
  await nav(3);
  await p.locator(".skip").focus();
  await p.keyboard.press("Enter");
  assert.equal(await active(), "screenTitle");
  assert.equal(await hash(), "#graduation");
  await p.reload();
  assert.equal(await title(), "졸업 점검");
  console.log("1 OK");

  // 2. Search text and filters survive reload, history and a shared link.
  await nav(1);
  await p.fill("#cq", "데이터");
  await p.click("#courseFilters summary");
  await p.selectOption("#cmajor", "빅데이터트랙");
  const found = await p.innerText("#found"),
    shared = p.url();
  assert.match(shared, /#courses\?q=/);
  await p.reload();
  assert.equal(await p.inputValue("#cq"), "데이터");
  assert.equal(await p.inputValue("#cmajor"), "빅데이터트랙");
  assert.equal(await p.innerText("#found"), found);
  await nav(4);
  await p.fill("#rq", "장학금");
  await p.goBack();
  assert.equal(await title(), "수업 찾기");
  assert.equal(await p.inputValue("#cq"), "데이터");
  await p.goForward();
  assert.equal(await p.inputValue("#rq"), "장학금");
  const friend = await (await browser.newContext()).newPage();
  await friend.goto(shared);
  assert.equal(await friend.innerText("#found"), found);
  // Every filter, and the semester that a semester filter depends on.
  await nav(1);
  await p.fill("#cq", "데이터");
  await openFilters();
  await p.selectOption("#cmajor", { index: 0 });
  await p.selectOption("#targetOnly", { index: 1 });
  await p.selectOption("#cterm", { index: 2 });
  const list = (t) =>
    t.evaluate(() => [
      document.querySelector("#cterm").selectedIndex,
      document.querySelector("#found").textContent,
      ...[...document.querySelectorAll("#matches .result b")].map((e) => e.textContent),
    ]);
  const second = await list(p);
  await p.reload();
  assert.deepEqual(await list(p), second);
  await friend.goto("about:blank");
  await friend.goto(p.url());
  assert.deepEqual(await list(friend), second);
  await p.selectOption("#cterm", { index: 0 });
  assert.notDeepEqual(await list(p), second);
  await openFilters();
  await p.selectOption("#targetOnly", { index: 0 });
  for (const id of ["ctype", "offered"]) {
    await openFilters();
    await p.selectOption("#" + id, { index: 2 });
    const now = await list(p);
    await p.reload();
    assert.equal(await p.$eval("#" + id, (e) => e.selectedIndex), 2);
    assert.deepEqual(await list(p), now);
    await openFilters();
    await p.selectOption("#" + id, { index: 0 });
  }
  await nav(4);
  await p.selectOption("#refChoice", { index: 1 });
  await p.reload();
  assert.equal(await p.$eval("#refChoice", (e) => e.selectedIndex), 1);
  await p.selectOption("#refChoice", { index: 0 });
  await p.fill("#rq", "");
  // Unknown values and plain addresses still open the screen.
  await friend.evaluate(() => {
    location.hash = "#courses?major=없는전공&q=";
  });
  await friend.waitForFunction(() => document.querySelector("#cmajor").selectedIndex === 0);
  await friend.evaluate(() => {
    location.hash = "#graduation";
  });
  await friend.waitForFunction(
    () => document.querySelector("#screenTitle").textContent === "졸업 점검",
  );
  await friend.close();
  await nav(1);
  await p.fill("#cq", "");
  await openFilters();
  await p.click("#clearQuery");
  assert.equal(await hash(), "#courses");
  console.log("2 OK");

  // 3. Deleting keeps keyboard focus in the list.
  for (const q of ["데이터마이닝", "컴퓨터구조"]) {
    await p.fill("#cq", q);
    await p.locator("#matches .addCourseRow").first().click();
  }
  await nav(0);
  const remove = async () => {
    await p.locator("#activities .activity summary").first().click();
    await p.locator("#activities .row button", { hasText: "삭제" }).first().click();
  };
  await remove();
  assert.match(await active(), /activity/);
  await remove();
  assert.equal(await active(), "semester");
  console.log("3 OK");

  // 4. The browser colour follows each layout's top edge.
  const themes = await p.evaluate(() => [
    document.querySelector('meta[name="theme-color"]').content,
    getComputedStyle(document.querySelector("#sidebar")).backgroundColor,
    document.querySelector('meta[name="theme-color"]').content,
  ]);
  const rgb = (h) =>
    "rgb(" + h.match(/\w\w/g).map((x) => parseInt(x, 16)).join(", ") + ")";
  assert.equal(rgb(themes[0]), themes[1]);
  await p.setViewportSize({ width: 375, height: 800 });
  assert.equal(
    await p.$eval("#sidebar", (e) => getComputedStyle(e).backgroundColor),
    rgb(themes[2]),
  );
  await p.setViewportSize({ width: 1280, height: 800 });
  console.log("4 OK");

  // 5. Fields are named and examples end with an ellipsis.
  assert.deepEqual(
    await p.$$eval("input[id],select[id],textarea[id]", (a) =>
      a.filter((e) => !e.name || /^예\).*[^…]$/.test(e.placeholder || "")).map((e) => e.id),
    ),
    [],
  );
  console.log("5 OK");

  // 6. Menu items are links: a modified click opens another tab.
  const [tab] = await Promise.all([
    ctx.waitForEvent("page"),
    p.click('#barNav [data-screen-index="2"]', { modifiers: ["ControlOrMeta"] }),
  ]);
  await tab.waitForFunction(
    () => document.querySelector("#screenTitle")?.textContent === "트랙 설계",
  );
  assert.equal(await title(), "학기 계획");
  assert.equal(await p.locator('#siteNav [aria-current="page"]').count(), 1);
  await tab.close();
  await p.focus('#barNav [data-screen-index="3"]');
  await p.keyboard.press("Enter");
  assert.equal(await title(), "졸업 점검");
  console.log("6 OK");

  // 7. Folded sections respond to the pointer.
  await nav(1);
  await p.hover("#filterLabel");
  assert.equal(
    await p.$eval("#filterLabel", (e) => getComputedStyle(e).textDecorationLine),
    "underline",
  );
  console.log("7 OK");
  assert.deepEqual(errors, []);
  await browser.close();
  console.log("Guideline follow-up passed");
})().catch((e) => {
  console.error(e);
  process.exit(1);
});
