function createTrackLab(R) {
  const { P, all, unit, inspect, impact, pair } = R;
  const a = $("first"),
    b = $("second"),
    keys = [
      "entryUnit",
      "shift",
      "standing",
      "trackMode",
      "CTE0001",
      "CTE0002",
      "selfGrade",
      "fallbackTrack",
    ];
  let last = null,
    pins = [];
  window.trackHomeTerm = (j) => {
    $("standing").value = String(j + 1);
    $("begin").selectedIndex = j;
  };
  window.trackResetAfterUpdate = (previous) => {
    if (last !== plan) return;
    for (const key of ["year", "admit", "route", "first", "second"]) {
      const control = $(
        key === "first" || key === "second"
          ? key
          : "lab" + key[0].toUpperCase() + key.slice(1),
      );
      if (
        previous[key] !== prof()[key] &&
        control.value === (previous[key] || "")
      )
        control.value = prof()[key] || "";
    }
    if (previous.year !== prof().year) $("baseYear").value = prof().year;
    paint();
  };
  // The plan starts from the conditions shown on this screen.
  const planFrom = () => {
    $("baseYear").value = $("labYear").value;
    if ($("standing").value)
      $("begin").selectedIndex = Number($("standing").value) - 1;
  };
  const txt = (parent, text) => el(parent, "p", text);
  const fill = (id, list) => list.forEach((item) => opt(id, item));
  opt("entryUnit", "학부·학과 선택", "");
  fill("entryUnit", R.unitsList);
  terms.forEach((t, i) => opt("standing", t, String(i + 1)));
  for (const id of Object.keys(P.foundation)) {
    opt(id, "성적 미확인", "");
    fill(id, ["수강 중", "B0 이상", "B0 미만"]);
  }
  opt("fallbackTrack", "미정", "");
  fill("fallbackTrack", all);
  for (const k of ["Year", "Admit", "Route"])
    for (const o of $(k.toLowerCase()).options)
      $("lab" + k).add(o.cloneNode(true));
  const failedGrades = new Set();
  const ctx = () => ({
    ...Object.fromEntries(
      keys.map((k) => [
        k,
        failedGrades.has(k) && $(k).value !== "B0 이상"
          ? "B0 미만"
          : $(k).value,
      ]),
    ),
    globalEligible: $("globalEligible").checked,
  });
  function canConfirm(v, c) {
    return (
      !(R.global(v.first) || R.global(v.second)) ||
      (!!c.entryUnit && R.global(c.entryUnit) && c.globalEligible === true)
    );
  }
  let requested = "";
  $("globalEligible").onchange = () => {
    paint();
  };
  const draft = () => ({
    ...prof(),
    first: a.value,
    second: b.value,
    route: $("labRoute").value,
    year: $("labYear").value,
    admit: $("labAdmit").value,
  });
  const label = (v) =>
    [v.first, v.second].filter(Boolean).join(" + ") || "아직 선택 전";
  const current = () => (last === plan ? ctx() : plan.trackContext || {});
  function offers(profile, c, scores = new Map()) {
    const liked = new Set(
      Object.entries(plan.explore?.done || {})
        .filter(([, v]) => v?.like === 0)
        .map(([i, v]) => experienceData[i]?.choices?.[v.pick]?.[1]),
    );
    const pool = [];
    const starters = all.filter((n) => !blockedOption(n, 1, profile, c));
    for (const x of starters)
      for (const y of all) {
        if (x === y) continue;
        const q = pair(x, y);
        if (!q.page) continue;
        const v = { ...profile, first: x, second: y };
        const verdict = inspect(v, c);
        if (verdict.errors.length) continue;
        const score =
          (scores.get(x) || 0) +
          (scores.get(y) || 0) +
          (liked.has(x) || liked.has(y) ? 30 : 0) +
          (x === prof().first ? 10 : 0) +
          (q.reverse ? 0 : 2);
        pool.push({ x, y, q, score });
      }
    pool.sort((a, b) => b.score - a.score);
    const selected = [];
    for (const distinct of [true, false])
      for (const item of pool) {
        if (
          selected.some(
            (z) =>
              (z.x === item.y && z.y === item.x) ||
              (z.x === item.x && z.y === item.y) ||
              (distinct && z.x === item.x),
          )
        )
          continue;
        selected.push(item);
      }
    return selected;
  }
  // Departments that are themselves the first track.
  const ownTrack = (unit) =>
    R.flexible(unit) &&
    !R.global(unit) &&
    $("trackMode").value === "choose";
  // Admission details stay after a reload. Once a pair is saved, they change
  // only with '내 계획에 반영'. With records, another year stays a trial.
  function keepEntry(k) {
    if (prof().first) return;
    if (["entryUnit", "shift"].includes(k)) {
      plan.trackContext = { ...plan.trackContext, [k]: $(k).value };
      if (k === "entryUnit") delete plan.trackContext.globalEligible;
      save();
    } else if (!plan.rows.length && ["labYear", "labAdmit", "labRoute"].includes(k)) {
      const main = $(k.slice(3).toLowerCase());
      if (main.value === $(k).value) return;
      main.value = $(k).value;
      main.onchange();
    }
  }
  let browse = false,
    manual = false,
    offerPage = 0;
  function jumpTo(id) {
    const e = $(id);
    e.focus({ preventScroll: true });
    e.scrollIntoView({ block: "start" });
  }
  function showExamples() {
    browse = true;
    a.value = b.value = "";
    paint();
    jumpTo("trackOffers");
  }
  $("trackOffers").tabIndex = -1;
  $("noUnit").onclick = () => {
    $("entryUnit").value = "";
    keepEntry("entryUnit");
    showExamples();
  };
  $("backOffers").onclick = showExamples;
  let interestFilter = "";
  function recommend(box, v, c, scores) {
    box.replaceChildren();
    const unknown = !scores && !c.entryUnit;
    const activity = new Map(
      Object.entries(plan.explore?.done || {}).flatMap(([i, v]) => {
        const choice = experienceData[i]?.choices?.[v?.pick];
        return choice && v.like === 0 ? [[choice[1], choice[2]]] : [];
      }),
    );
    if (unknown && !activity.size && !browse) {
      btn(box, "조합 예시부터 보기", showExamples);
      return;
    }
    let pool = offers(v, c, scores).filter(
      (t) => !scores || scores.get(t.x) || scores.get(t.y),
    );
    if (!pool.length) {
      if (!scores)
        txt(
          box,
          "이 조건에 맞는 가이드북 조합 예시를 찾지 못했어요. 아래에서 첫 분야를 직접 고르거나 입학 조건을 확인해 보세요.",
        );
      return;
    }
    el(box, "b", scores ? "관심 분야가 들어간 트랙 조합" : "비교해 볼 조합");
    el(
      box,
      "small",
      unknown
        ? "가이드북에 있는 예시예요. 학부를 고르면 맞춰 보여드려요."
        : activity.size || scores
          ? "관심 활동을 반영한 예시"
          : "가이드북 예시 · 순위 없음",
    );
    if (!scores && c.entryUnit === "상상력인재학부" && pool.length > 3) {
      const label = el(box, "label", "관심 분야로 좁히기", "pairFilter");
      const select = el(label, "select", "");
      select.id = "pairInterest";
      select.add(new Option("전체 조합 (" + pool.length + ")", ""));
      const fields = [...new Set(pool.flatMap((t) => [t.x, t.y]))].sort(
        (a, b) => a.localeCompare(b, "ko"),
      );
      for (const name of fields) {
        const count = pool.filter((t) => t.x === name || t.y === name).length;
        select.add(new Option(name + " (" + count + ")", name));
      }
      if (!fields.includes(interestFilter)) interestFilter = "";
      select.value = interestFilter;
      if (interestFilter)
        pool = pool.filter(
          (t) => t.x === interestFilter || t.y === interestFilter,
        );
      select.onchange = () => {
        interestFilter = select.value;
        offerPage = 0;
        paint();
        $("pairInterest")?.focus({ preventScroll: true });
      };
    }
    const grid = el(box, "div", "", "pinGrid");
    const pages = Math.ceil(pool.length / 3);
    if (!scores && offerPage >= pages) offerPage = 0;
    const offset = scores ? 0 : offerPage * 3;
    for (const t of pool.slice(offset, offset + 3)) {
      const card = el(grid, "div", "");
      visuals.pair(card, t.x, t.y);
      const topic = activity.get(t.x) || activity.get(t.y);
      el(
        card,
        "small",
        topic
          ? "내가 좋아한 활동 · " + topic
          : "활동 예시 · " + visuals.exercise(t.x, t.y),
      );
      const title = el(card, "b", t.x + " + " + t.y);
      title.tabIndex=0;
      title.setAttribute("role","button");
      title.onkeydown = event => {
        if(event.key==="Enter" || event.key===" "){ event.preventDefault(); title.click(); }
      };
      const sample = [t.x, t.y]
        .map((n) => evidence(n)?.courses[0])
        .filter(Boolean);
      const extra = el(card, "details", "");
      el(extra, "summary", sample.length ? "수업 예시와 5분 체험 보기" : "5분 체험 보기");
      if (t.q.career) txt(extra, "진로 예시 · " + t.q.career);
      if (sample.length) txt(extra, "수업 예시 · " + sample.join(", "));
      el(
        extra,
        "small",
        sample.length > 1
          ? "5분 체험 · 「" +
              sample[0] +
              "」에서 배운 내용을 「" +
              sample[1] +
              "」에 쓸 만한 상황을 하나 적어 보세요."
          : "5분 체험 · " +
              t.x +
              "과 " +
              t.y +
              "을 함께 쓰면 해결하고 싶은 학교생활 문제를 한 가지 적어 보세요.",
      );
      title.onclick = () => open.click();
      const open = btn(card, "이 조합 살펴보기", () => {
        review(t.x, t.y);
        jumpTo("pickTitle");
      });
    }
    if (!scores && pages > 1) {
      const pager = el(box, "div", "", "actions offerPages");
      const turn = (step) => {
        offerPage += step;
        paint();
        jumpTo("trackOffers");
      };
      btn(pager, "이전 조합", () => turn(-1)).disabled = !offerPage;
      el(pager, "span", offerPage + 1 + " / " + pages);
      btn(pager, "다음 조합", () => turn(1)).disabled = offerPage + 1 === pages;
    }
  }
  function reset(force = false) {
    if (!force && last === plan) {
      paint();
      return;
    }
    offerPage = 0;
    browse = false;
    last = plan;
    failedGrades.clear();
    for (const code of Object.keys(P.foundation)) {
      if (plan.trackContext?.[code] === "B0 미만") failedGrades.add(code);
    }
    requested = "";
    $("globalEligible").checked = plan.trackContext?.globalEligible === true;
    for (const k of keys) {
      const val = plan.trackContext?.[k];
      $(k).selectedIndex = 0;
      if (
        typeof val === "string" &&
        [...$(k).options].some((o) => o.value === val)
      )
        $(k).value = val;
    }
    for (const k of ["Year", "Admit", "Route"])
      $("lab" + k).value = prof()[k.toLowerCase()];
    $("baseYear").value = $("labYear").value;
    a.value = prof().first;
    b.value = prof().second;
    if (!a.value && ownTrack($("entryUnit").value))
      a.value = $("entryUnit").value;
    $("standing").value = String(currentTerm() + 1);
    $("trackExtra").open = !!prof().first;
    pins = Array.isArray(plan.trackPins)
      ? plan.trackPins
          .filter((v) => v && all.includes(v.first) && all.includes(v.second))
          .slice(0, 3)
      : [];
    paint();
  }
  function status(box, v, c, result) {
    box.replaceChildren();
    const title = result.errors.length
      ? "조건을 다시 확인하세요"
      : result.notes.length
        ? "신청 전에 확인할 점"
        : "입력한 조건에서 제한 사항이 발견되지 않았어요";
    box.className = result.errors.length ? "ruleBad" : "ruleInfo";
    el(box, "b", title);
    for (const t of [...result.errors, ...result.notes, ...result.facts])
      el(box, "div", t);
    if (result.errors.length) {
      txt(
        box,
        "조합 저장은 보류돼요. 수업은 준비용으로 담을 수 있어요. " +
          (result.errors.some((t) => t.includes("B0"))
            ? "기초과목 성적과 재이수 가능 여부를 학부에 확인하거나 다른 후보를 비교하세요."
            : "아래 다른 조합을 비교하거나 소속 조건을 확인하세요."),
      );
      btn(box, "상담 방법 확인", () => readDoc(252, 24));
    }
    if (c.fallbackTrack)
      el(
        box,
        "div",
        "예비 후보 · " + c.fallbackTrack + " (같은 조건으로 별도 검토 필요)",
      );
  }
  function evidence(n) {
    const t = findTrack(n);
    if (!t?.[2]) return null;
    const page = t[2] + 1;
    const text = refs[252][2][page - 1][1].split(/추천|교수진|필수교과목/)[0];
    const skill = text
      .split(/\n/)
      .map((l) =>
        l
          .replace(/^[\s•·]+/, "")
          .split(/\s{3,}|•/)[0]
          .trim(),
      )
      .find((l) => l.length > 6 && !/전공 역량|육성역량|하위 역량/.test(l));
    const courses = catalog
      .filter((x) => x[1] === n && x[3] === 252 && !x[2].includes("교수진"))
      .slice(0, 2)
      .map((x) => x[0]);
    const jobs = (refs[252][2][t[2] - 1][1].split(/졸업\s*후\s*진로/)[1] || "")
      .split(/교\s*육\s*목\s*표|비교\s*소개/)[0]
      .trim()
      .split(/\n|\s{3,}/)
      .filter((x) => x.length > 2);
    return {
      skill,
      courses,
      page,
      job:
        jobs.find(
          (x) =>
            x.length < 45 &&
            /개발자|기획자|전문가|관리자|디자이너|연구원|교육자|엔지니어|교사|분석가|공무원/.test(
              x,
            ),
        ) || jobs[0]?.slice(0, 45),
    };
  }
  function career(box, v) {
    const x = v.first,
      y = v.second;
    box.replaceChildren();
    if (!x) return;
    const info = pair(x, y);
    el(box, "h3", y ? "함께 배우면" : "배우는 내용");
    if (info.kind === "전공 심화")
      el(
        box,
        "small",
        "유사 분야를 연결하는 조합이에요. 한 학과에서 78학점을 이수하는 심화전공과 구분하세요.",
      );
    if (info.career) {
      el(box, "b", "함께 배우면 가는 길: " + info.career);
      refBtn(
        box,
        252,
        info.page,
        (info.reverse ? "상대 트랙 " : "") + "추천표",
      );
    } else if (y)
      txt(
        box,
        "가이드북의 직접 추천 조합은 확인되지 않았어요. 아래 두 분야를 연결해 볼 수 있어요.",
      );
    const columns = el(box, "div", "", "columns");
    for (const n of [x, y].filter(Boolean)) {
      const d = evidence(n),
        panel = el(columns, "div", "");
      el(panel, "b", n);
      if (!d) {
        txt(panel, "개별 교육과정 확인");
        continue;
      }
      if (d.skill) txt(panel, "역량: " + d.skill);
      if (d.courses.length) txt(panel, "수업: " + d.courses.join(", "));
      if (d.job) el(panel, "small", "진로: " + d.job);
      refBtn(panel, 252, d.page - 1, "전공 소개");
      refBtn(panel, 252, d.page, "역량·교과");
    }
    if (y) {
      const topics = [x, y].map((n) => evidence(n)?.courses[0] || n);
      txt(
        box,
        "해볼 만한 과제: 「" +
          topics[0] +
          "」과 「" +
          topics[1] +
          "」의 수업계획서를 비교하고 " +
          (info.career || "두 분야가 만나는 직무") +
          "에서 두 지식이 함께 쓰이는 사례 한 가지를 찾아보세요.",
      );
    }
  }
  function effect(box, v) {
    box.replaceChildren();
    if (!v.first) return;
    const before = impact(prof()),
      after = impact(v);
    el(box, "h3", "트랙별 학점 변화");
    txt(
      box,
      "선택한 전공에 속하는 학점 " +
        before.major +
        " → " +
        after.major +
        "학점, 일반선택으로 바뀔 학점 " +
        after.converted +
        "학점",
    );
    for (const part of after.parts) {
      const line = el(box, "div", "", "creditLine");
      el(line, "b", part.name);
      el(
        line,
        "span",
        part.credits +
          "학점" +
          (part.target
            ? " / " + part.target + "학점, " + part.left + "학점 남음"
            : " · 기준 개별 확인"),
      );
      if (part.areas.length)
        el(
          line,
          "small",
          part.areas
            .map((r) => r.label + " " + r.earned + "/" + r.need)
            .join("　") + " 학점",
        );
    }
    if (after.moved.length) {
      const d = el(box, "details", "");
      d.open = true;
      el(
        d,
        "summary",
        "일반선택으로 전환될 수 있는 과목 " + after.moved.length + "개",
      );
      after.moved.forEach((r) =>
        el(d, "div", r.task + " · " + r.major + " · " + r.amount + "학점"),
      );
    }
    if (after.unassigned)
      txt(
        box,
        "인정받을 전공 미정 " +
          after.unassigned +
          "학점은 전공별 합계에서 제외했어요.",
      );
    el(
      box,
      "small",
      "총 취득학점과 원래 이수 기록은 유지해요. 영역별 부족분과 중복·대체 인정은 학교 성적표로 확인하세요.",
    );
  }
  function suggest(v, c) {
    const box = $("pairSuggestions");
    box.replaceChildren();
    if (!v.first || [2, 3, 4].includes($("labRoute").selectedIndex)) return;
    const candidates = all.filter(
      (n) =>
        n !== v.first &&
        pair(v.first, n).page &&
        !inspect({ ...v, second: n }, c).errors.length,
    );
    if (!candidates.length) return;
    el(box, "small", "가이드북에서 연결한 제2트랙 · 눌러서 비교");
    for (const name of candidates) {
      const q = pair(v.first, name);
      btn(box, name + " (" + (q.career || q.kind) + ")", () => {
        b.value = name;
        paint();
      }).setAttribute("aria-pressed", name === v.second);
    }
  }
  function conditions() {
    const c = ctx(),
      v = draft();
    return [
      v.year + "학번",
      v.admit,
      c.entryUnit || "소속 미입력",
      c.shift || "주야 미입력",
      terms[+c.standing - 1],
      c.trackMode === "change" ? "변경" : "선택",
      ...["CTE0001", "CTE0002", "selfGrade", "fallbackTrack"].map((k) =>
        $(k).parentElement.hidden
          ? ""
          : (P.foundation[k] || (k === "selfGrade" ? "자기설계" : "예비")) +
            " " +
            (c[k] || "미입력"),
      ),
    ]
      .filter(Boolean)
      .join(" · ");
  }
  window.syncPins = () => {
    pins = plan.trackPins.slice();
    pinned();
  };
  function pinned() {
    const box = $("trackPins");
    box.replaceChildren();
    if (!pins.length) return;
    el(box, "h3", "내가 담은 조합 · 최대 3개");
    const grid = el(box, "div", "", "pinGrid");
    for (const t of pins) {
      const v = { ...draft(), ...t },
        check = inspect(v, ctx()),
        q = pair(v.first, v.second),
        effect = impact(v);
      const col = el(grid, "div", "");
      el(col, "b", label(v));
      el(
        col,
        "small",
        (t.at || "저장 당시") +
          " · " +
          (t.conditions || "조합만 저장함 · 당시 조건 미확인"),
      );
      el(col, "small", "현재 입력으로 재검토 · " + conditions());
      el(col, "small", q.kind + " · " + v.route);
      txt(
        col,
        q.career ||
          [v.first, v.second]
            .map((n) => evidence(n)?.job)
            .filter(Boolean)
            .join(" × "),
      );
      el(
        col,
        "small",
        effect.parts
          .map(
            (r) =>
              r.name +
              " " +
              (r.left == null ? "기준 확인" : r.left + "학점 남음"),
          )
          .join(" / "),
      );
      txt(col, "일반선택 전환 예상 " + effect.converted + "학점");
      if (check.errors.length || check.notes.length)
        el(col, "small", check.errors[0] || check.notes[0]);
      const restore = (previous) => {
        const snapshot = t.snapshot || {};
        requested = "";
        if (previous)
          $("globalEligible").checked = snapshot.globalEligible === true;
        for (const k of [...keys, "labYear", "labAdmit"]) {
          const value = snapshot[k];
          if (
            previous &&
            typeof value === "string" &&
            [...$(k).options].some((o) => o.value === value)
          )
            $(k).value = value;
        }
        // Legacy pins saved the conditions as a display string only.
        for (const [k, name] of Object.entries(P.foundation)) {
          if (
            (snapshot[k] === "B0 미만" ||
              String(t.conditions || "").includes(name + " B0 미만")) &&
            (!$(k).value || previous)
          )
            $(k).value = "B0 미만";
        }
        a.value = v.first;
        b.value = v.second;
        $("labRoute").value = v.route;
        $("trackExtra").open = true;
        planFrom();
        paint();
        jumpTo("pickTitle");
      };
      if (t.snapshot) btn(col, "당시 조건으로 열기", () => restore(true));
      btn(col, t.conditions ? "현재 조건으로 비교" : "불러오기", () =>
        restore(false),
      );
      if (t.conditions)
        el(
          col,
          "small",
          "이전 미달 성적은 미확인으로 덮지 않아요. 변경된 성적은 직접 확인하세요.",
        );
      btn(col, "삭제", () => {
        pins = pins.filter((x) => x !== t);
        plan.trackPins = pins;
        save();
        pinned();
      });
    }
  }
  function blockedOption(name, slot, v, c) {
    if (!name) return false;
    if (!all.includes(name)) return true;
    if (name === v.first && slot === 2) return true;
    const changed = {
      ...v,
      first: slot === 1 ? name : v.first,
      second: slot === 2 ? name : "",
      route: $("labRoute").options[0].value,
    };
    if (slot === 2 && !changed.first) return false;
    if (!c.entryUnit && slot === 1) return name === P.startup || R.plus(name);
    const r = inspect(changed, {
      ...c,
      standing: "",
      CTE0001: "",
      CTE0002: "",
      selfGrade: "",
    });
    return r.errors.some(
      (t) => !t.includes("전부(과)") && !t.includes("현재 이수"),
    );
  }
  function paint() {
    const v = draft(),
      c = ctx(),
      check = inspect(v, c);
    const diagram = $("trackDiagram");
    diagram.replaceChildren();
    for (const [id, name, title, placeholder] of [
      ["first", v.first, "제1트랙", "입학 학부에서"],
      ["second", v.second, "제2트랙", "교내에서"],
    ]) {
      if (id === "second")
        el(diagram, "i", "").setAttribute("aria-hidden", "true");
      const item = btn(diagram, "", () => {
        manual = true;
        $("trackPick").hidden = R.plus($("entryUnit").value);
        $(id).focus();
        $(id).scrollIntoView({ block: "center" });
      });
      item.append(
        visuals.art(
          name ? visuals.subject(name) : id === "first" ? "course" : "map",
        ),
      );
      const words = el(item, "span", "");
      el(words, "small", title);
      el(words, "b", name || placeholder);
    }
    diagram.hidden = !!c.entryUnit || !!v.first;
    $("trackStatus").textContent = "";
    const moved =
      !!prof().first &&
      (v.first !== prof().first || v.second !== prof().second);
    $("trackSaved").hidden = $("trackReset").hidden = !moved;
    $("extraTitle").textContent =
      "입학 조건　" +
      v.year +
      "학번 · " +
      v.admit +
      " · " +
      (c.shift || "주야간 미입력") +
      " · " +
      v.route +
      (c.trackMode === "change" ? " · 변경 검토" : "");
    $("practiceTracks").hidden = !!c.entryUnit || !!v.first;
    $("noUnit").hidden = !!c.entryUnit || browse || !!v.first;
    $("trackPick").hidden =
      R.plus(c.entryUnit) ||
      !(
        c.entryUnit ||
        v.first ||
        v.second ||
        browse ||
        manual ||
        pins.length
      );
    $("trackIntro").hidden = R.plus(c.entryUnit);
    $("pickNote").textContent = "";
    $("pickTitle").textContent = v.first ? label(v) : "직접 고르기";
    for (const id of [
      "backOffers",
      "planMaker",
      "trackDetail",
    ])
      $(id).hidden = !v.first;
    if (R.plus(c.entryUnit)) $("trackDetail").hidden = true;
    $("conditionTitle").textContent = check.codes.length || v.first === P.special
      ? "성적이 나온 뒤 확인할 조건"
      : "트랙 신청 조건";
    $("gradeHelp").hidden = !check.codes.length;
    $("gradeFields").hidden =
      !check.codes.length && !P.quota[v.second] && v.first !== P.special;
    $("gradeOptions").hidden = $("gradeFields").hidden;
    $("morePairs").open = !!v.first && !v.second;
    if (!v.first) recommend($("trackOffers"), v, c);
    else $("trackOffers").replaceChildren();
    if (R.plus(c.entryUnit)) {
      const box = $("trackOffers");
      box.replaceChildren();
      el(
        box,
        "p",
        "미래플러스대학은 일반 트랙 선택 대상에서 제외돼요. 학과별 수업은 따로 계획할 수 있어요.",
      );
      departmentLinks(box, c.entryUnit, currentTerm());
      btn(box, "내 학과 수업 계획 보기", () => {
        a.value = c.entryUnit;
        paint();
        $("generate").click();
      });
    }
    $("trackSaved").textContent =
      "저장된 조합　" + label(prof()) + "　·　" + prof().route;
    $("unitHint").hidden = R.plus(c.entryUnit);
    $("unitHint").textContent =
      c.entryUnit === P.free
        ? "상상력인재학부는 제1트랙으로 소속이 정해져요. 자기설계전공을 고르면 기존 소속을 유지해요."
        : "";
    for (const [slot, select] of [
      [1, a],
      [2, b],
    ])
      for (const o of select.options)
        o.disabled = blockedOption(o.value, slot, v, c);
    for (const code of Object.keys(P.foundation))
      $(code).parentElement.hidden = !check.codes.includes(code);
    $("selfGrade").parentElement.hidden = v.first !== P.special;
    $("fallbackTrack").parentElement.hidden =
      !check.codes.length && !P.quota[v.second];
    for (const o of $("fallbackTrack").options)
      o.disabled = !!o.value && [v.first, v.second].includes(o.value);
    if ([v.first, v.second].includes(c.fallbackTrack))
      $("fallbackTrack").value = c.fallbackTrack = "";
    if (v.first) status($("trackCheck"), v, c, check);
    else {
      $("trackCheck").replaceChildren();
      $("trackCheck").className = "";
    }
    suggest(v, c);
    $("morePairs").hidden =
      $("trackPick").hidden || !$("pairSuggestions").children.length;
    career($("trackCareer"), v);
    effect($("trackImpact"), v);
    $("globalConfirm").hidden = !(R.global(v.first) || R.global(v.second));
    $("globalEligible").disabled = !c.entryUnit || !R.global(c.entryUnit);
    $("trackCommit").disabled = !!check.errors.length || !canConfirm(v, c);
    $("pinTrack").disabled = !(v.first && v.second);
    $("saveHint").textContent =
      v.first && check.errors.length
        ? "조건 미충족 · 조합 저장은 보류하고 준비 활동만 담을 수 있어요."
        : "내 계획에 반영하면 이 브라우저에 조합과 입력한 조건이 저장돼요. 학교 신청은 별도예요.";
    if (!canConfirm(v, c))
      $("saveHint").textContent =
        "대상 제한 · 소속 학과와 외국인 학생 자격을 확인하기 전에는 관심 활동만 담을 수 있어요.";
    compareMajors(v);
    if (v.first && check.notes.length && !c.shift)
      btn($("trackCheck"), "주간·야간 입력하기", () => {
        $("trackExtra").open = true;
        jumpTo("shift");
      });
    pinned();
    window.syncPair?.(v, c);
    window.rememberPair?.();
  }
  window.syncTrackFields = (before, latest) => {
    if (last !== plan) return;
    for (const k of keys) {
      if (before[k] === latest[k]) continue;
      if (
        !P.foundation[k] &&
        $(k).value !== (before[k] ?? $(k).options[0].value)
      )
        continue;
      const control = $(k);
      if (P.foundation[k]) {
        if (latest[k] === "B0 미만") failedGrades.add(k);
        else failedGrades.delete(k);
      }
      if ([...control.options].some((o) => o.value === latest[k]))
        control.value = latest[k];
      else control.selectedIndex = 0;
    }
    if (before.globalEligible !== latest.globalEligible)
      $("globalEligible").checked = latest.globalEligible === true;
    paint();
  };
  function apply() {
    if (refreshBeforeCommit()) {
      $("trackStatus").textContent =
        "다른 탭의 변경을 불러왔어요. 학부와 성적을 다시 확인하세요. " +
        Object.keys(P.foundation)
          .filter((k) => failedGrades.has(k))
          .map((k) => k + " B0 미만 · 해당 트랙 제한")
          .join(" · ");
      return;
    }
    const v = draft(),
      c = ctx();
    if (inspect(v, c).errors.length || !canConfirm(v, c)) return;
    if (editing >= 0 || (!$("edit").hidden && $("task").value.trim())) {
      $("trackStatus").textContent =
        "학기 계획에서 작성 중인 기록을 먼저 저장하세요.";
      return;
    }
    const next = { ...plan, profile: v, trackContext: c };
    setStanding(next, Number(c.standing) - 1);
    if (next.advisor && prof().year !== v.year)
      next.advisor = { ...next.advisor, base: +v.year };
    if (!validExtra(next)) return;
    window.saveSuggestion(
      next,
      "내 계획에 반영 · " + label(v) + " / 학교 신청은 별도입니다.",
    );
  }
  for (const k of keys.concat([
    "labYear",
    "labRoute",
    "labAdmit",
    "first",
    "second",
  ]))
    $(k).onchange = () => {
      const pendingGrade = failedGrades.has(k) && $(k).value !== "B0 이상";
      if (pendingGrade) {
        $(k).value = "B0 미만";
      }
      if (k === "entryUnit") interestFilter = "";
      if (!["first", "second"].includes(k)) offerPage = 0;
      if (k === "entryUnit" && $("trackMode").value === "choose") {
        if (!requested) a.value = b.value = "";
        browse = false;
      }
      if (k === "entryUnit") $("globalEligible").checked = false;
      if (k === "first" || k === "second") requested = "";
      if (a.value && a.value === b.value) b.value = "";
      if (
        k === "entryUnit" &&
        !requested &&
        ownTrack($(k).value)
      )
        a.value = $(k).value;
      if (k === "labYear" || k === "standing") planFrom();
      if (k === "labRoute" && [2, 3, 4].includes($("labRoute").selectedIndex))
        b.value = "";
      keepEntry(k);
      paint();
      if (pendingGrade)
        el(
          $("trackCheck"),
          "p",
          "이전에 기록한 미달 조건을 유지했어요. 재수강 중이라면 성적 확정 후 변경하세요.",
        );
    };
  $("trackCommit").onclick = apply;
  $("trackReset").onclick = () => reset(true);
  $("pinTrack").onclick = () => {
    const { first, second, route } = draft();
    if (!first || !second) return;
    if (
      pins.some(
        (x) => x.first === first && x.second === second && x.route === route,
      )
    ) {
      $("trackStatus").textContent = "이미 담은 조합이에요.";
      return;
    }
    if (pins.length === 3) {
      $("trackStatus").textContent = "한 조합을 지우고 새 후보를 담으세요.";
      return;
    }
    pins.push({
      first,
      second,
      route,
      at: new Date().toLocaleDateString("ko-KR"),
      conditions: $("pinContext").checked ? conditions() : null,
      snapshot: $("pinContext").checked
        ? { ...ctx(), labYear: draft().year, labAdmit: draft().admit }
        : null,
    });
    $("pinContext").checked = false;
    plan.trackPins = pins;
    save();
    pinned();
    $("trackPins").scrollIntoView({ block: "nearest" });
  };
  for (const [title, url] of [
    [P.version, P.notice],
    ["선택·변경 기준", P.change],
    ["전공 이수학점", P.credit],
  ]) {
    const link = el($("trackSources"), "a", title + "");
    link.href = url;
    link.target = "_blank";
    link.rel = "noopener";
  }
  refBtn($("trackSources"), 252, 167, "가이드북 선택·변경");
  function forAdvisor(first, second) {
    const v = { ...(last === plan ? draft() : prof()), first, second },
      c = current();
    return { v, c, check: inspect(v, c), restricted: !canConfirm(v, c) };
  }
  function review(x, y, fromSearch = false, preparation = null) {
    // The start screen covers the workspace until it is closed.
    if (!$("startHome").hidden) window.exitGuide();
    go(2);
    if (preparation) {
      const saved = preparation.snapshot || {};
      for (const k of [...keys, "labYear", "labAdmit", "labRoute"]) {
        if (
          P.foundation[k] &&
          ["B0 이상", "B0 미만"].includes(plan.trackContext?.[k])
        ) {
          $(k).value = plan.trackContext[k];
          continue;
        }
        const value =
          saved[k] ??
          (P.foundation[k] &&
          typeof preparation.reason === "string" &&
          preparation.reason.includes(k) &&
          preparation.reason.includes("B0")
            ? "B0 미만"
            : null);
        if (P.foundation[k] && value === "B0 미만") failedGrades.add(k);
        if ([...$(k).options].some((opt) => opt.value === value))
          $(k).value = value;
      }
      $("trackExtra").open = true;
      planFrom();
    }
    requested = fromSearch ? x : "";
    a.value = x;
    b.value = y;
    paint();
    // With the unit known, the pair and its plan button matter more.
    $(ctx().entryUnit && x && !preparation ? "trackPick" : "trackSettings").scrollIntoView({
      block: "start",
    });
  }
  function overview() {
    const box = $("journeyTracks");
    box.replaceChildren();
    const v = prof(),
      c = plan.trackContext || {};
    const semester = Number(c.standing) || (plan.explore?.term || 0) + 1;
    box.classList.toggle("simple", !v.first && semester === 1);
    if (!v.first && semester === 1) {
      btn(box, "내 학부 트랙 보기", () =>
        $("barNav").querySelector('[data-screen-index="2"]').click(),
      );
      return;
    }
    const intro = v.first
      ? label(v)
      : semester === 2
        ? "2학기 트랙 선택"
        : "트랙 선택";
    el(box, "b", intro);
    const impactNow = impact(v);
    txt(
      box,
      v.first
        ? pair(v.first, v.second).career ||
            impactNow.parts
              .map((x) => x.name + " · " + x.credits + "학점 인정")
              .join(" / ")
        : "보통 입학한 학부에서 하나, 교내에서 하나 더 골라요.",
    );
    el(
      box,
      "small",
      semester === 1
        ? "1학기 · 관심 있는 분야를 가볍게 체험해 보세요."
        : semester === 2
          ? "신청 대상과 기간은 해당 학기 공지에서 확인하세요."
          : semester <= 7
            ? "3~7학기 · 트랙 변경 전 학점 차이를 확인하세요."
            : "졸업 전 실제 인정 학점을 확인하세요.",
    );
    if (semester === 2 && !v.second) {
      const link = el(box, "a", "학교 공지에서 신청 대상과 기간 확인");
      Object.assign(link, {
        href: refs[142][1],
        target: "_blank",
        rel: "noopener",
      });
    }
    btn(box, v.first ? "두 트랙 다시 비교" : "내 학부에서 조합 찾기", () =>
      $("barNav").querySelector('[data-screen-index="2"]').click(),
    );
  }
  // A track outside the admission unit can only be the second one.
  function fit(name) {
    // The unit may have been picked on the first screen only.
    if (!$("entryUnit").value)
      $("entryUnit").value = plan.trackContext?.entryUnit || "";
    const c = ctx(),
      none = { ...draft(), first: "", second: "" };
    const pairs = (own) =>
      !blockedOption(own, 1, none, c) &&
      !blockedOption(name, 2, { ...none, first: own }, c);
    if (!c.entryUnit || !blockedOption(name, 1, none, c) || !all.some(pairs))
      return [name, ""];
    const own = prof().first;
    return [own && pairs(own) ? own : "", name];
  }
  function pickFirst(name) {
    manual = true;
    review("", name);
    // The suggested pairs do not include this track, so only the choice stays.
    $("trackOffers").replaceChildren();
    $("pickTitle").textContent = "제1트랙을 골라 주세요";
    $("pickNote").textContent =
      name + "은 다른 학부 과정이라 제2트랙으로 넣었어요.";
    const candidates = all.filter(own => unit(own) === ctx().entryUnit &&
      !blockedOption(own, 1, draft(), ctx()) &&
      !blockedOption(name, 2, {...draft(), first:own}, ctx()) &&
      !inspect({...draft(), first:own, second:name},ctx()).errors.length);
    if (candidates.length) {
      const examples = el($("pickNote"),"span","","firstExamples");
      el(examples,"small","함께 배울 예시 · 선택 후 변경 가능");
      for(const own of candidates.slice(0,2)) {
        btn(examples, own + " + " + name, () => {
          review(own,name);
          $("begin").selectedIndex=currentTerm();
          $("generate").click();
        });
      }
    }
    a.focus({ preventScroll: true });
    $("trackPick").scrollIntoView({ block: "center" });
  }
  return {
    fit,
    pickFirst,
    reset,
    paint,
    overview,
    forAdvisor,
    review,
    recommend,
    // Entry from the first screen, with the admission unit already asked.
    start: (unit) => {
      if (!$("startHome").hidden) window.exitGuide();
      go(2);
      if ($("entryUnit").value !== unit) {
        $("entryUnit").value = unit;
        $("entryUnit").onchange();
      }
      window.scrollTo(0, 0);
      if (!unit) $("entryUnit").focus({ preventScroll: true });
    },
    choose: () => {
      manual = true;
      paint();
      if ($("trackPick").hidden) return $("entryUnit").focus();
      $("first").focus({ preventScroll: true });
      $("first").scrollIntoView({ block: "center" });
    },
    current,
    draft,
    ctx,
    blockedOption,
  };
}
