const { courses: catalog, tracks, refs } = DB;
const canon = (s) =>
  String(s)
    .normalize("NFC")
    .toLowerCase()
    .replace(/[\s·ㆍ․]/g, "");
// Search ignores spaces, but a short word must not be assembled from two words
// ("다문화 가족" is not "화가") or read out of an unrelated one ("의사결정").
function matchAt(text, k, strict = true) {
  if (!k) return -1;
  const src = String(text);
  let out = "",
    gap = false;
  const from = [],
    gaps = [];
  for (let i = 0; i < src.length; i++) {
    if (/[\s·ㆍ․]/.test(src[i])) {
      gap = true;
      continue;
    }
    out += src[i].toLowerCase();
    from.push(i);
    gaps.push(gap);
    gap = false;
  }
  for (let i = out.indexOf(k); i >= 0; i = out.indexOf(k, i + 1)) {
    if (strict) {
      const crosses = gaps.slice(i + 1, i + k.length).some(Boolean),
        starts = !i || gaps[i] || !/[가-힣a-z0-9]/.test(out[i - 1]);
      if (k.length < 3 && crosses && !starts) continue;
      if (
        k === "의사" &&
        (out[i - 1] === "문" ||
          /^의사(결정|소통|표현|전달)/.test(out.slice(i)))
      )
        continue;
      if (k === "통계" && out[i - 1] === "교") continue;
    }
    return from[i];
  }
  return -1;
}
const wordHit = (text, k) => matchAt(text, k) >= 0;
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
        ? "인정받을 전공 미정"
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
let browsingTerm = null;
function chooseCourseTerm(i) {
  browsingTerm = i;
  $("cterm").selectedIndex = i;
}
function go(i) {
  if (i !== 5 && !panels[5].hidden) window.leaveAdvisor?.();
  panels.forEach((x, n) => {
    x.hidden = i !== n;
  });
  if (i === 1) {
    $("cterm").selectedIndex =
      browsingTerm ??
      (plan.trackContext?.standing || plan.explore ? currentTerm() : plan.term);
    search();
  }
  if (i === 2) compareMajors();
  if (i === 3) graduate();
  if (i === 4) searchRefs();
  if (i === 5) openAdvisor();
  window.showScreen?.(i);
}
panels.forEach((x) => el($("barNav"), "a", x.dataset.view));
function openMode(mode) {
  go(2);
  $("trackMode").value = mode;
  $("trackMode").onchange();
  $("trackExtra").open = true;
  $("trackMode").focus();
}
$("choose").onclick = () => openMode("choose");
$("changeTrack").onclick = () => openMode("change");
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
  const byYear = new Map();
  for (const r of plan.rows) {
    if (!r.planBase || +r.planBase === +prof().year) continue;
    const group = byYear.get(r.planBase) || [];
    group.push(r);
    byYear.set(r.planBase, group);
  }
  const alert = $("ruleAlert");
  alert.textContent = alerts.join(" / ");
  alert.className = alerts.length || byYear.size ? "strip" : "";
  for (const [year, group] of byYear) {
    const detail = el(alert, "details", "");
    el(
      detail,
      "summary",
      year +
        "년 모의 계획 " +
        group.length +
        "건 · 졸업 점검 " +
        prof().year +
        "학번",
    );
    for (const r of group) el(detail, "p", terms[r.term] + " · " + r.task);
    btn(detail, "졸업 점검에서 학번 확인", () => {
      go(3);
      $("year").focus();
    });
  }
  let v = prof();
  $("pairTitle").textContent =
    [v.first, v.second].filter(Boolean).join(" + ") ||
    (plan.rows.length
      ? "담은 수업과 활동 " + plan.rows.length + "건"
      : "나의 계획");
  $("choose").textContent = v.first ? "트랙 바꿔 보기" : "두 트랙 설계";
  // Tracks are applied for after the first year.
  $("changeTrack").hidden = !v.first || currentTerm() < 1;
  $("plannerBody").classList.toggle("emptyPlan", !plan.rows.length);
  $("counts").textContent = plan.rows.length
    ? "실제 수강신청은 학교에서 따로 하세요."
    : "";

  if (!panels[3].hidden) graduate();
}
function syncAcademic(keepTrackDraft = false) {
  book.sync();
  for (let k of [...attrs, "gpa"])
    if (!keepTrackDraft || !["first", "second"].includes(k))
      $(k).value = prof()[k];
  explainGpa();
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
    gpa: $("gpa").validity.valid ? $("gpa").value : prof().gpa,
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
  const changed = attrs.some((k) => profile[k] !== prof()[k]);
  const previous = prof();
  plan.profile = profile;
  if (changed) window.trackResetAfterUpdate?.(previous);
  book.sync();
  save();
  render();
  compareMajors();
}
for (let k of attrs) $(k).onchange = update;
const gpaStatus = el($("gpa").parentElement, "small", "");
gpaStatus.id = "gpaStatus";
gpaStatus.setAttribute("role", "status");
$("gpa").setAttribute("aria-describedby", "gpaStatus");
function explainGpa() {
  const invalid = !$("gpa").validity.valid;
  $("gpa").setAttribute("aria-invalid", String(invalid));
  gpaStatus.textContent = invalid
    ? "저장 전 · 0~4.5 사이 소수 두 자리까지 입력하세요. " +
      (prof().gpa ? "저장된 평점 " + prof().gpa + " 유지" : "저장된 평점 없음")
    : "";
}
$("gpa").oninput = explainGpa;
$("gpa").onchange = () => {
  explainGpa();
  if ($("gpa").validity.valid) update();
  else graduate();
};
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
function courseMemo(c, term) {
  return (
    book.label(c, term) +
    "\n" +
    ((semesters(c).length && !semesters(c).includes((term % 2) + 1)
      ? "학기 불일치 · 확인 필요\n"
      : "") +
      courseLabel(c) +
      "\n" +
      refs[c[3]][0] +
      (c[4] ? " " + c[4] + "쪽" : "") +
      (c[6] ? "" : " · 학점은 성적표로 확인"))
  ).slice(0, 600);
}
window.generatedMemo = (row) => {
  if (typeof row.courseMemo === "string") return row.courseMemo;
  const c = catalog.find(
    (c) => JSON.stringify(c.slice(0, 5)) === row.sourceKey,
  );
  return c ? courseMemo(c, row.term) : "";
};
function courseLabel(c) {
  return [c[1], c[2], c[7], c[8]].filter(Boolean).join(" · ");
}
let foundLabel = "",
  results = [],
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
// 2026 guidebook p.9 lists the same four required subjects as the 24학번 table.
// p.171 says most are enrolled automatically for freshmen.
function departmentExamples(name) {
  return [
    ...new Set(
      catalog
        .filter((c) => c[1] === name && !/종합설계|캡스톤|졸업작품/.test(c[0]))
        .map((c) => c[0]),
    ),
  ].slice(0, 3);
}
function departmentLinks(parent, name, term) {
  const bar = el(parent, "div", "", "actions");
  if (departmentExamples(name).length)
    btn(bar, "학과 수업 보기", () => {
      window.exitGuide();
      chooseCourseTerm(term);
      resetCourses(true);
      $("cmajor").value = name;
      go(1);
    });
  refBtn(bar, 253, 1, "학과 문의처");
}
function requiredCourses(...majors) {
  const v = prof();
  // 2027 has no published table yet, so it borrows 2026 and says so.
  if (!["2026", "2027"].includes(v.year) || v.admit !== "신입학") return [];
  const names = [plan.trackContext?.entryUnit, v.first, v.second, ...majors];
  if (names.some((n) => n && (TR.global(n) || TR.plus(n)))) return [];
  return catalog.filter((c) => c[2] === "교양필수" && c[8] === "24학번");
}
const autoEnrolled = (c) => !c[0].includes("이마기난스");
const requiredMemo = (c) =>
  "2026 가이드북 교양필수 · " +
  (prof().year !== "2026"
    ? "참고용 · " + prof().year + "학번 기준은 학교에서 확인"
    : autoEnrolled(c)
    ? "자동 신청 대상 · 학기와 학점은 신청 내역에서 확인"
    : "듣는 학기와 학점은 학교에서 확인");
const unitOf = (n) => (findTrack(n)?.[2] ? TR.unit(n) : "");
let showAllCourses = false,
  courseGroups = new Map(),
  courseOwners = new Map();
function otherCohort(c) {
  if (fromRow(c) !== 5 || requiredCourses().includes(c)) return false;
  const range = c[8].match(/(\d{2})(?:~(\d{2}))?학번/);
  const year = +prof().year.slice(-2);
  return !!range && (year < +range[1] || year > +(range[2] || range[1]));
}
const same = (r, c) =>
  units(r.kind) === "학점" &&
  ([r.task, originalCourse(r)].some((n) => n && canon(n) === canon(c[0])) ||
    !!(r.code && c[7] && canon(r.code) === canon(c[7])));
