function startGuide(scenes) {
  const home = $("startHome"),
    stage = $("experience"),
    steps = $("schoolSteps"),
    journey = $("journey");
  const feelings = ["더 해보고 싶어요", "아직 모르겠어요", "다른 걸 해볼래요"];
  const count = scenes.length;
  const preference = "hsu-view-v1";
  let state,
    choice = null,
    revising = false;
  function read() {
    revising = false;
    const s = plan.explore || {};
    state = {
      term: currentTerm(),
      index:
        Number.isInteger(s.index) && s.index >= 0 && s.index < count
          ? s.index
          : 0,
      done: {},
      skipped: Array.isArray(s.skipped)
        ? s.skipped.filter((i) => Number.isInteger(i) && i >= 0 && i < count)
        : [],
      notes: terms.map((_, i) =>
        typeof s.notes?.[i] === "string" ? s.notes[i].slice(0, 240) : "",
      ),
    };
    for (let i = 0; i < count; i++) {
      const v = s.done?.[i];
      if (v && [0, 1].includes(v.pick) && [0, 1, 2].includes(v.like))
        state.done[i] = { pick: v.pick, like: v.like };
    }
    state.notes[state.term] ??= "";
    choice =
      [0, 1].includes(s.pickInProgress) && !state.done[state.index]
        ? s.pickInProgress
        : null;
  }
  function persist() {
    state.pickInProgress = choice;
    plan.explore = state;
    save();
    window.paintReach?.();
    $("miniStatus").textContent = $("status").textContent;
  }
  function view(beginner) {
    if (beginner && location.hash === "#explore") window.leaveAdvisor?.();
    home.hidden = !beginner;
    $("advanced").hidden = beginner;

    document.querySelector(".skip").href = beginner ? "#experience" : "#campus";
    document.querySelector(".skip").textContent = beginner
      ? "오늘의 체험으로 바로가기"
      : "본문으로 바로가기";
    $("headTag").textContent = beginner
      ? "1학년 대학생활 안내"
      : "2026 학사 자료　 /　 8학기 계획";
    home.dataset.busy = "no";
    if (beginner) {
      read();
      draw();
    }
    try {
      localStorage.setItem(preference, beginner ? "start" : "plan");
    } catch {}
    window.paintReach?.();
    if (beginner) window.showScreen?.(-1);
    window.scrollTo(0, 0);
  }
  function action(p, label, fn, cls = "link") {
    const b = btn(p, label, fn);
    b.className = cls;
    return b;
  }
  function addTask(p, title, memo, page) {
    const exists = plan.rows.find(
      (r) => r.task === title && r.term === state.term,
    );
    const button = action(
      p,
      exists
        ? "✓ 이번 학기 계획에 담았어요"
        : title.startsWith("진로 체험")
          ? "이번 주 체험을 계획에 담기"
          : "이번 학기 계획에 담기",
      () => {
        const r = {
          term: state.term,
          task: title,
          kind: "학사제도",
          suggestedOn: window.outreachToday?.(),
          memo,
          amount: 0,
          state: "계획",
          ref: 252,
          page,
        };
        if (dirtyEntry || editing >= 0) {
          window.paintReach?.();
          $("miniStatus").textContent =
            "내 계획에서 수정 중인 활동을 먼저 저장하거나 취소하세요.";
          return;
        }
        if (plan.rows.length >= 5000) {
          window.paintReach?.();
          $("miniStatus").textContent = "계획 저장 한도에 도달했습니다.";
          return;
        }

        if (state.notes[state.term] && !title.startsWith("진로 체험"))
          r.memo += "\n내 메모 · " + state.notes[state.term];
        plan.rows.push(r);
        plan.term = state.term;
        clearEdit();
        persist();
        render();
        draw();
        const saved = home.querySelector(
          "[data-saved-index='" + plan.rows.indexOf(r) + "']",
        );
        saved?.focus({ preventScroll: true });
        saved?.scrollIntoView({ block: "nearest" });
      },
      exists ? "link" : "primary",
    );
    button.disabled = exists;
    if (
      exists &&
      plan.rows.some(
        (r) =>
          r.task === title &&
          r.term === state.term &&
          ["완료", "인정"].includes(r.state),
      )
    )
      button.textContent = "✓ 마친 활동이에요";
    if (exists) {
      const link = action(p, terms[state.term] + "에서 보기", () =>
        window.seeActivity(exists),
      );
      link.dataset.savedIndex = plan.rows.indexOf(exists);
      link.setAttribute("aria-label", title + " · " + link.textContent);
    }
  }
  function jump(i) {
    home.dataset.busy = "yes";
    revising = false;
    state.index = i;
    choice = null;
    persist();
    draw();
    stage.focus();
    stage.scrollIntoView({ block: "nearest" });
  }
  function exploredAll() {
    return scenes.every((_, j) => state.done[j] || state.skipped.includes(j));
  }
  function next() {
    revising = false;
    for (let j = 1; j < count; j++) {
      const i = (state.index + j) % count;
      if (!state.done[i] && !state.skipped.includes(i)) return jump(i);
    }
    if (!state.done[state.index]) {
      if (stage.querySelector(".finishTip")) return;
      const panel = el(stage, "div", "", "finishTip");
      el(panel, "b", "다른 네 가지 상황은 이미 살펴봤어요.");
      action(panel, "기록 다시 보기", () =>
        $("nextWeek").scrollIntoView({ block: "center" }),
      );
      return;
    }
    jump((state.index + 1) % count);
  }
  function guide() {
    const term = state.term,
      liked = Object.keys(state.done).filter((i) => state.done[i].like === 0);
    const topics = liked.map((i) => scenes[i].choices[state.done[i].pick][2]);
    const latest =
      state.done[state.index]?.like === 0
        ? scenes[state.index].choices[state.done[state.index].pick][2]
        : topics.at(-1);
    const n = Object.keys(state.done).length;
    steps.replaceChildren();
    el(
      steps,
      "span",
      term ? terms[term] + " · 경험해 보기" : "1학기 · 둘러보기",
      "eyebrow",
    );
    el(steps, "h2", "이번 주에 해볼 일");
    const task = term
      ? "선배에게 첫 수업 물어보기"
      : n && !latest
        ? "지도교수에게 고민 한 가지 묻기"
        : "전공 탐색 노트 한 줄 쓰기";
    const prompt = term
      ? latest
        ? "“" +
          latest +
          "에 관심이 생겼어요. 처음 들을 만한 수업에서 어떤 과제를 하나요?”"
        : "“첫 전공 수업에서 가장 기억에 남은 과제는 뭐였어요?”"
      : n && !latest
        ? "“아직 끌리는 분야가 없어요. 서로 다른 분야를 경험해 볼 수 있는 수업 두 개를 알려 주실 수 있나요?”"
        : latest
          ? "“" + latest + "에 마음이 간 이유는 ___이었다.”"
          : "“이번 주 수업에서 시간 가는 줄 몰랐던 순간은 ___였다.”";
    const page = term ? 24 : n && !latest ? 23 : 25;
    const box = el(steps, "div", "", "guideItem");
    el(box, "b", task);
    el(
      box,
      "p",
      term
        ? "선배나 전공트랙팀상담에서 이렇게 물어보세요."
        : n && !latest
          ? "첫 상담에서 이 문장을 그대로 써도 돼요."
          : "아래에 빈칸만 채워 보세요. 생각나지 않으면 가장 답답했던 순간도 좋아요.",
    );
    el(box, "p", prompt, "sample");
    const note = el(box, "textarea", "");
    note.id = "firstNote";
    note.maxLength = 240;
    note.rows = 2;
    note.placeholder =
      term || (n && !latest)
        ? "물어보고 싶은 내용 한 줄"
        : "기억에 남는 순간 한 줄";
    note.setAttribute("aria-label", note.placeholder);
    note.value = state.notes[term];
    const saved = el(
      box,
      "small",
      "이 학기의 메모 · 이 브라우저에 자동 저장",
      "fine",
    );
    note.oninput = () => {
      state.notes[term] = note.value;
      persist();
      saved.textContent = $("status").textContent;
    };
    addTask(box, task, prompt, page);
    const tip = el(steps, "div", "", "guideItem");
    el(
      tip,
      "b",
      term
        ? "학생과 선배가 만나는 자리"
        : "전공을 정하기 전에도 상담할 수 있어요",
    );
    el(
      tip,
      "p",
      term
        ? "트라이앵글 전공트랙팀상담에는 교수, 졸업생, 재학생이 함께해요. 이번 학기 공고에서 일정을 확인하세요."
        : "입학 때 배정된 평생지도교수에게 대학 생활과 진로 고민을 함께 물어볼 수 있어요.",
    );
    action(
      tip,
      term ? "팀상담 안내 보기" : "지도교수 상담 안내 보기",
      () => readDoc(252, term ? 24 : 23),
    );
    const details = el(tip, "details", "");
    el(details, "summary", "어디에 문의하나요?");
    el(
      details,
      "p",
      "자율전공설계지원센터 · 02-760-4287\n2026 트랙가이드북 기준",
      "memoText",
    );
    action(details, "전공설계 상담 신청 방법", () => readDoc(252, 24));
    journey.replaceChildren();
    el(
      journey,
      "small",
      n + "개 체험" + (liked.length ? " · 관심 가는 활동 " + liked.length + "개" : "함"),
      "fine",
    );
    Object.entries(state.done).forEach(([i, v]) => {
      const row = el(journey, "div", "", "sw");
      action(row, scenes[i].choices[v.pick][2], () => jump(+i));
      el(row, "small", feelings[v.like]);
    });
  }
  function draw() {
    const i = state.index,
      s = scenes[i],
      d = revising ? null : state.done[i],
      n = Object.keys(state.done).length;
    home.dataset.scene = i;
    home.dataset.reflect = choice !== null ? "yes" : "no";
    window.paintReach?.();
    window.updateTrackHome?.();
    const hasRecords = !!(plan.rows.length || prof().first);
    if (home.dataset.hasRecords !== String(hasRecords)) {
      $("homeNotices").open = hasRecords;
      home.dataset.hasRecords = String(hasRecords);
    }
    $("nextWeek").hidden = !n;
    // With tracks saved, this semester's work comes first.
    document.body.classList.toggle("settled", !!prof().first && !exploring);
    // The start bar is for students with nothing saved yet.
    const fresh = !plan.rows.length && !plan.profile?.first;
    document.body.classList.toggle("fresh", fresh);
    $("welcome").hidden = !fresh;
    $("startYear").value = prof().year;
    $("startUnit").value = plan.trackContext?.entryUnit || "";
    if (fresh) drawSample();
    const termList = $("startTerm");
    while (termList.options.length > 2) termList.remove(2);
    if (state.term > 1) termList.add(new Option(terms[state.term]));
    termList.selectedIndex = Math.min(state.term, 2);
    $("season").parentElement.querySelector("b").textContent =
      state.term > 1 ? terms[state.term] + " · 신입생 학기로 변경" : "내 학기";
    [...$("season").children].forEach((b, j) => {
      b.setAttribute("aria-pressed", j === state.term);
      b.onclick = () => {
        state.term = j;
        setStanding(plan, j);
        browsingTerm = null;
        $("begin").selectedIndex = j;
        window.trackHomeTerm?.(j);
        if ($("edit").hidden) {
          plan.term = j;
          clearEdit();
          render();
        }
        persist();
        draw();
      };
    });
    stage.replaceChildren();
    guide();
    const step =
      choice !== null
        ? "1분 체험　2 / 2"
        : d
          ? "체험 결과"
          : "1단계 · 질문에 답하기";
    stage.dataset.phase = choice !== null ? "reflect" : d ? "result" : "pick";
    stage.setAttribute("aria-label", s.title + " · " + step);
    const rail = el(stage, "div", "", "rail");
    rail.setAttribute("aria-hidden", "true");
    for (let j = 0; j < 2; j++)
      el(rail, "i", "", d || choice !== null || !j ? "on" : "");
    const top = el(stage, "div", "", "row");
    el(
      top,
      "span",
      d
        ? "내가 고른 방법"
        : choice !== null
          ? "1분 체험　2 / 2"
          : "1분 체험으로 전공 찾기　1 / 2",
      "eyebrow",
    );
    el(top, "small", n ? n + "개 체험 기록" : "");
    if (revising || (state.done[i] && choice !== null))
      el(stage, "small", "두 번째 답을 고르면 이전 답이 바뀌어요.", "answerChange");
    if (choice !== null) {
      const picked = s.choices[choice];
      el(stage, "h2", picked[2]);
      el(stage, "div", picked[3], "sample").append(
        visuals.art(visuals.scenes[i][choice][0]),
      );
      el(stage, "b", "직접 해보고 싶은가요?", "choiceTitle");
      feelings.forEach((label, k) =>
        action(
          stage,
          label,
          () => {
            revising = false;
            state.skipped = state.skipped.filter((k) => k !== i);
            state.done[i] = { pick: choice, like: k };
            choice = null;
            persist();
            draw();
            stage.focus();
            stage.scrollIntoView({ block: "nearest" });
          },
          "answer",
        ),
      );
      action(stage, "← 다시 고르기", () => {
        choice = null;
        persist();
        draw();
        stage.focus();
      });
      return;
    }
    if (!d) {
      const cover = el(stage, "div", "", "sceneCover");
      el(cover, "h2", s.title);
      cover.append($("art").content.cloneNode(true));
      const clue = el(stage, "details", "", "sceneHint");
      el(clue, "summary", "상황 자세히 보기");
      el(clue, "p", s.scene);
      el(
        stage,
        "b",
        i === 0
          ? "어떻게 알려줄까요?"
          : i === 2
            ? "가게를 어떻게 소개할까요?"
            : s.ask,
        "choiceTitle",
      );
      const pair = el(stage, "div", "", "pictureChoice");
      s.choices.forEach(([answer], j) => {
        const b = action(
          pair,
          visuals.scenes[i][j][1],
          () => {
            home.dataset.busy = "yes";
            choice = j;
            persist();
            draw();
            stage.focus();
            stage.scrollIntoView({ block: "nearest" });
          },
          "answer",
        );
        b.prepend(visuals.art(visuals.scenes[i][j][0]));
        b.setAttribute("title", answer);
        el(clue, "p", visuals.scenes[i][j][1] + " · " + answer);
      });
      const row = el(stage, "div", "", "row");
      row.prepend(clue);
      if (revising)
        action(row, "변경 취소", () => {
          revising = false;
          choice = null;
          persist();
          draw();
          stage.focus();
        });
      else
        action(row, "둘 다 모르겠어요 · 다른 상황 보기", () => {
          if (!state.skipped.includes(i)) state.skipped.push(i);
          persist();
          if (exploredAll()) {
            draw();
            stage.focus();
            return;
          }
          next();
        });
      if (!revising && (state.skipped.length >= 2 || exploredAll())) {
        const option = el(stage, "div", "", "sample skipAlternative");
        const observe =
          "5분 관찰 · 학교에서 길을 헤맨 곳 한 군데를 지도에 표시하기";
        const completed = plan.rows.find(
          (r) =>
            r.term === state.term &&
            r.task === observe &&
            ["완료", "인정"].includes(r.state),
        );
        if (completed) {
          el(option, "b", "5분 관찰을 마쳤어요");
          el(
            option,
            "p",
            "길을 찾는 데 가장 도움이 된 표시를 떠올려 보세요. 다음에는 어떤 안내를 바꾸고 싶나요?",
          );
          action(option, "완료 기록 보기", () => window.seeActivity(completed));
        } else {
          el(option, "b", "답을 고르기 어렵다면 5분만 관찰해 보세요");
          el(
            option,
            "p",
            "학교에서 길을 헤맨 곳 한 군데를 지도에 표시해 보세요. 건너뛴 답은 추천에 쓰지 않아요.",
          );
          addTask(
            option,
            observe,
            "다음에 바꾸고 싶은 안내를 한 줄 남기기",
            24,
          );
        }
        action(option, "상담 방법 보기", () => readDoc(252, 24));
        if (exploredAll()) {
          stage.replaceChildren();
          el(stage, "h2", "다섯 가지 상황을 모두 살펴봤어요");
          el(
            stage,
            "p",
            n
              ? "답한 체험 " +
                  n +
                  "개 · " +
                  Object.entries(state.done)
                    .map(([j, v]) => scenes[j].choices[v.pick][2])
                    .join(", ")
              : completed
                ? "다음 체험을 시작하거나 상담에서 느낀 점을 이야기해 보세요."
                : "지금은 고르지 않아도 괜찮아요. 관찰하거나 상담부터 시작해 보세요.",
          );
          stage.append(option);
          action(stage, "체험 다시 시작", () => {
            state.skipped = [];
            jump(
              Math.max(
                0,
                scenes.findIndex((_, j) => !state.done[j]),
              ),
            );
          });
          stage.setAttribute("aria-label", "체험 마무리");
        } else stage.insertBefore(option, cover);
      }
      return;
    }
    const [, name, topic, task] = s.choices[d.pick];
    const track = tracks.find((t) => t[0] === name);
    const exampleCourse = catalog.find(
      (c) => c[1] === name && c[3] === 252 && !c[2].includes("교수진"),
    );
    if (d.like === 0) {
      const unit = plan.trackContext?.entryUnit || $("startUnit").value;
      const outside = unit && unit !== TR.P.free && !TR.plus(unit) && TR.unit(name) !== unit;
      el(stage, "h2", topic);
      el(stage, "p", visuals.scenes[i][d.pick][1] + " → " + name +
        (outside ? " · 다른 학부라 제2트랙 조건을 확인하세요." : " · 이번 주 체험은 학교 신청과 별개예요."));
      el(stage, "div", task, "sample").append(
        visuals.art(visuals.scenes[i][d.pick][0]),
      );
      addTask(stage, "진로 체험 · " + topic, task, track[2] + 1);
      const course = exampleCourse;
      el(stage, "b", "내 선택과 연결된 수업", "choiceTitle");
      el(stage, "p", "「" + course[0] + "」 · " + name);
      const related = el(stage, "div", "", "nextActions");
      const openCourse = action(
        related,
        "이 수업 보기",
        () => window.seeCourse(name, course[0], state.term),
        "outline",
      );
      openCourse.id = "openExperienceCourse";
      action(
        related,
        outside ? "함께 배울 전공 찾기" : "이 트랙으로 계획 미리 보기",
        () => window.tryMajor(name, true, course[0]),
        "outline",
      );

      action(related, "학교 가이드북에서 살펴보기", () =>
        readDoc(252, track[2] + 1),
      );
    } else {
      const left = count - n;
      el(
        stage,
        "h2",
        left
          ? d.like === 1
            ? "아직 몰라도 괜찮아요"
            : "다른 방법을 만나볼까요?"
          : "다섯 가지 상황을 모두 살펴봤어요",
      );
      if (
        Object.values(state.done).filter((v) => v.like === 1).length >= 2 &&
        !Object.values(state.done).some((v) => v.like === 0)
      ) {
        const talk = el(stage, "div", "", "counselAdvice");
        el(talk, "b", "두 번 이상 망설였다면 이렇게 물어보세요");
        el(
          talk,
          "p",
          "“서로 다른 분야를 하나씩 경험하려면 어떤 수업이 좋을까요?”",
        );
        action(talk, "1:1 상담 방법 보기", () => readDoc(252, 24));
      }
      if (d.like === 1 && exampleCourse) {
        el(stage, "p", "다음 상황으로 넘어가도 이 답은 남아요.");
      }
      const other = document.createElement("details");
      other.className = "talkHelp";
      el(other, "summary", "상담 방법 보기");
      if (left) {
        const upcoming = Array.from(
          { length: count },
          (_, k) => (i + 1 + k) % count,
        ).find((k) => !state.done[k]);
        if (d.like !== 1)
          el(stage, "p", "다음 상황 · " + scenes[upcoming].title);
      } else {
        const likes = Object.entries(state.done).filter(
          ([, v]) => v.like === 0,
        );
        if (likes.length)
          for (const [key, v] of likes)
            action(stage, scenes[key].choices[v.pick][2] + " 다시 보기", () =>
              jump(+key),
            );
        else {
          el(
            stage,
            "p",
            "마음에 든 게 없어도 괜찮아요. 다음 수업에서 조금 더 해보고 싶었던 순간을 하나만 남겨 보세요.",
          );
          for (const task of [
            "5분 관찰 · 학교에서 길을 헤맨 곳 한 군데를 지도에 표시하기",
            "5분 인터뷰 · 친구에게 첫 수업에서 놀란 점 한 가지 묻기",
          ]) {
            const card = el(stage, "div", "", "sample");
            el(card, "b", task);
            addTask(
              card,
              task,
              "해본 뒤 조금 더 해보고 싶었던 순간을 한 줄 남기기",
              24,
            );
          }
          action(stage, "메모에 한 줄 쓰기", () => {
            $("weekMore").open = true;
            $("firstNote").focus();
          });
        }
      }
      stage.append(other);
      const talk = other;
      el(
        talk,
        "p",
        "교수님이나 상담 선생님께 · “" +
          topic +
          "을 생각해 봤는데, 저한테 맞는지 모르겠어요. 직접 경험하려면 어디에서 시작할까요?”",
      );
      action(talk, "전공설계 상담 방법 보기", () => readDoc(252, 24));
    }
    const nav = el(stage, "div", "", "row");
    nav.classList.toggle("undecided", d.like === 1);
    action(
      nav,
      n < count ? "다음 상황" : "체험 다시 둘러보기",
      next,
      d.like ? "primary" : "link",
    );
    if (d.like === 1 && exampleCourse)
      action(nav, "「" + exampleCourse[0] + "」 수업 살펴보기", () =>
        window.seeCourse(name, exampleCourse[0], state.term),
      );
    action(nav, "같은 상황 다시 풀기", () => {
      revising = true;
      draw();
      stage.focus();
    });
  }
  window.goExperience = (i) => {
    explore();
    if (home.hidden) view(true);
    jump(i);
  };
  document.body.append($("reader"));
  window.exitGuide = () => view(false);
  $("toStart").onclick = (e) => {
    if (window.opensElsewhere?.(e)) return;
    e.preventDefault();
    exploring = false;
    view(true);
  };
  window.fillStart = () => {
    for (const [id, from] of [
      ["startYear", "year"],
      ["startUnit", "entryUnit"],
    ])
      $(id).replaceChildren(
        ...[...$(from).options].map((o) => o.cloneNode(true)),
      );
    if (!home.hidden) draw();
  };
  $("startYear").onchange = () => {
    $("year").value = $("startYear").value;
    update();
  };
  $("startTerm").onchange = () =>
    $("season").children[$("startTerm").selectedIndex]?.click();
  $("startUnit").onchange = () => {
    plan.trackContext = {
      ...plan.trackContext,
      entryUnit: $("startUnit").value,
    };
    drawSample();
    save();
  };
  let exploring = false;
  const explore = () => {
    exploring = true;
    document.body.classList.remove("settled");
  };
  $("tryFirst").onclick = () => {
    const experience = $("experience");
    experience.focus({ preventScroll: true });
    experience.scrollIntoView({ block: "center" });
  };
  $("tryAgain").onclick = () => {
    explore();
    $("experience").focus({ preventScroll: true });
    $("experience").scrollIntoView({ block: "center" });
  };
  // The same courses the planner suggests for a first semester, by unit.
  const homeCopy = [
    "#welcomeTitle",
    ".welcomeText > p",
    "#startBar button",
    "#sampleTitle",
    ".sampleText p",
  ].map((selector) => {
    const node = document.querySelector(selector);
    return [node, node.innerHTML];
  });
  function drawSample() {
    const picked = $("startUnit").value,
      unit = picked,
      second = state.term === 1,
      seen = new Set(),
      // First-semester courses open in both semesters are not offered twice.
      majors = catalog.filter(
        (c) =>
          unit && !second &&
          fromRow(c) === 8 &&
          unitOf(c[1]) === unit &&
          !seen.has(c[0]) &&
          seen.add(c[0]),
      ),
      shared = second
        ? catalog
            .filter(
              (c) =>
                c[3] === 174 && c[2] === "선필교" && semesters(c).includes(2),
            )
            .slice(0, 5)
        : catalog.filter(
            (c) => c[2] === "교양필수" && c[8] === "24학번" && autoEnrolled(c),
          ),
      card = $("sampleCard");
    card.replaceChildren();
    const department = picked && (TR.plus(picked) || TR.global(picked));
    const copy = [
      "이번 학기엔<br><span>뭘 배울까요?</span>",
      "우리 학과 수업과 문의처를 확인하세요.",
      "학과 계획 보기",
      "우리 학과 수업",
      "",
    ];
    homeCopy.forEach(
      ([node, original], i) =>
        (node.innerHTML = department ? copy[i] : original),
    );
    if (!picked) {
      $("startBar").querySelector("button").textContent = "전공 둘러보기";
    } else if (!department) {
      document.querySelector(".welcomeText > p").textContent =
        "내 학부에서 고를 수 있는 트랙을 비교해 보세요.";
    }
    if (department) {
      el(card, "b", picked + " · 학과 수업 예시");
      const courses = departmentExamples(picked);
      if (courses.length) el(card, "p", courses.join(" · "));
      el(card, "small", "개설·필수 여부는 학과에 확인하세요.");
      departmentLinks(card, picked, state.term);
      return;
    }
    const head = el(card, "div", "", "sampleHead");
    el(head, "b", second ? "1학년 2학기" : "1학년 1학기");
    el(
      head,
      "span",
      second ? "골라 들을 수 있는 교양 (2026년)" : unit ? unit + " 예시 (2026학번)" : "공통 교양 예시 (2026학번)",
    );
    const list = el(card, "ul", "");
    for (const c of [...majors, ...shared]) {
      const row = el(list, "li", "");
      el(row, "i", "").setAttribute("aria-hidden", "true");
      el(row, "b", c[0]);
      el(row, "span", majors.includes(c) ? "전공" : "교양");
      el(row, "span", c[6] ? c[6] + "학점" : "학점 미확인");
    }
    if (unit && !majors.length)
      el(
        card,
        "p",
        (second ? "1학년 2학기" : "1학년 1학기") +
          " 전공 과목은 학부에 확인하세요.",
      );
  }
  $("startBar").onsubmit = (e) => {
    e.preventDefault();
    const unit = $("startUnit").value;
    if (unit) return lab.start(unit);
    // An undecided student can browse without supplying admission data.
    window.exitGuide();
    go(5);
    $("job").focus({ preventScroll: true });
  };
  const campusArt = $("art")
    .content.querySelector(".dayCampus")
    .cloneNode(true);
  for (const node of campusArt.querySelectorAll("[id]")) {
    for (const use of campusArt.querySelectorAll(
      'use[href="#' + node.id + '"]',
    ))
      use.setAttribute("href", "#home-" + node.id);
    node.id = "home-" + node.id;
  }
  document.querySelector(".welcomeArt").append(campusArt);
  document.querySelector(".brand").onclick = (e) => $("toStart").onclick(e);
  $("planShortcut").onclick = () => {
    if (!plan.rows.length && editing < 0) {
      plan.term = state.term;
      clearEdit();
      render();
    }
    $("toPlan").click();
  };
  $("toPlan").onclick = () => {
    view(false);
    go(0);
  };

  const ready = () => {
    if (!home.hidden) {
      read();
      draw();
    }
  };
  let mode;
  try {
    mode = localStorage.getItem(preference);
  } catch {}
  view(
    mode
      ? mode === "start"
      : !!plan.explore ||
          !(
            plan.rows.length ||
            plan.profile?.first ||
            plan.vision ||
            plan.advisor
          ),
  );
  return ready;
}
