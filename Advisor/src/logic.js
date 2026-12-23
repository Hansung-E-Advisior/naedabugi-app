const groups = {
  "웹 개발": "웹 프레임워크 클라우드 웹서버 프론트엔드 백엔드",
  "모바일 앱": "모바일 앱 안드로이드 스마트폰",
  "데이터·AI": "데이터 인공지능 머신러닝 딥러닝 AI",
  "게임·VR": "게임 가상현실 VR 3D",
  정보보안: "보안 암호 정보보호",
  "UX·시각디자인": "UX UI 시각디자인 사용자경험 타이포그래피",
  "영상·콘텐츠": "영상 콘텐츠 방송 애니메이션",
  "경영·창업": "경영 창업 스타트업 기업가",
  마케팅: "마케팅 광고 브랜드 홍보",
  "회계·금융": "회계 세무 금융 투자",
  "행정·정책": "공무원 행정 정책 법률",
  "언어·교육": "영어 한국어 교육 번역",
  "역사·문화": "역사 문화재 박물관 큐레이터",
  "패션·뷰티": "패션 의류 뷰티 메이크업",
  "예술·공연": "무용 공연 회화 미술",
  "기계·전자": "기계 전자 반도체 로봇",
  "무역·물류": "무역 물류 수출 통상",
  "도시·공간": "도시 교통 부동산 공간",
  "호텔·외식": "호텔 외식 조리 식음료",
};
const unit = TR.unit;
const programs = tracks
  .filter((t) => t[2])
  .map(([n, col, p]) => {
    const page = (i) => refs[252][2][i - 1][1];
    const jobs = (page(p).split(/졸업\s*후\s*진로/)[1] || "")
      .split(/교\s*육\s*목\s*표|비교\s*소개/)[0]
      .trim();
    const skills = page(p + 1).split(/추천|교수진|필수교과목/)[0];
    const courses = catalog.filter(
      (c) => c[1] === n && c[3] === 252 && !c[2].includes("교수진"),
    );
    return { n, col, p, dept: unit(n, p), jobs, skills, courses };
  });
const byName = (n) => programs.find((t) => t.n === n);
const A = $("majorA"),
  B = $("majorB"),
  scope = $("scope"),
  start = $("begin"),
  job = $("job"),
  preview = $("preview"),
  cards = $("ranks"),
  note = $("rankNote");
const choices = Object.keys(groups).map((label) => {
  const b = btn($("signals"), label, () => {
    b.setAttribute("aria-pressed", b.getAttribute("aria-pressed") !== "true");
    reset();
  });
  b.setAttribute("aria-pressed", "false");
  return b;
});
const interests = () =>
  choices
    .filter((b) => b.getAttribute("aria-pressed") === "true")
    .map((b) => b.textContent);
const prefs = () => ({
  job: job.value.trim(),
  interests: interests(),
  scope: scope.value,
  start: start.selectedIndex,
  base: book.base(),
  policy: $("bookPolicy").value,
});
for (const d of new Set(programs.map((t) => t.dept)))
  scope.add(new Option(d, d));
