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
// A and B mirror the pair chosen on the track screen.
const A = { value: "" },
  B = { value: "" },
  scope = $("scope"),
  start = $("begin"),
  job = $("job"),
  preview = $("preview"),
  cards = $("ranks"),
  note = $("rankNote");
let searched = false;
const forgetSuggestion = () => reset();
const featured = [
  "웹 개발",
  "데이터·AI",
  "영상·콘텐츠",
  "경영·창업",
  "예술·공연",
];
const choices = [...new Set([...featured, ...Object.keys(groups)])].map(
  (label) => {
    const b = btn($("signals"), label, () => {
      b.setAttribute("aria-pressed", b.getAttribute("aria-pressed") !== "true");
      forgetSuggestion();
      rememberExplore(false);
      // After the first search, keep results in step with the chosen interests.
      if (searched && (interests().length || job.value.trim())) suggest();
    });
    b.prepend(visuals.art(visuals.subject(label)));
    b.setAttribute("aria-pressed", "false");
    return b;
  },
);
const toggleChoices = btn($("signals"), "더 보기", () => {
  const expanded = toggleChoices.getAttribute("aria-expanded") !== "true";
  toggleChoices.setAttribute("aria-expanded", String(expanded));
  $("signals").classList.toggle("expanded", expanded);
  toggleChoices.textContent = expanded ? "접기" : "더 보기";
  $("foldChoices").hidden = !expanded;
  updateFold();
});
$("foldChoices").onclick = () => {
  toggleChoices.click();
  toggleChoices.focus();
};
function updateFold() {
  $("foldChoices").textContent = "접기 · " + interests().length + "개 선택";
}
const draftKey = "naedabugi.explore." + location.pathname;
function rememberExplore(results) {
  try {
    sessionStorage.setItem(draftKey, JSON.stringify({
      job: job.value, scope: scope.value, interests: interests(), results
    }));
  } catch {}
}
window.resumeExplore = () => {
  let draft;
  try { draft = JSON.parse(sessionStorage.getItem(draftKey)); } catch {}
  if (!draft || !Array.isArray(draft.interests) || typeof draft.job !== "string") return;
  job.value = draft.job.slice(0,48);
  if ([...scope.options].some(o => o.value === draft.scope)) scope.value = draft.scope;
  choices.forEach(b => b.setAttribute("aria-pressed", draft.interests.includes(b.textContent)));
  reset();
  if (draft.results) $("rankNow").click();
};
toggleChoices.setAttribute("aria-expanded", "false");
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
function interestParts() {
  const clean = job.value
    .trim()
    .replace(/^(저는|제가|나는|난|저도)\s*/, "")
    .replace(/[.!?。]+$/, "")
    // "코딩은 좋은데 전공은 모르겠어요" is still an interest in coding.
    .replace(
      /\s*(?:은|는|이|가|을|를)?\s*(?:좋은데|좋지만|좋아하는데|좋아하지만)\s.*(?:모르|몰라|고민|못\s*정).*$/,
      "",
    );
  return clean
    .split(
      /\s*(?:,|·|\/|(?:이나|이랑|랑)(?=\s|그림|코딩)|\s및\s|\s그리고\s|(?<!학)[과와](?=\s|그림|코딩)(?!\s*(?:관련|진로|수업|전공|추천))|하고(?=\s+(?!싶)))\s*/,
    )
    .map((s) =>
      s
        .trim()
        .replace(
          /\s*(?:을|를|이|가|에)?\s*(?:그리는\s*게|하는\s*게)?\s*(?:되고\s*싶어요|하고\s*싶어요|배우고\s*싶어요|좋아해요|좋아요|관심\s*있어요)$/,
          "",
        )
        .replace(/^컴퓨터공학(부|과)?$/, "컴공")
        .replace(/^프로그래머$/, "코딩")
        .replace(/^(컴퓨터|코딩|디자인|데이터)\s*(쪽|분야|관련)$/, "$1")
        .replace(
          /^(앱|어플|웹|웹사이트|홈페이지)(을|를)?\s*(만들기|만드는\s*(것|거|일)|만들고\s*싶어요)$/,
          (_, thing) => (/앱|어플/.test(thing) ? "앱 개발" : "웹 개발"),
        )
        .replace(/^그림\s*그리기$/, "그림")
        .replace(/\bai\b/gi, "인공지능")
        .trim(),
    )
    .filter(Boolean);
}
const interestTerm = () => canon(interestParts().join(" "));
const negative = /싫|원하지않|안하고싶|하고싶지않|별로|빼고|제외/,
  engineeringOnly =
    /^(?:저는|나는|난|제가)?(?:공대|공과대학|it공과대학)(?:생|에|만|다니|들어|인데|입니다|예요|1학년|신입생|$)/;
// Words that say nothing about a field, such as "돈 많이 버는 직업".
const vague =
  /^(직업|직장|직종|일|일자리|돈|많이|버는|벌기|벌고|좋은|안정적인|유망한|잘|나가는|취업|취직|취업률|높은|연봉|진로|전공|트랙|학과|분야|관련|만들기|만드는|만들고|하기|되기|사람|것|거|곳|회사)$/;
