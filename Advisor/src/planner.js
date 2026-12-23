const key = "hsu-road-v1",
  terms = Array.from(
    { length: 8 },
    (_, i) => Math.floor(i / 2 + 1) + "학년 " + ((i % 2) + 1) + "학기",
  ),
  types = ["전공", "교양", "비교과", "학사제도", "교외활동", "자유선택"],
  states = ["계획", "신청", "완료", "인정"];

function validExtra(v) {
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
function notice(t) {
  $("status").textContent = t;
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
function save() {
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
    localStorage.setItem(key, JSON.stringify(plan));
    window.checkReceipt?.();
    notice("이 브라우저에 저장됨");
  } catch {
    notice("브라우저 저장 불가 · 백업 저장을 이용하세요.");
  }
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
function unitUI() {
  $("majorFields").hidden = $("kind").value !== "전공";
  $("unitLabel").hidden = !units($("kind").value);
  $("amount").disabled = $("unitLabel").hidden;
  $("unit").textContent = $("kind").value === "비교과" ? "포인트" : "학점";
  $("amount").step = $("kind").value === "비교과" ? 1 : 0.5;
}
$("kind").onchange = unitUI;
function clearEdit() {
  $("edit").hidden = true;
  editing = -1;
  $("entry").reset();
  $("term").selectedIndex = plan.term;
  $("cancel").hidden = true;
  $("editTitle").textContent = $("commit").textContent = "활동 추가";
  unitUI();
}
function summary(r) {
  return (
    (r.major ? r.major + " · " : "") +
    r.kind +
    " · " +
    r.state +
    (units(r.kind)
      ? r.amount
        ? " · " + r.amount + units(r.kind)
        : " · " + (r.kind === "비교과" ? "포인트" : "학점") + " 확인 필요"
      : "")
  );
}
function render() {
  if (academicReady) refresh();
  const rows = plan.rows,
    done = (r) => states.indexOf(r.state) >= 2,
    amt = (u) =>
      rows.reduce(
        (v, r) =>
          v + (r.state === "인정" && units(r.kind) === u ? r.amount : 0),
        0,
      );
  $("track").textContent =
    [plan.profile?.first, plan.profile?.second].filter(Boolean).join(" + ") ||
    "전체 학기 진행 상황";
  $("summaryLine").textContent =
    "완료·인정 " +
    rows.filter(done).length +
    "/" +
    rows.length +
    "건　 |　 인정 입력 " +
    amt("학점") +
    "학점 · " +
    amt("점") +
    "점";
  $("bar").value = rows.filter(done).length / (rows.length || 1);
  $("terms").replaceChildren();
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
    el(
      b,
      "span",
      arr.length
        ? arr.filter(done).length + " / " + arr.length + " 완료"
        : "계획 없음",
    );
  });
  $("semester").textContent = terms[plan.term];
  let box = $("activities");
  box.replaceChildren();
  rows.forEach((r, i) => {
    if (
      r.term !== plan.term ||
      ($("filter").selectedIndex && r.kind !== $("filter").value)
    )
      return;
    let block = el(box, "div", "", "activity");
    el(block, "small", summary(r));
    el(block, "b", r.task);
    if (r.memo) el(block, "p", r.memo);
    if (r.state === "계획" || r.state === "신청") {
      const mark = btn(block, "완료로 표시", () => {
        if (editing >= 0) {
          $("task").focus();
          return;
        }
        r.previousState = r.state;
        r.state = "완료";
        save();
        render();
      });
      mark.className = "markDone";
    } else if (
      r.state === "완료" &&
      ["신청", "계획"].includes(r.previousState)
    ) {
      btn(block, "완료 취소", () => {
        r.state = r.previousState;
        delete r.previousState;
        save();
        render();
      }).className = "markDone";
    }
    let actions = el(block, "div", "", "row");
    if (r.ref && academicReady) refBtn(actions, r.ref, r.page, "관련 자료");
    btn(actions, "수정 · 이동", () => {
      $("edit").hidden = false;
      editing = i;
      $("assignment").value = r.major || "";
      $("area").value = r.area || "미지정";
      for (let k of ["kind", "task", "state", "memo", "amount"])
        $(k).value = r[k];
      $("term").selectedIndex = r.term;
      unitUI();
      $("cancel").hidden = false;
      $("editTitle").textContent = "활동 수정";
      $("commit").textContent = "수정 저장";
      $("task").focus();
    });
    btn(actions, "삭제", () => {
      if (confirm("선택한 활동을 삭제할까요?")) {
        plan.rows.splice(i, 1);
        clearEdit();
        save();
        render();
      }
    });
  });
  if (!box.children.length)
    el(
      box,
      "p",
      $("filter").selectedIndex
        ? "해당 유형의 활동이 없습니다."
        : "아직 담은 활동이 없어요. 수업을 찾거나 동아리, 상담 같은 활동을 직접 기록해 보세요.",
    );
  $("useDemo").hidden = false;
  $("hint").textContent = "가상 활동 3건이 2학년 1학기 계획에 추가됩니다.";
}
$("filter").onchange = render;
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
  if (!r.task) {
    $("task").focus();
    return;
  }
  if (r.kind === "전공") {
    r.major = $("assignment").value;
    r.area = $("area").value;
  }
  if (editing >= 0) {
    let prev = plan.rows[editing];
    if (prev.task === r.task) {
      for (const k of ["code", "ref", "page", "suggestedOn"])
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
function loadPlan(v) {
  plan = v;
  window.checkReceipt?.();
  pick = v.pick;
  changed = v.changed;
  fixed = v.fixed;
  $("vision").value = v.vision;
  $("goal").selectedIndex = v.goal;
  $("points").value = v.points;
  $("filter").selectedIndex = 0;
  clearEdit();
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
    loadPlan(JSON.parse(raw));
    notice("저장한 계획을 불러왔습니다.");
  } else {
    loadPlan(plan);
    notice("이 브라우저에 자동 저장");
  }
} catch {
  loadPlan(plan);
  notice("저장 상태를 확인할 수 없습니다. 백업 파일을 이용하세요.");
}
$("backup").onclick = () => {
  save();
  let a = document.createElement("a");
  a.href = URL.createObjectURL(
    new Blob([JSON.stringify(plan)], { type: "application/json" }),
  );
  a.download = "내다부기-학기계획.json";
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 3000);
};
$("restore").onclick = () => $("file").click();
$("file").onchange = async (e) => {
  let f = e.target.files[0];
  if (!f) return;
  try {
    let v = JSON.parse(await f.text());
    if (!valid(v) || !validExtra(v)) throw Error();
    if (confirm("현재 계획을 백업 파일로 교체할까요?")) {
      loadPlan(v);
      save();
    }
  } catch {
    notice("지원하지 않는 백업입니다. 기존 계획을 유지했습니다.");
  } finally {
    e.target.value = "";
  }
};
$("planPrint").onclick = () => {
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
            .map((r) => "• " + r.task + "  (" + summary(r) + ") " + r.memo)
            .join("\n") || "—"),
      )
      .join("\n\n") +
    "\n\n졸업 후 5년 계획\n" +
    plan.vision;
  window.print();
  oldDraw();
};