function search() {
  window.syncRoute?.();
  let q = canon($("cq").value),
    m = $("cmajor").value,
    t = $("ctype").selectedIndex;
  const subject = Object.entries(TR.P.foundation).find(
    ([code]) => canon(code) === q,
  );
  const required = /^(1학년)?(교양필수|교필)$/.test(q),
    words = {
      코딩: [q, "프로그래밍"],
      글쓰기: [q, "사고와표현"],
      컴프: [q, "컴퓨터프로그래밍"],
    }[q] || [q];
  const term = $("cterm").selectedIndex,
    targetOnly = $("targetOnly").selectedIndex,
    starter =
      !q &&
      !m &&
      !t &&
      !targetOnly &&
      !$("offered").selectedIndex &&
      !showAllCourses;
  const exactOnly = $("offered").selectedIndex === 4;
  const correctYear = c => book.info(c).slots.some(slot =>
    targetOnly === 2 ? Math.floor(slot/2) === Math.floor(term/2) : slot === term);
  if ($("yearOnly")) {
    $("yearOnly").hidden = false;
    $("yearOnly").setAttribute("aria-pressed",String(targetOnly === 2));
  }
  $("confirmedOnly")?.setAttribute("aria-pressed", String(exactOnly));
  const matchesFilters = (c) =>
      (exactOnly ? fromRow(c) !== 2 && book.info(c).times.includes(book.exact(term)) :
       !$("offered").selectedIndex ||
        ($("offered").selectedIndex === 3
          ? !semesters(c).length
          : semesters(c).includes($("offered").selectedIndex))) &&
      (!t || fromRow(c) === t) &&
      (!m ||
        (m === "my"
          ? [prof().first, prof().second].map(canon).includes(canon(c[1]))
          : canon(m) === canon(c[1])));
  results = catalog.filter((c) => matchesFilters(c) &&
      ((required
        ? c[2] === "교양필수"
        : words.some((w) => canon(c[0] + c[1] + c[7] + c[8]).includes(w))) ||
        (subject && canon(c[0]) === canon(subject[1]))),
  );
  const unknown = targetOnly
    ? results.filter((c) => !book.info(c).slots.length)
    : [];
  const unknownCount = unknown.length;
  const difficulty = (c) =>
    /캡스톤|종합설계|졸업작품|포트폴리오/.test(c[0])
      ? 2
      : /기초|입문|개론|원론|이해/.test(c[0])
        ? 0
        : 1;
  const noviceRank = (c) =>
    difficulty(c) * 2 + (words.some((w) => canon(c[0]).includes(w)) ? 0 : 1);
  const firstCoding = (c) =>
    Number(q === "코딩" && term < 2 && fromRow(c) === 8);
  const mustTake = q && term < 2 ? requiredCourses() : [];
  const firstRequired = (c) =>
    Number(mustTake.includes(c) && canon(c[0]).includes(q));
  if (targetOnly)
    results = results.filter(correctYear);
  const preferred = [prof().first, prof().second].filter(Boolean);
  const interested = Object.entries(plan.explore?.done || {})
    .flatMap(([i, v]) =>
      v?.like === 0 ? [experienceData[i]?.choices?.[v.pick]?.[1]] : [],
    )
    .filter(Boolean);
  const priority = (c) =>
    preferred.includes(c[1]) ? 0 : interested.includes(c[1]) ? 1 : 2;
  function rank(c) {
    const a = book.info(c);
    if (otherCohort(c)) return 10;
    if (fromRow(c) === 2) return 9;
    if (a.slots.includes(term))
      return a.times.includes(book.exact(term)) ? 0 : 1;
    if (a.slots.length) return 6;
    return a.times.includes(book.exact(term)) ? 2 : fromRow(c) === 8 ? 3 : 4;
  }
  results.sort(
    (a, b) =>
      Number(otherCohort(a)) - Number(otherCohort(b)) ||
      Number(a[2] === "교수진 교과 예시") -
        Number(b[2] === "교수진 교과 예시") ||
      (subject
        ? Number(canon(b[7]).includes(q)) - Number(canon(a[7]).includes(q))
        : 0) ||
      (q && term < 2 ? firstRequired(b) - firstRequired(a) : 0) ||
      Number(words.includes(canon(b[0]))) - Number(words.includes(canon(a[0]))) ||
      firstCoding(b) - firstCoding(a) ||
      (q && term < 2 ? noviceRank(a) - noviceRank(b) : 0) ||
      rank(a) - rank(b) ||
      priority(a) - priority(b) ||
      fromRow(a) - fromRow(b),
  );
  if (starter) {
    const sample = [],
      seen = new Set(),
      home = new Set(
        [
          plan.trackContext?.entryUnit,
          // A previewed track counts until the student saves one.
          ...(preferred.length
            ? preferred
            : [plan.recentSearch?.first, plan.recentSearch?.second]
          ).map((n) => n && unitOf(n)),
        ].filter(Boolean),
      ),
      mine = (c) => !home.size || home.has(unitOf(c[1]));
    for (const c of results) {
      if (
        !mine(c) ||
        (term === 1 && (!home.size || plan.rows.some((r) => same(r, c)))) ||
        !book.info(c).slots.includes(term) ||
        seen.has(canon(c[0])) ||
        !book.allowed(c, term)
      )
        continue;
      sample.push(c);
      seen.add(canon(c[0]));
      if (sample.length === 4) break;
    }
    const remaining = (c) => !plan.rows.some((r) => same(r, c));
    const required =
      term < 2 ? requiredCourses().filter((c) => !term || remaining(c)) : [];
    if (
      term === 1 &&
      !TR.plus(plan.trackContext?.entryUnit || "") &&
      String(book.base()) === prof().year
    ) {
      const choices = results.filter(
        (c) =>
          c[3] === 174 &&
          c[2] === "선필교" &&
          book.allowed(c, term) &&
          remaining(c),
      );
      for (const c of choices.slice(0, 3))
        if (!sample.includes(c)) sample.push(c);
    }
    const general = results
      .filter((c) => {
        if (term === 1 || required.length) return required.includes(c);
        const match = c[8].match(/(\d{2})(?:~(\d{2}))?학번/);
        const yr = +prof().year.slice(-2);
        return (
          fromRow(c) === 5 &&
          match &&
          +match[1] <= yr &&
          yr <= +(match[2] || match[1])
        );
      })
      .slice(0, required.length || 2);
    // Before a department is known, only the shared first-year subjects are certain.
    results = home.size ? sample.concat(general) : general.concat(sample);
    if (!results.length && term !== 1)
      results = catalog
        .filter((c) => [1, 8].includes(fromRow(c)) && mine(c))
        .sort(
          (a, b) => priority(a) - priority(b) || noviceRank(a) - noviceRank(b),
        )
        .slice(0, 4);
  }
  const shortcuts = $("courseIdeas");
  shortcuts.replaceChildren();
  if (targetOnly === 2 && !exactOnly) el(shortcuts,"small","교육과정 권장 학년 기준 · 실제 개설은 시간표에서 확인하세요.");
  if (exactOnly) el(shortcuts, "small", "편성표 일치만 표시 · 자료가 없는 수업은 학교 시간표에서 확인하세요.");
  if (q && !results.length && window.findPrograms) {
    const query = $("cq").value,
      n = window.findPrograms(query);
    if (n)
      btn(shortcuts, "전공 탐색 · 관련 분야 " + n + "개 보기", () =>
        window.findPrograms(query, true),
      );
  }
  if (subject)
    el(
      shortcuts,
      "strong",
      "트랙 조건 · " +
        subject.join(" / ") +
        " · 같은 이름의 다른 자료도 함께 표시해요.",
    );
  if (results.length && results.every(otherCohort))
    el(
      shortcuts,
      "strong",
      prof().year +
        "학번에 맞는 자료를 찾지 못했어요. 아래는 다른 학번의 참고 자료예요.",
    );

  if (unknownCount) {
    el(
      shortcuts,
      "small",
      "권장 학기 미표기 " +
        unknownCount +
        "건이 숨겨졌어요. 미개설이라는 뜻은 아니에요.",
    );
    const peek = el(shortcuts, "details", "");
    el(peek, "summary", "권장 학기 미확인 수업 미리 보기");
    const list = el(peek, "div", "", "refLinks");
    for (const c of unknown
      .sort((x, y) => noviceRank(x) - noviceRank(y))
      .slice(0, 5)) {
      refBtn(
        list,
        c[3],
        c[4] || 1,
        (difficulty(c) === 0 ? "입문 후보 · " : "") +
          c[0] +
          " · " +
          c[1] +
          " 원문",
      );
    }
    btn(shortcuts, "권장 시기만 해제", () => {
      $("targetOnly").selectedIndex = 0;
      search();
    });
  }
  if (term !== currentTerm())
    btn(shortcuts, "현재 학기로 돌아가기", () => {
      chooseCourseTerm(currentTerm());
      search();
    });
  if (starter) {
    if (
      term === 1 &&
      !results.some((c) => unitOf(c[1])) &&
      plan.trackContext?.entryUnit
    ) {
      const unit = plan.trackContext.entryUnit;
      el(
        shortcuts,
        "small",
        unit + " · 2학기 권장 전공 자료 없음",
      );
      if (TR.plus(unit)) departmentLinks(shortcuts, unit, term);
    }
    if (
      !requiredCourses().length &&
      !TR.plus(plan.trackContext?.entryUnit || "") &&
      term < 2
    )
      el(
        shortcuts,
        "small",
        prof().year + "학번 교양 기준 미확인 · 타 학번 자료는 참고용",
      );
  } else
    btn(shortcuts, "내 학기 예시", () => {
      $("clearQuery").click();
      showAllCourses = false;
      search();
    });
  const examples = [...new Set([...preferred, ...interested])].slice(0, 4);
  if (!m && !q && !t) {
    if (examples.length) el(shortcuts, "small", "이어서 찾기");
    btn(shortcuts, "1학년 교양필수", () => {
      $("cq").value = "교양필수";
      search();
    });
    for (const label of examples.length ? examples : ["기초"]) {
      btn(shortcuts, label, () => {
        if (examples.length) $("cmajor").value = label;
        else $("cq").value = label;
        search();
      });
    }
  }
  const groups = new Map();
  for (const c of results) {
    const k = courseKey(c);
    if (!groups.has(k)) groups.set(k, []);
    groups.get(k).push(c);
  }
  courseGroups = groups;
  results = Array.from(groups.values(), (g) => g[0]);
  // Detect distinct sources across all result pages, without merging sections.
  courseOwners = new Map();
  for (const c of results) {
    const key = canon(c[0]);
    if (!courseOwners.has(key)) courseOwners.set(key, new Set());
    courseOwners.get(key).add(c[1]);
  }
  offset = 0;
  $("matches").replaceChildren();
  paintFilters();
  foundLabel = results.length
    ? (starter ? (term === 1 && results.every(c => !unitOf(c[1])) && results.every(c => /교양|선필교/.test(c[2])) ? "교양 추천 예시 " : "추천 예시 ") : "검색 결과 ") +
      results.length.toLocaleString("ko-KR") +
      "건"
    : "조건에 맞는 수업이 없어요.";
  $("found").textContent = foundLabel;
  if (!results.length) {
    if (q) {
      el(
        shortcuts,
        "small",
        m || t || targetOnly || $("offered").selectedIndex
          ? "필터를 줄여 보세요."
          : "수집 자료에 없는 수업도 있어요.",
      );
      const alternatives = new Map([
        ["엑셀", ["스프레드시트","데이터분석","데이터 분석"]],
        ["excel", ["스프레드시트","데이터분석"]],
        ["파이썬", ["python","프로그래밍"]],
        ["영상편집", ["영상제작","영상"]],
        ["포토샵", ["그래픽","디자인"]]
      ]);
      for (const word of alternatives.get(q) || []) {
        const hits = new Set(catalog.filter(c => matchesFilters(c) &&
          (!targetOnly || correctYear(c)) &&
          canon(c[0]+c[1]+c[7]+c[8]).includes(canon(word))).map(courseKey));
        if (!hits.size) continue;
        btn(shortcuts, word + " 검색 · " + hits.size + "건", () => {
          $("cq").value = word;
          search();
          $("cq").focus();
        });
        break;
      }
      btn(shortcuts, "검색어만 지우기", () => {
        $("cq").value = "";
        search();
        $("cq").focus();
      });
      const link = el(shortcuts, "a", "학교 시간표 조회");
      link.href = $("bookPanel").querySelector("a").href;
      link.target = "_blank";
      link.rel = "noopener";
    }
    btn($("found"), "전체 보기", () => {
      $("clearQuery").click();
      $("cq").focus();
    });
    btn($("found"), "직접 기록하기", () => {
      if (dirtyEntry || editing >= 0) {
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
      if (m === "교양" || t === 5) {
        $("kind").value = "교양";
        unitUI();
      }
      if ($("task").value)
        $("task").dispatchEvent(new Event("input", { bubbles: true }));
    });
  }
  appendResults();
}
function paintFilters() {
  const on = ["cmajor", "ctype", "offered", "targetOnly"]
    .map((id) => $(id))
    .filter((s) => s.selectedIndex > 0)
    .map((s) => s.selectedOptions[0].textContent);
  $("filterLabel").textContent = on.length
    ? "필터 · " + on.join(", ")
    : "필터";
}
function courseKey(c) {
  // One subject listed for several tracks of a department is one card. Projects, coded sections,
  // and yearly general-education tables stay separate.
  if (
    [1, 2, 8].includes(fromRow(c)) &&
    findTrack(c[1])?.[2] &&
    !/캡스톤|종합설계|졸업작품|포트폴리오/.test(c[0])
  )
    return (
      "name:" +
      [canon(c[0]), unitOf(c[1]), c[7].split(" ")[0]].join("|")
    );
  // Only collapse identical coded sections. Section suffixes and different sources remain accessible.
  return c[7]
    ? JSON.stringify([
        canon(c[0]),
        c[1],
        c[7],
        c[8],
        book.info(c).times,
        book.info(c).slots,
      ])
    : c;
}
function courseLevel(c, term) {
  const slots = book.info(c).slots;
  if (slots.length && Math.floor(Math.min(...slots) / 2) > Math.floor(term / 2))
    return "교육과정에서 " + terms[Math.min(...slots)] + "부터 권장해요.";
  if (!slots.length && term < 6 && /캡스톤|종합설계|졸업작품/.test(c[0]))
    return "계획안에서는 4학년에 추천해요. 수강 조건을 확인하세요.";
  return "";
}
function appendResults() {
  const term = $("cterm").selectedIndex;
  for (let c of results.slice(offset, offset + 15)) {
    const group = courseGroups.get(courseKey(c)) || [c],
      owners = [...new Set(group.map((x) => x[1]))],
      saved = [prof().first, prof().second].filter(Boolean);
    let item = el($("matches"), "div", "", "result"),
      info = el(item, "div", "");
    info.classList.add("courseIdentity");
    const tags = el(info, "div", "", "courseTags");
    const a = book.info(c);
    const searched = canon($("cq").value);
    if (Object.keys(TR.P.foundation).some((k) => canon(k) === searched))
      el(
        tags,
        "small",
        canon(c[7]).includes(searched)
          ? "과목 코드 일치"
          : "과목명 일치 · 코드 확인 필요",
      );
    if (/캡스톤|종합설계|졸업작품|포트폴리오/.test(c[0]))
      el(tags, "small", "프로젝트 · 대상 학년 확인");
    const required = requiredCourses().includes(c);
    if (fromRow(c) === 5)
      el(
        tags,
        "strong",
        required
          ? "2026 가이드북 교양필수" +
            (prof().year === "2026" ? "" : " · 참고")
          : c[8] +
              (otherCohort(c)
                ? " 자료 · 다른 학번 참고용"
                : " 자료 · 내 학번 적용 여부 확인"),
      );
    if (!required)
      el(
        tags,
        "strong",
        fromRow(c) === 2
          ? "교수진 예시 · 개설 근거 아님"
          : a.times.includes(book.exact(term))
            ? "편성 확인"
            : c[2],
      );
    if (c[7] && /분반/.test(c[7])) el(tags, "strong", c[7]);
    if (
      required &&
      results.some((other) => other !== c && canon(other[0]) === canon(c[0]))
    )
      el(tags, "small", c[8] + " 표 기준 학점");
    tags.before(el(info, "b", c[0]));
    let owner = null;
    const origin =
      (fromRow(c) === 8 && unitOf(c[1]) ? unitOf(c[1]) + " 공통" : c[1]) +
      (owners.length > 1 && fromRow(c) !== 8 ? " 외 " + (owners.length - 1) + "개 전공" : "");
    const distinguish = courseOwners.get(canon(c[0]))?.size > 1;
    if (distinguish) tags.prepend(el(info, "span", origin, "courseOrigin"));
    const facts = [
      !distinguish && origin,
      c[2] === "필수교과목 표기" && "자료 기준 · 내 필수 여부 확인",
      c[2] === "필수교과목 표기" && !a.times.includes(book.exact(term)) && "편성 미확인 · 계획에만 담겨요",
      c[6] && c[6] + "학점",
      required && prof().year !== "2026" && "이전 학번 표",
    ].filter(Boolean);
    if (facts.length) el(info, "small", facts.join(" · "));
    const level = courseLevel(c, term);
    if (level) el(info, "small", level, "levelHint");
    if (term === 1 && (fromRow(c) === 2 || !a.times.includes(book.exact(term)))) {
      const timetable = el(info, "a", "개설 확인 · 학교 시간표");
      timetable.href = $("bookPanel").querySelector("a").href;
      timetable.target = "_blank";
      timetable.rel = "noopener";
    }
    const about = el(info, "details", "", "courseAbout");
    el(about, "summary", "자세히");
    if (required && c[6])
      el(about, "small", "학점은 2024학번 표에서 가져왔어요. 신청 내역에서 확인하세요.");
    if (owners.length > 1 && !owners.some((n) => saved.includes(n))) {
      const label = el(about, "label", "인정받을 전공", "courseOwner");
      owner = el(label, "select", "");
      owner.add(new Option("나중에 정하기", ""));
      owners.forEach((n) => owner.add(new Option(n, n)));
    }
    el(
      about,
      "small",
      required
        ? requiredMemo(c)
        : book.label(c, term) +
            (c[6] || a.local?.amount ? "" : " · 학점 미확인"),
    );
    if (a.slots.length && !a.slots.includes(term)) {
      const slot = a.slots.find((i) => i >= term) ?? a.slots[0];
      const change = btn(
        info,
        terms[slot] + " 권장 · 담을 학기 바꾸기",
        () => {
          chooseCourseTerm(slot);
          search();
          $("cterm").focus();
        },
      );
      change.className = "label slotHint";
      about.before(change);
    }
    if (c[5]) el(about, "p", c[5]);
    if (!c[5] || fromRow(c) === 8) {
      const link = el(about, "a", "학교 시간표 조회");
      link.href = $("bookPanel").querySelector("a").href;
      link.target = "_blank";
      link.rel = "noopener";
    }
    el(about, "small", courseLabel(c) + (c[6] ? " · " + c[6] + "학점" : ""));
    const summary = book.listing(c);
    if (summary) {
      const line = el(about, "small", summary);
      // When to take it and what comes first stay in view.
      if (a.slots.includes(term) || a.needs.length) about.before(line);
    }
    if (book.info(c).ref === 252) refBtn(about, 252, 147, "가이드북 선수 근거");
    refBtn(about, c[3], c[4] || 1, c[4] ? "원문 " + c[4] + "쪽" : "원문");
    const moreSources = courseGroups.get(courseKey(c))?.slice(1);
    if (moreSources?.length) {
      const details = el(about, "details", "");
      el(
        details,
        "summary",
        "같은 과목의 다른 자료 " + moreSources.length + "건",
      );
      for (const other of moreSources)
        refBtn(details, other[3], other[4] || 1, courseLabel(other));
    }
    const add = btn(item, "계획에 추가", () => {
      const added = enroll(
        (owner?.value && group.find((x) => x[1] === owner.value)) || c,
        owner && !owner.value,
      );
      if (added === null) return;
      $("matches").querySelector(".courseFeedback")?.remove();
      updateAdded();
      if (added) info.querySelector(".sameSource")?.remove();
      const feedback = el(info, "div", "", "courseFeedback");
      feedback.tabIndex = -1;
      if (!added) {
        el(feedback, "b", $("found").textContent);
        feedback.classList.add("needsCheck");
      } else {
        el(feedback, "b", terms[added.term] + " 계획에 담았어요");
        el(
          feedback,
          "small",
          !required || !autoEnrolled(c)
            ? "학교 수강신청은 따로 해야 해요."
            : prof().year === "2026"
              ? "대부분 자동으로 신청돼요. 신청 내역에서 확인하세요."
              : "자동 신청 여부는 학교에서 확인하세요.",
        );
        if (dirtyEntry || editing >= 0) {
          el(feedback, "small", "작성 중인 활동은 그대로 남아 있어요.");
          btn(feedback, "작성 이어가기", () => {
            go(0);
            $("task").focus();
          });
        } else btn(feedback, "계획에서 보기", () => window.seeActivity(added));
        btn(feedback, "방금 담기 취소", () => {
          const index = plan.rows.indexOf(added);
          if (index < 0 || added.state !== "계획" || editing === index) {
            feedback.textContent =
              "기록이 바뀌었어요. 학기 계획에서 확인하세요.";
            return;
          }
          plan.rows.splice(index, 1);
          if (editing > index) editing--;
          save();
          render();
          updateAdded();
          $("found").textContent = added.task + " 담기를 취소했어요.";
          feedback.remove();
          add.focus();
        });
      }
      if (feedback.isConnected) {
        feedback.focus({ preventScroll: true });
        feedback.scrollIntoView({ block: "nearest" });
      }
    });
    add.classList.add("addCourseRow");
    add._course = c;
    add._group = group;
  }
  updateAdded();
  offset += 15;
  $("more").hidden = offset >= results.length;
}
// Tracks of one department share a subject, so either track's record counts.
function sameDepartment(row, c) {
  const code = c[7].split(" ")[0],
    unit = unitOf(c[1]);
  return (
    !!unit &&
    row.kind === "전공" &&
    !!row.major &&
    unitOf(row.major) === unit &&
    canon(row.task) === canon(c[0]) &&
    (!code || !row.code || row.code === code)
  );
}
function updateAdded() {
  const term = $("cterm").selectedIndex;
  const rows = plan.rows.filter((r) => r.term === term);
  for (const b of $("matches").querySelectorAll(".addCourseRow")) {
    const c = b._course,
      code = c[7].split(" ")[0];
    const row = rows.find(
      (r) =>
        units(r.kind) === "학점" &&
        (r.sourceKey === JSON.stringify(c.slice(0, 5)) ||
          canon(r.task) === canon(c[0]) ||
          (code && code === r.code)),
    );
    const exact =
      row &&
      ((row.kind === "교양" &&
        canon(row.task) === canon(c[0]) &&
        requiredCourses().includes(c)) ||
        (row.sourceKey
          ? b._group.some(
              (x) => row.sourceKey === JSON.stringify(x.slice(0, 5)),
            ) || sameDepartment(row, c)
          : sameDepartment(row, c) ||
            b._group.length > 1 ||
            (row.major === c[1] &&
              row.ref === c[3] &&
              row.page === (c[4] || 1))));
    b.parentElement.querySelector(".sameSource")?.remove();
    if (exact && !b.parentElement.querySelector(".courseFeedback")) {
      const group = el(b.parentElement.firstElementChild,"div","","sameSource");
      btn(group,terms[row.term] + " 계획에서 보기",()=>window.seeActivity(row));
    }
    if (row && !exact) {
      const info = b.parentElement.firstElementChild;
      const group = el(info, "div", "", "sameSource");
      el(
        group,
        "small",
        "같은 이름 또는 코드로 담은 기록 · " +
          (row.major || row.kind) +
          " · 다른 자료일 수 있어요.",
      );
      btn(group, "담아 둔 기록 확인", () => window.seeActivity(row));
    }
    b.textContent = exact
      ? "✓ 담음"
      : row
        ? "동일 과목 확인 필요"
        : otherCohort(c)
          ? "참고용으로 담기"
          : "계획에 추가";
    b.disabled = !!row;
    b.setAttribute(
      "aria-label",
      [b._course[0], b._course[1], b._course[7], b._course[8], b.textContent]
        .filter(Boolean)
        .join(" · "),
    );
  }
}
$("cterm").onchange = () => {
  browsingTerm = $("cterm").selectedIndex;
  search();
};
$("more").onclick = appendResults;
$("targetOnly").onchange = $("cq").oninput = search;
$("offered").onchange = $("cmajor").onchange = $("ctype").onchange = search;
$("clearQuery").onclick = () => resetCourses(true);
function resetCourses(all) {
  showAllCourses = all;
  $("targetOnly").selectedIndex = 0;
  $("cq").value = "";
  $("offered").selectedIndex =
    $("ctype").selectedIndex =
    $("cmajor").selectedIndex =
      0;
  search();
};
function enroll(c, undecided = false) {
  const required = requiredCourses().includes(c);
  let term = $("cterm").selectedIndex;
  const sourceKey = JSON.stringify(c.slice(0, 5));
  const referenceOnly = otherCohort(c);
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
      return null;
  }
  const warning = courseLevel(c, term);
  if (
    warning &&
    !confirm(warning + " 그래도 " + terms[term] + " 계획에 담을까요?")
  )
    return null;
  const keepDraft = dirtyEntry || editing >= 0;
  if (
    referenceOnly &&
    !confirm(
      c[8] +
        " 자료예요. " +
        prof().year +
        "학번의 이수 기준과 다를 수 있어요. 참고용으로 담을까요?",
    )
  )
    return null;
  if (
    plan.rows.some(
      (r) =>
        r.term === term &&
        units(r.kind) === "학점" &&
        (r.sourceKey === sourceKey ||
          canon(r.task) === canon(c[0]) ||
          (code && r.code === code)),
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
    memo: required ? requiredMemo(c) : courseMemo(c, term),
    amount: c[6],
    major: undecided ? "" : track,
    area:
      c[2] === "전공기초"
        ? "기초"
        : c[2] === "전공필수"
          ? "필수"
          : c[2] === "전공선택"
            ? "선택"
            : "미지정",
    code,
    sourceKey,
    courseName: c[0],
    cohort: fromRow(c) === 5 && !required ? c[8] : "",
    referenceOnly,
    sourceTime: book.exact(term),
    ref: required ? 252 : c[3],
    page: required ? (autoEnrolled(c) ? 171 : 9) : c[4] || 1,
  };
  r.courseMemo = r.memo;
  r.facultyExample = c[2] === "교수진 교과 예시";
  plan.rows.push(r);
  if (!keepDraft) {
    plan.term = term;
    $("filter").selectedIndex = 0;
    clearEdit();
  }
  save();
  render();
  // Clears an earlier error or cancellation next to the result count.
  $("found").textContent = foundLabel;
  return r;
}
function queryReference(q) {
  $("rq").value = q;
  $("refChoice").value = "";
  searchRefs();
  $("rq").focus();
}
for (const q of ["트랙 신청", "수강신청", "장학금", "졸업"])
  btn($("refTopics"), q, () => queryReference(q));
btn($("refTopics"), "검색 초기화", () => queryReference(""));
function schoolLink(parent, label, url = "https://www.hansung.ac.kr/") {
  const link = el(parent, "a", label + "", "label");
  link.href = url;
  link.target = "_blank";
  link.rel = "noopener noreferrer";
}
const refQuestions = [
  ["트랙이 뭔가요?", "트랙"],
  ["수강신청은 어떻게 하나요?", "수강신청 방법"],
  ["전공을 바꾸려면?", "전공 변경"],
  ["졸업하려면 몇 학점이 필요한가요?", "졸업요건"],
];
// A common question has one primary source. Keyword searches keep the full list.
function quickAnswer(box, [title, topic]) {
  const panel = el(box, "section", "", "quickAnswer");
  const heading = el(panel, "h3", title);
  heading.tabIndex = -1;
  const paragraph = (s) => el(panel, "p", s);
  const actions = document.createElement("div");
  actions.className = "actions";
  if (topic === "트랙") {
    paragraph("트랙은 전공으로 공부할 분야예요. 보통 두 개를 고르고, 소속에 따라 선택 조건이 달라요.");
    refBtn(actions, 252, 6, "전공 트랙제 · 가이드북 6쪽");
    btn(actions, "내 학부 조건 확인", () => go(2));
  } else if (topic === "수강신청 방법") {
    paragraph("종합정보시스템에서 교무 → 수강신청으로 들어가세요. 이번 학기 신청 기간은 학사 공지를 확인하세요.");
    refBtn(actions, 161, 1, "수강신청 일정과 방법 원문");
  } else if (topic === "전공 변경") {
    paragraph("학부를 옮길 때는 전과, 이수 중인 트랙만 바꿀 때는 트랙 변경을 확인하세요.");
    refBtn(actions, 252, 167, "변경 절차 · 가이드북 167쪽");
    btn(actions, "학부·학과 옮기기 · 전과", () => queryReference("전과"));
    btn(actions, "이수 트랙 바꾸기 · 트랙 변경", () => queryReference("트랙 변경"));
  } else {
    paragraph("졸업 학점은 입학 연도와 이수 과정에 따라 달라요. 내 기준을 먼저 확인하세요.");
    refBtn(actions, 252, 8, "졸업 학점 · 가이드북 8쪽");
    btn(actions, "내 기준 점검", () => go(3));
  }
  panel.append(actions);
  btn(panel, "전체 자료로 돌아가기", () => {
    if (history.state?.fromQuestions) return history.back();
    queryReference("");
    $("refsList").querySelectorAll(".refQuestions button")[refQuestions.findIndex(([q]) => q === title)]?.focus();
  }).className = "label";
}
function refHome(box) {
  const quick = el(box, "div", "", "refQuestions");
  const shortcuts = ["majors", "courses", "explore", "graduation"];
  refQuestions.forEach(([title], index) => {
    const question = btn(quick, title, () => {
      try {
        history.replaceState({screen:4,question:index}, "", location.href);
        history.pushState({screen:4,fromQuestions:true}, "", location.href);
      } catch {}
      queryReference(title);
      box.querySelector(".quickAnswer h3")?.focus();
    });
    const icon = document.querySelector(`#barNav [href="#${shortcuts[index]}"] svg`);
    if (icon) question.prepend(icon.cloneNode(true));
  });
  el(box, "h3", "주제별 자료").setAttribute("aria-level", 2);
  const groups = new Map();
  for (const [key, [title]] of Object.entries(refs)) {
    const topic = /트랙|전공|전부|소속|학과/.test(title)
      ? "전공과 트랙"
      : /수강|교과|강의|교양|학기/.test(title)
        ? "수업과 수강신청"
        : /졸업|성적|학점|이수|학위/.test(title)
          ? "성적과 졸업"
          : /학적|복학|휴학|제적|입학|등록/.test(title)
            ? "학적과 등록"
            : "학교생활과 기타 안내";
    if (!groups.has(topic)) groups.set(topic, []);
    groups.get(topic).push([key, title]);
  }
  for (const [title, entries] of groups) {
    const group = el(box, "details", "");
    el(group, "summary", title + " (" + entries.length + ")");
    const list = el(group, "div", "", "refLinks");
    for (const [key, name] of entries)
      btn(list, name, () => {
        $("refChoice").value = key;
        searchRefs();
        $("refChoice").focus();
      });
  }
}
// "언제" questions look for the same topic's schedule.
function askWhen(raw) {
  const m = raw.match(
    /^(.+?)(?:은|는|이|가)?언제(?:부터|까지)?(?:인가요|예요|에요|야|해|해요|하나요|돼|돼요|되나요|정해|정해요|정하나요|골라|골라요|신청해|신청해요|신청하나요)?$/,
  );
  if (!m) return "";
  if (/트랙/.test(m[1])) return /변경/.test(m[1]) ? "트랙변경" : "트랙신청";
  return m[1] === "수강신청" ? "수강신청일정" : m[1];
}
function searchRefs() {
  window.syncRoute?.();
  const raw = canon($("rq").value).replace(/[?？!.]+$/, "");
  const seasonal = raw.startsWith("계절학기");
  const input =
    new Map([
      ["트랙바꾸고싶어요", "트랙변경"],
      ["수강포기기간", "수강포기"],
      ["수강취소", "수강신청취소"],
      ["전공바꾸기", "전공변경"],
      ["트랙바꾸기", "트랙변경"],
      ["이번학기수강신청", "수강신청"],
      ["수강정정", "수강신청정정"],
      ["트랙변경하고싶어요", "트랙변경"],
    ]).get(raw) ||
    askWhen(raw) ||
    raw.replace(/^(계절학기|정규학기)(?=재수강|수강신청정정)/, "");
  const shortcut = refQuestions.find(
    ([label]) => canon(label).replace(/[?？!]+$/, "") === input,
  );
  const q = shortcut
      ? canon(shortcut[1])
      : /^(트랙이뭐야|트랙이란|트랙이뭔가요)$/.test(input)
        ? "트랙"
        : input === "수강신청하는법"
          ? "수강신청방법"
          : input === "전과조건"
            ? "전과"
            : input,
    id = $("refChoice").value;
  const meaning = raw.match(
    /^(비교과(?:포인트)?|학점)(?:이|가|은|는|이란|란)?(?:뭐야|뭐예요|뭔가요|무엇인가요|뭐임|뭐)?$/,
  );
  let box = $("refsList");
  box.replaceChildren();
  $("refTopics").hidden = !id && !q;
  if (!id && !q) return refHome(box);
  if (!id && shortcut) {
    $("refTopics").hidden = true;
    return quickAnswer(box, shortcut);
  }
  if (!id && q === "전공선택") {
    el(box, "b", "어떤 전공 선택이 궁금한가요?");
    for (const [title, word] of [
      ["처음 두 트랙 고르기", "트랙 신청"],
      ["이미 고른 트랙 바꾸기", "트랙 변경"],
      ["학부·학과 옮기기", "전과"],
    ])
      btn(box, title, () => queryReference(word));
    el(box, "p", "아래는 전공 선택이라는 표현이 들어간 원문이에요.");
  }
  if (!id && raw === "국가장학금") {
    el(
      box,
      "b",
      "국가장학금 · 해당 학기 신청 자격과 기간은 최신 공지에서 확인하세요.",
    );
    el(
      box,
      "p",
      "학교 공지에서 ‘국가장학금’을 검색해 보세요. 여기서는 신청 가능 여부를 확정할 수 없어요.",
    );
    const link = el(box, "a", "학교 공지 열기");
    Object.assign(link, {
      href: refs[142][1],
      target: "_blank",
      rel: "noopener",
    });
    btn(box, "장학금 안내 보기", () => queryReference("장학금"));
    return;
  }
  if (!id && meaning && raw !== "비교과포인트") {
    const intro = el(box, "div", "", "strip");
    if (meaning[1] === "학점") {
      el(intro, "b", "학점은 수업을 마치면 쌓이는 공부량이에요.");
      el(
        intro,
        "p",
        "보통 한 학기에 최대 18학점까지 신청하고, 졸업에 필요한 학점을 채워요.",
      );
      refBtn(intro, 252, 171, "2026 가이드북 171쪽");
      btn(intro, "내 졸업 학점 보기", () => go(3));
    } else {
      el(intro, "b", "비교과는 정규 수업 밖에서 하는 활동이에요.");
      el(
        intro,
        "p",
        "특강이나 멘토링에 참여하면 비교과 포인트를 받고, 졸업 요건에 쓰여요.",
      );
      btn(intro, "비교과 포인트 자료", () => queryReference("비교과 포인트"));
      btn(intro, "내 졸업 점수 보기", () => go(3));
    }
    return;
  }
  if (!id && q === "수강포기") {
    el(box, "b", "정규학기 수강포기 · 해당 학기 날짜를 확인하세요.");
    refBtn(box, 201, 1, "학부 학사일정");
    btn(box, "계절학기 안내", () => readDoc(141, 1));
  }
  if (!id && ["수강철회", "수강신청취소", "수강신청변경"].includes(input)) {
    const intro = el(box, "div", "", "strip");
    el(intro, "b", "지금은 어느 기간인가요?");
    el(
      intro,
      "p",
      "신청한 수업을 바꾸거나 취소하려면 정정 기간을 확인하세요. 정정이 끝났다면 수강포기 가능 기간과 조건을 확인하세요.",
    );
    btn(intro, "정정 기간 · 수강신청 정정", () =>
      queryReference("수강신청 정정"),
    );
    btn(intro, "정정 이후 · 수강포기", () => queryReference("수강포기"));
    refBtn(intro, 201, 1, "학부 학사일정 확인");
    btn(intro, "계절학기 수강 안내", () => readDoc(141, 1));
    return;
  }
  if (!id && q === "전공변경") {
    const intro = el(box, "div", "", "strip");
    el(intro, "b", "무엇을 바꾸고 싶나요?");
    el(
      intro,
      "p",
      "입학한 학부나 학과를 옮기려면 전과를, 이수 중인 트랙을 바꾸려면 트랙 변경을 확인하세요.",
    );
    btn(intro, "학부·학과 옮기기 · 전과", () => queryReference("전과"));
    btn(intro, "이수 트랙 바꾸기 · 트랙 변경", () =>
      queryReference("트랙 변경"),
    );
    return;
  }
  if (!id && q === "트랙") {
    const intro = el(box, "div", "", "strip");
    el(intro, "b", "트랙은 전공으로 공부할 분야예요.");
    el(
      intro,
      "p",
      "보통 입학한 학부에서 하나, 학교 안에서 하나 더 골라요. 소속과 입학 유형에 따라 조건이 달라요.",
    );
    for (const label of ["트랙 선택", "트랙 변경"])
      btn(intro, label, () => queryReference(label));
    refBtn(intro, 253, 1, "트랙별 연락처");
    btn(intro, "내 학부 조건 확인", () => go(2));
  }
  if (!id && /^(전과|전부|전과방법|전과신청)$/.test(q)) {
    const intro = el(box, "div", "", "strip");
    el(intro, "b", "전과 · 소속 학부나 학과 변경");
    el(
      intro,
      "p",
      "소속을 옮기는 전부(과)와 이수 중인 트랙 변경은 절차가 달라요.",
    );
    refBtn(intro, 176, 1, "일반전부(과) · 주야간 유지");
    refBtn(intro, 146, 1, "교차전부(과) · 주야간 변경");
    btn(intro, "트랙 변경 알아보기", () => queryReference("트랙 변경"));
    return;
  }
  if (!id && /장학/.test(q)) {
    const intro = el(box, "div", "", "strip");
    el(intro, "b", "장학금 · 내게 맞는 공지 찾기");
    el(
      intro,
      "p",
      "학교 공지사항에서 ‘장학’을 선택하고 신입생 신청 가능 여부, 신청 기간과 제출 서류를 확인하세요.",
    );
    schoolLink(intro, "학교 공지사항 열기", refs[142][1]);
    if (/^(장학금|장학)$/.test(q))
      el(box, "h3", "특정 대상과 제도에 관한 자료");
  }
  const track = /트랙(신청|선택|변경)/.test(q);
  if (track && !id && q.includes("변경")) {
    el(box, "b", "트랙 변경 · 현재 이수 중인 트랙을 바꾸려는 학생");
    el(
      box,
      "p",
      "3~7학기 재학생 · 1월 또는 7월 학사공지를 확인하세요. 기존 전공학점의 전환 여부도 살펴보세요.",
    );
    btn(box, "변경 기준 원문 보기", () => {
      readDoc(252, 167);
      const text = $("docText").textContent,
        i = text.search(/트랙\s*변경/);
      if (i > 0) {
        $("docText").textContent = text.slice(i);
        const full = btn($("docText"), "167쪽 전체 보기", () => {
          $("docText").textContent = text;
          $("reader").scrollTop = 0;
        });
        $("docText").prepend(full, document.createTextNode("\n"));
      }
    });
    btn(box, "트랙 변경 검토", () => openMode("change"));
  } else if (track && !id) {
    el(
      box,
      "b",
      "일반 학생 · 2개 학기 이수 중인 재학생 (미래플러스대학 제외) · 트랙 선택과 변경",
    );
    refBtn(box, 252, 167, "2026 가이드북 167쪽 · 신청 기준");
    refBtn(box, 272, 1, "전공트랙제도");
    refBtn(box, 276, 1, "17학번 이후 적용 안내");
    el(box, "p", "특정 대상 · 자기설계전공을 준비하는 경우");
    refBtn(box, 252, 138, "2026 자기설계전공 절차");
  }
  const preferred =
    q === "성적이의신청"
      ? 159
      : q === "학사일정"
        ? 201
        : /^(재수강|수강신청정정)$/.test(q)
          ? seasonal
            ? 141
            : q === "재수강"
              ? 159
              : 161
          : q === "수강포기"
            ? 164
            : null;
  const weight = ([i, [title]]) =>
    (preferred === +i ? 200 : 0) +
    (/^수강신청(방법|일정|기간)?$/.test(q) && +i === 161 ? 100 : 0) +
    (canon(title) === q ? 50 : 0) +
    Number(canon(title).includes(q)) * 10 -
    Number(/FAQ|자주 묻/.test(title)) * 5;
  if (
    !id &&
    q &&
    !box.children.length &&
    !preferred &&
    !/졸업|이수학점|전공추천|전공탐색/.test(q) &&
    !Object.entries(refs).some((r) => weight(r) > 0) &&
    Object.values(refs).some(([, , ss]) =>
      ss.some(([n, t]) =>
        /^[a-z]{1,3}$/.test(q)
          ? new RegExp("(^|[^a-z])" + q + "([^a-z]|$)", "i").test(n + " " + t)
          : canon(n + t).includes(q),
      ),
    )
  ) {
    const intro = el(box, "div", "", "strip");
    el(
      intro,
      "p",
      "‘" + $("rq").value.trim() + "’만 다룬 자료는 없어요. 아래는 본문에 나온 자료예요.",
    );
    schoolLink(intro, "학교 홈페이지");
  }
  for (let [i, [title, u, ss]] of Object.entries(refs).sort((a, b) =>
    q ? weight(b) - weight(a) : 0,
  )) {
    if (id && id !== i) continue;
    let found = ss
      .map(([n, t], k) => [n, t, k])
      .filter(
        ([n, t]) =>
          (q === "학식"
            ? /(^|[^가-힣])학식(은|을|이|도|의)?([^가-힣]|$)|학생식당/.test(
                title + " " + n + " " + t,
              )
            : /^[a-z]{1,3}$/.test(q)
              ? // "OT" must not match the middle of "NOTE".
                new RegExp("(^|[^a-z])" + q + "([^a-z]|$)", "i").test(
                  title + " " + n + " " + t,
                )
              : canon(title + n + t).includes(q)) &&
          (!q ||
            !(
              /FAQ|자주 묻/.test(title) &&
              !canon(n).includes(q) &&
              canon(t).split(q).length < 3
            )),
      )
      .sort(
        (a, b) =>
          Number(canon(b[0]).includes(q)) - Number(canon(a[0]).includes(q)) ||
          (q ? canon(b[1]).split(q).length - canon(a[1]).split(q).length : 0),
      );
    if (!found.length) continue;
    let d = el(box, "details", "");
    const years =
      +i === 201
        ? [...new Set(ss.flatMap(([, s]) => s.match(/20\d{2}학년도/g) || []))]
        : [];
    el(
      d,
      "summary",
      title +
        " (" +
        found.length +
        ")" +
        (years.length
          ? " · 학부 · " + years.join(", ")
          : preferred === +i && !seasonal && [159, 161].includes(+i)
            ? " · 정규학기 안내"
            : ""),
    );
    d.open = !!id || (!!q && found.length < 5 && q !== "트랙");
    if (i === "142" && /^(장학|장학금)$/.test(q)) {
      const raw = found[0][1];
      const snippet = raw.slice(
        Math.max(0, raw.indexOf("장학금") - 20),
        raw.indexOf("장학금") + 100,
      );
      const date = snippet.match(/20\d{2}\.\d{2}\.\d{2}/)?.[0];
      if (snippet.includes("국가전문자격시험 합격생"))
        el(
          d,
          "b",
          "대상 · 국가전문자격시험 합격생" + (date ? " · 게시일 " + date : ""),
        );
    }
    for (let [n, t, k] of found) {
      let pos = q ? matchAt(t, q, false) : -1;
      if (
        i === "142" &&
        /^(장학|장학금)$/.test(q) &&
        t.includes("국가고시합격자장학금")
      )
        pos = t.indexOf("국가고시합격자장학금") + 20;
      refBtn(
        d,
        i,
        k + 1,
        track
          ? (/자기설계/.test(t)
              ? "자기설계 · "
              : /편입/.test(t)
                ? "편입 관련 · "
                : "적용 대상 원문 확인 · ") + n
          : n,
      );
      el(
        d,
        "small",
        t.slice(Math.max(0, pos - 20), Math.max(0, pos - 20) + 96).trim() + "…",
      );
    }
  }
  if (/졸업|이수학점/.test(q)) {
    const guidance = el(box, "div", "", "strip");
    box.prepend(guidance);
    el(
      guidance,
      "b",
      prof().year +
        "학번 · " +
        (+prof().year > 2026 || $("admit").selectedIndex === 6
          ? "개인 적용 기준 미확인"
          : "학번별 조건 확인 필요"),
    );
    el(
      guidance,
      "p",
      "아래는 여러 연도의 학교 원문이에요. 원문 수치가 내 졸업 목표로 자동 적용되지 않아요.",
    );
    btn(guidance, "내 기준 점검", () => go(3));
    refBtn(guidance, 253, 1, "학부 문의처");
  }
  if (!box.children.length && !/전공추천|전공탐색/.test(q)) {
    const campusLife = /^(기숙사|생활관|학생증|ot|오티|신입생ot|오리엔테이션|셔틀|셔틀버스|통학버스|동아리|와이파이|사물함|주차|식당)$/;
    if (!id && campusLife.test(q)) {
      el(box, "b", "‘" + $("rq").value.trim() + "’ 자료는 아직 없어요.");
      el(box, "p", "학교 홈페이지나 공지사항에서 확인하세요.");
      const links = el(box, "div", "", "row");
      schoolLink(links, "한성대학교 홈페이지에서 확인");
      schoolLink(links, "학교 공지사항", refs[142][1]);
      btn(links, "검색 초기화", () => queryReference(""));
      return;
    }
    el(
      box,
      "p",
      "일치하는 자료가 없어요. 짧은 단어로 바꾸거나 자료 선택을 해제하세요.",
    );
    el(
      box,
      "small",
      "내다부기에 수록되지 않은 자료일 수 있어요. ‘" +
        $("rq").value +
        "’ 검색어는 이 화면에 남아 있어요.",
    );
    schoolLink(box, "한성대학교 홈페이지에서 확인");
    schoolLink(box, "학교 공지사항", refs[142][1]);
    if (id) btn(box, "자료 선택만 해제", () => queryReference($("rq").value));
    btn(box, "검색 초기화", () => queryReference(""));
    return;
  }
  if (/전공추천|전공탐색/.test(q)) {
    const help = el(box, "div", "", "strip");
    box.prepend(help);
    el(
      help,
      "p",
      "전공 추천은 전공 탐색에서 시작할 수 있어요. 자료는 짧은 단어로 다시 찾아보세요.",
    );
    btn(help, "전공 탐색 열기", () => go(5));
    btn(help, "조건 지우고 다시 찾기", () => queryReference(""));
  }
}
$("rq").oninput = searchRefs;
$("refChoice").onchange = searchRefs;
for (let i of [188, 52, 270, 145, 59, 199, 187, 189, 192, 276, 278])
  refBtn($("policy"), i);
refBtn($("policy"), 252, 9, "2026 가이드 9쪽");
// Keep unverified credits out of the totals until the student checks them.
// A transient draft never counts as earned credit. Ignore a draft after its row changes.
const creditDrafts = new Map();
function creditSheet(box,rows){
  const toggle = $("addCredit");
  toggle.onclick = () => {
    if(dirtyEntry || editing>=0){go(0);$("task").focus();return;}
    form.hidden=false;
    toggle.hidden=true;
    fields[0].input.focus({preventScroll:true});
    form.scrollIntoView({block:"center"});
  };
  const form=el(box,"form","","creditSheet");
  form.hidden=true;
  el(form,"small","성적표에서 확인한 학점만 적으세요. 빈칸은 완료 상태로 남아요.");
  const fields=rows.map(r=>{
    const label=el(form,"label","");
    el(label,"small",terms[r.term]);
    el(label,"span",r.task);
    const input=el(label,"input","");
    Object.assign(input,{type:"number",min:0.5,max:reviewThreshold,step:0.5,placeholder:r.amount?String(r.amount):"학점"});
    const key = JSON.stringify([r.id,r.term,r.task,r.amount,r.kind]);
    input.value = creditDrafts.get(key) || "";
    return {input,r,key};
  });
  const bar=el(form,"div","","actions");
  const submit=el(bar,"button","인정 학점 저장","primary");
  submit.type="submit";
  submit.disabled=true;
  function clearDraft(){
    for(const {key} of fields) creditDrafts.delete(key);
  }
  btn(bar,"취소",()=>{
    clearDraft();
    form.reset();
    form.oninput();
    form.hidden=true;
    toggle.hidden=false;
    toggle.focus();
  }).type="button";
  form.oninput=()=>{
    for(const {key,input} of fields){
      if(input.value) creditDrafts.set(key,input.value);
      else creditDrafts.delete(key);
    }
    const filled=fields.filter(x=>x.input.value!=="");
    submit.disabled=!filled.length;
    form.querySelector("small").textContent=filled.length
      ? "입력 중 · 저장 전에는 합계에 반영되지 않아요. 새로고침하면 입력값이 사라져요."
      : "성적표에서 확인한 학점만 적으세요. 빈칸은 완료 상태로 남아요.";
    submit.textContent=filled.length ? filled.length+"과목 인정 학점 저장" : "인정 학점 저장";
  };
  form.oninput();
  if(!submit.disabled){form.hidden=false; toggle.hidden=true;}
  form.onsubmit=e=>{
    e.preventDefault();
    const changes=fields.filter(x=>x.input.value!=="" && plan.rows.includes(x.r) && x.r.state==="완료");
    if(!changes.length)return;
    clearDraft();
    const before=changes.map(({r})=>[r,{...r}]);
    for(const {r,input} of changes){
      r.amount=input.valueAsNumber;
      r.state="인정";
      delete r.previousState;
      delete r.zeroChecked;
    }
    const merged=save();
    render();
    const receipt=el(box,"div","","gradAsk");
    box.prepend(receipt);
    receipt.setAttribute("role","status");
    el(receipt,"span",changes.length+"과목을 기록했어요. 확인 대기 항목은 합계에서 빠져요.");
    if(!merged)btn(receipt,"되돌리기",()=>{
      for(const [r,old] of before) if(plan.rows.includes(r))Object.assign(r,old);
      save();render();
      $("addCredit").focus();
    }).focus();
  };
}
function graduate() {
  const v = prof(),
    yr = +v.year,
    a = $("admit").selectedIndex,
    k = $("route").selectedIndex,
    box = $("progressList");
  box.replaceChildren();
  const { accepted, pending, issues } = creditReview(plan.rows),
    sub = accepted.filter((r) => ["전공", "교양", "자유선택"].includes(r.kind)),
    sum = (arr) => arr.reduce((s, r) => s + r.amount, 0);
  function text(t) {
    el(box, "p", t);
  }
  const planned = (label, unit) =>
    sum(
      plan.rows.filter(
        (r) =>
          ["계획", "신청", "완료"].includes(r.state) &&
          +r.amount > 0 &&
          (label === "총 취득"
            ? units(r.kind) === "학점"
            : label === "전공 합계"
              ? r.kind === "전공"
              : r.kind === label) &&
          units(r.kind) === unit,
      ),
    );
  function meter(label, value, total, unit = "학점") {
    const ahead = ["총 취득", "교양", "비교과", "전공 합계"].includes(label)
      ? planned(label, unit)
      : 0;
    let x = el(box, "div", "", "meter");
    x.classList.toggle("totalCredits", label === "총 취득");
    x.classList.toggle("targetOnly", !accepted.length && !!total);
    el(x, "b", label);
    const waiting =
      unit === "점" ? sum(pending.filter((r) => r.kind === "비교과")) : 0;
    if (waiting) {
      el(x, "span", "확인 대기 " + waiting + "점 · 반영 " + value + "점");
      if (total) {
        const progress = el(x, "progress", "");
        progress.max = total;
        progress.value = value;
        progress.setAttribute("aria-label", label + " 확인한 점수");
      }
      el(x, "small", "활동별 인정 점수를 먼저 확인하세요.");
      return;
    }
    // Only recognised credits fill the meter. Plans stay visible as a separate value.
    const numbers = el(x, "span", "", "creditValues");
    if (accepted.length || ahead || !total)
      el(numbers, "span", "인정 " + value + (accepted.length && total ? " / " + total : "") + unit);
    if (ahead) el(numbers, "span", "계획 " + ahead + unit, "plannedValue");
    if (total) {
      let p = el(x, "progress", "");
      p.max = total;
      p.value = value;
      p.setAttribute("aria-label", label + " 인정 내역");
      p.setAttribute("aria-valuetext", "목표 " + total + unit + " 중 인정 " + value + unit);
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
  const finishedRows = plan.rows
    .filter((r) => r.state === "완료" && units(r.kind) === "학점")
    .sort((a, b) => a.term - b.term);
  const finished = finishedRows[0];
  const primary = $("addCredit");
  const single = finishedRows.length === 1;
  primary.hidden = false;
  primary.classList.toggle("creditNext", single);
  primary.classList.toggle("creditBatch", finishedRows.length > 1);
  primary.textContent = single ? finished.task + " 학점 입력"
    : finished ? "완료 " + finishedRows.length + "과목 학점 입력" : "이수 내역 기록";
  $("newCredit").hidden = !finished;
  if (finishedRows.length > 1) creditSheet(box, finishedRows);
  else primary.onclick = () => single ? window.recordCredit(finished) : $("newCredit").click();
  const unknownCredits = plan.rows.filter(
    (r) =>
      ["계획", "신청", "완료"].includes(r.state) &&
      units(r.kind) === "학점" &&
      !+r.amount &&
      !r.zeroChecked,
  ).length;
  if (unknownCredits || (!finished && !accepted.length && plan.rows.length)) {
    const line = el(box, "div", "", "gradAsk");
    if (unknownCredits)
      el(
        line,
        "span",
        "학점 미확인 " + unknownCredits + "과목은 아래 합계에서 제외했어요.",
      );
    if (!finished && !accepted.length)
      btn(line, "담아 둔 활동 확인", () => go(0));
  }
  if (yr > 2026 || a === 6) {
    text("졸업 학점과 필수 과목은 소속 학부에 문의하세요.");
    const ask = el(box, "div", "", "gradAsk");
    btn(ask, "학부 연락처 보기", () => readDoc(253, 1));
    btn(ask, "2026 가이드북 보기", () => readDoc(252, 1));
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

  const borrowed = yr === 2027 && !a && k < 2;
  if ((yr > 2026 || a === 6) && !borrowed)
    text("적용 기준 확인이 필요해 목표 수치를 표시하지 않습니다.");
  if (borrowed)
    text(
      "2026학번 기준 참고 · 총 130학점 · 교양 31학점 · 전공 78학점 · 비교과 800점",
    );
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
  const pointsWaiting = pending.filter((r) => r.kind === "비교과");
  if (pointsWaiting.length)
    text(
      "비교과 입력 합계 " +
        sum(
          plan.rows.filter((r) => r.state === "인정" && r.kind === "비교과"),
        ) +
        "점 중 " +
        sum(pointsWaiting) +
        "점 확인 대기 · 확인한 점수만 아래에 반영해요.",
    );
  function decision(r, key, label, prompt) {
    btn(box, label, () => {
      if (prompt && !confirm(prompt)) return;
      if (r[key]) delete r[key];
      else r[key] = true;
      save();
      render();
    });
  }
  for (const r of accepted) {
    if (facultyExample(r) && r.transcriptChecked) {
      text(r.task + " · 교수진 예시 · 성적표 대조 완료");
      decision(r, "transcriptChecked", "성적표 대조 취소");
    }
    const key =
      r.kind === "비교과"
        ? "pointChecked"
        : r.zeroChecked
          ? "zeroChecked"
          : "independent";
    if (!r[key]) continue;
    text(
      terms[r.term] +
        " · " +
        r.task +
        " · " +
        (key === "pointChecked"
          ? "비교과 확인 완료"
          : key === "zeroChecked"
            ? "0학점 확인 완료"
            : "별개 과목으로 인정함"),
    );
    decision(
      r,
      key,
      key === "independent" ? "중복 검토로 되돌리기" : "확인 취소",
    );
  }
  for (const r of pending) {
    if (facultyExample(r) && r.transcriptChecked !== true) {
      text(
        terms[r.term] +
          " · " +
          r.task +
          " · 교수진 예시 · 실제 이수 확인 전 합계에서 제외",
      );
      decision(
        r,
        "transcriptChecked",
        "성적표와 대조했어요",
        r.task + "을 실제로 이수했고 성적표의 과목과 학점이 일치하나요?",
      );
      continue;
    }
    if (r.kind === "비교과") {
      text(
        terms[r.term] +
          " · " +
          r.task +
          " " +
          r.amount +
          "점 · " +
          issues.get(r) +
          " · 확인 대기",
      );
      btn(box, "활동 확인", () => window.seeActivity(r));
      if (r.amount)
        decision(
          r,
          "pointChecked",
          "학교 인정 점수 확인",
          "중복 입력이 아니며 이월·예외를 포함해 학교에서 이 활동 " +
            r.amount +
            "점을 인정한 것이 맞나요?",
        );
      continue;
    }
    if (!r.amount && !r.zeroChecked) {
      text(
        terms[r.term] +
          " · " +
          r.task +
          " · 학점 미입력 또는 0학점 · 확인 대기 · 합계에서 제외",
      );
      btn(box, "학점 입력", () => window.editCredit(r));
      decision(
        r,
        "zeroChecked",
        "실제 0학점 과목으로 확인",
        "성적표에 0학점으로 표시된 과목인가요?",
      );
      continue;
    }
    if (largeCredit(r)) {
      text(
        r.task +
          " · " +
          r.amount +
          "학점은 성적표 확인 전까지 합계에서 제외했어요.",
      );
      btn(box, "학점 다시 입력", () => window.seeActivity(r));
      continue;
    }
    text(
      terms[r.term] +
        " · " +
        r.task +
        " " +
        r.amount +
        "학점은 중복 확인 대기 중이라 제외했어요. 재수강이면 학기 계획에서 이전 기록의 상태를 수정하세요.",
    );
    btn(box, "기록 확인", () => window.seeTerm(r.term));
    btn(box, "별개 과목으로 인정", () => {
      if (confirm("성적표에 별도로 인정된 과목이 맞나요?")) {
        r.independent = true;
        save();
        render();
      }
    });
  }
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
        "인정받을 전공 미정 " +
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
        text("제" + (i + 1) + "트랙을 고르면 전공 학점을 확인할 수 있어요.");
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
      "어느 전공으로 인정받을지 정할 과목이 있어요. 활동 수정에서 성적표대로 고르세요.",
    );
  const extra = el(box, "details", "", "graduationGuide");
  el(extra, "summary", "교양·추가 졸업 요건 확인");
  if (yr >= 2024 && yr <= 2026 && yr !== 2025 && a < 2)
    el(
      extra,
      "p",
      "교양필수 13학점 · 선택필수교양 15학점(4개 이상 영역) · 자율선택 3학점 이상을 별도로 대조하세요.",
    );
  el(
    extra,
    "p",
    "등록 상태, 전공별 시험·논문·작품, 교양 영역, 포인트 이월, 외국인 어학 기준 및 과정 선택 자격은 별도로 확인하세요. 각 전공의 인증기준은 공식 졸업 사정과 다를 수 있습니다.",
  );
}