const synonyms = new Map([
  ["선생님", ["한국어교육", "교사", "교육"]],
  ["교사", ["한국어교육", "교육"]],
  ["코딩", ["프로그래밍", "소프트웨어", "웹개발"]],
  ["컴공", ["컴퓨터", "소프트웨어", "프로그래밍"]],
  ["컴퓨터", ["소프트웨어", "프로그래밍"]],
  ["그림", ["일러스트", "시각디자인", "회화", "드로잉"]],
  ["그리기", ["드로잉", "회화", "일러스트"]],
  ["유튜버", ["영상", "방송"]],
  ["유튜브", ["영상", "방송"]],
  ["크리에이터", ["영상", "방송"]],
  ["요리", ["외식", "조리", "식음료"]],
  ["요리사", ["외식", "조리", "식음료"]],
  ["셰프", ["외식", "조리", "식음료"]],
]);
function keywords() {
  const words = new Map();
  if (negative.test(canon(job.value)) || engineeringOnly.test(canon(job.value)))
    return words;
  const add = (s, w = 1) => {
    const k = canon(s);
    if (
      k &&
      !vague.test(k) &&
      !/^(하고|게|그리는|하는|저는|제가|싶어요|좋아요|하고싶어요)$/.test(k)
    )
      words.set(k, Math.max(words.get(k) || 0, w));
  };
  interests().forEach((label) =>
    groups[label].split(" ").forEach((s) => add(s)),
  );
  const raw = interestTerm();
  for (const part of interestParts())
    for (const k of synonyms.get(canon(part)) || []) add(k, 2);
  interestParts()
    .join(" ")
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
// Plain nouns the student typed that no major's material mentions.
function unmatched() {
  const parts = interestParts().join(" ").split(/[^가-힣a-zA-Z0-9]+/).filter(Boolean);
  if (parts.length < 2 || parts.length > 3) return [];
  return parts.filter((s) => {
    const k = canon(s);
    return (
      k.length > 1 &&
      !vague.test(k) &&
      !synonyms.has(k) &&
      !/[기는은을를이가요고서게에]$/.test(k) &&
      !Object.values(groups).join(" ").split(" ").some((g) => k.includes(canon(g))) &&
      !programs.some((t) =>
        [t.n, t.jobs, t.skills, unitOf(t.n), ...t.courses.map((c) => c[0])].some((x) =>
          wordHit(x, k),
        ),
      )
    );
  });
}
function ranked() {
  const keys = keywords(),
    done = plan.rows.filter(
      (r) =>
        r.kind === "전공" &&
        (!facultyExample(r) || r.transcriptChecked === true) &&
        ["인정", "완료"].includes(r.state),
    );
  return programs
    .map((t) => {
      const liked =
        !job.value.trim() &&
        !interests().length &&
        Object.entries(plan.explore?.done || {}).some(
          ([i, v]) =>
            v?.like === 0 && experienceData[i]?.choices?.[v.pick]?.[1] === t.n,
        );
      let score = liked ? 5 : 0;
      const reasons = [],
        hits = [];
      if (liked) reasons.push("1분 체험에서 더 해보고 싶다고 한 분야");
      for (const [k, w] of keys) {
        const c = t.courses.find((c) => wordHit(c[0], k));
        const line = t.jobs
          .split(/\n|\s{3,}/)
          .find((l) => wordHit(l, k));
        const match = wordHit(t.n, k)
          ? [5, "전공명 · " + k]
          : line
            ? [4, "진로 · " + line.trim().replace(/^[•·▪-]\s*/, "").slice(0, 95)]
            : c
              ? [3, "교과 · " + c[0]]
              : wordHit(t.skills, k)
                ? [2, "역량 · " + k]
                : null;
        if (match) {
          score += w * match[0];
          hits.push(k);
          reasons.push(match[1]);
        }
        // The school's own grouping: "컴퓨터" belongs to 컴퓨터공학부 first.
        if (wordHit(unitOf(t.n), k)) {
          score += w * 3;
          if (!match) hits.push(k);
          reasons.push("학부 · " + unitOf(t.n));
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
            .map((r) => canon(originalCourse(r) || r.task)),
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
let pairKey = "",
  previewStamp = "";
window.syncPair = (v, c) => {
  const key = JSON.stringify([v, c]);
  if (key === pairKey) return;
  pairKey = key;
  A.value = byName(v.first)?.n || "";
  B.value = byName(v.second)?.n || "";
  invalidate();
};
$("openPlan").onclick = () => {
  go(2);
  lab.choose();
};
function invalidate() {
  preview.replaceChildren();
  $("pairHint").replaceChildren();
  labelPlan();
}
// One button, named after the semester it opens.
function labelPlan() {
  $("generate").disabled = !A.value;
  $("generate").textContent =
    terms[start.selectedIndex] +
    (lab.forAdvisor(A.value, B.value).check.errors.length
      ? " 준비 활동 미리 보기"
      : " 계획 미리 보기");
  // One main action at a time: make the plan, then save it.
  $("generate").classList.toggle("primary", !preview.children.length);
  $("trackDetail").classList.toggle("previewing", !!preview.children.length);
}
const summary = $("interestSummary");
$("showInterests").onclick = () => $("rankNow").click();
summary.querySelector("button").onclick = () => {
  choices.forEach(b => b.setAttribute("aria-pressed", "false"));
  reset();
  rememberExplore(false);
  if (searched && job.value.trim()) suggest();
  choices[0].focus();
};
function reset() {
  const selected = interests();
  updateFold();
  summary.hidden = !selected.length;
  summary.querySelector("span").textContent = selected.length
    ? "관심 분야 " + selected.length + "개 선택"
    : "";
  note.replaceChildren();
  cards.replaceChildren();
  $("pairOptions").replaceChildren();
  $("matchingPairs").open = false;
  $("rankHelp").hidden = true;
  $("advisor").classList.toggle("ranked", !!scope.value);
}
job.oninput = scope.onchange = () => {
  forgetSuggestion();
  if (searched && !job.value.trim() && interests().length) return suggest();
  rememberExplore(false);
};
job.addEventListener("keydown", (e) => {
  if (e.key === "Escape" && !e.isComposing && job.value) {
    job.value = "";
    reset();
    rememberExplore(false);
    if (searched && interests().length) suggest();
  }
  if (e.key === "Enter" && !e.isComposing && e.keyCode !== 229) {
    e.preventDefault();
    $("rankNow").click();
  }
});
start.onchange = invalidate;
$("pairRules").onclick = () => readDoc(272);
$("advisorStart").onclick = () => {
  if (byName(prof().first)) {
    // Another pair may be open on the track screen; plan the saved one.
    lab.review(prof().first, byName(prof().second)?.n || "");
    $("generate").click();
    return;
  }
  // A track tried earlier is a better start than the empty question.
  const tried = byName(plan.recentSearch?.first)?.n;
  if (tried && plan.rows.length) {
    lab.review(tried, byName(plan.recentSearch.second)?.n || "");
    $("generate").click();
    return;
  }
  // Nothing chosen yet, so start from the interest question.
  go(5);
  window.scrollTo(0, 0);
  job.focus({ preventScroll: true });
};
window.findPrograms = (query, run = false) => {
  if (run) {
    go(5);
    job.value = query;
    scope.value = "";
    $("rankNow").click();
    note.scrollIntoView({ block: "center" });
    return;
  }
  const old = job.value;
  try {
    job.value = query;
    return ranked().filter((t) => t.hits.length).length;
  } finally {
    job.value = old;
  }
};
function alternatives(rankings) {
  const context = lab.current(),
    first = A.value || prof().first;
  const candidates = rankings.filter(
    (t) =>
      t.hits.length &&
      t.n !== first &&
      // These departments are outside the track system.
      !TR.plus(t.n) &&
      (!scope.value || scope.value === t.dept),
  );
  if (!candidates.length) return;
  const box = el(note, "div", "");
  el(
    box,
    "b",
    (first ? first + "과 함께 볼 " : "") +
      "제2트랙 후보 · 내 전공은 그대로예요",
  );
  for (const t of candidates.slice(0, 3)) {
    const v = { ...prof(), first, second: t.n };
    const check = TR.inspect(v, context);
    const why = first
      ? check.errors[0] || check.notes[0] || "조합 검토 가능"
      : "제1트랙을 고르면 조건을 확인할 수 있어요.";
    el(box, "p", t.n + " · " + why);
    btn(box, "조합 확인 · " + t.n, () => lab.review(first, t.n, true));
  }
}
function suggest() {
  rememberExplore(true);
  searched = true;
  forgetSuggestion();
  const raw = canon(job.value),
    term = interestTerm();
  note.className = "strip";
  if (negative.test(raw)) {
    el(note, "b", "이 분야를 빼고 다른 활동을 볼까요?");
    el(
      note,
      "p",
      "지금 입력은 추천 점수에 넣지 않았어요. 저장된 전공은 그대로예요.",
    );
    btn(note, "다른 활동 체험하기", () => window.openPractice());
    btn(note, "다시 입력", () => {
      job.value = "";
      forgetSuggestion();
      rememberExplore(false);
      job.focus();
    });
    return;
  }
  if (engineeringOnly.test(raw)) {
    el(note, "b", "공대에서 뭘 해볼지 같이 찾아봐요");
    el(
      note,
      "p",
      "생활 속 문제 하나를 풀고 다음 활동을 골라요.",
    );
    btn(note, "공대 1분 체험", () => window.openPractice()).className = "primary practiceStart";
    el(note,"small",window.firstPracticeName?.() || "").id = "practiceHint";
    btn(note, "학부로 조건 확인", () => go(2));
    return;
  }
  const rankings = ranked();
  const preferences = new Map(
    rankings
      .filter((t) => t.score && (!scope.value || scope.value === t.dept))
      .map((t) => [t.n, t.score]),
  );
  if (preferences.size)
    lab.recommend($("pairOptions"), prof(), lab.current(), preferences);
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
  const unsure =
    /^(아직)?(잘)?모르겠|^몰라/.test(term) ||
    (!results.length &&
      !rankings.some((t) => t.score) &&
      /모르|몰라|못정|못고|고민|미정/.test(raw));
  function practice() {
    const b = btn(note, "1분 체험하기", () => window.openPractice());
    b.className = "primary practiceStart";
  }
  function examples() {
    for (const q of ["웹 개발자", "문화 콘텐츠", "데이터 분석"])
      btn(note, q, () => {
        job.value = q;
        scope.value = "";
        $("rankNow").click();
      });
  }
  // Adult-learner departments are not track candidates, so they are only named.
  function teaching() {
    const name = "한국어교육트랙";
    if (!/^(선생님|교사)$/.test(term)) return false;
    el(
      note,
      "p",
      "교육 관련 수업을 찾아봤어요. 교원 자격 취득 조건은 학과에 확인하세요.",
    );
    const track = rankings.find((t) => t.n === name);
    if (track && !results.includes(track))
      btn(note, name + " 자료 보기 · 현재 제1트랙 후보 밖", () =>
        readDoc(252, track.p),
      );
    return true;
  }
  function mentionPlus() {
    const found = rankings.find((t) => TR.plus(t.n) && t.hits.length);
    if (
      !found ||
      scope.value ||
      TR.plus(lab.current().entryUnit) ||
      found.score <= (results[0]?.score || 0)
    )
      return;
    el(
      note,
      "p",
      found.n + "도 관련 있어요. 미래플러스대학 입학생을 위한 학과예요.",
    );
    btn(note, "학과 자료 보기", () => readDoc(252, found.p));
  }
  if (!results.length || unsure) {
    const constrained = rankings.some((t) => t.score);
    note.textContent = unsure
      ? "아직 결정하지 않아도 돼요."
      : constrained
        ? "현재 범위와 소속 조건에서 제1트랙 후보가 없어요."
        : job.value.trim() || interests().length
          ? "‘" +
            job.value.trim().slice(0, 20) +
            "’ 검색 결과에서 관련 전공을 찾지 못했어요. 비슷한 일이나 관심사로 찾아보세요."
          : "관심 기록이 없어요. 예시 하나를 고르거나 체험부터 해보세요.";
    if (!unsure && constrained) {
      alternatives(rankings);
      if (!teaching()) mentionPlus();
    }
    const courseCount =
      raw &&
      !unsure &&
      catalog.filter((c) => [c[0], c[1], c[7]].some((t) => wordHit(t, raw)))
        .length;
    if (courseCount)
      btn(note, "수업 " + courseCount + "건 보기", () => {
        const q = job.value;
        $("clearQuery").click();
        $("cq").value = q;
        go(1);
      });
    if (!raw && Object.keys(plan.practice || {}).length) {
      note.textContent =
        "체험 답을 저장해 뒀어요. 직접 해본 활동과 다음 제안을 확인하세요.";
      btn(note, "체험 결과 이어보기", window.openPractice);
      return;
    }
    if (unsure || !raw) {
      const entry = Object.entries(plan.explore?.done || {}).find(
        ([, d]) => d.like === 1,
      );
      if (entry) {
        const choice = experienceData[entry[0]]?.choices?.[entry[1].pick];
        const c = catalog.find(
          (c) =>
            c[1] === choice?.[1] && c[3] === 252 && !c[2].includes("교수진"),
        );
        note.textContent =
          "아직 결정하지 않아도 돼요. 체험을 기억해 뒀어요. 미정인 답은 추천 점수에 넣지 않아요.";
        if (c)
          btn(note, "체험 예시 수업 · " + c[0], () =>
            window.seeCourse(c[1], c[0], currentTerm()),
          );
      }
    }
    if (!constrained || unsure) practice();
    if (constrained && !unsure) btn(note, "소속 조건 확인", () => go(2));
    examples();
    return;
  }
  const missing = unmatched();
  note.textContent =
    (missing.length
      ? "‘" + missing.join("’, ‘") + "’에 맞는 전공은 없어요. 나머지 단어로 찾았어요. "
      : "") +
    "일치한 " +
    results.length +
    "개 전공 중 " +
    Math.min(3, results.length) +
    "개";
  if (!teaching()) mentionPlus();
  if (term === "개발자") {
    el(
      note,
      "p",
      "개발자는 여러 분야의 직무에 쓰여요. 어떤 일을 만들고 싶나요?",
    );
    for (const q of ["웹 개발자", "앱 개발자", "콘텐츠"])
      btn(note, q, () => {
        job.value = q;
        $("rankNow").click();
      });
    btn(note, "아직 모르겠어요", () => $("toStart").click());
  }
  const parts = interestParts();
  if (parts.length > 1) {
    el(
      note,
      "p",
      parts.join(" + ") +
        " 함께 탐색 중 · 하나씩 살펴보려면 관심사를 선택하세요.",
    );
    for (const part of new Set(parts))
      btn(note, part + "만 보기", () => {
        job.value = part;
        $("rankNow").click();
      });
  }
  const ai = term.includes("인공지능");
  if (ai)
    el(
      note,
      "p",
      "AI와 인공지능은 같은 검색이에요. 수업과 진로에서 일치한 표현에 따라 점수가 달라져요. 외국인 전용 등 지원 대상 제한을 먼저 확인하세요.",
    );
  const broad =
    ai ||
    parts.length > 1 ||
    ["코딩", "컴공", "그림", "그리기", "개발자"].includes(interestTerm());
  if (broad && !ai && parts.length === 1) {
    const art = /그림|그리기/.test(job.value);
    el(
      note,
      "p",
      art
        ? "그림으로 이야기를 전하거나 화면을 디자인하는 분야부터 살펴보세요."
        : "웹사이트를 만들거나 프로그램을 작성하는 분야부터 살펴보세요.",
    );
    if (term !== "개발자") {
      for (const word of art
        ? ["일러스트", "시각디자인"]
        : ["웹 개발자", "소프트웨어"])
        btn(note, word, () => {
          job.value = word;
          $("rankNow").click();
        });
      const word = art
        ? "디자인"
        : interestTerm() === "코딩" && !job.value.includes("프로그래머")
          ? "코딩"
          : "컴퓨터프로그래밍";
      btn(note, word + " 수업 보기", () => {
        $("clearQuery").click();
        $("cq").value = word;
        go(1);
      });
    }
  }
  const usedExamples = new Set();
  function drawCard(t) {
    const card = el(cards, "div", "");
    card.dataset.name = t.n;
    card.append(visuals.art(visuals.subject(t.n)));
    card.tabIndex = -1;
    el(card, "b", t.n);
    if (ai)
      el(
        card,
        "small",
        (TR.global(t.n)
          ? "대상 제한 · 소속 확인 필요"
          : "일반 후보 · 신청 조건 확인") +
          " / " +
          (/인공지능|\bAI\b/i.test(t.n)
            ? "전공명 일치"
            : "관련 수업·진로 기준"),
      );
    const lessons = [
      ...new Set(
        t.courses
          .filter((c) => !/캡스톤|종합설계|졸업작품|포트폴리오/.test(c[0]))
          .map((c) => [c[0], book.info(c).slots[0] ?? 9])
          .sort((x, y) => x[1] - y[1])
          .map(([n]) => n),
      ),
    ].slice(0, 3);
    const job = t.reasons.find((r) => r.startsWith("진로 · "));
    if (job) {
      const examples = job.slice(5).split(/[,，·ㆍ;]| 및 /).map((s) => s.trim()).filter(Boolean);
      const example = examples.find((s) => t.hits.some((hit) => wordHit(s, hit)));
      // Keep a whole phrase. Long paragraphs remain in the evidence.
      if (example && example.length <= 24)
        el(card, "p", "진로 · " + example, "rankLead");
      else if (t.hits.length)
        el(card, "p", "관련 키워드 · " + t.hits[0], "rankLead");
    }
    if (lessons.length) {
      const example = visuals.exercise(t.n, lessons[0]);
      const line = usedExamples.has(example) ? "대표 수업 · " + lessons[0] : "활동 예시 · " + example;
      usedExamples.add(example);
      el(card, "p", line, "rankCourses");
    }
    const why = el(card, "details", "", "rankReasons");
    el(why, "summary", "더 보기 (일치 점수 " + t.score + "점)");
    el(why, "small", t.col);
    if (lessons.length) el(why, "small", "수업 · " + lessons.join(", "));
    if (job && !t.reasons.slice(0, 3).includes(job)) el(why, "small", job);
    for (const r of t.reasons.slice(0, 3)) el(why, "small", r);
    if (t.hits.length) el(why, "small", "일치한 표현 · " + t.hits.join(", "));
    const limits = TR.inspect(
      { ...prof(), first: t.n, second: "", route: "융합전공Ⅰ" },
      lab.current(),
    );
    if (TR.global(t.n))
      el(card, "small", "외국인 대상 · 소속 확인 필요", "rankWarning");

    el(why, "small", limits.notes.join(" ") || "소속과 신청 시기 확인 필요");
    refBtn(why, 252, t.p, "졸업 후 진로");
    refBtn(why, 252, t.p + 1, "역량·교과 근거");
    const bar = el(card, "div", "", "actions");
    const first = A.value || prof().first;
    if (first && first !== t.n)
      btn(bar, first === prof().first ? "내 트랙과 함께 보기" : first + "과 비교", () =>
        lab.review(first, t.n, true),
      ).className = "checkEligibility";
    btn(bar, "이 트랙 고르기", () => {
      lab.review(t.n, "", true);
      if (!$("entryUnit").value) $("entryUnit").focus();
    }).className = "checkEligibility";
  }
  if (job.value.trim() || interests().length || scope.value) {
    const filters = el(note,"div","","resultConditions");
    const remove = (label, clear) => {
      const chip = btn(filters,label+" ×",()=>{
        clear();
        if (job.value.trim() || interests().length) $("rankNow").click();
        else {
          reset();
          rememberExplore(false);
          job.focus();
        }
      });
      chip.setAttribute("aria-label",label+" 조건 해제");
    };
    if(job.value.trim()) remove(job.value.trim(),()=>job.value="");
    for(const choice of choices.filter(b=>b.getAttribute("aria-pressed")==="true"))
      remove(choice.textContent,()=>choice.setAttribute("aria-pressed","false"));
    if(scope.value) remove(scope.value,()=>scope.value="");
    note.prepend(filters);
  }
  results.slice(0, 3).forEach(drawCard);
  if (results.length > 3) {
    const more = btn(
      note,
      "일치한 전공 " + results.length + "개 모두 보기",
      () => {
        if (cards.children.length === 3) {
          results.slice(3).forEach(drawCard);
          const firstNew = cards.children[3];
          firstNew.focus({ preventScroll: true });
          firstNew.scrollIntoView({ block: "start" });
          btn(cards.lastElementChild, "추가 후보 접기", () =>
            more.click(),
          ).className = "label";
          more.textContent = "처음 3개만 보기";
          more.setAttribute("aria-expanded", "true");
          note.firstChild.textContent =
            "일치한 " +
            results.length +
            "개 전공 전체 · 관심사와 이수 기록 기준";
        } else {
          while (cards.children.length > 3) cards.lastElementChild.remove();
          more.textContent = "일치한 전공 " + results.length + "개 모두 보기";
          more.setAttribute("aria-expanded", "false");
          more.focus();
          more.scrollIntoView({ block: "center" });
          note.firstChild.textContent =
            "일치한 " +
            results.length +
            "개 전공 중 3개 · 관심사와 이수 기록 기준";
        }
      },
    );
    more.setAttribute("aria-expanded", "false");
    more.setAttribute("aria-controls", "ranks");
  }
  if (lab.current().entryUnit && A.value)
    alternatives(rankings.filter((t) => !results.includes(t)));
  const tied = results[1]?.score === results[0].score || broad;
  if (tied) el(note, "p", "점수가 같으면 순서는 적합도 차이가 아니에요.");
  if (TR.global(results[0].n))
    el(note, "p", "대상 제한이 있는 학과예요. 소속을 먼저 확인하세요.");
  $("rankHelp").hidden = false;
  $("advisor").classList.add("ranked");
}
$("rankNow").onclick = suggest;
function draft(arr, from, goal, issues) {
  const out = [],
    keys = [...keywords().keys()];
  const relevant = (c) => keys.filter((k) => wordHit(c[0], k)).length;
  const tier = (c) =>
    /캡스톤|종합설계|졸업작품|IPP|포트폴리오/i.test(c[0])
      ? 3
      : /기초|개론|원론|입문|이해/.test(c[0])
        ? 0
        : /심화|고급|프로젝트/.test(c[0])
          ? 2
          : 1;
  const add = (term, kind, task, memo, ref, page = 1, c) => {
    if (
      term < from ||
      [...plan.rows, ...out].some((r) =>
        c ? same(r, c) : r.kind === kind && canon(r.task) === canon(task),
      )
    )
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
            courseName: c[0],
            sourceTime: book.exact(term),
            major: kind === "전공" ? c[1] : "",
            area: "미지정",
            code: c[7]?.split(" ")[0] || "",
          }
        : {}),
    });
  };
  add.rows = out;
  for (const t of arr) book.schedule(t, from, tier, relevant, add, issues);
  // Every freshman takes these, whichever track is being previewed.
  if (!from && String(book.base()) === prof().year)
    for (const c of requiredCourses(...arr.map((t) => t.n)).filter(
      autoEnrolled,
    ))
      add(0, "교양", c[0], requiredMemo(c), 252, 171, c);
  // A second-semester start: what is still unrecorded, then courses listed for it.
  if (from === 1 && String(book.base()) === prof().year) {
    for (const c of requiredCourses(...arr.map((t) => t.n)))
      add(
        1,
        "교양",
        c[0],
        "교양필수 · 1학기에 들었다면 빼세요 · 듣는 학기와 학점은 학교에서 확인",
        252,
        autoEnrolled(c) ? 171 : 9,
        c,
      );
    if (!out.some((r) => r.term === 1 && r.kind === "전공"))
      for (const c of catalog
        .filter((c) => c[3] === 174 && c[2] === "선필교" && book.allowed(c, 1))
        .sort((x, y) => relevant(y) - relevant(x))
        .slice(0, 3))
        add(
          1,
          "교양",
          c[0],
          book.label(c, 1) + " · 융합교과 · 골라 듣는 교양, 인정 영역 확인",
          174,
          c[4] || 1,
          c,
        );
  }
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
        " · 관심사 연계 후보, 어느 학점으로 인정되는지 확인",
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
    goal.replace(/\s*관련$/, "") + " 관련 특강 찾기",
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
    goal.replace(/\s*(관련|분야)$/, "") + " 분야에 지원할 자기소개서 쓰기",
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
// Ranking depends on the records and conditions, not on the pair being tried.
const recordStamp = () => JSON.stringify([plan.rows, prof(), plan.trackContext]);
const snapshot = () =>
  JSON.stringify([plan.rows, prof(), plan.vision, prefs(), A.value, B.value]);
$("generate").onclick = () => {
  preview.replaceChildren();
  labelPlan();
  const arr = [A.value, B.value].filter(Boolean).map(byName);
  if (!A.value) return;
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
  const coursesOnly = scenario.restricted || (TR.plus(A.value) && !B.value);
  const affected = TR.impact(scenario.v);
  const title = el(preview, "div", "", "row draftTitle");
  el(title, "h3", focus + " 학기 계획안");
  btn(title, "미리 보기 닫기", () => {
    invalidate();
    $("generate").focus();
  });
  const intro = el(preview, "div", "", "draftIntro");
  el(intro, "b", terms[p.start] + "부터 살펴보세요");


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
  if (scenario.restricted)
    gates.unshift(
      "소속과 대상 자격을 확인하기 전에는 관심 활동만 담을 수 있어요.",
    );
  if (gates.length) {
    const box = el(
      preview,
      "div",
      "",
      scenario.check.errors.length ? "ruleBad" : "ruleInfo",
    );
    const important = gates.filter(
      (n) => scenario.check.errors.includes(n) || /B0|제한|자격|불가/.test(n),
    );
    if (important.length || coursesOnly)
      el(
        box,
        "b",
        coursesOnly
          ? "학과 수업만 계획해요. 저장한 트랙은 그대로예요."
          : scenario.check.errors.length
            ? "선택 제한 · 학기별 탐색만 가능"
            : "트랙 신청 전 확인",
      );
    const headsUp = ". 성적 확정 전에는 예비 지망도 준비하세요.";
    important.forEach((n) => el(box, "div", n.replace(headsUp, "")));
    if (important.some((n) => n.includes(headsUp)))
      el(box, "small", "성적 확정 전에는 예비 지망도 준비하세요.");
    const rest = gates.filter((n) => !important.includes(n));
    if (rest.length) {
      const d = el(box, "details", "");
      el(
        d,
        "summary",
        (important.length || coursesOnly
          ? "추가 확인 사항 "
          : "트랙 신청 전 확인할 것 ") +
          rest.length +
          "개",
      );
      rest.forEach((n) => el(d, "p", n));
    }
    btn(box, "조건과 학점 확인", () => {
      invalidate();
      $("gradeOptions").open = true;
      $("conditionTitle").focus({ preventScroll: true });
      $("conditionTitle").scrollIntoView({ block: "start" });
    });
  }
  const quickMsg = el(preview, "p", "");
  quickMsg.setAttribute("role", "status");
  // Said once here instead of on every course.
  const repeated = ["열리는지 확인 필요", "먼저 들을 과목 확인 필요"];
  el(
    preview,
    "p",
    "개설·선수과목·학점 확인과 수강신청은 학교에서 하세요.",
    "planCheck",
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
  const items = [],
    stages = new Map();
  const later = document.createElement("details");
  later.id = "laterTerms";
  el(later, "summary", "다음 학기부터 졸업까지 · 함께 담기");
  const sofar = [...plan.rows, ...rows].filter((r) => units(r.kind) === "학점"),
    known = sofar.reduce((sum, r) => sum + +r.amount, 0);
  el(
    later,
    "p",
    "과목 " +
      sofar.length +
      "개, 확인된 학점 " +
      known +
      "학점이에요. 나머지는 학기가 다가오면 채우세요.",
    "planSofar",
  );
  for (let i = p.start; i < 8; i++) {
    const stage = el(i === p.start ? preview : later, "div", "", "stage"),
      old = plan.rows.filter((r) => r.term === i);
    el(stage, "strong", terms[i] + " (" + book.showTime(book.exact(i)) + ")");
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
    stages.set(i, stage);
    const list = rows.filter((r) => r.term === i);
    if (![...old, ...list].some((r) => units(r.kind) === "학점"))
      el(
        stage,
        "small",
        "아직 정할 과목이 있어요. 수업 찾기에서 더 담으세요.",
        "openTerm",
      );
    else if (!list.length)
      el(stage, "small", "이 학기에 새로 담을 제안이 없어요.");
    for (const r of list) {
      // Electives and possibly finished courses wait for the student's choice.
      const { box, span } = check(
        stage,
        r.kind + "　" + r.task,
        i === p.start && !(i === 1 && r.kind === "교양"),
      );
      items.push({ box, r });
      if (r.amount) el(span, "i", r.amount + "학점");
      const why = el(stage, "details", "", "why");
      el(why, "summary", "자세히").setAttribute(
        "aria-label",
        r.task + " 자세히",
      );
      el(
        why,
        "p",
        r.memo
          .split(" · ")
          .filter((part) => !repeated.includes(part))
          .join(", "),
      );
      if (r.kind === "전공" && book.info(book.course(r)).ref === 252)
        refBtn(why, 252, 147, "선수 근거");
      if (r.ref)
        refBtn(
          why,
          r.ref,
          r.page,
          r.kind === "전공" || r.ref === 174
            ? "교과 출처"
            : r.kind === "교양"
              ? "신청 안내"
              : "제도 안내",
        );
    }
  }
  if (stages.size > 1) preview.append(later);
  const saveBox = el(preview, "div", "", "saveBox");
  // Keep the focused row above the live footer, even when it wraps.
  preview.onfocusin = ({ target }) => {
    if (saveBox.contains(target) || target === preview) return;
    requestAnimationFrame(() => {
      if (target !== document.activeElement || !saveBox.isConnected) return;
      const footer = saveBox.getBoundingClientRect();
      if (
        getComputedStyle(saveBox).position !== "sticky" ||
        footer.top >= innerHeight
      )
        return;
      const row = target.closest(".opt") || target;
      const delta = row.getBoundingClientRect().bottom - footer.top + 12;
      if (delta > 0) window.scrollBy({ top: delta, behavior: "instant" });
    });
  };
  const link = window.sceneLink;
  if (link?.name === A.value && link.course) {
    const found = items.find((x) => canon(x.r.task) === canon(link.course)),
      prior = plan.rows.find((r) =>
        [r.task, originalCourse(r)].some(
          (n) => n && canon(n) === canon(link.course),
        ),
      );
    const term = found?.r.term ?? prior?.term;
    const course = catalog.find(
      (c) => c[1] === link.name && canon(c[0]) === canon(link.course),
    );
    if (course) {
      const info = book.info(course);
      el(
        intro,
        "small",
        (book.listing(course) || "권장 학기 확인 필요") +
          " · " +
          book.label(course, term ?? p.start),
      );
      if (!info.times.length)
        btn(intro, "학교 시간표에서 개설 확인", () =>
          $("bookPanel").querySelector("a").click(),
        );
    }
    el(
      intro,
      "p",
      "체험 수업 「" +
        link.course +
        "」 · " +
        (term == null
          ? "이번 제안에 없어요. 개설 시기와 선수 조건을 따져 학기별 일부 과목만 제안해요."
          : terms[term] +
            (prior
              ? "에 이미 담았어요."
              : term === p.start
                ? "에 있어요."
                : "에 제안했어요. 이번 학기에 담을 수 있는 활동은 아래에서 확인하세요.")),
    );
    btn(
      intro,
      found
        ? "체험 수업 위치 보기"
        : prior
          ? "기존 계획 보기"
          : "수업 정보 확인",
      () => {
        if (found) {
          if (term !== p.start) later.open = true;
          found.box.focus();
          found.box.scrollIntoView({ block: "center" });
        } else if (prior) window.seeTerm(term);
        else window.seeCourse(link.name, link.course, p.start);
      },
    );
  }
  const changeYear = p.base !== +prof().year;
  const makeCurrent =
    p.start !== currentTerm()
      ? check(
          intro,
          terms[p.start] + "를 현재 학기로도 설정 (기존 활동 유지)",
          false,
        ).box
      : null;
  const switchYear =
    changeYear && p.base <= 2027
      ? check(intro, "졸업 점검도 " + p.base + "학번으로 변경", false).box
      : null;
  if (changeYear)
    el(
      intro,
      "p",
      p.base +
        "년 기준 모의 계획 · 학번을 바꾸지 않으면 졸업 점검은 " +
        prof().year +
        "학번으로 유지됩니다.",
    );
  function alignYear(next, added) {
    const batch = recordId();
    for (const row of next.rows.slice(plan.rows.length)) {
      row.batch = batch;
      if (scenario.check.errors.length || scenario.restricted) {
        row.memo = ("준비용 · 트랙 조건 미충족 · " + row.memo).slice(0, 600);
        row.preparation = {
          snapshot: {
            ...scenario.c,
            labYear: scenario.v.year,
            labAdmit: scenario.v.admit,
            labRoute: scenario.v.route,
          },
          first: A.value,
          second: B.value,
          reason:
            scenario.check.errors.find((t) => t.includes("B0")) ||
            scenario.check.errors[0] ||
            "글로벌인재대학 대상 자격 확인",
        };
      }
    }

    if (added.length && scenario.check.errors.length) {
      for (const code of Object.keys(TR.P.foundation))
        if (scenario.c[code] === "B0 미만")
          next.trackContext = { ...next.trackContext, [code]: "B0 미만" };
    }
    for (const row of added) if (row.courseName) row.courseMemo = row.memo;
    if (!makeCurrent?.checked && next.trackContext !== plan.trackContext)
      next.trackContext = {
        ...next.trackContext,
        standing: String(currentTerm() + 1),
      };
    if (makeCurrent?.checked) {
      const target = next.term;
      setStanding(next, p.start);
      next.term = target;
    }
    if (next.profile && next.profile !== plan.profile)
      next.profile = { ...next.profile, year: prof().year };
    if (!changeYear) return;
    if (switchYear?.checked) {
      next.profile = { ...(next.profile || prof()), year: String(p.base) };
      next.advisor = { ...next.advisor, base: p.base };
    } else {
      next.rows = next.rows.map((r) =>
        added.includes(r)
          ? {
              ...r,
              planBase: p.base,
              memo: (r.memo + " · " + p.base + "년 모의 계획").slice(0, 600),
            }
          : r,
      );
      if (next.advisor) next.advisor = { ...next.advisor, base: +prof().year };
    }
  }
  // Vision text belongs with the longer plan.
  const more = stages.size > 1 ? later : preview;
  el(more, "h3", "졸업 후 5년 · 제안");
  el(more, "div", vision, "strip");
  const unsupported = (coursesOnly ? [] : [prof().first, prof().second]).filter(
    (n) => n && ![A.value, B.value].includes(n),
  );
  const use = check(
    more,
    plan.vision ? "기존 5년 계획을 위 제안으로 교체" : "5년 계획도 함께 저장",
    false,
  ).box;
  use.id = "includeVision";
  const breakdown = el(saveBox, "p", "");
  const major = coursesOnly
    ? null
    : check(saveBox, "이 선택을 내 트랙으로도 저장", false).box;
  if (major) major.id = "saveMajor";
  const consent = unsupported.length
    ? check(
        saveBox,
        "기존 " +
          unsupported.join(" · ") +
          " 대신 " +
          focus +
          " 전공으로 변경합니다.",
        false,
      ).box
    : null;
  const bar = el(saveBox, "div", "", "actions"),
    msg = quickMsg;
  saveBox.append(msg);
  const apply = btn(bar, "", () => {
    const only = !major?.checked;
    if (!only && scenario.check.errors.length) {
      msg.textContent = scenario.check.errors.join(" ");
      return;
    }
    if (!only && consent && !consent.checked) {
      msg.textContent = "기존 전공 변경 여부를 확인하세요.";
      return;
    }
    if (
      dirtyEntry ||
      editing >= 0 ||
      (!$("edit").hidden && $("task").value.trim())
    ) {
      msg.textContent = "수정 중인 활동을 먼저 저장하거나 취소하세요.";
      return;
    }
    if (refreshBeforeCommit() || snapshot() !== stamp) {
      msg.textContent =
        "그사이 계획이 바뀌었어요. ‘계획 미리 보기’를 다시 눌러 주세요.";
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
      recentSearch: { ...prefs(), first: A.value, second: B.value },
      ...(only
        ? {}
        : { advisor: p, profile: scenario.v, trackContext: scenario.c }),
      term: selected[0]?.term ?? p.start,
      rows: plan.rows.concat(selected),
      vision: use.checked ? vision : plan.vision,
    };
    alignYear(next, selected);
    if (!valid(next) || !validExtra(next)) {
      msg.textContent =
        "계획 형식과 활동 수를 확인하세요. 기존 계획은 유지됩니다.";
      return;
    }
    window.saveSuggestion(
      next,
      !selected.length
        ? apply.textContent + " · " + focus
        : only
          ? (new Set(selected.map((r) => r.term)).size > 1
              ? "여러 학기"
              : terms[selected[0].term]) +
            " 계획 " +
            selected.length +
            "건 저장. 학교 신청은 별도예요."
          : "내 트랙 저장 · " + focus + "　계획 " + selected.length + "건 추가 · 학교 신청은 별도예요.",
      only && major && !prof().first && !scenario.check.errors.length
        ? {
            ask: "트랙은 아직 미정이에요.",
            label: focus + " 저장",
            run: () => {
              const kept = {
                ...plan,
                advisor: p,
                profile: scenario.v,
                trackContext: scenario.c,
              };
              alignYear(kept, []);
              window.saveSuggestion(kept, "내 트랙으로 저장했어요 · " + focus);
            },
          }
        : null,
    );
    preview.replaceChildren();
  });
  apply.className = "primary";
  apply.id = "saveFirst";
  if (
    items.some((x) => x.r.term === p.start) &&
    !items.some((x) => x.r.term === p.start && units(x.r.kind) === "학점")
  ) {
    el(intro, "b", "이번 학기에 추천할 교과 자료가 없어요.");
    btn(intro, "이 전공 수업 보기", () => {
      $("clearQuery").click();
      $("cmajor").value = A.value;
      chooseCourseTerm(p.start);
      go(1);
      search();
    });
    refBtn(intro, 253, 1, "학부에 문의하기");
  } else if (items.some((x) => !x.r.term && x.r.kind === "교양"))
    el(
      intro,
      "p",
      prof().year === "2026"
        ? "교양필수는 대부분 자동으로 신청돼요. 내역을 확인하세요."
        : "교양필수는 2026학번 기준이에요. " +
            prof().year +
            "학번 과목은 학교에서 확인하세요.",
    );
  // Most published tables do not say when a major course is taken.
  if (
    !coursesOnly &&
    !items.some((x) => x.r.term === p.start && x.r.kind === "전공") &&
    !plan.rows.some((r) => r.term === p.start && r.kind === "전공")
  ) {
    const gap = el(preview, "div", "", "majorGap");
    preview.querySelector(".planCheck").after(gap);
    el(
      gap,
      "p",
      terms[p.start] + "에 들을 전공 과목은 자료에 없어요. 학부에 확인하세요.",
    );
    refBtn(gap, 253, 1, "학부 연락처");
  }
  function count() {
    const only = !major?.checked,
      blocked = !!scenario.check.errors.length;
    if (major) major.disabled = blocked && !major.checked;
    if (consent) consent.parentElement.hidden = only;
    const chosen = items.filter((x) => x.box.checked),
      range = [...new Set(chosen.map((x) => terms[x.r.term]))],
      credits = chosen.filter((x) => units(x.r.kind) === "학점").length;
    breakdown.textContent = chosen.length
      ? "교과 " +
        credits +
        "건, 비교과와 기타 " +
        (chosen.length - credits) +
        "건"
      : "";
    const selectedCourses = chosen.filter(x => units(x.r.kind) === "학점");
    const missingCredits = selectedCourses.filter(x => !+x.r.amount && !x.r.zeroChecked);
    if (credits) {
      const sum = selectedCourses.reduce((total,x)=>total + (+x.r.amount || 0),0);
      breakdown.textContent = "교과 " + credits + "건 · 기타 " + (chosen.length-credits)
        + "건 · " + (missingCredits.length === credits ? "학점 확인 전" : "확인 " + sum + "학점");
      if (missingCredits.length)
        btn(breakdown,"미확인 " + missingCredits.length + "과목",()=>{
          const input = missingCredits[0].box;
          if (later.contains(input)) later.open = true;
          input.focus({preventScroll:true});
          input.scrollIntoView({block:"center"});
        }).className = "checkAmounts";
    }
    const needsCourse =
      p.start === 1 &&
      !chosen.some(({ r }) => r.term === 1 && units(r.kind) === "학점") &&
      items.some(({ r }) => r.term === 1 && r.kind === "교양") &&
      !plan.rows.some((r) => r.term === 1 && units(r.kind) === "학점");
    apply.classList.toggle("primary", !needsCourse);
    if (needsCourse)
      breakdown.textContent = "2학기 과목이 없어요. 들을 교양을 골라 주세요.";
    apply.disabled = !only && blocked;
    if (chosen.length)
      apply.textContent =
        (only && major ? "계획만 · " : "") +
        (range.length > 1 ? range.length + "개 학기" : range[0]) +
        "에 " +
        (blocked ? "준비 활동 " : "") +
        chosen.length +
        (only ? "건 담기" : "건 + 트랙 저장") +
        (needsCourse && !credits ? " (활동만)" : "");
    else {
      const changed = A.value !== prof().first || B.value !== prof().second;
      apply.disabled =
        apply.disabled ||
        ((only || !changed) &&
          !use.checked &&
          !switchYear?.checked &&
          !makeCurrent?.checked);
      apply.textContent = apply.disabled
        ? "담을 활동을 선택하세요"
        : only
          ? "활동 없이 설정 저장"
          : use.checked
            ? "활동 없이 전공과 5년 계획 저장"
            : switchYear?.checked || makeCurrent?.checked
              ? "활동 없이 전공과 기준 저장"
              : "전공만 저장";
    }
  }
  if (makeCurrent) makeCurrent.onchange = count;
  if (switchYear) switchYear.onchange = count;
  if (major) major.onchange = count;
  use.onchange = count;
  items.forEach((x) => (x.box.onchange = count));
  count();
  const allTerms = btn(more, "전체 선택 / 해제", () => {
    const on = items.some((x) => !x.box.checked);
    items.forEach((x) => (x.box.checked = on));
    count();
  });
  allTerms.id = "allTerms";
  previewStamp = stamp + JSON.stringify(plan.trackContext);
  labelPlan();
  preview.tabIndex = -1;
  preview.focus({ preventScroll: true });
  preview.scrollIntoView({ block: "start" });
};
let last, lastProfile, leaving;
window.leaveAdvisor = () => {
  leaving = {
    stamp: recordStamp(),
    pair: A.value + "/" + B.value,
    top: window.scrollY,
    standing: currentTerm(),
  };
};

// The preview is dropped when the records behind it have changed.
window.openPlanDesk = () => {
  if (last !== plan) open();
  if (
    preview.children.length &&
    previewStamp !== snapshot() + JSON.stringify(plan.trackContext)
  ) {
    invalidate();
    $("trackStatus").textContent =
      "기록이 바뀌었어요. 계획을 다시 미리 보세요.";
  } else labelPlan();
};
function open() {
  if (last === plan) {
    const changed = lastProfile !== JSON.stringify(prof());
    if (changed && JSON.parse(lastProfile).year !== prof().year)
      $("baseYear").value = prof().year;
    lastProfile = JSON.stringify(prof());
    if (leaving) {
      const outdated = changed || leaving.stamp !== recordStamp();
      if (
        cards.children.length &&
        (outdated || leaving.pair !== A.value + "/" + B.value)
      ) {
        const expanded = cards.children.length > 3;
        $("rankNow").click();
        if (expanded) note.querySelector('[aria-controls="ranks"]')?.click();
        if (outdated)
          el(note, "p", "학번이나 기록이 바뀌어 추천을 다시 계산했어요.");
      }
      if (!outdated) window.advisorScroll = leaving.top;
    }
    leaving = null;
    return;
  }
  leaving = null;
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
    // A saved start that has already passed is no longer useful.
    Number.isInteger(p.start) && p.start >= currentTerm() && p.start < 8
      ? p.start
      : plan.trackContext?.standing || plan.explore
        ? currentTerm()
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
  reset();
  const recent = $("recentSearch"),
    prev = plan.recentSearch;
  recent.replaceChildren();
  if (typeof prev?.first === "string" && byName(prev.first)) {
    btn(
      recent,
      "최근에 보던 " +
        [prev.first, prev.second].filter(Boolean).join(" + ") +
        " 이어보기",
      () => {
        job.value = String(prev.job || "").slice(0, 48);
        scope.value = prev.scope || "";
        choices.forEach((b) =>
          b.setAttribute(
            "aria-pressed",
            Array.isArray(prev.interests) &&
              prev.interests.includes(b.textContent),
          ),
        );
        $("rankNow").click();
        lab.review(prev.first, byName(prev.second)?.n || "", true);
      },
    );
  }
  if ([prof().first, prof().second].some((n) => n && !byName(n)))
    note.textContent =
      "기존 전공 중 가이드북에 없는 항목이 있습니다. 적용하면 선택한 전공으로 변경됩니다.";
}
return open;
