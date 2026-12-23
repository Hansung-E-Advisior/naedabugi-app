const { courses: catalog, tracks, refs } = DB;
const canon = (s) =>
  String(s)
    .normalize("NFC")
    .toLowerCase()
    .replace(/[\s·ㆍ․]/g, "");
const findTrack = (n) => tracks.find((t) => canon(t[0]) === canon(n)),
  majorNames = tracks.map((t) => t[0]);
const attrs = ["first", "second", "year", "admit", "route"],
  blank = {
    first: "",
    second: "",
    year: "2026",
    admit: "신입학",
    route: "융합전공Ⅰ",
    gpa: "",
  };
function opt(id, label, value = label) {
  $(id).add(new Option(label, value));
}
for (let id of ["first", "second", "assignment", "cmajor"]) {
  opt(
    id,
    id === "cmajor"
      ? "모든 전공"
      : id === "assignment"
        ? "귀속 미지정"
        : "선택 전",
    "",
  );
  if (id === "cmajor") {
    opt(id, "내 전공만", "my");
    opt(id, "교양");
  }
  let group;
  for (let [n, c] of tracks) {
    if (group?.label !== c) {
      group = el($(id), "optgroup", "");
      group.label = c;
    }
    group.append(new Option(n, n));
  }
}
for (let i = 2027; i >= 2010; i--) opt("year", i + "학번", String(i));
terms.forEach((t) => opt("cterm", t));
opt("refChoice", "모든 자료", "");
for (let [k, v] of Object.entries(refs)) opt("refChoice", v[0], k);
const panels = [...document.querySelectorAll("[data-view]")];
function go(i) {
  panels.forEach((x, n) => {
    x.hidden = i !== n;
  });
  if (i === 1) {
    $("cterm").selectedIndex = plan.term;
    search();
  }
  if (i === 2) compareMajors();
  if (i === 3) graduate();
  if (i === 4) searchRefs();
  if (i === 5) openAdvisor();
  window.showScreen?.(i);
}
panels.forEach((x, i) => btn($("barNav"), x.dataset.view, () => go(i)));
$("choose").onclick = () => go(2);
const prof = () => plan.profile || blank;
function refresh() {
  window.paintReach?.();
  window.refreshShell?.();
  const alerts = plan.rows
    .filter((r) => ["계획", "신청"].includes(r.state) && r.kind === "전공")
    .flatMap((r) => {
      const c = book.course(r),
        need = book.missing(c, r.term, plan.rows);
      if (need.length)
        return [r.task + " · 이전 학기 선수 누락 " + need.join(", ")];
      const a = book.info(c);
      return (a.local || a.times.length || a.slots.length) &&
        !book.allowed(c, r.term)
        ? [r.task + " · 편성 학기 확인 필요"]
        : [];
    });
  $("ruleAlert").textContent = alerts.join(" / ");
  $("ruleAlert").className = alerts.length ? "strip" : "";
  let v = prof();
  $("pairTitle").textContent =
    [v.first, v.second].filter(Boolean).join(" + ") ||
    (plan.rows.length
      ? "내가 담은 수업과 활동 · " + plan.rows.length + "건"
      : "관심 가는 수업 하나부터 담아 보세요.");
  $("choose").textContent = v.first ? "트랙 변경 검토" : "두 트랙 설계";
  $("counts").textContent = plan.rows.length
    ? "여기에 담은 수업은 학교에서 따로 수강신청해야 해요."
    : "아는 과목이 없으면 오늘의 체험에서 관련 수업을 찾아보세요.";
  $("cterm").selectedIndex = plan.term;
  if (!panels[3].hidden) graduate();
}
function syncAcademic() {
  book.sync();
  for (let k of [...attrs, "gpa"]) $(k).value = prof()[k];
  refresh();
  compareMajors();
  if (!panels[1].hidden) search();
}
function update() {
  let profile = {
    ...prof(),
    year: $("year").value,
    admit: $("admit").value,
    route: $("route").value,
    gpa: $("gpa").validity.valid ? $("gpa").value : "",
  };
  if (profile.first && profile.route !== prof().route) {
    const verdict = TR.inspect(profile, plan.trackContext);
    if (verdict.errors.length) {
      $("route").value = prof().route;
      $("gradLabel").textContent = verdict.errors.join(" ");
      return;
    }
  }
  if (profile.year !== prof().year && plan.advisor)
    plan.advisor.base = +profile.year;
  plan.profile = profile;
  window.trackResetAfterUpdate?.();
  book.sync();
  save();
  refresh();
  compareMajors();
}
for (let k of attrs) $(k).onchange = update;
$("gpa").oninput = update;
function readDoc(id, num = 1) {
  const [title, url, sections] = refs[id];
  let x = sections[num - 1];
  $("docTitle").textContent = title + "  /  " + x[0];
  $("docText").textContent = x[1] || "이 구간에는 추출된 문자가 없습니다.";
  $("official").href = url;
  $("original").hidden = sections.length < 2;
  $("original").href = "sources/" + id + ".pdf#page=" + num;
  $("reader").showModal();
  $("reader").scrollTop = 0;
}
$("closeDoc").onclick = () => $("reader").close();
function refBtn(parent, i, n = 1, label) {
  let b = btn(parent, label || refs[i][0] + (n > 1 ? " " + n + "쪽" : ""), () =>
    readDoc(i, n),
  );
  b.className = "label";
  return b;
}
for (let i of [272, 264, 270, 276, 278, 257]) refBtn($("pairRefs"), i);
for (let n of new Set(
  catalog.filter((c) => [174, 259].includes(c[3])).map((c) => c[1]),
))
  opt("cmajor", n);
