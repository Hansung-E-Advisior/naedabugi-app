// Official curriculum guidance, semester-specific listings and local imports stay distinct.
function createBook(rules, header) {
  const key = "hsu-offerings-v1",
    source = 9002,
    cse = 9001;
  const alias = (m, n) => rules.aliases[m]?.[n] || n;
  const id = (major, name) => canon(major) + "|" + canon(alias(major, name));
  const slot = (t) => (+t[0] - 1) * 2 + Number(t[2]) - 1;
  const map = new Map(),
    original = catalog.slice(),
    year = $("baseYear"),
    policy = $("bookPolicy");
  const get = (m, n) => {
    const k = id(m, n);
    if (!map.has(k))
      map.set(k, { slots: [], needs: [], local: [], published: [] });
    return map.get(k);
  };
  for (const [m, r] of Object.entries(rules.tracks)) {
    for (const name of rules.foundation) get(m, name).slots = [0, 1];
    for (const [when, names] of Object.entries(r.terms))
      for (const name of names) {
        const item = get(m, name);
        item.slots.push(slot(when));
        if (when === "2-2") item.recommended = r.recommended;
      }
  }
  for (const r of rules.required)
    Object.assign(get(r.major, r.course), {
      slots: [slot(r.term)],
      needs: r.needs,
      ref: r.ref,
      page: r.page,
    });
  for (const c of original) {
    const item = get(c[1], c[0]);
    if (c[2] === "캡스톤 편성" || c[3] === 174)
      for (const s of rawSemesters(c))
        item.published.push(+c[8].slice(0, 4) * 2 + s - 1);
  }
  function parse(text) {
    const lines = text
      .replace(/^\uFEFF/, "")
      .trimEnd()
      .split(/\r?\n/);
    function fields(s) {
      const cells = [];
      let cell = "",
        quoted = false;
      for (let i = 0; i < s.length; i++) {
        if (s[i] === '"') {
          if (quoted && s[i + 1] === '"') {
            cell += '"';
            i++;
          } else quoted = !quoted;
        } else if (!quoted && s[i] === ",") {
          cells.push(cell.trim());
          cell = "";
        } else cell += s[i];
      }
      if (quoted) throw Error("CSV 따옴표를 확인하세요.");
      return cells.concat(cell.trim());
    }
    if (
      fields(lines.shift()).join(",") !== header ||
      !lines.length ||
      lines.length > 10000
    )
      throw Error("양식의 열 이름과 행 수(1~10,000)를 확인하세요.");
    const seen = new Map();
    return lines.map((line, i) => {
      const cells = fields(line),
        [y, s, m, n, code, amount, pre, origin] = cells;
      const fail = () => {
        throw Error(
          i +
            2 +
            "행의 연도·학기·전공명·과목·코드·학점·선수 조건·출처를 확인하세요.",
        );
      };
      if (
        cells.length !== 8 ||
        !/^20\d\d$/.test(y) ||
        !/^[12]$/.test(s) ||
        !findTrack(m) ||
        !n ||
        n.length > 90 ||
        code.length > 24 ||
        !origin ||
        origin.length > 90 ||
        pre.length > 150 ||
        !/^([0-9]{1,2}(\.5)?)?$/.test(amount)
      )
        fail();
      const major = findTrack(m)[0],
        needs = pre ? pre.split("|").map((v) => v.trim()) : [];
      if (needs.some((v) => !v || canon(v) === canon(n))) fail();
      const k = id(major, n),
        signature = JSON.stringify([code, amount, needs]);
      if (seen.has(k) && seen.get(k) !== signature) fail();
      seen.set(k, signature);
      return {
        major,
        name: n,
        code,
        amount: +amount,
        needs,
        origin,
        time: +y * 2 + (+s - 1),
      };
    });
  }
  const showTime = (t) => Math.floor(t / 2) + "-" + ((t % 2) + 1);
  function install(rows) {
    catalog.splice(0, catalog.length, ...original);
    for (const item of map.values()) item.local = [];
    for (const r of rows) {
      get(r.major, r.name).local.push(r);
      catalog.push([
        r.name,
        r.major,
        "불러온 편람",
        source,
        1,
        r.origin,
        r.amount,
        r.code,
        showTime(r.time),
      ]);
    }
    $("bookStatus").textContent =
      "기본 자료 · 융합교과 29건 / 캡스톤 " +
      original.filter((c) => c[2] === "캡스톤 편성").length +
      "분반 / 컴퓨터공학부 4개 트랙 / 가이드북 필수 선수 관계 " +
      rules.required.filter((r) => r.needs.length).length +
      "건\n등록한 편람 " +
      rows.length +
      "행";
    $("preview").replaceChildren();
    $("ranks").replaceChildren();
    $("rankNote").replaceChildren();
  }
  function restore() {
    try {
      const text = localStorage.getItem(key);
      install(text ? parse(text) : []);
    } catch {
      install([]);
      $("bookStatus").textContent += " · 이전 편람을 읽을 수 없습니다.";
    }
  }
  restore();
  $("guideRule").onclick = () => readDoc(252, 147);
  $("bookFile").onchange = async (e) => {
    const file = e.target.files[0];
    if (!file) return;
    try {
      if (file.size > 4000000) throw Error("4MB 이하의 CSV를 사용하세요.");
      const text = await file.text(),
        rows = parse(text);
      localStorage.setItem(key, text);
      install(rows);
      refresh();
      search();
    } catch (err) {
      $("bookStatus").textContent = "기존 자료 유지 · " + err.message;
    } finally {
      e.target.value = "";
    }
  };
  $("clearBook").onclick = () => {
    localStorage.removeItem(key);
    install([]);
    refresh();
    search();
  };
  year.oninput = policy.onchange = () => {
    $("preview").replaceChildren();
    search();
  };
  const base = () =>
    year.value && year.validity.valid ? +year.value : +prof().year;
  const exact = (i) => 2 * base() + i;
  function info(c) {
    const item = map.get(id(c[1], c[0])) || {
      slots: [],
      needs: [],
      local: [],
      published: [],
    };
    const local = item.local[0];
    const times = [
      ...new Set(local ? item.local.map((r) => r.time) : item.published),
    ].sort();
    return {
      ...item,
      times,
      needs: [...new Set([...item.needs, ...(local?.needs || [])])],
      local,
    };
  }
  function allowed(c, i) {
    const a = info(c),
      t = exact(i);
    if (
      a.local ||
      policy.value === "strict" ||
      a.times.some((x) => Math.floor(x / 2) === Math.floor(t / 2))
    )
      return a.times.includes(t);
    if (a.slots.length) return a.slots.some((x) => x % 2 === i % 2);
    return !a.times.length || a.times.some((x) => x % 2 === i % 2);
  }
  function label(c, i) {
    const a = info(c),
      time = exact(i),
      yearTerm = showTime(time);
    const basis = a.local
      ? "등록 편람 · " + a.local.origin
      : a.times.includes(time)
        ? "편성표 일치"
        : a.slots.length
          ? "교육과정 기준 · 열리는지 확인 필요"
          : a.times.length
            ? "타 연도 편성 참고"
            : "열리는지 확인 필요";
    return [
      yearTerm,
      basis,
      a.times.length && !a.local && !a.times.includes(time)
        ? a.times.map(showTime).join("/") + " 편성"
        : "",
      a.needs.length
        ? "필수 선수 " + a.needs.join(" + ")
        : a.recommended
          ? "권장 선행 " + a.recommended
          : "먼저 들을 과목 확인 필요",
    ]
      .filter(Boolean)
      .join(" · ");
  }
  const course = (r) => [originalCourse(r) || r.task, r.major];
  const passed = (rows, n, i) =>
    rows.some(
      (r) =>
        r.term < i &&
        ["전공", "교양", "자유선택"].includes(r.kind) &&
        [r.task, originalCourse(r)].some(
          (name) => name && canon(name) === canon(n),
        ),
    );
  const missing = (c, i, rows) =>
    info(c).needs.filter((n) => !passed(rows, n, i));
  function listing(c) {
    const a = info(c);
    return [
      a.times.length
        ? (a.local ? "등록 편람 " : "편성 ") + a.times.map(showTime).join(", ")
        : "",
      a.slots.length
        ? "교육과정 " + a.slots.map((i) => terms[i]).join(" / ")
        : "",
      a.needs.length
        ? "필수 선수 " + a.needs.join(" + ")
        : a.recommended
          ? "권장 선행 " + a.recommended
          : "",
    ]
      .filter(Boolean)
      .join(" · ");
  }
  function semesters(c) {
    const a = info(c);
    if (!a.local && c[2] === "캡스톤 편성") return rawSemesters(c);
    return a.times.length
      ? [...new Set(a.times.map((x) => (x % 2) + 1))]
      : a.slots.length
        ? [...new Set(a.slots.map((x) => (x % 2) + 1))]
        : rawSemesters(c);
  }
  function candidates(t) {
    const seen = new Set();
    return [
      ...catalog.filter((c) => c[1] === t.n && [source, cse].includes(c[3])),
      ...t.courses,
      ...original.filter((c) => c[1] === t.n && c[2] === "캡스톤 편성"),
    ].filter((c) => {
      const k = id(t.n, c[0]);
      if (seen.has(k)) return false;
      seen.add(k);
      return true;
    });
  }
  function schedule(t, from, tier, relevant, add, issues) {
    const list = candidates(t),
      placed = new Set(),
      pending = new Set();
    const existing = (c) =>
      plan.rows.some(
        (r) =>
          units(r.kind) === "학점" &&
          ([r.task, originalCourse(r)].some(
            (n) => n && canon(alias(t.n, n)) === canon(alias(t.n, c[0])),
          ) ||
            (c[7] && r.code === c[7].split(" ")[0])),
      );
    const order = (c) => info(c).slots[0] ?? (tier(c) === 3 ? 6 : 2);
    list.sort(
      (a, b) =>
        order(a) - order(b) || tier(a) - tier(b) || relevant(b) - relevant(a),
    );
    const loads = Array(8).fill(0);
    function place(c) {
      if (placed.has(c) || existing(c) || pending.has(c)) return;
      pending.add(c);
      const a = info(c);
      for (const n of a.needs) {
        const pre = list.find((x) => canon(x[0]) === canon(n));
        if (pre) place(pre);
      }
      pending.delete(c);
      placed.add(c);
      const fixed = a.local || a.slots.length || a.times.length;
      const earliest =
        a.local || policy.value === "strict" ? from : Math.max(from, order(c));
      const opts = terms
        .map((_, i) => i)
        .filter((i) => i >= earliest && allowed(c, i));
      if (!fixed) opts.sort((x, y) => loads[x] - loads[y] || x - y);
      const i = opts.find(
        (i) => !missing(c, i, plan.rows.concat(add.rows)).length,
      );
      if (i === undefined) {
        issues.push(
          c[0] +
            " · " +
            (opts.length
              ? "선수 계획 필요 " + a.needs.join(", ")
              : "배치 가능한 학기 없음"),
        );
        return;
      }
      if (!fixed && loads[i] >= 2) return;
      loads[i]++;
      const record =
        !a.local &&
        original.find(
          (x) =>
            x[2] === "캡스톤 편성" &&
            id(x[1], x[0]) === id(t.n, c[0]) &&
            x[8] === showTime(exact(i)),
        );
      const evidence = record || c;
      add(
        i,
        "전공",
        c[0],
        t.n + " · " + c[2] + " · " + label(c, i),
        evidence[3],
        evidence[4] || 1,
        evidence,
      );
    }
    list.forEach(place);
  }
  return {
    candidates,
    schedule,
    allowed,
    label,
    info,
    listing,
    semesters,
    missing,
    course,
    base,
    showTime,
    exact,
    parse,
    sync: () => {
      const p = plan.advisor;
      year.value = Number.isInteger(p?.base) ? p.base : prof().year;
      policy.value = p?.policy === "strict" ? "strict" : "all";
    },
  };
}
