// A result describes a planning scenario, never an official admission decision.
function trackRules(policy, pairs) {
  const P = policy,
    all = tracks.filter((t) => t[2]).map((t) => t[0]),
    arts = all.filter((n) => /전공$/.test(n) && n !== P.special);
  const colleges = (n) => findTrack(n)?.[1] || "";
  function unit(n) {
    if (n === P.special) return P.free;
    const page = findTrack(n)?.[2];
    return (
      Object.entries(P.units).find(
        ([, range]) => page >= range[0] && page <= range[1],
      )?.[0] || n
    );
  }
  const global = (n) => Object.hasOwn(P.parent, n);
  const plus = (n) => colleges(n) === "미래플러스대학";
  const flexible = (n) =>
    arts.includes(n) ||
    n === "뷰티디자인매니지먼트학과" ||
    global(n) ||
    !!P.quota[n];
  const unitsList = [
    ...new Set([P.free, ...all.filter((n) => n !== P.startup).map(unit)]),
  ];
  const routeId = (route) =>
    [...$("route").options].findIndex((o) => o.value === route);
  function targets(profile) {
    const k = routeId(profile.route),
      y = +profile.year;
    if (
      y < 2017 ||
      y > 2026 ||
      plus(profile.first) ||
      !findTrack(profile.first)?.[2]
    )
      return [];
    if (profile.admit === "학사편입 3학년")
      return [0, 4].includes(k) ? P.targets[k] : [];
    if (!["신입학", "일반편입 3학년"].includes(profile.admit) || k === 4)
      return [];
    return P.targets[k] || [];
  }
  function inspect(profile, ctx = {}, base = prof()) {
    const { first: a, second: b, year, admit } = profile,
      u = ctx.entryUnit || "",
      semester = Number(ctx.standing),
      change = ctx.trackMode === "change",
      k = routeId(profile.route);
    const errors = [],
      notes = [],
      facts = [],
      codes = new Set();
    const current = u === P.free && change && base.first ? unit(base.first) : u;
    const sameUnit =
      !!base.first &&
      !!base.second &&
      unit(base.first) === current &&
      unit(base.second) === current;
    const moving =
      change &&
      base.first &&
      a !== base.first &&
      current &&
      unit(a) !== current;
    if (!u)
      notes.push("입학 모집단위가 없어 제1트랙 소속 조건은 미확인입니다.");
    if (!ctx.shift)
      notes.push("주간·야간을 선택하면 교차 선택 조건을 확인할 수 있어요.");
    if (
      current &&
      change &&
      base.first &&
      unit(base.first) !== current &&
      u !== P.free &&
      !global(u)
    )
      notes.push(
        "저장된 소속이 입학 모집단위와 달라요. 학적 변경 내역을 확인하세요.",
      );
    if (!a) errors.push("제1트랙을 먼저 골라 주세요.");
    if (a && a === b)
      errors.push(
        "서로 다른 트랙을 선택하세요. 같은 학과 심화는 이수 방식에서 선택해요.",
      );
    if ([a, b].filter(Boolean).some((name) => !all.includes(name)))
      errors.push("선택 안내에 없는 전공은 비교 자료로만 이용하세요.");
    if (plus(u) || plus(a) || plus(b))
      errors.push(
        "미래플러스대학은 일반 트랙 선택 대상에서 제외돼요. 소속 학과의 교육과정을 확인하세요.",
      );
    if (a === P.startup)
      errors.push("창업트랙은 제2트랙으로만 선택할 수 있어요.");
    if (b === P.special)
      errors.push("자기설계전공은 상상력인재학부의 제1트랙으로만 검토해요.");
    if (a === P.special) {
      if (u && u !== P.free)
        errors.push("자기설계전공은 상상력인재학부에 한정돼요.");
      if (ctx.selfGrade === "미이수")
        errors.push("창의융합전공설계 이수 또는 수강 중이어야 해요.");
      if (!ctx.selfGrade)
        notes.push("창의융합전공설계 이수·수강 여부를 확인하세요.");
    }
    if (global(a) || global(b)) {
      if (u && !global(u))
        errors.push(
          "글로벌인재대학 학과는 해당 대학 소속 외국인 학생만 선택할 수 있어요.",
        );
      else notes.push("글로벌인재대학 소속 외국인 학생 대상입니다.");
    }
    if (global(a) && P.parent[a].includes(b))
      errors.push("제1트랙의 모전공은 제2트랙으로 선택할 수 없어요.");
    if (u === P.free && a) {
      if (arts.includes(a) || global(a))
        errors.push(
          "상상력인재학부의 제1트랙으로 예술학부와 글로벌인재대학은 선택할 수 없어요.",
        );
      facts.push("선택 후 예상 소속 · " + unit(a));
    }
    if (global(u) && a && !global(a))
      errors.push("글로벌인재대학에서 제1전공을 선택하세요.");
    if (a && u && u !== P.free && !global(u) && unit(a) !== u && !moving)
      errors.push(
        "제1트랙은 " +
          u +
          " 안에서 선택하세요. 다른 분야는 제2트랙에서 찾아보세요.",
      );
    if (change) {
      if (!base.first) errors.push("먼저 현재 이수 중인 트랙을 저장하세요.");
      if (semester && (semester < 3 || semester > 7))
        errors.push("트랙 변경 신청 대상은 3~7학기 재학생입니다.");
      if (!semester)
        notes.push("재학 학기를 입력해 변경 가능 시기를 확인하세요.");
      if (moving) {
        if (sameUnit)
          notes.push(
            "기존 두 트랙이 모두 소속 모집단위 안에 있어 전부(과) 예외 적용 여부를 확인하세요.",
          );
        else
          errors.push(
            "제1트랙이 모집단위를 벗어나 전부(과) 선발 절차가 필요해요. 변경 효과만 미리 볼 수 있어요.",
          );
      }
      facts.push("변경 시기 · 1월 또는 7월 학사공지 확인");
    } else if (semester && semester !== 2)
      notes.push(
        semester === 1
          ? "지금은 탐색 단계예요. 1학년 2학기에 선택 공지를 확인하세요."
          : "현재 이수 중인 트랙을 바꾸려면 변경 검토를 선택하세요.",
      );
    if (+year < 2017 || +year > 2026 || admit !== "신입학")
      notes.push(
        "입학 연도 또는 편입 유형에 따른 예외는 개별 확인이 필요해요.",
      );
    if ([0, 1].includes(k) && !b)
      notes.push("두 트랙 중 한 곳만 고른 탐색안이에요. 제2트랙을 추가하세요.");
    if ([1, 2, 3].includes(k) && a && !flexible(a))
      errors.push(
        "일반 트랙은 융합전공Ⅰ을 선택하세요. 57+21과 78학점 과정은 학과·전공 대상입니다.",
      );
    if ([1, 2, 3].includes(k) && u && u === P.free)
      notes.push("학과·전공 진입 후 이수 방식 적용 자격을 확인하세요.");
    if (k === 1)
      notes.push(
        "부전공 21학점 과정은 2월·8월 별도 신청과 지정과목 확인이 필요해요.",
      );
    if ([2, 3, 4].includes(k) && b)
      errors.push("한 전공을 이수하는 방식입니다. 제2트랙을 비워 주세요.");
    if ((k === 3 && a && !P.quota[a]) || (k === 2 && P.quota[a]))
      errors.push(
        "창의융합대학 학과의 78학점 심화 기준과 일반 심화 기준을 구분하세요.",
      );
    if (k === 4 && !/편입/.test(admit))
      errors.push("편입 단일 트랙은 편입학 기준을 확인하세요.");
    if ([2, 3].includes(k))
      facts.push(
        "심화전공 · 학교 신청 시 동일 학과를 두 번 선택하는 방식입니다.",
      );
    for (const [index, n] of [a, b].entries()) {
      if (!n) continue;
      if (!all.includes(n))
        notes.push(n + " · 선택 공지의 기준 목록에 없어 별도 확인이 필요해요.");
      const only = P.onlyNight.includes(n)
        ? "야간"
        : P.onlyDay.includes(n) || global(n)
          ? "주간"
          : "";
      if (only) {
        const crossed = ctx.shift && ctx.shift !== only;
        if (crossed && !index)
          errors.push(
            n +
              "은 " +
              only +
              " 전용이에요. 교차 제1트랙은 소속 학부에 확인하세요.",
          );
        else
          facts.push(
            n +
              " · " +
              only +
              " 전용" +
              (crossed ? " / 제2트랙 교차 선택 예외, 실제 수업 시간 확인" : ""),
          );
      }
      if (P.cs[n] && +year >= 2023) codes.add(P.cs[n]);
    }
    for (const code of codes) {
      const name = P.foundation[code] + " (" + code + ")";
      if (ctx[code] === "B0 미만")
        errors.push(name + " B0 이상 조건이 충족되지 않았어요.");
      else if (ctx[code] === "B0 이상")
        facts.push(name + " B0 이상 · 본인 입력");
      else
        notes.push(
          name +
            " B0 이상 필요 · " +
            (ctx[code] || "미확인") +
            ". 성적 확정 전에는 예비 지망도 준비하세요.",
        );
    }
    if (P.quota[b]) {
      const [day, night] = P.quota[b];
      notes.push(
        b +
          " · 별도 선발, 주야별 모집정원 30% 이내. 공지상 주간 " +
          day +
          "명" +
          (night ? " / 야간 " + night + "명" : "") +
          ". 대체 지망도 준비하세요.",
      );
    }
    if (!targets(profile).length)
      notes.push("해당 조건의 전공학점 기준은 개별 확인이 필요합니다.");
    return { errors, notes, facts, codes: [...codes], moving };
  }
  function pair(a, b) {
    const direct = pairs[a]?.[b],
      reverse = pairs[b]?.[a],
      row = direct || reverse;
    const kind = !b
      ? "한 분야 탐색"
      : colleges(a) !== colleges(b)
        ? "전공 융합"
        : row?.[0]?.includes("심화")
          ? "전공 심화"
          : row
            ? "전공 확대"
            : "같은 단과대학";
    return {
      kind,
      career: row?.[1] || "",
      page: row?.[2],
      reverse: !direct && !!reverse,
    };
  }
  function impact(profile, base = prof(), rows = plan.rows) {
    const majors = [profile.first, profile.second].filter(Boolean);
    const accepted = creditReview(rows).accepted.filter(
      (r) => r.state === "인정" && r.kind === "전공",
    );
    const moved = accepted.filter(
      (r) =>
        r.major &&
        [base.first, base.second].includes(r.major) &&
        !majors.includes(r.major),
    );
    const sum = (items) => items.reduce((v, r) => v + r.amount, 0);
    const split = targets(profile);
    const parts = majors.map((name, i) => {
      const items = accepted.filter((r) => r.major === name),
        credits = sum(items),
        target = split[i];
      const need =
        profile.admit === "학사편입 3학년"
          ? [3, 15]
          : P.area[target === 78 && P.quota[name] ? "creative" : target] || [];
      const areas = need.map((n, j) => {
        const label = ["기초", "필수", "선택"][j],
          earned = sum(items.filter((r) => r.area === label));
        return { label, earned, need: n, left: Math.max(0, n - earned) };
      });
      return {
        name,
        target,
        credits,
        left: target ? Math.max(0, target - credits) : null,
        areas,
      };
    });
    return {
      parts,
      moved,
      converted: sum(moved),
      major: sum(accepted.filter((r) => majors.includes(r.major))),
      unassigned: sum(accepted.filter((r) => !r.major)),
      other: sum(accepted.filter((r) => r.major && !majors.includes(r.major))),
    };
  }
  return {
    P,
    all,
    unit,
    unitsList,
    inspect,
    targets,
    pair,
    impact,
    plus,
    global,
    flexible,
  };
}