function pickMajor(n) {
  $("cq").value = "";
  $("cmajor").value = n;
  $("offered").selectedIndex = $("ctype").selectedIndex = 0;
  go(1);
}
function compareMajors(draft = prof()) {
  let { first, second } = draft;
  $("pairInfo").replaceChildren();
  $("pairMsg").textContent =
    first && second
      ? "미리 보는 동안에는 전공이 바뀌지 않아요."
      : first
        ? "한 분야만으로도 학기 계획을 미리 볼 수 있어요."
        : "제1트랙을 고르면 함께 배울 분야를 제안해요.";
  if (first && second) {
    let list = (n) =>
        catalog
          .filter(
            (c) => canon(c[1]) === canon(n) && c[2] !== "교수진 교과 예시",
          )
          .map((c) => c[0]),
      a = list(first),
      b = list(second);
    let common = [
      ...new Set(a.filter((t) => b.some((n) => canon(n) === canon(t)))),
    ];
    if (common.length || !a.length || !b.length) {
      el(
        $("pairMsg"),
        "div",
        common.length
          ? "이름이 같은 과목 · " + common.join(", ") + " (중복 인정 여부 확인)"
          : "수업 목록이 부족해 공통 과목을 확인할 수 없어요.",
        "strip",
      );
    }
  }
  for (let name of [first, second]) {
    let t = findTrack(name);
    if (!t) continue;
    let box = el($("pairInfo"), "div", "");
    el(box, "small", t[1]);
    el(box, "h3", name);
    let matches = catalog.filter((c) => canon(c[1]) === canon(name));
    let listed = [
      ...new Set(
        matches.filter((c) => c[2] !== "교수진 교과 예시").map((c) => c[0]),
      ),
    ];
    if (listed.length) {
      let det = el(box, "details", "");
      el(det, "summary", "주요 교과 목록 " + listed.length + "개");
      el(det, "p", listed.join(" · "));
    }
    if (matches.length)
      btn(box, "교과목 " + matches.length + "건 보기", () => pickMajor(name));
    if (t[2]) {
      el(box, "h3", "트랙·전공 역량 인증기준");
      el(box, "pre", t[3]);
      refBtn(box, 252, t[2], "소개·인증 원문 " + t[2] + "쪽");
      refBtn(box, 252, t[2] + 1, "관련 전공·교과 " + (t[2] + 1) + "쪽");
    } else {
      el(box, "p", t[3]);
      refBtn(box, matches[0]?.[3] || 264);
    }
  }
}
function fromRow(c) {
  return [9001, 9002].includes(c[3])
    ? 8
    : c[3] === 174
      ? 6
      : c[3] === 259
        ? 7
        : c[2] === "캡스톤 편성"
          ? 3
          : c[3] === 145
            ? 5
            : c[3] !== 252
              ? 4
              : c[2] === "교수진 교과 예시"
                ? 2
                : 1;
}
function courseLabel(c) {
  return [c[1], c[2], c[7], c[8]].filter(Boolean).join(" · ");
}
let results = [],
  offset = 0;
