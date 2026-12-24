const key = "hsu-road-v1",
  terms = Array.from(
    { length: 8 },
    (_, i) => Math.floor(i / 2 + 1) + "학년 " + ((i % 2) + 1) + "학기",
  ),
  types = ["전공", "교양", "비교과", "학사제도", "교외활동", "자유선택"],
  states = ["계획", "신청", "완료", "인정"];

function validExtra(v) {
  if (
    v.practice !== undefined &&
    (!v.practice ||
      typeof v.practice !== "object" ||
      Array.isArray(v.practice) ||
      Object.entries(v.practice).some(
        ([k, value]) => !/^[0-7]$/.test(k) || ![0, 1, 2].includes(value),
      ))
  )
    return false;
  let majors = ["", ...DB.tracks.map((t) => t[0])],
    check = (m) => majors.includes(m);
  if (v.profile !== undefined) {
    let p = v.profile;
    if (
      !p ||
      !check(p.first) ||
      !check(p.second) ||
      (p.first && p.first === p.second) ||
      typeof p.gpa !== "string" ||
      !(+p.gpa >= 0 && +p.gpa <= 4.5) ||
      !Number.isInteger(+p.year) ||
      +p.year < 2010 ||
      +p.year > 2027 ||
      !["route", "admit"].every((k) =>
        [...$(k).options].some((o) => o.value === p[k]),
      )
    )
      return false;
  }
  return v.rows.every(
    (r) =>
      (r.major === undefined || check(r.major)) &&
      (r.area === undefined ||
        ["기초", "필수", "선택", "미지정"].includes(r.area)) &&
      (r.ref === undefined ||
        (Number.isInteger(r.ref) &&
          Number.isInteger(r.page) &&
          DB.refs[r.ref]?.[2]?.[r.page - 1])) &&
      (!r.code || typeof r.code === "string"),
  );
}
let plan = {
    v: 1,
    rows: [],
    vision: "",
    term: 0,
    pick: 0,
    goal: 0,
    points: 180,
    changed: false,
    fixed: false,
  },
  editing = -1;
function currentTerm(p = plan) {
  const n = Number(p.trackContext?.standing);
  return Number.isInteger(n) && n >= 1 && n <= 8
    ? n - 1
    : p.explore?.term === 1
      ? 1
      : 0;
}
function setStanding(p, i) {
  p.trackContext = { ...p.trackContext, standing: String(i + 1) };
  p.explore = { ...p.explore, term: i };
  p.term = i;
  if (p.advisor) p.advisor = { ...p.advisor, start: i };
}
// Input review threshold only, not a university credit limit.
const reviewThreshold = 9;
function largeCredit(r) {
  return (
    units(r.kind) === "학점" && r.amount > reviewThreshold && r.bulk !== true
  );
}
function pointIssues(rows, profile) {
  const totals = new Map(),
    counts = new Map(),
    issues = new Map();
  const points = rows.filter((r) => r.kind === "비교과" && r.state === "인정");
  const key = (r) => r.term + "-" + r.task.normalize("NFC").replace(/\s/g, "");
  const year = +(profile?.year ?? 2026);
  const checkLimit =
    (profile?.admit ?? "신입학") === "신입학" && year >= 2016 && year <= 2026;
  for (const row of points) {
    totals.set(row.term, (totals.get(row.term) || 0) + row.amount);
    counts.set(key(row), (counts.get(key(row)) || 0) + 1);
  }
  for (const row of points) {
    const over = checkLimit && totals.get(row.term) > 200,
      duplicate = counts.get(key(row)) > 1;
    const issue = [
      over ? "학기 한도 200점 초과" : "",
      duplicate ? "같은 활동명 중복" : "",
      !row.amount ? "점수 미입력" : "",
    ]
      .filter(Boolean)
      .join(" · ");
    if (issue) issues.set(row, issue);
  }
  return issues;
}
function originalCourse(row) {
  if (row.courseName) return row.courseName;
  if (!row.sourceKey) return "";
  try {
    const data = JSON.parse(row.sourceKey);
    return Array.isArray(data) && typeof data[0] === "string" ? data[0] : "";
  } catch {
    return "";
  }
}
function referenceWarning(row) {
  if (units(row.kind) !== "학점") return false;
  const text = row.cohort || (row.ref === 145 ? row.memo : "");
  const match = text?.match(/(\d{2})(?:~(\d{2}))?학번/);
  if (!match) return row.referenceOnly;
  const year = +(plan.profile?.year || "2026").slice(-2);
  return year < +match[1] || year > +(match[2] || match[1]);
}
function facultyExample(r) {
  return (
    units(r.kind) === "학점" &&
    (r.facultyExample === true || r.sourceKey?.includes?.('"교수진 교과 예시"'))
  );
}
function creditReview(rows, profile = plan.profile) {
  const issues = pointIssues(rows, profile);
  const pending = [],
    accepted = [],
    codes = new Set(),
    names = new Set(),
    manual = new Set();
  for (const row of rows) {
    if (row.state !== "인정") continue;
    if (
      (facultyExample(row) && row.transcriptChecked !== true) ||
      (issues.has(row) && row.pointChecked !== true) ||
      (units(row.kind) === "학점" && !row.amount && row.zeroChecked !== true) ||
      largeCredit(row)
    ) {
      pending.push(row);
      continue;
    }
    if (units(row.kind) === "학점") {
      const code = row.code?.trim().toUpperCase(),
        aliases = [row.task, originalCourse(row)]
          .filter(Boolean)
          .map((s) =>
            String(s).normalize("NFC").toLowerCase().replace(/\s/g, ""),
          );
      if (
        row.independent !== true &&
        (code
          ? codes.has(code) || aliases.some((n) => manual.has(n))
          : aliases.some((n) => names.has(n)))
      ) {
        pending.push(row);
        continue;
      }
      if (code) codes.add(code);
      for (const n of aliases) {
        names.add(n);
        if (!code) manual.add(n);
      }
    }
    accepted.push(row);
  }
  return { accepted, pending, issues };
}
function notice(t) {
  $("status").textContent = t;
  // Anything longer than a save message gets its own line under the menu.
  $("status").classList.toggle("long", t.length > 16);
}
function valid(v) {
  let num = (n, max) => Number.isInteger(n) && n >= 0 && n <= max;
  return (
    v?.v === 1 &&
    num(v.term, 7) &&
    num(v.pick, 1) &&
    num(v.goal, 1) &&
    num(v.points, 200) &&
    typeof v.fixed === "boolean" &&
    typeof v.changed === "boolean" &&
    typeof v.vision === "string" &&
    v.vision.length <= 2000 &&
    Array.isArray(v.rows) &&
    v.rows.length <= 5000 &&
    v.rows.every(
      (r) =>
        r &&
        num(r.term, 7) &&
        types.includes(r.kind) &&
        states.includes(r.state) &&
        typeof r.task === "string" &&
        r.task.trim() &&
        r.task.length <= 90 &&
        typeof r.memo === "string" &&
        r.memo.length <= 600 &&
        Number.isFinite(r.amount) &&
        num(r.amount * 2, 1998),
    )
  );
}
// Keep the last persisted snapshot separate from live, editable rows.
let savedBase = null,
  editOrigin = null;
