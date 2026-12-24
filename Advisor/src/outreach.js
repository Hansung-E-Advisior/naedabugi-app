// Rules only propose actions. They never alter course or completion records.
function outreach(months, scenes) {
  const groups = ["Plan", "Explore", "School"];
  const main = $("reachMain"),
    more = $("reachMore"),
    modal = $("reachCalendar");
  const today = () =>
    new Intl.DateTimeFormat("sv-SE", { timeZone: "Asia/Seoul" }).format(
      new Date(),
    );
  const dayAfter = (day, n) =>
    new Date(Date.parse(day) + n * 86400000).toISOString().slice(0, 10);
  const option = () => plan.outreach || {};
  window.outreachToday = today;
  const enabled = (g) => option()[g] !== false;
  function candidates(day) {
    const list = [],
      m = Number(day.slice(5, 7)),
      month = day.slice(0, 7);
    function push(
      group,
      id,
      rank,
      tag,
      title,
      why,
      action,
      run,
      description = why,
    ) {
      if (enabled(group))
        list.push({ id, rank, tag, title, why, action, run, description });
    }
    const tc = plan.trackContext || {};
    const termNow = Number(tc.standing) || (plan.explore?.term === 1 ? 2 : 0);
    const profile = prof();
    const route = $("route").selectedIndex;
    if (
      termNow === 2 &&
      !profile.second &&
      route < 2 &&
      !TR.plus(tc.entryUnit)
    ) {
      push(
        "Plan",
        "select-" + day.slice(0, 4),
        79,
        "1학년 2학기 · 트랙 선택",
        "두 번째 트랙도 비교해 보세요",
        "보통 11월에 신청해요. 학사공지에서 이번 신청 대상과 기간을 먼저 확인하세요.",
        "트랙 조합 보기",
        () => openPlan(2),
      );
    }
    if (profile.first) {
      const result = TR.inspect(profile, tc);
      const important =
        result.errors[0] ||
        result.notes.find((t) => /B0|선발|창의융합전공설계/.test(t));
      if (important)
        push(
          "Plan",
          "track-" + profile.first + "-" + profile.second + "-" + important,
          91,
          "트랙 선택 조건",
          "신청 전에 확인할 항목이 있어요",
          important,
          "트랙 조건 확인",
          () => openPlan(2),
        );
    }
    const sorted = plan.rows
      .filter((r) => ["계획", "신청"].includes(r.state) && r.kind === "전공")
      .sort((a, b) => a.term - b.term);
    for (const row of sorted) {
      const c = book.course(row),
        a = book.info(c),
        missing = book.missing(c, row.term, plan.rows);
      const mismatch =
        (a.times.length || a.slots.length || a.local) &&
        !book.allowed(c, row.term);
      if (!missing.length && !mismatch) continue;
      const searchName = missing[0] || row.task;
      push(
        "Plan",
        JSON.stringify(["rule", row.term, row.major, row.task, missing]),
        100,
        "수강 계획 점검 · " + terms[row.term],
        missing.length
          ? "「" + row.task + "」 전에 들어야 할 수업이 있어요"
          : "「" + row.task + "」의 학기를 다시 확인하세요",
        missing.length
          ? "앞 학기 계획에 " +
              missing.join(", ") +
              " 과목이 없어요. 이미 들었다면 이수 기록을 먼저 확인하세요."
          : "선택한 학기와 현재 편성 자료 또는 권장 이수 순서가 달라요. " +
              book.listing(c),
        missing.length ? "선수과목 찾기" : "다른 학기 살펴보기",
        () => {
          openPlan(1);
          $("clearQuery").click();
          $("cq").value = searchName;
          search();
          $("cq").focus();
        },
      );
    }
    const s = plan.explore,
      done = Object.entries(s?.done || {}).filter(
        ([i, v]) => scenes[i]?.choices?.[v?.pick] && [0, 1, 2].includes(v.like),
      );
    const term = s?.term === 1 ? 1 : 0,
      unsure = done.filter(([, v]) => v.like === 1);
    const beginners = !$("startHome").hidden || !!s;
    if (beginners) {
      if (unsure.length >= 2 && !done.some(([, v]) => v.like === 0))
        push(
          "Explore",
          "talk-" + term,
          88,
          "전공 탐색 · 상담 제안",
          "고민을 그대로 가져가도 괜찮아요",
          "체험에서 ‘아직 모르겠어요’를 두 번 이상 골랐어요. “서로 다른 분야를 하나씩 경험하려면 어떤 수업이 좋을까요?”라고 물어보세요.",
          "1:1 상담 방법 보기",
          () => readDoc(252, 24),
        );
      for (const [i, v] of done.filter(([, v]) => v.like === 0)) {
        const [, major, topic, task] = scenes[i].choices[v.pick],
          track = tracks.find((t) => t[0] === major);
        const row = plan.rows.find(
          (r) => r.kind === "학사제도" && r.task === "진로 체험 · " + topic,
        );
        if (!row && +i === s.index && !$("startHome").hidden) continue;
        if (!row)
          push(
            "Explore",
            "try-" + i + "-" + v.pick,
            82,
            "다시 해보고 싶은 일",
            "이번 주에는 " + topic + "에 도전해 보세요",
            "직접 더 해보고 싶다고 남긴 활동이에요. " + task,
            "체험 계획 보기",
            () => window.goExperience(+i),
          );
        else if (["완료", "인정"].includes(row.state))
          push(
            "Explore",
            "more-" + i + "-" + v.pick,
            84,
            "체험을 마친 뒤",
            major + "에서는 무엇을 배울까요?",
            "‘" +
              topic +
              "’을 마쳤어요. 관련 수업 하나를 확인하고 선배에게 과제가 어떤지 물어보세요.",
            "관련 수업 보기",
            () => readDoc(252, track[2] + 1),
          );
        else if (!row.suggestedOn || row.suggestedOn < day)
          push(
            "Explore",
            "record-" + i + "-" + v.pick,
            73,
            "내가 담은 체험",
            "‘" + topic + "’을 해봤나요?",
            task,
            "해봤어요 ✓",
            () => complete(row),
          );
      }
      if (
        done.length &&
        !done.some(([, v]) => v.like === 0) &&
        !s?.notes?.[term]?.trim?.()
      )
        push(
          "Explore",
          "note-" + term,
          62,
          "탐색 기록",
          "오늘 느낀 점을 한 줄 남겨 보세요",
          "아직 이번 학기 메모가 비어 있어요. 재미있거나 어려웠던 점을 적어 두면 상담할 때 쓸 수 있어요.",
          "한 줄 기록하기",
          () => {
            if ($("startHome").hidden) $("toStart").click();
            $("weekMore").open = true;
            $("firstNote").focus();
            $("firstNote").scrollIntoView({ block: "center" });
          },
        );
    }
    if (
      beginners &&
      !done.length &&
      !plan.rows.length &&
      !prof().first &&
      !s?.notes?.[term]?.trim?.()
    ) {
      push(
        "Explore",
        "start-" + term,
        75,
        term ? "1학년 2학기" : "1학년 1학기",
        term ? "선배에게 수업 하나만 물어보세요" : "전공을 정하지 않아도 돼요",
        term
          ? "첫 전공 수업에서 어떤 과제를 했는지 물어보세요. 나도 해보고 싶은 과제인지 생각해 볼 수 있어요."
          : "먼저 한 가지 상황을 골라 보세요. 마음에 드는 일이 없다면 이번 주 기억에 남은 수업을 한 줄만 적어도 좋아요.",
        "이번 주 메모 열기",
        () => {
          $("weekMore").open = true;
          $("firstNote").focus();
        },
      );
    }
    if (
      plan.rows.some((r) => r.term >= 6 && ["인정", "완료"].includes(r.state))
    )
      push(
        "Plan",
        "grad-" + month,
        78,
        "졸업 준비",
        "인정된 학점과 남은 요건을 대조해 보세요",
        "4학년 활동의 완료 또는 인정 기록이 있어요. 직접 입력한 자료 기준으로 빠진 항목을 살펴보세요.",
        "졸업 점검 보기",
        () => openPlan(3),
      );
    const [title, why] = months[m];
    push(
      "School",
      "month-" + month,
      55,
      m + "월에 확인할 일 · 가이드북 참고",
      title,
      why +
        " 2026년 월별 안내를 참고했어요. 정확한 날짜는 해당 연도 공지가 기준이에요.",
      "학사일정 확인",
      () => window.open(refs[201][1], "_blank", "noopener"),
      why + "\n" + refs[201][1],
    );
    return list.sort((a, b) => b.rank - a.rank);
  }
  function openPlan(tab) {
    if (!$("startHome").hidden) $("toPlan").click();
    go(tab);
  }
  function complete(row) {
    if (editing >= 0) {
      $("reachToast").textContent =
        "먼저 수정 중인 활동을 저장하거나 취소하세요.";
      return;
    }
    if (!plan.rows.includes(row)) return;
    const before = row.state;
    row.state = "완료";
    save();
    render();
    paint();
    $("reachToast").textContent = "체험을 완료로 기록했어요. ";
    btn($("reachToast"), "되돌리기", () => {
      if (!plan.rows.includes(row) || row.state !== "완료") return;
      row.state = before;
      save();
      render();
      paint();
    });
  }
  function change(values, message) {
    plan.outreach = { ...option(), ...values };
    save();
    paint();
    $("reachToast").textContent = message + " · " + $("status").textContent;
  }
  function pause(card, days) {
    const hidden = {
      ...option().hidden,
      [card.id]: days ? dayAfter(today(), days) : "done",
    };
    change(
      { hidden },
      days
        ? "내일 다시 보여드릴게요"
        : "확인한 안내를 숨겼어요. 활동 상태는 그대로예요.",
    );
  }
  function tools(parent, card) {
    const bar = el(parent, "div", "", "tools");
    btn(bar, "내일 다시 보기", () => pause(card, 1));
    btn(bar, "확인했어요", () => pause(card, 0));
    btn(bar, "캘린더 파일 받기", () => calendar(card));
    el(bar, "small", "받은 .ics를 캘린더에서 열어 추가해야 알림이 울려요.");
    if (card.id.startsWith("month-"))
      btn(bar, "월별 안내 근거", () => readDoc(252, 3));
  }
  let prior = "",
    previous = null;
  let expandedTerm = -1;
  function paint() {
    const resume = $("resumePlan"),
      latest = plan.rows.at(-1);
    resume.replaceChildren();
    resume.hidden = !latest;
    if (latest) {
      const batch = latest.batch
        ? plan.rows.filter((r) => r.batch === latest.batch)
        : [latest];
      const { pending } = creditReview(plan.rows);
      const open = (r) => !["완료", "인정"].includes(r.state);
      const now = (r) => r.term === currentTerm() && open(r);
      const row =
        batch.find(now) ||
        plan.rows.find(now) ||
        plan.rows
          .filter((r) => open(r) && r.term > currentTerm())
          .sort((a, b) => a.term - b.term)[0] ||
        plan.rows.filter(open).sort((a, b) => b.term - a.term)[0] ||
        latest;
      const body = el(resume, "div", "");
      const checklist = plan.rows.filter((r) => r.term === currentTerm());
      const headline =
        (pending.includes(row)
          ? "확인 대기 · 합계에서 제외"
          : open(row)
            ? now(row)
              ? "이번 학기 할 일"
              : row.term < currentTerm()
                ? "지난 학기 미완료"
                : "다음 계획"
            : "완료") +
        " · " +
        terms[row.term] +
        " · " +
        row.task;
      el(
        body,
        "b",
        checklist.length > 1
          ? "이번 학기 할 일 (" +
              terms[currentTerm()] +
              ") " +
              checklist.filter((r) => !open(r)).length +
              "/" +
              checklist.length +
              " 완료"
          : headline,
      );
      // The list covers this semester only; name what comes from another one.
      if (checklist.length > 1 && row.term !== currentTerm())
        el(body, "small", headline);
      if (checklist.length > 1) {
        const progress = el(body, "progress", "", "todoProgress");
        progress.max = checklist.length;
        progress.value = checklist.filter(r => !open(r)).length;
        progress.setAttribute("aria-label", "이번 학기 완료한 할 일");
        const help = el(body, "small", "수업이나 활동을 마쳤을 때 완료, 다시 눌러 취소해요. 학점은 졸업 점검에서 기록해요.", "todoHelp");
        help.id = "todoHelp";
        const list = el(body, "ul", "", "todoList");
        // Keep the same target under the pointer when a student toggles a row.
        const first = checklist;
        const expanded = expandedTerm === currentTerm();
        for (const r of expanded ? first : first.slice(0, 8)) {
          const item = el(list, "li", "");
          const tick = btn(item, "", () => {
            if (editing >= 0) return window.seeActivity(plan.rows[editing]);
            if (r.state === "완료") {
              r.state = r.previousState || "계획";
              delete r.previousState;
            } else {
              r.previousState = r.state;
              r.state = "완료";
            }

            save();
            render();
            paint();
            [...resume.querySelectorAll(".todoTick")]
              .find((b) => b.dataset.row === String(plan.rows.indexOf(r)))
              ?.focus();
          });
          tick.className = "todoTick";
          tick.dataset.row = plan.rows.indexOf(r);
          tick.disabled = r.state === "인정";
          tick.setAttribute("aria-pressed", String(!open(r)));
          if (tick.disabled) tick.setAttribute("aria-label", r.task + " 인정 기록");
          tick.setAttribute("aria-describedby", help.id);
          if (tick.disabled) tick.title = "인정 기록은 학기 계획에서 수정하세요";
          btn(item, r.task, () => window.seeActivity(r)).className = "label";
          const action = units(r.kind) === "학점" ? "이수 완료" : "활동 완료";
          const state = tick.disabled ? "인정" : r.state === "신청" ? "신청 · 진행 중" : r.state === "완료" ? action : r.kind;
          el(item, "small", state);
          if (!tick.disabled) {
            tick.title = action + (open(r) ? "로 표시" : " 취소");
            tick.setAttribute("aria-label", r.task + " " + action);
          }
        }
        if (first.length > 8) {
          const more = btn(body, expanded ? "8건만 보기" : "나머지 " + (first.length - 8) + "건 보기", () => {
            expandedTerm = expanded ? -1 : currentTerm();
            paint();
            $("todoMore").focus();
          });
          more.id = "todoMore";
          more.setAttribute("aria-expanded", String(expanded));
        }
      }
      if (row !== latest && batch.length === 1)
        el(
          body,
          "small",
          "최근 저장 · " +
            latest.task +
            (pending.includes(latest)
              ? " · 확인 대기"
              : open(latest)
                ? ""
                : " · 완료"),
        );
      if (pending.length) {
        el(
          body,
          "small",
          "확인 대기 " + pending.length + "건 · 확인 전까지 합계에서 제외",
        );
        const zero =
          pending.includes(row) &&
          units(row.kind) === "학점" &&
          !row.amount &&
          !row.zeroChecked
            ? row
            : null;
        if (pending.length > Number(!!zero))
          btn(body, "확인 대기 목록 보기", () => {
            window.exitGuide();
            go(3);
            $("progressList").scrollIntoView({ block: "center" });
          });
        if (zero)
          btn(body, zero.task + " 학점 입력", () => window.editCredit(zero));
      }
      if (row.preparation) {
        const { first, second, reason } = row.preparation;
        const changed = Object.keys(TR.P.foundation).filter(
          (code) =>
            String(reason).includes(code) &&
            plan.trackContext?.[code] === "B0 이상",
        );
        el(
          body,
          "small",
          "담을 당시 조합 · " + [first, second].filter(Boolean).join(" + "),
        );
        el(
          body,
          "p",
          changed.length
            ? "당시 B0 미달 → 현재 " +
                changed.join(", ") +
                " B0 이상 · 최신 성적으로 다시 비교해 보세요."
            : "준비용 · " + reason,
        );
        btn(body, "트랙 조건 다시 확인", () => {
          window.exitGuide();
          lab.review(first, second, true, row.preparation);
          $("gradeOptions").open = true;
          $("conditionTitle").focus();
        });
        btn(body, "상담 방법", () => readDoc(252, 24));
      }
      btn(resume, "계획에서 확인", () => window.seeActivity(row));
      if (currentTerm() === 1) {
        const left = plan.rows.filter(
          (r) =>
            r.term === 0 &&
            units(r.kind) === "학점" &&
            ["계획", "신청"].includes(r.state),
        );
        const bar = el(body, "div", "", "actions termActions");
        if (left.length)
          btn(bar, "1학기 과목 모두 완료 (" + left.length + ")", () => {
            if (editing >= 0 || dirtyEntry) {
              window.exitGuide();
              go(0);
              $("task").focus();
              return;
            }
            finishCourses(left, "resumePlan");
          });
        btn(bar, "2학기 계획 세우기", () => {
          window.exitGuide();
          $("begin").selectedIndex = 1;
          $("advisorStart").click();
        }).className = "primary";
      } else if (open(row) && row.term < currentTerm()) {
        el(
          body,
          "small",
          "계획에서 ‘수정 · 이동’으로 학기를 옮기거나 완료로 표시하세요.",
        );
      }
      if (batch.length > 1 && batch.some((r) => r.term !== currentTerm())) {
        const list = el(resume, "details", "");
        el(list, "summary", "함께 담은 활동 " + batch.length + "건");
        for (const r of batch)
          btn(list, terms[r.term] + " · " + r.task, () =>
            window.seeActivity(r),
          );
      }
    }
    const day = today(),
      all = candidates(day),
      active = all.filter((c) => {
        const until = option().hidden?.[c.id];
        return !until || (until !== "done" && until <= day);
      });
    const home = $("startHome"),
      top = $("reachTop");
    const focused =
      !home.hidden &&
      (home.dataset.busy === "yes" ||
        home.dataset.reflect === "yes" ||
        !plan.explore?.done ||
        !Object.keys(plan.explore.done).length ||
        active[0]?.id.startsWith("try-" + home.dataset.scene + "-"));
    const dest = home.hidden ? top : $("reachBottom");
    top.classList.toggle("guideTop", !home.hidden);
    if ($("reach").parentNode !== dest) dest.append($("reach"));
    const sig = JSON.stringify([
      day,
      active,
      groups.map(enabled),
      all.length,
      focused,
    ]);
    if (previous === plan && sig === prior) return;
    previous = plan;
    prior = sig;
    main.replaceChildren();
    more.replaceChildren();
    $("reachToast").textContent = "";
    for (const g of groups) $("follow" + g).checked = enabled(g);
    $("reachSummary").textContent = active.length
      ? (active.length > 1
          ? "다른 안내 " + (active.length - 1) + "건 · "
          : "") + "알림 설정"
      : "지금 표시할 안내가 없어요 · 알림 설정";
    active.forEach((c, i) => {
      const wrap = i ? el(more, "div", "", "queue") : main;
      const lead = el(wrap, "div", "", i ? "row" : "lead"),
        text = el(lead, "div", "");
      el(
        text,
        "small",
        (c.id.startsWith("month-")
          ? "월별 참고 · 개인 마감 아님 | "
          : "내 설정에 따른 안내 | ") + c.tag,
      );
      el(text, i ? "h3" : "h2", c.title);
      el(text, "p", c.why);
      const b = btn(lead, c.action, c.run);
      if (!i) b.id = "reachAction";
      tools(wrap, c);
    });
    const postponed = all.filter(
      (c) => option().hidden?.[c.id] > day && option().hidden[c.id] !== "done",
    );
    for (const c of postponed)
      el(
        more,
        "small",
        option().hidden[c.id] + " 다시 안내 · " + c.title,
        "queue",
      );
  }
  for (const g of groups)
    $("follow" + g).onchange = (e) =>
      change({ [g]: e.target.checked }, "알림 설정을 저장했어요");
  $("restoreReach").onclick = () =>
    change({ hidden: {} }, "숨긴 안내를 복원했어요");
  function calendar(card) {
    $("remText").textContent = card.title;
    const input = $("remDate"),
      next = new Date(Date.now() + 3600000);
    const local = (d) =>
      new Date(d.getTime() - 60000 * d.getTimezoneOffset())
        .toISOString()
        .slice(0, 16);
    input.min = local(new Date());
    input.value = local(next);
    input.setCustomValidity("");
    $("remRepeat").checked = false;
    input.oninput = () => input.setCustomValidity("");
    $("remDownload").onclick = () => {
      const when = new Date(input.value);
      if (!(when > Date.now()))
        input.setCustomValidity("지금보다 뒤의 시간을 지정하세요.");
      if (!input.reportValidity()) return;
      const stamp = (d) =>
        d.toISOString().replace(/[-:]/g, "").split(".")[0] + "Z";
      const escape = (s) =>
        s
          .replace(/\\/g, "\\\\")
          .replace(/\r?\n/g, "\\n")
          .replace(/[,;]/g, "\\$&");
      const fold = (line) => {
        let out = "",
          n = 0;
        for (const ch of line) {
          const size = new TextEncoder().encode(ch).length;
          if (n + size > 74) {
            out += "\r\n ";
            n = 1;
          }
          out += ch;
          n += size;
        }
        return out;
      };
      const lines = [
        "BEGIN:VCALENDAR",
        "VERSION:2.0",
        "PRODID:-//HSU Advisor//Personal Reminder//KO",
        "BEGIN:VEVENT",
        "UID:" + crypto.randomUUID() + "@hsu-advisor.local",
        "DTSTAMP:" + stamp(new Date()),
        "DTSTART:" + stamp(when),
        "DURATION:PT15M",
        "SUMMARY:" + escape(card.title),
        "DESCRIPTION:" + escape(card.description),
        "CLASS:PRIVATE",
      ];
      if ($("remRepeat").checked) lines.push("RRULE:FREQ=WEEKLY;COUNT=4");
      lines.push(
        "BEGIN:VALARM",
        "ACTION:DISPLAY",
        "TRIGGER:PT0S",
        "DESCRIPTION:내다부기 안내",
        "END:VALARM",
        "END:VEVENT",
        "END:VCALENDAR",
        "",
      );
      const a = document.createElement("a");
      a.href = URL.createObjectURL(
        new Blob([lines.map(fold).join("\r\n")], {
          type: "text/calendar;charset=utf-8",
        }),
      );
      a.download = "내다부기-알림.ics";
      a.click();
      setTimeout(() => URL.revokeObjectURL(a.href), 3000);
      modal.close();
      $("reachToast").textContent =
        "받은 .ics 파일을 캘린더에서 열어 일정을 추가하세요.";
    };
    modal.showModal();
  }
  $("remCancel").onclick = () => modal.close();
  document.body.append(modal);
  window.addEventListener("focus", paint);
  document.addEventListener("visibilitychange", () => {
    if (!document.hidden) paint();
  });
  setInterval(() => {
    if (!document.hidden) paint();
  }, 60000);
  paint();
  return paint;
}