function semesters(c) {
  return book.semesters(c);
}
function rawSemesters(c) {
  let t = canon(c[8]);
  if (c[3] === 145) return [];
  if (t.includes("1/2") || t.includes("1,2")) return [1, 2];
  return [1, 2].filter((n) => t.includes(n + "학기") || t.endsWith("-" + n));
}
function search() {
  $("ctlNotice").hidden = true;
  let q = canon($("cq").value),
    m = $("cmajor").value,
    t = $("ctype").selectedIndex;
  results = catalog.filter(
    (c) =>
      (!$("offered").selectedIndex ||
        ($("offered").selectedIndex === 3
          ? !semesters(c).length
          : semesters(c).includes($("offered").selectedIndex))) &&
      (!t || fromRow(c) === t) &&
      (!m ||
        (m === "my"
          ? [prof().first, prof().second].map(canon).includes(canon(c[1]))
          : canon(m) === canon(c[1]))) &&
      canon(c[0] + c[1] + c[7] + c[8]).includes(q),
  );
  const preferred = [prof().first, prof().second].filter(Boolean);
  const interested = Object.entries(plan.explore?.done || {})
    .flatMap(([i, v]) =>
      v?.like === 0 ? [experienceData[i]?.choices?.[v.pick]?.[1]] : [],
    )
    .filter(Boolean);
  const priority = (c) =>
    preferred.includes(c[1]) ? 0 : interested.includes(c[1]) ? 1 : 2;
  results.sort(
    (a, b) =>
      (!m && !q ? priority(a) - priority(b) : 0) || fromRow(a) - fromRow(b),
  );
  const shortcuts = $("courseIdeas");
  shortcuts.replaceChildren();
  const examples = [...new Set([...preferred, ...interested])].slice(0, 4);
  if (!m && !q && !t) {
    el(
      shortcuts,
      "small",
      examples.length
        ? "내 전공과 관심 활동에서 이어서 찾기"
        : "과목명이 낯설면 주제를 골라 보세요.",
    );
    for (const label of examples.length
      ? examples
      : ["기초", "디자인", "데이터", "영어", "경영"]) {
      btn(shortcuts, label, () => {
        if (examples.length) $("cmajor").value = label;
        else $("cq").value = label;
        search();
      });
    }
  }
  offset = 0;
  $("matches").replaceChildren();
  $("found").textContent = results.length
    ? "검색 결과 " +
      results.length.toLocaleString("ko-KR") +
      "건 · 분반 및 전공별 중복 포함"
    : "조건에 맞는 수업이 없어요. 전체 보기로 조건을 지우거나 직접 기록하세요.";
  if (!results.length)
    btn($("found"), "직접 기록하기", () => {
      if (editing >= 0) {
        go(0);
        $("task").focus();
        return;
      }
      plan.term = $("cterm").selectedIndex;
      clearEdit();
      render();
      go(0);
      $("addItem").click();
      $("task").value = $("cq").value.slice(0, 90);
    });
  appendResults();
}
function appendResults() {
  for (let c of results.slice(offset, offset + 15)) {
    let item = el($("matches"), "div", "", "result"),
      info = el(item, "div", "");
    el(info, "b", c[0]);
    el(info, "small", courseLabel(c) + (c[6] ? " · " + c[6] + "학점" : ""));
    if (book.listing(c)) el(info, "small", book.listing(c));
    if (book.info(c).ref === 252) refBtn(info, 252, 147, "가이드북 선수 근거");
    if (c[5]) {
      let det = el(info, "details", "");
      el(det, "summary", "교과목 소개");
      el(det, "p", c[5]);
    }
    refBtn(item, c[3], c[4] || 1, c[4] ? "원문 " + c[4] + "쪽" : "원문");
    const add = btn(item, "계획에 추가", () => {
      $("ctlNotice").hidden = true;
      enroll(c);
      $("found").scrollIntoView({ block: "nearest" });
      updateAdded();
    });
    add._course = c;
  }
  updateAdded();
  offset += 15;
  $("more").hidden = offset >= results.length;
}
function updateAdded() {
  const term = $("cterm").selectedIndex;
  const names = new Set(
    plan.rows.filter((r) => r.term === term).map((r) => canon(r.task)),
  );
  for (const b of $("matches").querySelectorAll(".result>button:last-child")) {
    if (!b._course) continue;
    const exists = names.has(canon(b._course[0]));
    b.textContent = exists ? "✓ 이미 담았어요" : "계획에 추가";
    b.disabled = exists;
  }
}
$("cterm").onchange = () => {
  $("ctlNotice").hidden = true;
  search();
};
$("more").onclick = appendResults;
$("cq").oninput = search;
$("offered").onchange = $("cmajor").onchange = $("ctype").onchange = search;
$("clearQuery").onclick = () => {
  $("cq").value = "";
  $("offered").selectedIndex =
    $("ctype").selectedIndex =
    $("cmajor").selectedIndex =
      0;
  search();
};
function enroll(c) {
  let term = $("cterm").selectedIndex;
  const local = book.info(c).local;
  if (local)
    c = [
      local.name,
      local.major,
      "불러온 편람",
      9002,
      1,
      local.origin,
      local.amount,
      local.code,
      book.showTime(book.exact(term)),
    ];
  let code = c[7].split(" ")[0];
  const need = book.missing(c, term, plan.rows);
  if (need.length) {
    $("found").textContent =
      "이전 학기에 필수 선수과목을 먼저 추가하세요 · " + need.join(", ");
    return;
  }
  if (
    !book.allowed(c, term) ||
    (c[2] === "캡스톤 편성" && !rawSemesters(c).includes((term % 2) + 1))
  ) {
    const guidanceOnly =
      !book.info(c).times.length && $("bookPolicy").value === "all";
    if (!guidanceOnly) {
      $("found").textContent =
        "선택한 학기와 편성 자료가 맞지 않습니다. " + book.listing(c);
      return;
    }
    if (
      !confirm("권장 학기와 다릅니다. 개설 확인이 필요한 계획으로 추가할까요?")
    )
      return;
  }
  if (editing >= 0 && !confirm("활동 수정을 취소하고 이 과목을 추가할까요?"))
    return;
  if (
    plan.rows.some(
      (r) =>
        r.term === term &&
        (canon(r.task) === canon(c[0]) || (code && r.code === code)),
    )
  ) {
    $("found").textContent = terms[term] + "에 이미 등록된 과목입니다.";
    return;
  }
  let track = findTrack(c[1])?.[0] || "";
  let r = {
    term,
    kind:
      c[3] === 145 || c[2] === "선필교"
        ? "교양"
        : c[3] === 174 || c[3] === 259
          ? "자유선택"
          : "전공",
    task: c[0],
    state: "계획",
    memo:
      (semesters(c).length && !semesters(c).includes((term % 2) + 1)
        ? "학기 불일치 · 확인 필요\n"
        : "") +
      courseLabel(c) +
      "\n" +
      refs[c[3]][0] +
      (c[4] ? " " + c[4] + "쪽" : "") +
      (c[6] ? "" : " · 학점은 성적표로 확인"),
    amount: c[6],
    major: track,
    area:
      c[2] === "전공기초"
        ? "기초"
        : c[2] === "전공필수"
          ? "필수"
          : c[2] === "전공선택"
            ? "선택"
            : "미지정",
    code,
    ref: c[3],
    page: c[4] || 1,
  };
  r.memo = (book.label(c, term) + "\n" + r.memo).slice(0, 600);
  plan.rows.push(r);
  plan.term = term;
  $("filter").selectedIndex = 0;
  clearEdit();
  save();
  render();
  $("found").textContent = terms[term] + "에 " + c[0] + " 추가 완료";
  $("ctlNotice").hidden = false;
  notice($("found").textContent);
}
function searchRefs() {
  const q = canon($("rq").value),
    id = $("refChoice").value;
  let box = $("refsList");
  box.replaceChildren();
  for (let [i, [title, u, ss]] of Object.entries(refs)) {
    if (id && id !== i) continue;
    let found = ss
      .map(([n, t], k) => [n, t, k])
      .filter(([n, t]) => canon(title + n + t).includes(q));
    if (!found.length) continue;
    let d = el(box, "details", "");
    el(d, "summary", title + " (" + found.length + ")");
    d.open = !!id || (!!q && found.length < 5);
    for (let [n, t, k] of found) {
      let pos = q ? t.indexOf($("rq").value) : -1;
      refBtn(d, i, k + 1, n);
      el(
        d,
        "small",
        t.slice(Math.max(0, pos - 20), Math.max(0, pos - 20) + 96).trim() + "…",
      );
    }
  }
  if (!box.children.length) el(box, "p", "일치하는 자료가 없습니다.");
}
$("rq").oninput = searchRefs;
$("refChoice").onchange = searchRefs;
for (let i of [188, 52, 270, 145, 59, 199, 187, 189, 192, 276, 278])
  refBtn($("policy"), i);