const sameValue = (a, b) => JSON.stringify(a) === JSON.stringify(b);
function describeChange(value) {
  if (value == null) return "없음";
  if (value.first)
    return [
      value.first,
      value.second,
      value.route,
      value.conditions || "조건 미저장",
    ].join(" · ");
  return String(value);
}
function mergeField(base, local, remote, label) {
  if (sameValue(local, base)) return remote;
  if (sameValue(remote, base) || sameValue(local, remote)) return local;
  return confirm(
    label +
      "이 다른 탭에서도 변경됐어요.\n확인 · 이 탭 " +
      describeChange(local) +
      "\n취소 · 다른 탭 " +
      describeChange(remote),
  )
    ? local
    : remote;
}
function mergeExploration(base = {}, mine = {}, other = {}) {
  const result = { ...other, ...mine, done: {}, notes: [] };
  for (const k of ["index", "pickInProgress", "term"])
    result[k] = mergeField(
      base[k] ?? (k === "pickInProgress" ? null : 0),
      mine[k] ?? base[k] ?? (k === "pickInProgress" ? null : 0),
      other[k] ?? base[k] ?? (k === "pickInProgress" ? null : 0),
      "체험 위치",
    );
  const label = (v) =>
    v
      ? (v.pick ? "B" : "A") +
        " · " +
        ["더 해보고 싶어요", "아직 모르겠어요", "다른 걸 해볼래요"][v.like]
      : "답변 없음";
  for (const k of new Set([
    ...Object.keys(mine.done || {}),
    ...Object.keys(other.done || {}),
  ])) {
    const prev = base.done?.[k],
      a = mine.done?.[k],
      b = other.done?.[k];
    const selected = mergeField(
      label(prev),
      label(a),
      label(b),
      +k + 1 + "번째 체험 답변",
    );
    const answer = selected === label(a) ? a : b;
    if (answer) result.done[k] = answer;
  }
  result.notes = terms.map((term, i) =>
    mergeField(
      base.notes?.[i] || "",
      mine.notes?.[i] || "",
      other.notes?.[i] || "",
      term + " 메모",
    ),
  );
  result.skipped = [
    ...new Set([...(mine.skipped || []), ...(other.skipped || [])]),
  ].filter(
    (i) =>
      !result.done[i] &&
      (!base.skipped?.includes(i) ||
        (mine.skipped?.includes(i) && other.skipped?.includes(i))),
  );
  return result;
}
function mergePins(base = [], mine = [], other = []) {
  const keyed = (list) =>
    new Map(list.map((t) => [[t.first, t.second, t.route].join(" / "), t]));
  const prior = keyed(base),
    here = keyed(mine),
    there = keyed(other),
    out = [];
  for (const k of new Set([...there.keys(), ...here.keys()])) {
    const pin = mergeField(
      prior.get(k),
      here.get(k),
      there.get(k),
      "비교 조합 " + k,
    );
    if (!pin) continue;
    if (out.length < 3) {
      out.push(pin);
      continue;
    }
    const choice = prompt(
      "비교함은 세 조합까지 담을 수 있어요. " +
        k +
        "을 담으려면 교체할 번호를 입력하세요. 취소하면 기존 조합을 유지해요.\n" +
        out.map((x, i) => i + 1 + ". " + x.first + " + " + x.second).join("\n"),
    );
    if (/^[123]$/.test(choice)) out[Number(choice) - 1] = pin;
  }
  return out;
}
function recordId() {
  return (
    crypto.randomUUID?.() ||
    Array.from(crypto.getRandomValues(new Uint32Array(4))).join("-")
  );
}
function identify(p, legacy = false) {
  const seen = new Set();
  p.rows.forEach((r, i) => {
    if (typeof r.id !== "string" || !r.id || seen.has(r.id))
      r.id = legacy ? "legacy-" + i : recordId();
    seen.add(r.id);
  });
  return p;
}
function mergeTrackContext(base = {}, local = {}, remote = {}) {
  const labels = {
    entryUnit: "입학 학부",
    shift: "주야간",
    standing: "현재 학기",
    trackMode: "트랙 선택 방식",
    globalEligible: "소속 확인",
    fallbackTrack: "예비 트랙",
  };
  const merged = { ...local };
  for (const field of new Set([...Object.keys(base), ...Object.keys(remote)])) {
    if (sameValue(remote[field], base[field])) continue;
    const value = mergeField(
      base[field],
      local[field],
      remote[field],
      labels[field] || field,
    );
    if (value === undefined) delete merged[field];
    else merged[field] = value;
  }
  return merged;
}
// A preview may still be open when a different tab saves new eligibility data.
function refreshBeforeCommit() {
  let remote;
  try {
    remote = JSON.parse(localStorage.getItem(key));
  } catch {
    return false;
  }
  if (!savedBase || !remote || !valid(remote) || !validExtra(remote))
    return false;
  if (
    ["trackContext", "profile", "rows"].every((k) =>
      sameValue(remote[k], savedBase[k]),
    )
  )
    return false;
  save();
  return true;
}
function reconcile(remote) {
  const base = savedBase,
    eq = (a, b) => JSON.stringify(a) === JSON.stringify(b);
  if (!base || eq(remote, base)) return false;
  const map = (p) => new Map(p.rows.map((r) => [r.id, r]));
  const old = map(base),
    here = map(plan),
    there = map(remote);
  const indexRow = plan.rows[editing];
  for (const id of new Set([...old.keys(), ...there.keys()])) {
    const before = old.get(id),
      ours = here.get(id),
      other = there.get(id);
    if (eq(other, before) || eq(ours, other)) continue;
    if (
      !eq(ours, before) &&
      confirm(
        "같은 활동이 다른 탭에서 변경됐어요.\n이 탭 · " +
          (ours ? summary(ours) + " " + ours.task + " " + ours.memo : "삭제") +
          "\n다른 탭 · " +
          (other
            ? summary(other) + " " + other.task + " " + other.memo
            : "삭제") +
          "\n확인하면 이 탭, 취소하면 다른 탭의 변경을 유지합니다.",
      )
    )
      continue;
    if (other) here.set(id, other);
    else here.delete(id);
  }
  plan.rows = [...here.values()];
  if (indexRow) editing = plan.rows.findIndex((r) => r.id === indexRow.id);
  if (editOrigin && editing < 0) {
    $("draftStatus").textContent =
      "다른 탭에서 삭제됐어요. 작성 중인 내용을 새 활동으로 복사하거나 취소할 수 있어요.";
    $("commit").textContent = "새 활동으로 복사";
  }
  // Treat the track pair as a unit, but merge independent student fields separately.
  if (remote.profile && !eq(remote.profile, base.profile)) {
    const prior = base.profile || blank,
      mine = plan.profile || blank,
      other = remote.profile;
    const merged = { ...mine };
    for (const [label, fields] of [
      ["학번", ["year"]],
      ["입학 유형", ["admit"]],
      ["평점", ["gpa"]],
      ["트랙과 이수 과정", ["first", "second", "route"]],
    ]) {
      const value = (obj) => fields.map((k) => obj[k]).join(" / ");
      if (value(other) === value(prior) || value(mine) === value(other))
        continue;
      if (
        value(mine) !== value(prior) &&
        confirm(
          label +
            "을 다른 탭에서도 수정했어요.\n확인 · 이 탭 " +
            value(mine) +
            "\n취소 · 다른 탭 " +
            value(other),
        )
      )
        continue;
      for (const k of fields) merged[k] = other[k];
    }
    plan.profile = merged;
    if (attrs.some((k) => mine[k] !== merged[k]))
      window.trackResetAfterUpdate?.(mine);
  }
  if (!eq(base.explore, remote.explore)) {
    plan.explore = eq(plan.explore, base.explore)
      ? remote.explore
      : mergeExploration(base.explore, plan.explore, remote.explore);
  }
  if (!eq(base.trackPins, remote.trackPins)) {
    plan.trackPins = mergePins(
      base.trackPins,
      plan.trackPins,
      remote.trackPins,
    );
    window.syncPins?.();
  }
  if (!eq(base.practice, remote.practice)) {
    const merged = { ...plan.practice };
    for (let i = 0; i < 8; i++) {
      const value = mergeField(
        base.practice?.[i],
        plan.practice?.[i],
        remote.practice?.[i],
        "체험 답변 " + (i + 1),
      );
      if ([0, 1, 2].includes(value)) merged[i] = value;
    }
    plan.practice = merged;
    window.paintPractice?.();
  }
  if (!eq(base.trackContext, remote.trackContext)) {
    plan.trackContext = mergeTrackContext(
      ...[base, plan, remote].map((p) => ({
        ...p.trackContext,
        standing: String(currentTerm(p) + 1),
      })),
    );
    window.syncTrackFields?.(
      { ...base.trackContext, standing: String(currentTerm(base) + 1) },
      plan.trackContext,
    );
  }
  for (const k of [
    "advisor",
    "recentSearch",
    "vision",
    "formerTracks",
    "outreach",
  ]) {
    if (eq(plan[k], base[k]) && !eq(remote[k], base[k])) plan[k] = remote[k];
  }
  if (
    plan.advisor &&
    plan.profile &&
    remote.profile?.year !== base.profile?.year
  )
    plan.advisor.base = +plan.profile.year;
  $("vision").value = plan.vision;
  return true;
}
function save(replace = false) {
  Object.assign(plan, {
    pick,
    changed,
    fixed,
    goal: $("goal").selectedIndex,
    vision: $("vision").value,
  });
  if ($("points").value !== "" && $("points").validity.valid)
    plan.points = +$("points").value;
  try {
    identify(plan);
    const raw = localStorage.getItem(key);
    let other;
    try {
      other = raw && JSON.parse(raw);
    } catch {
      other = null;
    }
    const changedElsewhere =
      replace !== true &&
      valid(other) &&
      validExtra(other) &&
      reconcile(identify(other, true));
    localStorage.setItem(key, JSON.stringify(plan));
    savedBase = structuredClone(plan);
    if (changedElsewhere)
      queueMicrotask(() => {
        syncAcademic(true);
        render();
        window.reloadGuide?.();
      });
    window.checkReceipt?.();
    notice(
      changedElsewhere
        ? "다른 탭의 변경과 함께 저장했어요."
        : "이 브라우저에 저장됨",
    );
    return changedElsewhere;
  } catch {
    notice("브라우저 저장 불가 · ‘내 기록’에서 파일로 백업하세요.");
  }
}
window.addEventListener("storage", (e) => {
  if (e.key === key && e.newValue)
    notice("다른 탭에서 변경됐어요. 저장할 때 활동을 합칩니다.");
});
function placement(r) {
  if (!academicReady || r.ref == null || units(r.kind) !== "학점") return null;
  const target = 2 * Number(prof().year) + r.term;
  const prior = r.memo.match(/(20\d{2})-([12])(?:\D|$)/);
  const source =
    r.sourceTime ??
    (prior ? Number(prior[1]) * 2 + Number(prior[2]) - 1 : null);
  if (!Number.isFinite(source) || target === source) return null;
  return {
    now: "현재 배치 · " + book.showTime(target) + " · 개설과 선수 조건 재확인",
    then: "담을 당시 · " + book.showTime(source) + " 자료와 메모",
  };
}
function el(p, tag, t, cls) {
  const e = document.createElement(tag);
  if (cls) e.className = cls;
  e.textContent = t;
  p.append(e);
  return e;
}
function btn(p, t, fn) {
  let b = el(p, "button", t);
  b.onclick = fn;
  return b;
}
terms.forEach((t) => $("term").add(new Option(t)));
types.forEach((t) =>
  ["kind", "filter"].forEach((i) => $(i).add(new Option(t))),
);
function units(k) {
  return ["전공", "교양", "자유선택"].includes(k)
    ? "학점"
    : k === "비교과"
      ? "점"
      : "";
}
let inputUnit = "";
function checkAmount() {
  const credit = units($("kind").value) === "학점";
  $("bulkLabel").hidden = !credit;
  const high = credit && +$("amount").value > reviewThreshold;
  $("amountHelp").textContent = high
    ? "한 과목의 학점으로는 큰 값이에요. 오입력이면 고치고, 일괄 인정은 성적표 확인 후 체크하세요."
    : "";
  $("amount").setCustomValidity(
    high && !$("bulkCredit").checked ? "성적표의 학점을 확인해 주세요." : "",
  );
}
$("amount").addEventListener("input", checkAmount);
$("bulkCredit").onchange = checkAmount;
// A field that blocks saving must be visible.
$("entry").addEventListener(
  "invalid",
  (e) => {
    if ($("entryMore").contains(e.target)) $("entryMore").open = true;
  },
  true,
);
function unitUI() {
  inputUnit = units($("kind").value);
  checkAmount();
  $("majorFields").hidden = $("kind").value !== "전공";
  $("unitLabel").hidden = !units($("kind").value);
  $("amount").disabled = $("unitLabel").hidden;
  $("unit").textContent = $("kind").value === "비교과" ? "포인트" : "학점";
  $("amount").step = $("kind").value === "비교과" ? 1 : 0.5;
}
$("kind").onchange = () => {
  if (inputUnit !== units($("kind").value)) {
    $("amount").value = +$("amount").value ? "" : "0";
    $("bulkCredit").checked = false;
  }
  unitUI();
  if (!$("amount").value && !$("amount").disabled)
    $("amountHelp").textContent = "단위가 바뀌었어요. 새 값을 입력하세요.";
};
let dirtyEntry = false;
$("entry").addEventListener("input", () => {
  dirtyEntry = true;
  $("draftStatus").textContent =
    "입력 중 · 저장 전입니다. 아래 버튼으로 저장하세요.";
  $("cancel").hidden = false;
});
window.addEventListener("beforeunload", (e) => {
  if (dirtyEntry) {
    e.preventDefault();
    e.returnValue = "";
  }
});
function personalMemo(row) {
  if (row.separateMemo) return row.memo;
  let auto = row.courseMemo || (row.sourceKey && window.generatedMemo?.(row));
  if (!auto) return row.memo;
  // Records saved before 2.1 use the earlier wording of the same generated note.
  if (!row.memo.includes(auto)) {
    const earlier = auto
      .replaceAll("열리는지 확인 필요", "개설 미확인")
      .replaceAll("먼저 들을 과목 확인 필요", "선수 조건 미확인");
    if (/개설 미확인|선수 조건 미확인/.test(row.memo)) auto = earlier;
  }
  if (row.memo.includes(auto)) return row.memo.replace(auto, "").trim();
  // Remove only an ordered, complete set of generated lines from older mixed notes.
  const lines = row.memo.split("\n"),
    indexes = [];
  let pos = 0;
  for (const line of auto.split("\n")) {
    const i = lines.indexOf(line, pos);
    if (i < 0) return row.memo;
    indexes.push(i);
    pos = i + 1;
  }
  return lines
    .filter((_, i) => !indexes.includes(i))
    .join("\n")
    .trim();
}
function clearEdit() {
  $("courseOrigin").hidden = true;
  editOrigin = null;
  dirtyEntry = false;
  $("draftStatus").textContent = "활동 추가 또는 수정 저장을 눌러야 기록돼요.";
  $("edit").hidden = true;
  editing = -1;
  $("entry").reset();
  $("entryMore").open = false;
  $("term").selectedIndex = plan.term;
  $("cancel").hidden = true;
  $("editTitle").textContent = $("commit").textContent = "활동 추가";
  unitUI();
}
function summary(r) {
  return (
    (referenceWarning(r) ? "학번 확인 필요 · 참고용 · " : "") +
    (r.major ? r.major + " · " : "") +
    r.kind +
    " · " +
    r.state +
    (units(r.kind)
      ? r.amount
        ? " · " + r.amount + units(r.kind)
        : r.zeroChecked
          ? " · 0학점 확인"
          : " · " + (r.kind === "비교과" ? "포인트" : "학점") + " 확인 필요"
      : "")
  );
}
// Cards the student has opened stay open when the list is redrawn.
const openRows = new Set();
function finishCourses(left, target) {
  if (editing >= 0 || dirtyEntry) return $("task").focus();
  for (const r of left) {
    r.previousState = r.state;
    r.state = "완료";
  }
  save();
  render();
  const note = document.createElement("div");
  note.className = "removed";
  note.setAttribute("role", "status");
  $(target).prepend(note);
  el(note, "span", left.length + "과목을 완료로 바꿨어요.");
  btn(note, "되돌리기", () => {
    for (const r of left)
      if (plan.rows.includes(r) && r.state === "완료" && r.previousState) {
        r.state = r.previousState;
        delete r.previousState;
      }
    save();
    render();
    $(target).querySelector("button")?.focus();
  }).focus();
}
function render() {
  if (academicReady) refresh();
  const rows = plan.rows,
    done = (r) => states.indexOf(r.state) >= 2,
    { accepted, pending } = creditReview(rows),
    amt = (u) =>
      accepted.reduce(
        (v, r) =>
          v + (r.state === "인정" && units(r.kind) === u ? r.amount : 0),
        0,
      );
  $("track").textContent =
    [plan.profile?.first, plan.profile?.second].filter(Boolean).join(" + ") ||
    "전체 학기 진행 상황";
  // The pair is already the heading above.
  $("track").hidden = !!plan.profile?.first;
  $("summaryLine").textContent =
    (pending.length ? "활동 완료 " : "완료·인정 ") +
    rows.filter(done).length +
    "/" +
    rows.length +
    "건　 |　 인정 입력 " +
    amt("학점") +
    "학점" +
    (amt("점") ? " · 비교과 " + amt("점") + "점" : "") +
    (pending.length
      ? " · 합계에서 제외 · 확인 대기 " +
        ["학점", "점"]
          .map((u) => {
            const list = pending.filter((r) => units(r.kind) === u);
            return list.length
              ? list.reduce((sum, r) => sum + r.amount, 0) +
                  u +
                  " (" +
                  list.length +
                  "건)"
              : "";
          })
          .filter(Boolean)
          .join(" · ") +
        " (졸업 점검에서 확인)"
      : "");
  $("bar").value = rows.filter(done).length / (rows.length || 1);
  $("terms").replaceChildren();
  const maxActivities = Math.max(
    1,
    ...terms.map((_, i) => rows.filter((r) => r.term === i).length),
  );
  $("terms").classList.toggle("hasRecords", rows.length > 0);
  $("termKey").hidden = !rows.length;
  $("filter").hidden = !rows.length;
  $("choose").hidden = !rows.length && !plan.profile?.first;
  $("addCourse").classList.toggle("primary", !!rows.length);
  $("advisorStart").classList.toggle("primary", !rows.length);
  terms.forEach((t, i) => {
    let arr = rows.filter((r) => r.term === i),
      b = btn($("terms"), t, () => {
        if (
          !$("edit").hidden &&
          $("task").value.trim() &&
          !confirm("입력 중인 내용을 닫고 다른 학기로 이동할까요?")
        )
          return;
        plan.term = i;
        clearEdit();
        save();
        render();
        $("terms").children[i].focus();
      });
    b.setAttribute("aria-pressed", plan.term === i);
    b.classList.toggle("later", i > 3 && !arr.length && plan.term !== i);
    if (rows.length) visuals.term(b, arr, maxActivities, done);
    el(
      b,
      "span",
      arr.length ? arr.filter(done).length + " / " + arr.length + " 완료" : "",
    );
    if (
      rows.length &&
      i >= currentTerm() &&
      !arr.some((r) => units(r.kind) === "학점")
    ) {
      if (arr.length || plan.term === i) el(b, "small", "과목 미정");
      else {
        b.classList.add("unplanned");
        b.setAttribute("aria-label", t + " · 과목 미정");
        b.title = "과목 미정";
      }
    }
  });
  $("laterYears").hidden = !$("terms").querySelector(".later");
  $("semester").textContent = terms[plan.term];
  const courses = rows.filter(
      (r) => r.term === plan.term && units(r.kind) === "학점",
    ),
    unknown = courses.filter((r) => !+r.amount && !r.zeroChecked).length;
  $("termCredits").textContent = unknown && unknown === courses.length
    ? "담은 학점 확인 전 (학점 미확인 " + unknown + "과목)"
    : courses.length
    ? "담은 학점 " +
      courses.reduce((sum, r) => sum + +r.amount, 0) +
      (unknown ? " (학점 미확인 " + unknown + "과목)" : "")
    : rows.length && plan.term >= currentTerm()
      ? "아직 정할 과목이 있어요"
      : "";
  let box = $("activities");
  box.replaceChildren();
  // Last semester's courses are usually finished together.
  const left = courses.filter((r) => ["계획", "신청"].includes(r.state));
  if (plan.term < currentTerm() && left.length > 1 && !$("filter").selectedIndex)
    btn(box, terms[plan.term] + " 과목 모두 완료", () => {
      finishCourses(left, "activities");
    }).className = "finishTerm";
  rows.forEach((r, i) => {
    if (
      r.term !== plan.term ||
      ($("filter").selectedIndex && r.kind !== $("filter").value)
    )
      return;
    let block = el(box, "div", "", "activity");
    block.dataset.rowIndex = i;
    block.tabIndex = -1;
    block.setAttribute("aria-label", r.task + " " + summary(r));
    const finished = r.state === "완료";
    if (
      ["계획", "신청"].includes(r.state) ||
      (finished && ["신청", "계획"].includes(r.previousState))
    ) {
      const mark = btn(block, "", () => {
        if (editing >= 0) {
          $("task").focus();
          return;
        }
        if (finished) {
          r.state = r.previousState;
          delete r.previousState;
        } else {
          r.previousState = r.state;
          r.state = "완료";
        }
        save();
        render();
        $("activities")
          .querySelector('[data-row-index="' + plan.rows.indexOf(r) + '"] .markDone')
          ?.focus();
      });
      mark.className = "markDone todoTick";
      mark.setAttribute("aria-pressed", String(finished));
      mark.setAttribute("aria-label", r.task + (units(r.kind) === "학점" ? " 이수 완료" : " 활동 완료"));
    }
    // Name, type and credits are enough to scan; the rest opens on request.
    const body = el(block, "details", "", "activityMore");
    body.open = openRows.has(r.id);
    body.ontoggle = () =>
      body.open ? openRows.add(r.id) : openRows.delete(r.id);
    const head = el(body, "summary", "");
    el(head, "b", r.task);
    el(head, "span", r.kind);
    if (+r.amount) el(head, "span", r.amount + units(r.kind));
    else if (units(r.kind))
      el(
        head,
        "span",
        r.zeroChecked
          ? "0" + units(r.kind)
          : (r.kind === "비교과" ? "포인트" : "학점") + " 미확인",
      );
    if (r.state !== "계획") el(head, "span", r.state, "state");
    el(body, "p", summary(r));
    const own = personalMemo(r);
    if (own) el(block, "p", own, "ownMemo");
    if (facultyExample(r))
      el(
        r.transcriptChecked ? body : block,
        "small",
        r.transcriptChecked
          ? "교수진 예시 · 성적표 대조 완료"
          : "교수진 예시예요. 수강한 과목인지 성적표와 대조하세요.",
      );
    if (referenceWarning(r))
      el(block, "small", "참고용이에요. 내 학번에 맞는지 확인하세요.", "attention");
    if (r.preparation)
      el(block, "small", "트랙 조건을 아직 채우지 못한 준비용이에요.", "attention");
    const timing = placement(r);
    if (timing) {
      el(block, "small", timing.now, "attention");
      el(body, "small", timing.then);
    }
    if (r.separateMemo) el(body, "p", r.courseMemo);
    if (r.memo && r.memo !== own) el(body, "p", r.memo);
    let actions = el(body, "div", "", "row");
    if (r.ref && academicReady) refBtn(actions, r.ref, r.page, "관련 자료");
    const modify = btn(actions, "수정 · 이동", () => {
      if (dirtyEntry && !confirm("작성 중인 입력을 닫을까요?")) return;
      clearEdit();
      $("edit").hidden = false;
      $("entryMore").open = true;
      editing = i;
      editOrigin = structuredClone(r);
      $("assignment").value = r.major || "";
      $("area").value = r.area || "미지정";
      for (let k of ["kind", "task", "state", "memo", "amount"])
        $(k).value = r[k];
      const sourceMemo =
        r.courseMemo || (r.sourceKey && window.generatedMemo(r));
      if (sourceMemo) {
        $("courseOrigin").textContent =
          "수업 자료 · 유형을 변경하면 연결 해제\n" + sourceMemo;
        $("courseOrigin").hidden = false;
        $("memo").value = personalMemo(r);
      }
      $("bulkCredit").checked = r.bulk === true;
      $("term").selectedIndex = r.term;
      unitUI();
      $("cancel").hidden = false;
      $("editTitle").textContent = "활동 수정";
      $("commit").textContent = "수정 저장";
      $("task").focus();
    });
    modify.classList.add("editActivity");
    if (r.state === "완료" && units(r.kind) === "학점") {
      el(
        body,
        "small",
        "인정 학점을 입력해야 졸업 학점에 더해져요.",
      );
      const enter = btn(body, "성적표 보고 인정 학점 입력", () => {
        if (editing >= 0) return $("task").focus();
        const form = document.createElement("form"),
          label = el(form, "label", "인정 학점"),
          value = el(label, "input", "");
        form.className = "creditInline";
        Object.assign(value, {
          type: "number",
          name: "earned",
          min: 0,
          max: reviewThreshold,
          step: 0.5,
          required: true,
          value: +r.amount || "",
        });
        const store = btn(form, "저장", () => {});
        store.type = "submit";
        btn(form, "취소", () => {
          form.replaceWith(enter);
          enter.focus();
        }).type = "button";
        form.onsubmit = (e) => {
          e.preventDefault();
          if (!plan.rows.includes(r)) return;
          r.amount = +value.value;
          r.state = "인정";
          delete r.previousState;
          save();
          render();
          $("activities")
            .querySelector('[data-row-index="' + plan.rows.indexOf(r) + '"]')
            ?.focus();
        };
        enter.replaceWith(form);
        value.focus();
        value.select();
      });
      enter.classList.add("enterCredit");
    }
    if (pending.includes(r))
      el(
        block,
        "small",
        largeCredit(r)
          ? "학점 재확인 필요 · 합계 제외"
          : r.kind === "비교과"
            ? "비교과 확인 대기 · 합계 제외"
            : !r.amount
              ? "0학점 확인 대기 · 합계 제외"
              : "중복 확인 중 · 합계 제외",
      );
    btn(actions, "삭제", () => {
      const index = plan.rows.indexOf(r);
      if (index < 0) return;
      if (
        editing !== index ||
        !dirtyEntry ||
        confirm("이 활동과 수정 중인 내용까지 삭제할까요?")
      ) {
        const place = [...$("activities").querySelectorAll(".activity")].indexOf(
          block,
        );
        plan.rows.splice(index, 1);
        if (editing === index) clearEdit();
        else if (editing > index) editing--;
        save();
        render();
        const left = $("activities").querySelectorAll(".activity");
        (left[Math.min(place, left.length - 1)] || $("semester")).focus();
        const gone = document.createElement("div");
        gone.className = "removed";
        gone.setAttribute("role", "status");
        if (left[place]) left[place].before(gone);
        else $("activities").append(gone);
        el(gone, "span", "‘" + r.task + "’ 삭제했어요.");
        btn(gone, "되돌리기", () => {
          const at = Math.min(index, plan.rows.length);
          plan.rows.splice(at, 0, r);
          if (editing >= at) editing++;
          save();
          render();
          $("activities")
            .querySelector('[data-row-index="' + plan.rows.indexOf(r) + '"]')
            ?.focus();
        });
      }
    });
  });
  if (!box.children.length)
    el(
      box,
      "p",
      $("filter").selectedIndex
        ? "해당 유형의 활동이 없습니다."
        : "이 학기에 담은 활동이 없어요.",
    );
  $("useDemo").hidden = false;
  $("hint").textContent = "가상 활동 3건이 2학년 1학기 계획에 추가됩니다.";
}
$("filter").onchange = render;
$("laterYears").onclick = () => {
  const open = $("terms").classList.toggle("allYears");
  $("laterYears").setAttribute("aria-expanded", String(open));
  $("laterYears").textContent = open ? "3·4학년 접기" : "3·4학년 보기";
};
$("cancel").onclick = clearEdit;
$("entry").onsubmit = (e) => {
  e.preventDefault();
  let r = {
    term: $("term").selectedIndex,
    kind: $("kind").value,
    task: $("task").value.trim(),
    state: $("state").value,
    amount: $("amount").disabled ? 0 : +$("amount").value,
    memo: $("memo").value,
  };
  if (units(r.kind) === "학점" && $("bulkCredit").checked) {
    if (!confirm("성적표에 별도로 인정된 " + r.amount + "학점을 합산할까요?"))
      return;
    r.bulk = true;
  }
  if (largeCredit(r)) {
    checkAmount();
    $("entryMore").open = true;
    $("amount").reportValidity();
    return;
  }
  if (!r.task) {
    $("task").focus();
    return;
  }
  if (r.kind === "전공") {
    r.major = $("assignment").value;
    r.area = $("area").value;
  }
  if (editOrigin) {
    // Refresh the saved record, keeping the original form snapshot until the user decides.
    save();
    const latest = plan.rows.findIndex((x) => x.id === editOrigin.id);
    editing = latest;
    if (latest < 0) {
      if (
        !confirm(
          "다른 탭에서 이 활동을 삭제했어요. 새 활동으로 복사할까요? 취소하면 초안은 계속 남아요.",
        )
      )
        return;
    } else {
      const latestRow = plan.rows[latest];
      // Keep units, amount and assignment together to avoid mixing points with credits.
      const groups = [
        ["제목", ["task"]],
        ["메모", ["memo"]],
        ["학기", ["term"]],
        ["진행 상태", ["state"]],
        ["유형과 이수 내역", ["kind", "amount", "major", "area", "bulk"]],
      ];
      const describe = (x, k) =>
        k === "memo"
          ? personalMemo(x)
          : k === "term"
            ? terms[x.term]
            : k === "area"
              ? x.area || "미지정"
              : k === "bulk"
                ? x.bulk
                  ? "일괄 인정"
                  : ""
                : (x[k] ?? "");
      const conflicts = [];
      for (const [label, fields] of groups) {
        const values = (x) => fields.map((k) => describe(x, k));
        const old = values(editOrigin),
          current = values(latestRow),
          draft = values(r);
        if (sameValue(current, old) || sameValue(current, draft)) continue;
        const takeOther = () => {
          for (const k of fields) {
            if (k === "memo") r.memo = personalMemo(latestRow);
            else if (latestRow[k] === undefined) delete r[k];
            else r[k] = latestRow[k];
          }
        };
        if (sameValue(draft, old)) takeOther();
        else
          conflicts.push({
            takeOther,
            text:
              label +
              " · 이 탭 " +
              draft.join(" ") +
              " / 다른 탭 " +
              current.join(" "),
          });
      }
      if (
        conflicts.length &&
        !confirm(
          "같은 활동이 다른 탭에서 변경됐어요.\n" +
            conflicts.map((x) => x.text).join("\n") +
            "\n확인하면 이 탭의 변경, 취소하면 다른 탭의 변경을 적용합니다.",
        )
      ) {
        for (const conflict of conflicts) conflict.takeOther();
      }
    }
  }
  if (editing >= 0) {
    let prev = plan.rows[editing];
    r.id = prev.id;
    if (r.state === prev.state && prev.previousState)
      r.previousState = prev.previousState;
    if (
      prev.task === r.task &&
      prev.kind === r.kind &&
      prev.state === r.state &&
      prev.term === r.term &&
      prev.amount === r.amount
    ) {
      if (prev.transcriptChecked) r.transcriptChecked = true;
      if (prev.pointChecked) r.pointChecked = true;
      if (prev.zeroChecked) r.zeroChecked = true;
    }
    const changeType =
      (units(prev.kind) === "학점") !== (units(r.kind) === "학점");
    if (
      changeType &&
      (prev.sourceKey || prev.courseMemo) &&
      !confirm(
        "활동 유형을 바꾸면 수업 원문 연결이 해제돼요. 원래 수업은 다시 담을 수 있어요. 변경할까요?",
      )
    )
      return;
    if (changeType && prev.courseMemo) r.memo = r.memo.trim();
    if (!changeType && (prev.courseMemo || prev.sourceKey)) {
      r.separateMemo = true;
      r.courseMemo = window.generatedMemo(prev);
    }
    if (
      !changeType &&
      (prev.task === r.task || prev.sourceKey || prev.courseName)
    ) {
      if (
        prev.independent &&
        prev.task === r.task &&
        prev.kind === r.kind &&
        prev.term === r.term &&
        prev.amount === r.amount
      )
        r.independent = true;
      for (const k of [
        "code",
        "ref",
        "page",
        "suggestedOn",
        "planBase",
        "courseName",
        "cohort",
        "referenceOnly",
        "sourceKey",
        "courseMemo",
        "facultyExample",
        "separateMemo",
        "sourceTime",
        "batch",
        "preparation",
      ])
        if (prev[k] != null) r[k] = prev[k];
    }
  }
  if (editing < 0) plan.rows.push(r);
  else plan.rows[editing] = r;
  plan.term = r.term;
  $("filter").selectedIndex = 0;
  clearEdit();
  save();
  render();
};
$("useDemo").onclick = () => {
  let n = 0;
  for (let [task, kind, amount] of [
    ["웹 프로그래밍", "전공", 0],
    [courses[pick], "전공", 0],
    ["진로 멘토링", "비교과", 40],
  ]) {
    if (!plan.rows.some((r) => r.term === 2 && r.task === task)) {
      plan.rows.push({
        task,
        kind,
        term: 2,
        amount,
        state: "계획",
        memo: "시연용 예시 · 개설 및 인정 여부 확인 필요",
      });
      n++;
    }
  }
  $("filter").selectedIndex = 0;
  save();
  render();
  $("hint").textContent =
    n + "건 추가 · 중복은 제외했습니다. 과목별 학점을 직접 입력하세요.";
};
$("vision").oninput = save;
function loadPlan(v, keepForm = false) {
  if (academicReady && currentTerm(v) !== currentTerm()) browsingTerm = null;
  plan = v;
  window.paintPractice?.();
  window.checkReceipt?.();
  pick = v.pick;
  changed = v.changed;
  fixed = v.fixed;
  $("vision").value = v.vision;
  $("goal").selectedIndex = v.goal;
  $("points").value = v.points;
  $("filter").selectedIndex = 0;
  if (!keepForm) clearEdit();
  oldDraw();
  render();
  if (academicReady) syncAcademic();
  window.reloadGuide?.();
}
let academicReady = false;
const oldDraw = draw;
draw = () => {
  oldDraw();
  save();
  render();
};
try {
  let raw = localStorage.getItem(key);
  if (raw && valid(JSON.parse(raw)) && validExtra(JSON.parse(raw))) {
    savedBase = identify(JSON.parse(raw), true);
    loadPlan(structuredClone(savedBase));
    notice("저장한 계획을 불러왔습니다.");
  } else {
    savedBase = structuredClone(plan);
    loadPlan(plan);
    notice("이 브라우저에 자동 저장");
  }
} catch {
  loadPlan(plan);
  notice("저장 상태를 확인할 수 없습니다. 백업 파일을 이용하세요.");
}
$("backup").onclick = () => {
  if (
    dirtyEntry &&
    !confirm(
      "작성 중인 활동 1건은 백업에 포함되지 않아요. 저장된 활동 " +
        plan.rows.length +
        "건만 받을까요? 취소하면 먼저 작성 중인 내용을 저장할 수 있어요.",
    )
  )
    return;
  save();
  let a = document.createElement("a");
  a.href = URL.createObjectURL(
    new Blob(
      [JSON.stringify({ ...plan, backupAt: new Date().toISOString() })],
      { type: "application/json" },
    ),
  );
  a.download = "내다부기-학기계획.json";
  a.click();
  notice(
    "백업 · 저장된 활동 " +
      plan.rows.length +
      "건" +
      (dirtyEntry ? " · 작성 중 1건 제외" : ""),
  );
  setTimeout(() => URL.revokeObjectURL(a.href), 3000);
};
$("restore").onclick = () => $("file").click();
$("file").onchange = async (e) => {
  let f = e.target.files[0];
  if (!f) return;
  try {
    let v = JSON.parse(await f.text());
    if (
      !valid(v) ||
      !validExtra(v) ||
      v.rows.some(
        (r) => r.independent != null && typeof r.independent !== "boolean",
      ) ||
      (v.trackPins != null && !Array.isArray(v.trackPins))
    )
      throw Error();
    const describe = (p) =>
      [
        p.profile?.year || "2026",
        "학번 · ",
        [p.profile?.first, p.profile?.second].filter(Boolean).join(" + ") ||
          "전공 미정",
        " · 활동 ",
        p.rows.length,
        "건 · 인정 ",
        creditReview(p.rows, p.profile).accepted.length,
        "건 · 체험 ",
        Object.keys(p.explore?.done || {}).length,
        "개 · 5년 계획 ",
        p.vision ? "있음" : "없음",
      ].join("");
    if (
      confirm(`현재   ${describe(plan)}
백업   ${describe(v)}
파일   ${f.name} · ${v.backupAt ? new Date(v.backupAt).toLocaleString("ko-KR") : "백업 일시 미상"}

현재 활동·전공·체험·5년 계획과 편집 내용이 교체됩니다. 별도 수강편람 설정은 복구되지 않습니다. 교체할까요?`)
    ) {
      loadPlan(v);
      save(true);
    }
  } catch {
    notice("지원하지 않는 백업입니다. 기존 계획을 유지했습니다.");
  } finally {
    e.target.value = "";
  }
};
function prepareReport() {
  if (window.demoPrinting) return;
  $("report").textContent =
    "내다부기  /  " +
    $("track").textContent +
    "\n" +
    $("summaryLine").textContent +
    "\n학생 입력 기준 · 학교 공식 증명서가 아닙니다.\n\n" +
    terms
      .map(
        (t, i) =>
          t +
          "\n" +
          (plan.rows
            .filter((r) => r.term === i)
            .map((r) => {
              const timing = placement(r);
              return (
                "• " +
                r.task +
                "  (" +
                summary(r) +
                ") " +
                (timing ? timing.now + " / " + timing.then + " · " : "") +
                r.memo
              );
            })
            .join("\n") || "—"),
      )
      .join("\n\n") +
    "\n\n졸업 후 5년 계획\n" +
    plan.vision;
}
window.addEventListener("beforeprint", prepareReport);
window.addEventListener("afterprint", () => {
  window.demoPrinting = false;
});
$("planPrint").onclick = () => {
  prepareReport();
  window.print();
};