terms.forEach((t) => start.add(new Option(t)));
for (const s of [A, B]) {
  s.add(new Option(s === A ? "전공 선택" : "선택 안 함", ""));
  programs.forEach((t) => s.add(new Option(t.n, t.n)));
}
function keywords() {
  const words = new Map();
  const add = (s, w = 1) => {
    const k = canon(s);
    if (k) words.set(k, Math.max(words.get(k) || 0, w));
  };
  interests().forEach((label) =>
    groups[label].split(" ").forEach((s) => add(s)),
  );
  const raw = canon(job.value);
  job.value
    .split(/[^가-힣a-zA-Z0-9]+/)
    .filter(Boolean)
    .forEach((s) => {
      add(s, 2);
      add(
        s.replace(
          /(개발자|전문가|엔지니어|디자이너|기획자|분석가|연구원|프로그래머)$/,
          "",
        ),
        2,
      );
    });
  for (const s of new Set(Object.values(groups).join(" ").split(" ")))
    if (raw.includes(canon(s))) add(s, 2);
  if (
    /백엔드|프론트엔드|frontend|backend|웹개발/.test(raw) ||
    interests().includes("웹 개발")
  ) {
    words.delete("웹");
    words.delete("개발자");
    [
      "웹공학",
      "웹프로그래밍",
      "웹서버",
      "프레임워크",
      "웹서비스",
      "클라우드",
      "자바스크립트",
      "소프트웨어",
      "애플리케이션",
    ].forEach((s) => add(s));
  }
  if (/앱개발|모바일개발/.test(raw))
    ["모바일", "안드로이드", "스마트폰"].forEach((s) => add(s));
  if (/데이터분석/.test(raw))
    ["빅데이터", "통계", "데이터분석", "데이터마이닝"].forEach((s) => add(s));
  if (/ai|인공지능/.test(raw))
    ["ai", "인공지능", "머신러닝"].forEach((s) => add(s));
  return words;
}
const same = (r, c) =>
  canon(r.task) === canon(c[0]) ||
  !!(r.code && c[7] && canon(r.code) === canon(c[7]));
