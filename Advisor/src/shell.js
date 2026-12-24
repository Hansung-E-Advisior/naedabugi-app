// One visible workspace at a time. Old panel indices remain stable for saved actions.
(() => {
  const pages = [
    "학기 계획",
    "수업 찾기",
    "트랙 설계",
    "졸업 점검",
    "학교 자료",
    "전공 탐색",
  ];
  const icons = [
    "M3 5h18v16H3zM7 3v5m10-5v5M3 11h18M8 15h3m2 0h3",
    "M17 10a7 7 0 1 1-14 0 7 7 0 0 1 14 0Zm-2 5 6 6",
    "M2 8l10-5 10 5-10 5L2 8Zm4 3v6q6 5 12 0v-6m4-3v8",
    "M5 3h14v18H5zM8 8h8m-8 6 3 3 5-6",
    "M4 3h6l2 3h9v14H3V3zM3 9h18",
    "M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0ZM16 8l-3 6-5 2 2-6z",
    "M3 10l9-7 9 7v11h-6v-7H9v7H3z",
  ];
  // Modified clicks keep the browser's own behaviour, such as a new tab.
  window.opensElsewhere = (e) =>
    e.metaKey || e.ctrlKey || e.shiftKey || e.altKey;
  const controls = [...$("barNav").children, $("toStart")];
  controls.forEach((b, i) => {
    b.textContent = pages[i] || "홈";
    b.insertAdjacentHTML(
      "afterbegin",
      '<svg width="21" height="21" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="' +
        icons[i] +
        '"/></svg>',
    );
    if (i < 6)
      b.onclick = (e) => {
        if (window.opensElsewhere(e)) return;
        e.preventDefault();
        navigate(i);
      };
  });
  // Match DOM and keyboard navigation to the visual order.
  [5, 2, 1, 0, 3, 4].forEach((i) => {
    $("barNav").append(controls[i]);
    controls[i].dataset.screenIndex = i;
  });
  const routes = [
    "plan",
    "courses",
    "majors",
    "graduation",
    "library",
    "explore",
    "today",
  ];
  controls.forEach((b, i) => (b.href = "#" + routes[i]));
  // Search text and filters live in the address, so reload and links keep them.
  const fields = {
    1: { q: "cq", major: "cmajor", type: "ctype", when: "offered", for: "targetOnly" },
    4: { q: "rq", doc: "refChoice" },
  };
  function hashFor(i) {
    const query = new URLSearchParams();
    for (const [key, id] of Object.entries(fields[i] || {})) {
      const e = $(id);
      if (e.tagName === "SELECT" ? e.selectedIndex > 0 : e.value.trim())
        query.set(key, e.value);
    }
    // Results depend on the chosen semester as well as the filters.
    const term = $("cterm").selectedIndex;
    if (i === 1 && term >= 0 && (query.has("for") || term !== currentTerm()))
      query.set("term", term + 1);
    return "#" + routes[i === -1 ? 6 : i] + (query.size ? "?" + query : "");
  }
  function restoreFields(i, query) {
    if (!fields[i] || hashFor(i) === location.hash) return;
    for (const [key, id] of Object.entries(fields[i])) {
      const e = $(id),
        value = query.get(key) || "";
      if (e.tagName !== "SELECT") e.value = value.slice(0, 200);
      else {
        const at = [...e.options].findIndex((o) => o.value === value);
        e.selectedIndex = value && at > 0 ? at : 0;
      }
    }
    if (i === 1) {
      const term = Number(query.get("term")) - 1;
      if (Number.isInteger(term) && term >= 0 && term < terms.length)
        chooseCourseTerm(term);
      else chooseCourseTerm(currentTerm());
      search();
    } else searchRefs();
  }
  function readRoute() {
    const [name, query] = location.hash.slice(1).split("?");
    const at = routes.indexOf(name);
    return { screen: at === 6 ? -1 : at, known: at >= 0, query: new URLSearchParams(query) };
  }
  window.syncRoute = () => {
    if (historyMove || !fields[visible]) return;
    try {
      history.replaceState({ ...history.state, screen: visible }, "", hashFor(visible));
    } catch {}
  };
  let visible = -2,
    historyMove = false;
  function patchVisit(fields) {
    try { history.replaceState({...history.state, ...fields}, "", location.href); } catch {}
  }
  // Store an uncommitted candidate only in the current navigation entry.
  window.rememberPair = () => {
    if (visible === 2 && !historyMove)
      patchVisit({ pair: [$("first").value, $("second").value, $("entryUnit").value] });
  };
  function navigate(i) {
    if (i === -1) {
      $("toStart").click();
      return;
    }
    if (!$("startHome").hidden) window.exitGuide();
    go(i);
  }
  function show(i) {
    const was = visible;
    visible = i;
    const home = i === -1;
    $("plannerBody").hidden = i !== 0;
    $("demoMore").hidden = i !== 2;
    $("screenTitle").textContent = home ? "이번 학기" : pages[i];
    document.title = $("screenTitle").textContent + " | 내다부기";
    $("termPicker").hidden = !home;
    $("pageActions").replaceChildren();
    if (home) {
      const stamp = new Intl.DateTimeFormat("ko-KR", {
        timeZone: "Asia/Seoul",
        month: "long",
        day: "numeric",
        weekday: "long",
      }).format(new Date());
      el($("pageActions"), "small", stamp);
    } else {
    }
    controls.forEach((b, n) => {
      const active = n === (home ? 6 : i);
      if (active) b.setAttribute("aria-current", "page");
      else b.removeAttribute("aria-current");
    });
    document.body.dataset.screen = routes[home ? 6 : i];
    $("recordTools").open = false;
    const tab = controls[home ? 6 : i];
    // Keep the current page in view on the scrolling phone menu.
    const strip = $("siteNav");
    strip.scrollLeft = tab.offsetLeft - (strip.clientWidth - tab.offsetWidth) / 2;
    if (home) lab.overview();
    if (i === 2) {
      lab.reset();
      window.openPlanDesk();
    }
    if (i === 5) guideMatches();
    $("planIntro").hidden = !!plan.rows.length || !!prof().first;
    if (i === 0 && editing >= 0) $("edit").hidden = false;
    sync();
    if (!historyMove && was !== i) {
      const url = hashFor(i);
      try {
        history[was === -2 ? "replaceState" : "pushState"](
          { screen: i },
          "",
          url,
        );
      } catch {}
    }
    window.scrollTo(0, i === 5 ? window.advisorScroll || 0 : 0);
    window.advisorScroll = 0;
    if (was !== -2)
      $(home && document.body.classList.contains("fresh") ? "welcomeTitle" : "screenTitle").focus({
        preventScroll: true,
      });
  }
  function sync() {
    const review = creditReview(plan.rows),
      accepted = review.accepted.length;
    $("gradLabel").textContent = accepted
      ? "인정 내역 " + accepted + "건을 반영했어요."
      : +prof().year > 2026
        ? prof().year + "학번 졸업 기준은 아직 없어요."
        : "아래는 졸업 목표예요.";
    const finished = plan.rows.filter(
      (r) => r.state === "완료" && units(r.kind) === "학점",
    ).length;
    if (finished)
      $("gradLabel").textContent =
        "완료 " +
        finished +
        "건 · 학점을 입력하면 반영돼요." +
        (accepted ? " 인정 " + accepted + "건은 반영했어요." : "");
    if (review.pending.length)
      $("gradLabel").textContent =
        "인정 반영 " +
        accepted +
        "건 · 확인 대기 " +
        review.pending.length +
        "건 (합계 제외)";
    $("workspace").classList.toggle("writing", !$("edit").hidden);
  }
  function guideMatches() {
    const box = $("fromGuide");
    box.replaceChildren();
    if (Object.keys(plan.practice || {}).length)
      btn(box, "내가 해본 활동과 다음 제안 보기", window.openPractice);
    const matches = Object.entries(plan.explore?.done || {}).filter(
      ([i, v]) => v?.like === 0 && experienceData[i]?.choices?.[v.pick],
    );
    if (!matches.length) {
      btn(box, "모르겠다면 1분 체험", () => {
        navigate(-1);
        $("tryAgain").click();
      }).className = "label";
      return;
    }
    el(box, "small", "다시 해보고 싶은 활동에서 이어지는 전공");
    for (const [i, v] of matches) {
      const [, major, topic] = experienceData[i].choices[v.pick];
      btn(box, topic + " (" + major + ")", () => window.tryMajor(major));
    }
  }
  window.seeTerm = (i) => {
    if (!$("edit").hidden) {
      navigate(0);
      $("task").focus();
      return;
    }
    plan.term = i;
    $("filter").selectedIndex = 0;
    clearEdit();
    save();
    render();
    navigate(0);
  };
  window.editCredit = (row) => {
    if (!plan.rows.includes(row)) return;
    window.exitGuide();
    if (!$("edit").hidden && editing !== plan.rows.indexOf(row)) {
      if (dirtyEntry || editing >= 0) {
        navigate(0);
        $("draftStatus").textContent =
          "작성 중인 내용을 유지했어요. 먼저 저장하거나 취소한 뒤 학점을 입력해 주세요.";
        $("task").focus();
        return;
      }
      clearEdit();
    }
    if (editing !== plan.rows.indexOf(row)) {
      window.seeActivity(row);
      const index = plan.rows.indexOf(row);
      if (index < 0) return;
      $("activities")
        .querySelector('[data-row-index="' + index + '"] .editActivity')
        ?.click();
    } else navigate(0);
    if (editing >= 0) {
      $("amount").focus();
      $("amount").select();
    }
  };
  // Completed work counts only after the transcript credit is recorded.
  window.recordCredit = (row) => {
    if (dirtyEntry || editing >= 0) return window.editCredit(row);
    window.exitGuide();
    if (!$("edit").hidden) clearEdit();
    window.seeActivity(row);
    $("activities")
      .querySelector(
        '[data-row-index="' + plan.rows.indexOf(row) + '"] .enterCredit',
      )
      ?.click();
  };
  window.seeActivity = (row) => {
    if (!plan.rows.includes(row)) return;
    window.seeTerm(row.term);
    if (!$("edit").hidden) return;
    const block = $("activities").querySelector(
      '[data-row-index="' + plan.rows.indexOf(row) + '"]',
    );
    if (block) {
      block.querySelector(".activityMore").open = true;
      block.focus({ preventScroll: true });
      block.scrollIntoView({ block: "center" });
    }
  };
  window.seeCourse = (major, name, term, practice = false) => {
    const fromHome = visible === -1;
    const scene = plan.explore?.index;
    if (fromHome && !practice && experienceData[scene]) patchVisit({scene});
    navigate(1);
    $("clearQuery").click();
    $("cmajor").value = major;
    $("cq").value = name;
    chooseCourseTerm(term);
    $("targetOnly").selectedIndex = 0;
    search();
    if (practice) btn($("pageActions"), "← 체험 결과", window.openPractice);
    else if (fromHome && experienceData[scene]) {
      const back = btn($("pageActions"), "← 체험으로 돌아가기", () => {
        window.goExperience(scene);
        const link = $("openExperienceCourse") || $("experience");
        link.focus();
      });
      $("pageActions").replaceChildren(back);
      const context = el(
        $("pageActions"),
        "small",
        "체험에서 본 수업 · " + name,
      );
      $("pageActions").prepend(context);
    }
    $("courseShelf").tabIndex = -1;
    $("courseShelf").focus({ preventScroll: true });
    $("courseShelf").scrollIntoView({ block: "nearest" });
  };
  window.tryMajor = (name, fromScene = false, course = "") => {
    window.sceneLink = { name, course };
    const scene = visible === -1 && fromScene ? plan.explore?.index : null;
    if (scene != null) patchVisit({scene});
    try {
      openTrack(name, fromScene);
    } finally {
      // The result sits well below the top of the first screen.
      if (scene != null && experienceData[scene])
        btn($("pageActions"), "← 체험으로 돌아가기", () => {
          window.goExperience(scene);
          ($("openExperienceCourse") || $("experience")).focus();
        });
    }
  };
  const openTrack = (name, fromScene) => {
    const [first, second] = lab.fit(name);
    if (!first) return lab.pickFirst(second);
    lab.review(first, second, !second);
    if (!fromScene) return;
    $("begin").selectedIndex = currentTerm();
    $("generate").click();
  };
  // Restore only the immediately preceding draft. Never discard later edits.
  const receipt = el($("plannerBody"), "div", "", "receipt");
  receipt.hidden = true;
  $("overview").append(receipt);
  let undo = null;
  // Keep row identifiers only. Reopening a group never rolls back later edits.
  const batchKey = "naedabugi.batch." + location.pathname;
  const lastBatch = el($("plannerBody"),"details","","lastBatch");
  $("overview").append(lastBatch);
  function showBatch(ids) {
    lastBatch.hidden = true;
    lastBatch.replaceChildren();
    try {
      if (ids) sessionStorage.setItem(batchKey,JSON.stringify(ids));
      else ids=JSON.parse(sessionStorage.getItem(batchKey));
    } catch {}
    if (!Array.isArray(ids)) return;
    const rows = plan.rows.filter(row=>row.id && ids.includes(row.id));
    if (!rows.length) return;
    lastBatch.hidden = false;
    el(lastBatch,"summary","최근 함께 담은 항목 " + rows.length + "건");
    for (const row of rows)
      btn(lastBatch,terms[row.term]+" · "+row.task,()=>window.seeActivity(row));
  }
  showBatch();
  window.saveSuggestion = (next, description, extra = null) => {
    if (dirtyEntry) {
      navigate(0);
      $("task").focus();
      return;
    }
    const prev = structuredClone(plan);
    if (next.profile) {
      const keep = [next.profile.first, next.profile.second].filter(Boolean);
      next.formerTracks = [
        ...new Set([
          ...(Array.isArray(plan.formerTracks) ? plan.formerTracks : []),
          prof().first,
          prof().second,
        ]),
      ].filter((n) => n && findTrack(n) && !keep.includes(n));
    }
    // A successful recheck resolves the old preparation warning for this pair.
    if (next.profile && next.trackContext && next.profile !== plan.profile) {
      next.rows = next.rows.map((r) => {
        const prep = r.preparation;
        if (
          !prep ||
          prep.first !== next.profile.first ||
          prep.second !== next.profile.second ||
          TR.inspect(next.profile, next.trackContext).errors.length ||
          (typeof prep.reason === "string" &&
            prep.reason.includes("B0") &&
            !Object.keys(TR.P.foundation).some(
              (code) =>
                prep.reason.includes(code) &&
                next.trackContext[code] === "B0 이상",
            ))
        )
          return r;
        const clean = {
          ...r,
          memo: r.memo.replace(/^준비용 · 트랙 조건 미충족 · /, ""),
        };
        delete clean.preparation;
        return clean;
      });
    }
    loadPlan(next);
    const merged = save();
    go(0);
    const added = plan.rows.filter(r=>!prev.rows.some(old=>old.id===r.id));
    if (added.length) showBatch(added.map(r=>r.id));
    undo = { prev, after: JSON.stringify(plan) };
    receipt.replaceChildren();
    receipt.hidden = false;
    el(receipt, "b", extra ? description + " " + extra.ask : description);
    if (merged) {
      undo = null;
      el(
        receipt,
        "small",
        "다른 탭의 활동과 병합했어요. 변경할 항목은 개별 수정하세요.",
      );
      return;
    }
    if (extra) btn(receipt, extra.label, extra.run).className = "keepTrack";
    el(receipt,"small","수정·새로고침 전까지 취소 가능");
    btn(receipt, "방금 저장 되돌리기", () => {
      if (!undo || undo.after !== JSON.stringify(plan)) {
        receipt.textContent = "그 뒤 변경된 기록이 있어 되돌릴 수 없어요.";
        return;
      }
      if (editing >= 0) {
        $("draftStatus").textContent =
          "수정 중인 활동을 먼저 저장하거나 취소해 주세요. 입력한 내용은 그대로예요.";
        $("task").focus();
        return;
      }
      const keepForm = !$("edit").hidden;
      const prior = undo.prev;
      undo = null;
      loadPlan(prior, keepForm);
      showBatch([]);
      save();
      go(0);
      receipt.hidden = false;
      receipt.textContent = keepForm
        ? "추천 저장만 취소했어요. 작성 중인 내용은 이어서 저장하세요."
        : "저장 전 계획으로 돌아왔어요.";
      if (keepForm) $("task").focus();
    });
  };
  window.checkReceipt = () => {
    showBatch();
    if (!undo || JSON.stringify(plan) !== undo.after) {
      undo = null;
      receipt.hidden = true;
    }
  };
  // The menu closes like any other site menu: outside click or Escape.
  document.addEventListener("click", (e) => {
    if (!$("recordTools").contains(e.target)) $("recordTools").open = false;
  });
  $("recordTools").addEventListener("keydown", (e) => {
    if (e.key !== "Escape" || !$("recordTools").open) return;
    $("recordTools").open = false;
    $("recordTools").querySelector("summary").focus();
  });
  $("fileTools").addEventListener("click", (e) => {
    if (e.target.tagName === "BUTTON") $("recordTools").open = false;
  });
  window.showScreen = show;
  window.refreshShell = sync;
  window.addEventListener("popstate", (e) => {
    const route = readRoute();
    // Typed or pasted addresses have no saved state.
    const i = Number.isInteger(e.state?.screen) ? e.state.screen : route.screen;
    if (i < -1 || i > 5 || (!e.state && !route.known)) return;
    historyMove = true;
    try {
      navigate(i);
      restoreFields(i, route.query);
      if (i === -1 && experienceData[e.state?.scene]) {
        window.goExperience(e.state.scene);
        const target = $("openExperienceCourse") || $("experience");
        target.focus({preventScroll:true});
        requestAnimationFrame(() => {
          if (visible === -1) target.scrollIntoView({block:"center"});
        });
      }
      if (i === 5 && resumeOnBack) {
        resumeOnBack = false;
        window.resumeExplore();
      }
      if (i === 4 && e.state?.question != null)
        $("refsList").querySelectorAll(".refQuestions button")[e.state.question]?.focus();
    } finally {
      historyMove = false;
    }
  });
  document
    .querySelectorAll("[data-go]")
    .forEach((b) => (b.onclick = () => navigate(Number(b.dataset.go))));
  $("addCourse").onclick = () => {
    navigate(1);
    chooseCourseTerm(plan.term);
    resetCourses(false);
    $("cq").focus({ preventScroll: true });
  };

  function add(credit) {
    if (credit && (dirtyEntry || editing >= 0)) {
      $("draftStatus").textContent =
        "작성 중인 기록을 유지했어요. 먼저 저장하거나 취소한 뒤 이수 내역을 추가하세요.";
      $("task").focus();
      return;
    }
    if (editing < 0) {
      $("edit").hidden = false;
      $("cancel").hidden = false;
      if (credit) {
        $("entryMore").open = true;
        $("state").value = "인정";
        $("kind").value = "전공";
        unitUI();
      }
    }
    sync();
    $("task").focus({ preventScroll: true });
    $("edit").scrollIntoView({ block: "nearest" });
  }
  $("planIntro").onclick = () => navigate(-1);
  $("addItem").onclick = () => add(false);
  $("newCredit").onclick = () => {
    navigate(0);
    add(true);
  };
  $("cancel").addEventListener("click", sync);
  $("activities").addEventListener("click", sync);
  $("demoMore").append($("useDemo"), $("hint"));
  const destination = $("cterm").parentElement;
  const resultRow = $("found").parentElement;
  resultRow.id = "courseShelf";
  resultRow.prepend(destination);
  const confirmed = document.createElement("button");
  confirmed.id = "confirmedOnly";
  confirmed.type = "button";
  confirmed.textContent = "편성 확인만";
  confirmed.title = "담을 학기 편성표에 있는 과목만 보기";
  confirmed.onclick = () => {
    $("targetOnly").selectedIndex = 0;
    $("offered").selectedIndex = $("offered").selectedIndex === 4 ? 0 : 4;
    search();
  };
  const yearOnly = document.createElement("button");
  yearOnly.id = "yearOnly";
  yearOnly.type = "button";
  yearOnly.textContent = "내 학년 권장";
  yearOnly.title = "편성 확인 대신 선택 학년의 교육과정 보기";
  yearOnly.hidden = true;
  yearOnly.onclick = () => {
    $("offered").selectedIndex = 0;
    $("targetOnly").selectedIndex = $("targetOnly").selectedIndex === 2 ? 0 : 2;
    search();
  };
  destination.after(confirmed,yearOnly);
  $("rankNow").addEventListener("click", () => {
    const result = $("rankNote");
    result.focus({preventScroll:true});
    result.scrollIntoView({ block: "start" });
  });
  // Move focus without replacing the screen name in the address.
  document.querySelector(".skip").onclick = (e) => {
    e.preventDefault();
    const target = visible === -1 ? $("experience") : $("screenTitle");
    target.focus();
    target.scrollIntoView({ block: "start" });
  };
  window.fillStart();
  const initial = readRoute();
  const reloading = performance.getEntriesByType("navigation")[0]?.type === "reload";
  let resumeOnBack = reloading && initial.screen === 2;
  if (initial.known) {
    historyMove = true;
    navigate(initial.screen);
    restoreFields(initial.screen, initial.query);
    const pair = history.state?.pair;
    if (resumeOnBack && Array.isArray(pair)) {
      const [first,second,unit] = pair;
      if (unit && [...$("entryUnit").options].some(o => o.value === unit))
        $("entryUnit").value = unit;
      if (first && findTrack(first)) lab.review(first, findTrack(second) ? second : "", true);
      else if (second && findTrack(second)) lab.pickFirst(second);
    }
    if (initial.screen === 5 && reloading)
      window.resumeExplore();
    historyMove = false;
    try {
      history.replaceState(
        { ...history.state, screen: visible },
        "",
        hashFor(visible),
      );
    } catch {}
  } else show($("startHome").hidden ? 0 : -1);
})();