refBtn($("policy"), 252, 9, "2026 가이드 9쪽");
function graduate() {
  const v = prof(),
    yr = +v.year,
    a = $("admit").selectedIndex,
    k = $("route").selectedIndex,
    box = $("progressList");
  box.replaceChildren();
  const accepted = plan.rows.filter((r) => r.state === "인정"),
    sub = accepted.filter((r) => ["전공", "교양", "자유선택"].includes(r.kind)),
    sum = (arr) => arr.reduce((s, r) => s + r.amount, 0);
  function text(t) {
    el(box, "p", t);
  }
  function meter(label, value, total, unit = "학점") {
    let x = el(box, "div", "", "meter");
    el(x, "b", label);
    el(
      x,
      "span",
      !accepted.length && total
        ? "기록 전"
        : value + (total ? " / " + total : "") + unit,
    );
    if (total) {
      let p = el(x, "progress", "");
      p.max = total;
      p.value = value;
      p.setAttribute("aria-label", label);
      p.title = !accepted.length
        ? "이수 기록을 입력하면 계산돼요"
        : Math.max(0, total - value) + unit + " 남음";
      el(
        x,
        "small",
        !accepted.length
          ? "목표 " + total + unit
          : value >= total
            ? "입력 기준 충족"
            : p.title,
      );
    } else el(x, "small", "개별 확인");
  }
  let total = yr >= 2016 ? 130 : 140,
    points = yr >= 2016 ? 800 : null,
    lib =
      yr === 2024 || yr === 2026
        ? 31
        : yr >= 2019 && yr <= 2023
          ? 28
          : yr >= 2017 && yr <= 2018
            ? 22
            : null;
  let split = TR.targets(v);
  if (a === 1) points = yr >= 2016 ? 400 : null;
  if (a === 2) {
    points = yr >= 2016 ? 400 : null;
    total =
      k === 0 && yr >= 2016 ? 78 : k === 4 ? (yr >= 2016 ? 65 : 70) : null;
    lib = null;
    if (k !== 0 && k !== 4) split = [];
  }
  if (a >= 3) {
    lib = null;
    total =
      yr >= 2019
        ? [97, k === 0 ? 78 : k === 4 ? 65 : null, 33][a - 3] || null
        : null;
    points = yr >= 2019 ? [600, 400, 200][a - 3] : null;
    split = [];
  }
  if (yr <= 2016 || k === 5 || (k === 4 && a !== 2)) split = [];
  if (yr > 2026 || a === 6) {
    total = points = lib = null;
    split = [];
  }
  el(box, "div", v.year + "학번 · " + v.admit + " · " + v.route, "strip");
  if (yr > 2026 || a === 6)
    text("적용 기준 확인이 필요해 목표 수치를 표시하지 않습니다.");
  if (yr === 2025)
    text(
      "2025학번 교양 세부 기준은 수집한 학번별 표에 없어 원문 확인이 필요합니다.",
    );
  if (k === 4 && a !== 2 && a !== 4)
    text("이 입학 유형의 단일 트랙 기준은 원문에서 확인하세요.");
  if (a === 1)
    text("학교에서 인정받은 전적대 학점을 포함해 과목별로 한 번씩 입력하세요.");
  if (a >= 2 && a <= 5)
    text(
      "편입생 이수체계 원문에서 입학 연도·트랙 수에 따른 예외와 인정 조건을 확인하세요.",
    );
  if (yr < 2016 && a < 3)
    text(
      "15학번까지 일반 졸업 기준에서 비교과 의무 점수가 없습니다. 구 교육과정 적용 여부를 확인하세요.",
    );
  if (yr >= 2024 && yr <= 2026 && yr !== 2025 && a < 2)
    text(
      "교양필수 13학점 · 선택필수교양 15학점(4개 이상 영역) · 자율선택 3학점 이상을 별도로 대조하세요.",
    );
  if (a === 0 && yr >= 2016 && yr <= 2026) {
    let high = terms.filter(
      (t, i) =>
        sum(accepted.filter((r) => r.kind === "비교과" && r.term === i)) > 200,
    );
    if (high.length)
      text(
        high.join(", ") +
          "의 인정 입력값이 학기 한도 200점을 넘습니다. 이월·예외를 확인하세요. 합계는 입력값 그대로입니다.",
      );
  }
  if (sub.some((x) => !x.amount))
    text("학점이 0인 인정 과목이 있습니다. 성적표와 대조하세요.");
  if (new Set(sub.map((x) => canon(x.task))).size < sub.length)
    text(
      "같은 이름의 인정 과목이 있습니다. 현재 합계에는 모두 포함되므로 재수강·중복 인정 여부를 확인하세요.",
    );
  const estimate = TR.impact(v);
  if (v.first) {
    const eligibility = TR.inspect(v, plan.trackContext || {});
    for (const msg of eligibility.errors) text(msg);
    if (estimate.other)
      text(
        "현재 조합 밖의 전공 " +
          estimate.other +
          "학점은 전공 합계에서 제외했어요. 일반선택 전환 여부를 확인하세요.",
      );
    if (estimate.unassigned)
      text(
        "귀속 미지정 " +
          estimate.unassigned +
          "학점은 전공을 지정하면 반영돼요.",
      );
    const prior = Array.isArray(plan.formerTracks) ? plan.formerTracks : [];
    const switched = sum(
      sub.filter(
        (r) =>
          r.kind === "전공" &&
          prior.includes(r.major) &&
          ![v.first, v.second].includes(r.major),
      ),
    );
    if (switched)
      meter(
        "일반선택 예상",
        sum(sub.filter((r) => r.kind === "자유선택")) + switched,
        null,
      );
  }
  meter("총 취득", sum(sub), total);
  meter("교양", sum(sub.filter((r) => r.kind === "교양")), lib);
  meter(
    "비교과",
    sum(accepted.filter((r) => r.kind === "비교과")),
    points,
    "점",
  );
  if (a < 3 && yr <= 2026 && yr >= 2017 && [0, 1, 2, 3].includes(k) && a !== 2)
    meter(
      "전공 합계",
      v.first ? estimate.major : sum(sub.filter((r) => r.kind === "전공")),
      78,
    );
  if (yr <= 2026 && a !== 6)
    text(
      !v.gpa
        ? "평점 미입력 · 전체 평점 2.0 이상 필요"
        : +v.gpa >= 2
          ? "평점 2.0 이상 입력됨"
          : "평점이 2.0 미만입니다.",
    );
  if (!$("gpa").validity.valid)
    text("평점은 0부터 4.5까지 소수 둘째 자리로 입력하세요.");
  for (let i = 0; i < 2; i++) {
    let name = i ? v.second : v.first,
      tr = findTrack(name);
    if (!tr) {
      if (split[i])
        text("제" + (i + 1) + "전공을 선택하면 귀속 학점을 점검합니다.");
      continue;
    }
    let items = sub.filter((r) => r.kind === "전공" && r.major === name),
      target = tr[2] ? split[i] : null;
    meter(name, sum(items), target);
    if (target) {
      let need = TR.P.area[k === 3 ? "creative" : target];
      if (a === 2) need = [3, 15];
      text(
        need
          .map((v, j) => {
            let area = ["기초", "필수", "선택"][j];
            return (
              area + " " + sum(items.filter((r) => r.area === area)) + "/" + v
            );
          })
          .join("　·　") + " 학점",
      );
    }
    let det = el(box, "details", "");
    el(det, "summary", name + " 인증기준 확인");
    el(det, "pre", tr[3]);
    if (tr[2]) refBtn(det, 252, tr[2], "가이드북 원문");
  }
  if (
    sub.some(
      (r) =>
        r.kind === "전공" &&
        (!r.major ||
          ![v.first, v.second].includes(r.major) ||
          !r.area ||
          r.area === "미지정"),
    )
  )
    text(
      "전공 귀속이나 이수 구분을 확인할 과목이 있습니다. 활동 수정에서 성적표 기준으로 분류하세요.",
    );
  text(
    "등록 상태, 전공별 시험·논문·작품, 교양 영역, 포인트 이월, 외국인 어학 기준 및 과정 선택 자격은 별도로 확인하세요. 각 전공의 인증기준은 공식 졸업 사정과 다를 수 있습니다.",
  );
}