function ranked() {
  const keys = keywords(),
    done = plan.rows.filter(
      (r) => r.kind === "전공" && ["인정", "완료"].includes(r.state),
    );
  return programs
    .map((t) => {
      let score = 0;
      const reasons = [],
        hits = [];
      for (const [k, w] of keys) {
        const c = t.courses.find((c) => canon(c[0]).includes(k));
        const line = t.jobs
          .split(/\n|\s{3,}/)
          .find((l) => canon(l).includes(k));
        const match = canon(t.n).includes(k)
          ? [5, "전공명 · " + k]
          : line
            ? [4, "진로 · " + line.trim().slice(0, 95)]
            : c
              ? [3, "교과 · " + c[0]]
              : canon(t.skills).includes(k)
                ? [2, "역량 · " + k]
                : null;
        if (match) {
          score += w * match[0];
          hits.push(k);
          reasons.push(match[1]);
        }
      }
      const known = [
        ...new Set(
          done
            .filter(
              (r) =>
                (!r.major || r.major === t.n) &&
                book.candidates(t).some((c) => same(r, c)),
            )
            .map((r) => canon(r.task)),
        ),
      ].slice(0, 3);
      if (known.length) {
        score += 3 * known.length;
        reasons.unshift("이수 · " + known.join(", "));
      }
      return { ...t, score, hits, reasons: [...new Set(reasons)] };
    })
    .sort((x, y) => y.score - x.score);
}
function hint() {
  const box = $("pairHint");
  box.replaceChildren();
  for (const o of B.options) o.disabled = !!o.value && o.value === A.value;
  const t = byName(A.value);
  if (!t) return;
  const estimate = lab.forAdvisor(A.value, B.value);
  const info = TR.pair(A.value, B.value);
  if (info.career) el(box, "b", "함께 탐색할 진로 · " + info.career);
  const tip = el(box, "div", "", "actions");
  btn(tip, "트랙 조건과 학점 변화 확인 →", () => lab.review(A.value, B.value));
  const links = related[t.n] || [];
  if (links.length) {
    const line = el(box, "div", "", "strip");
    el(line, "b", "함께 살펴볼 전공　");
    refBtn(line, 252, t.p + 1, "추천표 보기 ↗");
    const rank = ranked().filter(
      (x) =>
        links.includes(x.n) &&
        !lab.blockedOption(x.n, 2, estimate.v, estimate.c),
    );
    for (const x of rank)
      btn(line, x.n, () => {
        B.value = x.n;
        invalidate();
      }).className = "label";
  }
  if (B.value && !links.includes(B.value))
    el(
      box,
      "small",
      "추천표에서 확인되지 않은 조합입니다. 소속 학부에 이수 가능 여부를 확인하세요.",
    );
}
function invalidate() {
  preview.replaceChildren();
  hint();
}
function reset() {
  note.replaceChildren();
  cards.replaceChildren();
  $("matchingPairs").replaceChildren();
  invalidate();
}
job.oninput = scope.onchange = reset;
A.onchange = () => {
  if (A.value === B.value) B.value = "";
  invalidate();
};
B.onchange = start.onchange = invalidate;
$("pairRules").onclick = () => readDoc(272);
$("advisorStart").onclick = () => go(5);
$("rankNow").onclick = () => {
  reset();
  const rankings = ranked();
  const preferences = new Map(
    rankings
      .filter((t) => t.score && (!scope.value || scope.value === t.dept))
      .map((t) => [t.n, t.score]),
  );
  if (preferences.size)
    lab.recommend($("matchingPairs"), prof(), lab.current(), preferences);
  const results = rankings.filter(
    (t) =>
      t.score &&
      (!scope.value || t.dept === scope.value) &&
      !lab.blockedOption(t.n, 1, prof(), lab.current()) &&
      !TR.inspect(
        { ...prof(), first: t.n, second: "", route: "융합전공Ⅰ" },
        lab.current(),
      ).errors.length,
  );
  note.className = "strip";
  if (!results.length) {
    note.textContent =
      "제1트랙 후보가 없어요. 연계 조합을 확인하거나 탐색 범위를 넓혀 보세요.";
    return;
  }
  note.textContent =
    "일치한 " +
    results.length +
    "개 전공 중 상위 " +
    Math.min(3, results.length) +
    "개 · 관심사와 이수 기록 기준";
  for (const [i, t] of results.slice(0, 3).entries()) {
    const card = el(cards, "div", "");
    el(card, "strong", i + 1 + "순위 · 일치 점수 " + t.score + "점");
    el(card, "b", t.n);
    el(card, "small", t.col);
    for (const r of t.reasons.slice(0, 3)) el(card, "small", r);
    refBtn(card, 252, t.p, "졸업 후 진로 ↗");
    refBtn(card, 252, t.p + 1, "역량·교과 근거 ↗");
    const bar = el(card, "div", "", "actions");
    btn(bar, "제1전공 선택", () => {
      A.value = t.n;
      A.onchange();
      $("planMaker").scrollIntoView({ block: "start" });
    });
    btn(bar, "제2전공 선택", () => {
      if (t.n === A.value) {
        note.textContent = "이미 제1전공입니다.";
        return;
      }
      B.value = t.n;
      invalidate();
      $("planMaker").scrollIntoView({ block: "start" });
    });
  }
  if (!prof().first || !A.value) {
    A.value = results[0].n;
    if (B.value === A.value) B.value = "";
  }
  hint();
};
function draft(arr, from, goal, issues) {
  const out = [],
    keys = [...keywords().keys()];
  const relevant = (c) => keys.filter((k) => canon(c[0]).includes(k)).length;
  const tier = (c) =>
    /캡스톤|종합설계|졸업작품|IPP|포트폴리오/i.test(c[0])
      ? 3
      : /기초|개론|원론|입문|이해/.test(c[0])
        ? 0
        : /심화|고급|프로젝트/.test(c[0])
          ? 2
          : 1;
  const add = (term, kind, task, memo, ref, page = 1, c) => {
    if (term < from || [...plan.rows, ...out].some((r) => same(r, c || [task])))
      return;
    out.push({
      task,
      term,
      kind,
      memo,
      state: "계획",
      amount: c?.[6] || 0,
      ...(ref ? { ref, page } : {}),
      ...(c
        ? {
            major: kind === "전공" ? c[1] : "",
            area: "미지정",
            code: c[7]?.split(" ")[0] || "",
          }
        : {}),
    });
  };
  add.rows = out;
  for (const t of arr) book.schedule(t, from, tier, relevant, add, issues);
  const fusion = catalog
    .filter((c) => c[3] === 174 && tier(c) !== 3 && relevant(c))
    .sort((x, y) => relevant(y) - relevant(x));
  for (const c of fusion) {
    const k = terms.findIndex((_, i) => i >= from && book.allowed(c, i));
    if (k < 0) continue;
    add(
      k,
      c[2] === "선필교" ? "교양" : "자유선택",
      c[0],
      book.label(c, k) +
        " · 융합교과 · " +
        c[2] +
        " · 관심사 연계 후보, 학점 귀속 확인",
      174,
      c[4] || 1,
      c,
    );
    break;
  }
  const focus = arr.map((t) => t.n).join(" + ");
  if (arr.length === 2) {
    const joint = TR.pair(arr[0].n, arr[1].n);
    if (joint.career)
      add(
        Math.max(from, 3),
        "학사제도",
        "두 트랙 진로 상담 · " + joint.career.slice(0, 60),
        focus + "의 공통 프로젝트와 필요한 역량을 전공설계 상담에서 질문하기",
        252,
        joint.page,
      );
  }
  const topic =
    arr
      .map(
        (t) =>
          [...t.courses]
            .filter((c) => tier(c) < 3)
            .sort((a, b) => relevant(b) - relevant(a))[0]?.[0],
      )
      .filter(Boolean)
      .join(" × ") || focus;
  add(
    0,
    "비교과",
    goal + " 관련 특강 찾기",
    "비교과 모집 공고에서 특강을 골라 관심 직무와 필요 역량 세 가지 정리",
    60,
  );
  add(
    1,
    "학사제도",
    focus + " 선택 요건 확인",
    "모집단위·전공 신청 기간과 선발 기준을 소속 학부에 확인",
    272,
  );
  add(
    2,
    "비교과",
    goal + " 소모임 탐색",
    "함께 공부할 주제 제안 · " + topic,
    60,
  );
  add(
    3,
    "교외활동",
    goal + " 직무 인터뷰",
    "현직자에게 필요한 역량과 과제 사례를 묻고 학습 계획 수정",
  );
  add(
    4,
    "비교과",
    focus + " 공모전 주제 설계",
    topic + " 관련 문제를 선정하고 팀 역할과 결과물 정의",
    60,
  );
  add(
    5,
    "교외활동",
    goal + " 포트폴리오 피드백",
    topic + " 결과물을 정리하고 직무 공고 3건과 비교",
  );
  add(
    6,
    "학사제도",
    "졸업요건과 미이수 내역 대조",
    focus + "의 전공 인증 및 교양·비교과 잔여 요건 확인",
    188,
  );
  add(
    7,
    "학사제도",
    "졸업사정 결과 확인",
    "졸업사정 일정과 누락 증빙 확인",
    189,
  );
  add(
    7,
    "교외활동",
    goal + " 지원 자료 완성",
    topic + "에서 맡은 역할과 결과를 사례 중심으로 정리",
  );
  return out.sort((a, b) => a.term - b.term);
}
function check(parent, title, on) {
  const label = el(parent, "label", "", "opt"),
    box = el(label, "input", "");
  box.type = "checkbox";
  box.checked = on;
  const span = el(label, "span", title);
  return { box, span };
}
const snapshot = () =>
  JSON.stringify([plan.rows, prof(), plan.vision, prefs(), A.value, B.value]);
