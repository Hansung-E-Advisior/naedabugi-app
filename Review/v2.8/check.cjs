// From the repository root, run node Review/v2.8/check.cjs after building.
// Set APP_URL for the published version and BEFORE=1 for a baseline.
const { chromium } = require("playwright-core"),
  fs = require("node:fs"),
  { pathToFileURL } = require("node:url");
(async () => {
  const b = await chromium.launch({ channel: "chrome" });
  try {
    const url =
      process.env.APP_URL ||
      pathToFileURL(process.cwd() + "/Proposal/roadmap.html").href;
    const dir = __dirname + (process.env.BEFORE ? "/before" : "/after"),
      metrics = {};
    let p;
    const errors = [];
    async function fresh() {
      p = await b.newPage({
        viewport: { width: 1280, height: 800 },
        deviceScaleFactor: 0.75,
        reducedMotion: "reduce",
        locale: "ko-KR",
      });
      p.setDefaultTimeout(5000);
      p.on("pageerror", (e) => errors.push(e.message));
      await p.goto(url, { timeout: 20000 });
    }
    const c = (s) => p.locator(s).first().click(),
      nav = (i) => c('#barNav [data-screen-index="' + i + '"]'),
      sel = (s, v) => p.selectOption(s, v);
    async function shot(name) {
      await p.waitForTimeout(180);
      metrics[name] = await p.evaluate(() => {
        const root = document.querySelector("main");
        const seen = (r, e) => {
          if (
            !r.width ||
            !r.height ||
            r.bottom <= 0 ||
            r.top >= innerHeight ||
            r.right <= 0 ||
            r.left >= innerWidth
          )
            return false;
          if (
            e.matches("details:not([open])") ||
            !e.checkVisibility() ||
            e.closest("details:not([open]) > :not(summary)")
          )
            return false;
          const hit = document.elementFromPoint(
            (Math.max(0, r.left) + Math.min(innerWidth, r.right)) / 2,
            (Math.max(0, r.top) + Math.min(innerHeight, r.bottom)) / 2,
          );
          return hit && e.contains(hit);
        };
        let chars = 0,
          w = document.createTreeWalker(root, NodeFilter.SHOW_TEXT),
          n;
        while ((n = w.nextNode())) {
          const e = n.parentElement;
          if (
            e.closest("select,style,script,template") ||
            getComputedStyle(e).visibility === "hidden"
          )
            continue;
          const r = document.createRange();
          r.selectNode(n);
          if ([...r.getClientRects()].some((rect) => seen(rect, e)))
            chars += n.textContent.replace(/\s/g, "").length;
        }
        return [
          chars,
          [
            ...root.querySelectorAll("button,summary,input,select,a[href]"),
          ].filter(
            (e) =>
              seen(e.getBoundingClientRect(), e) &&
              getComputedStyle(e).visibility !== "hidden",
          ).length,
          document.documentElement.scrollWidth - innerWidth,
        ];
      });
      await p.screenshot({ path: dir + "/" + name + ".png" });
    }
    await fresh();
    await shot("home");
    await c("#startBar button");
    await shot("lost");
    await nav(5);
    await shot("explore");
    await p.fill("#job", "뭘 하고 싶은지 모르겠어요");
    await c("#rankNow");
    await shot("unsure");
    await c("#toStart");
    if (!process.env.BEFORE) {
      await p.focus("#tryFirst");
      await p.keyboard.press("Enter");
      if (
        !(await p
          .locator("#experience")
          .evaluate(
            (el) =>
              el === document.activeElement &&
              el.getBoundingClientRect().top >= 0,
          ))
      )
        throw Error("체험 초점 이동 실패");
    }
    await c("#experience .answer");
    await p.getByText("아직 모르겠어요", { exact: true }).first().click();
    await shot("maybe");
    await fresh();
    await sel("#startUnit", "컴퓨터공학부");
    await c("#startBar button");
    await shot("offers");
    await c("#trackOffers .pinGrid button");
    await shot("pair");
    await c("#generate");
    await shot("preview");
    await c("#saveFirst");
    await shot("saved");
    await c("#toStart");
    await shot("return");
    await nav(3);
    await shot("grad");
    await nav(4);
    await shot("refs");
    await nav(1);
    await p.fill("#cq", "데이터");
    await shot("courses");
    await fresh();
    await nav(5);
    await p.fill("#job", "웹 개발자");
    await c("#rankNow");
    await shot("ranks");
    if (!process.env.BEFORE) {
      await c("#ranks summary");
      if (
        !(await p
          .locator("#ranks details[open]")
          .first()
          .innerText()
          .then((t) => t.includes("졸업 후 진로")))
      )
        throw Error("진로 출처 없음");
    }
    await fresh();
    await sel("#startUnit", "사회과학부");
    await sel("#startTerm", { index: 1 });
    await nav(0);
    await c("#addCourse");
    await shot("second");
    await p.fill("#cq", "엑셀");
    await shot("none");
    console.log(metrics, errors);
    if (errors.length || Object.values(metrics).some((m) => m[2] > 0))
      process.exitCode = 1;
    fs.writeFileSync(
      dir + "/metrics.json",
      JSON.stringify(metrics, null, 2) + "\n",
    );
  } finally {
    await b.close();
  }
})();