$("generate").onclick = () => {
  preview.replaceChildren();
  const arr = [A.value, B.value].filter(Boolean).map(byName);
  if (!A.value || A.value === B.value) {
    el(
      preview,
      "p",
      "제1전공을 선택하고, 제2전공은 다른 전공으로 지정하세요.",
      "strip",
    );
    return;
  }
  const p = prefs(),
    stamp = snapshot(),
    goal =
      p.job ||
      TR.pair(A.value, B.value).career?.slice(0, 38) ||
      p.interests.slice(0, 2).join("·") ||
      A.value;
  if (!$("baseYear").value || !$("baseYear").validity.valid) {
    $("bookPanel").open = true;
    $("baseYear").focus();
    return;
  }
  const issues = [],
    rows = draft(arr, p.start, goal, issues),
    focus = arr.map((t) => t.n).join(" + ");
  const vision =
    "1년 차 · " +
    goal +
    " 분야의 첫 실무 과제에 도전하고 피드백을 기록한다.\n2~3년 차 · " +
    focus +
    "에서 배운 내용을 적용해 대표 프로젝트 두 건을 완성한다.\n4~5년 차 · " +
    goal +
    " 분야에서 팀 과제를 이끌고 성과와 개선점을 포트폴리오에 정리한다.";
  const scenario = lab.forAdvisor(A.value, B.value);
  const coursesOnly = TR.plus(A.value) && !B.value;
  const affected = TR.impact(scenario.v);
  const title = el(preview, "div", "", "row draftTitle");
  el(title, "h3", focus + " 학기 계획안");
  btn(title, "전공·시작 학기 바꾸기", () => $("majorA").focus());
  const intro = el(preview, "div", "", "draftIntro");
  el(intro, "b", terms[p.start] + "부터 살펴보세요");
  el(
    intro,
    "p",
    "관심 있는 것만 체크하고 한 학기만 담아 보세요. 전공은 그대로 유지돼요. 실제 수강신청은 학교에서 따로 해요.",
  );

  if (!coursesOnly && affected.moved.length)
    el(
      preview,
      "p",
      "전체 계획 저장 시 일반선택 전환 예상 " +
        affected.converted +
        "학점 · " +
        affected.moved.map((r) => r.task).join(", "),
      "ruleBad",
    );
  const gates = [...scenario.check.errors, ...scenario.check.notes];
  if (gates.length) {
    const box = el(
      preview,
      "div",
      "",
      scenario.check.errors.length ? "ruleBad" : "ruleInfo",
    );
    el(
      box,
      "b",
      coursesOnly
        ? "학과별 계획 · 트랙 정보는 유지"
        : scenario.check.errors.length
          ? "선택 제한 · 학기별 탐색만 가능"
          : "트랙 신청 전 확인",
    );
    gates.forEach((note) => el(box, "div", note));
    btn(box, "트랙 설계에서 조건 확인", () => lab.review(A.value, B.value));
  }
  const quickMsg = el(preview, "p", "");
  quickMsg.setAttribute("role", "status");
  el(
    preview,
    "small",
    "‘개설 미확인’은 그 학기에 수업이 열릴지, ‘선수 조건 미확인’은 먼저 들어야 할 수업이 있는지 학교에서 확인해야 한다는 뜻이에요.",
  );
  if (issues.length) {
    const omitted = el(preview, "details", "");
    el(
      omitted,
      "summary",
      "학기·선수 조건으로 제외한 과목 " + issues.length + "건",
    );
    issues.forEach((t) => el(omitted, "p", t));
  }
  for (const t of arr)
    if (!book.candidates(t).length)
      el(
        preview,
        "p",
        t.n + "의 배치 가능한 교과목이 없어 직접 추가해야 합니다.",
      );
  const phases = [
    "관심 분야 맛보기",
    "트랙 선택 준비",
    "전공 기초",
    "직무 검증",
    "융합 프로젝트",
    "포트폴리오",
    "졸업 준비",
    "진로 실행",
  ];
  const items = [];
  for (let i = p.start; i < 8; i++) {
    const stage = el(preview, "div", "", "stage"),
      old = plan.rows.filter((r) => r.term === i);
    el(
      stage,
      "strong",
      terms[i] + "　·　" + book.showTime(book.exact(i)) + "　·　" + phases[i],
    );
    if (old.length)
      el(
        stage,
        "small",
        "기존 " +
          old.length +
          "건 유지　" +
          old
            .slice(0, 3)
            .map((r) => r.task)
            .join(" · ") +
          (old.length > 3 ? " 외" : ""),
      );
    const list = rows.filter((r) => r.term === i);
    if (!list.length) el(stage, "small", "이 학기에 새로 담을 제안이 없어요.");
    for (const r of list) {
      const { box, span } = check(stage, r.kind + "　" + r.task, true);
      items.push({ box, r });
      el(
        span,
        "small",
        r.memo +
          (r.amount
            ? " · " + r.amount + "학점"
            : units(r.kind) === "학점"
              ? " · 학점 확인 필요"
              : ""),
      );
      if (r.kind === "전공" && book.info(book.course(r)).ref === 252)
        refBtn(span, 252, 147, "선수 근거 ↗");
      if (r.ref)
        refBtn(
          span,
          r.ref,
          r.page,
          r.kind === "전공" || r.ref === 174 ? "교과 출처 ↗" : "제도 안내 ↗",
        );
    }
  }
  const firstStage = preview.querySelector(".stage");
  const brief = el(firstStage, "div", "", "actions brief");
  const quick = btn(brief, "", () => {
    if (snapshot() !== stamp) {
      quickMsg.textContent = "계획이 바뀌었어요. 다시 미리 보세요.";
      return;
    }
    if (editing >= 0 || (!$("edit").hidden && $("task").value.trim())) {
      quickMsg.textContent =
        "학기 계획에서 입력 중인 활동을 먼저 저장하거나 취소하세요.";
      return;
    }
    const rows = items
      .filter((x) => x.r.term === p.start && x.box.checked)
      .map((x) => x.r);
    const next = { ...plan, rows: plan.rows.concat(rows), term: p.start };
    if (!rows.length || !valid(next) || !validExtra(next)) {
      quickMsg.textContent = "선택한 항목을 확인해 주세요.";
      return;
    }
    window.saveSuggestion(
      next,
      terms[p.start] +
        "에 " +
        rows.length +
        "건을 담았어요. 내 전공은 그대로예요.",
    );
    preview.replaceChildren();
  });
  quick.id = "saveFirst";
  quick.className = "primary";
  btn(brief, "남은 학기도 보기 ↓", () => {
    const below = firstStage.nextElementSibling;
    if (below) below.scrollIntoView({ block: "start" });
  });
  el(preview, "h3", "졸업 후 5년 · 제안");
  el(preview, "div", vision, "strip");
  const unsupported = (coursesOnly ? [] : [prof().first, prof().second]).filter(
    (n) => n && ![A.value, B.value].includes(n),
  );
  const consent = unsupported.length
    ? check(
        preview,
        "기존 " +
          unsupported.join(" · ") +
          " 대신 " +
          focus +
          " 전공으로 변경합니다.",
        false,
      ).box
    : null;
  const use = check(
    preview,
    plan.vision ? "기존 5년 계획을 위 제안으로 교체" : "5년 계획도 함께 저장",
    !plan.vision,
  ).box;
  el(
    preview,
    "small",
    coursesOnly
      ? "기존 전공, 학번과 5년 계획은 그대로 두고 선택한 활동만 추가해요."
      : "선택한 전공과 관심사를 저장하고 체크한 항목만 계획 상태로 추가합니다. 기존 활동의 전공 귀속과 이수 상태는 유지됩니다.",
  );
  if (coursesOnly) use.parentElement.hidden = true;
  const bar = el(preview, "div", "", "actions"),
    msg = el(preview, "p", "");
  msg.setAttribute("role", "status");
  const apply = btn(bar, "", () => {
    if (!coursesOnly && scenario.check.errors.length) {
      msg.textContent = scenario.check.errors.join(" ");
      return;
    }
    if (consent && !consent.checked) {
      msg.textContent = "기존 전공 변경 여부를 확인하세요.";
      return;
    }
    if (editing >= 0 || (!$("edit").hidden && $("task").value.trim())) {
      msg.textContent = "수정 중인 활동을 먼저 저장하거나 취소하세요.";
      return;
    }
    if (snapshot() !== stamp) {
      msg.textContent = "계획이 바뀌었습니다. 로드맵을 다시 생성하세요.";
      return;
    }
    const selected = items.filter((x) => x.box.checked).map((x) => x.r);
    for (const r of selected.filter((x) => x.kind === "전공")) {
      const missing = book.missing(
        book.course(r),
        r.term,
        plan.rows.concat(selected),
      );
      if (missing.length) {
        msg.textContent =
          r.task +
          " 저장 전 이전 학기 선수과목을 선택하세요 · " +
          missing.join(", ");
        return;
      }
    }
    const next = {
      ...plan,
      ...(coursesOnly
        ? {}
        : { advisor: p, profile: scenario.v, trackContext: scenario.c }),
      term: selected[0]?.term ?? p.start,
      rows: plan.rows.concat(selected),
      vision: !coursesOnly && use.checked ? vision : plan.vision,
    };
    if (!valid(next) || !validExtra(next)) {
      msg.textContent =
        "계획 형식과 활동 수를 확인하세요. 기존 계획은 유지됩니다.";
      return;
    }
    window.saveSuggestion(
      next,
      (coursesOnly ? "학과 활동 추가 · " : "내 전공 저장 · ") +
        focus +
        "　계획 " +
        selected.length +
        "건 추가",
    );
    preview.replaceChildren();
    $("counts").textContent =
      "로드맵 " +
      selected.length +
      "건 추가 · 기존 " +
      (next.rows.length - selected.length) +
      "건 유지 · " +
      $("status").textContent;
  });
  apply.className = "primary";
  apply.id = "applyDraft";
  apply.disabled = !coursesOnly && !!scenario.check.errors.length;
  function count() {
    const n = items.filter((x) => x.r.term === p.start && x.box.checked).length;
    quick.disabled = !n;
    quick.textContent = n
      ? terms[p.start] + "만 담기 · " + n + "건"
      : "이번 학기에 선택한 항목 없음";
    apply.textContent =
      (coursesOnly ? "학과 활동만 담기 · " : "내 전공 저장 · 선택한 ") +
      items.filter((x) => x.box.checked).length +
      "건 추가";
  }
  items.forEach((x) => (x.box.onchange = count));
  count();
  btn(bar, "전체 선택 / 해제", () => {
    const on = items.some((x) => !x.box.checked);
    items.forEach((x) => (x.box.checked = on));
    count();
  });
  preview.tabIndex = -1;
  preview.focus({ preventScroll: true });
  preview.scrollIntoView({ block: "start" });
};
let last, lastProfile;
return () => {
  if (last === plan && lastProfile === JSON.stringify(prof())) {
    reset();
    return;
  }
  lastProfile = JSON.stringify(prof());
  last = plan;
  const p = plan.advisor || {};
  book.sync();
  job.value = typeof p.job === "string" ? p.job.slice(0, 48) : "";
  choices.forEach((b) =>
    b.setAttribute(
      "aria-pressed",
      Array.isArray(p.interests) && p.interests.includes(b.textContent),
    ),
  );
  scope.value = programs.some((t) => t.dept === p.scope) ? p.scope : "";
  start.selectedIndex =
    Number.isInteger(p.start) && p.start >= 0 && p.start < 8
      ? p.start
      : Math.min(
          7,
          1 +
            Math.max(
              -1,
              ...plan.rows
                .filter((r) => ["완료", "인정"].includes(r.state))
                .map((r) => r.term),
            ),
        );
  A.value = byName(prof().first)?.n || "";
  B.value = byName(prof().second)?.n || "";
  reset();
  if ([prof().first, prof().second].some((n) => n && !byName(n)))
    note.textContent =
      "기존 전공 중 가이드북에 없는 항목이 있습니다. 적용하면 선택한 전공으로 변경됩니다.";
};
