// Explicit reflections only. Two different settings are a prompt to compare,
// never a measure of aptitude or evidence of track eligibility.
(() => {
  const activities = [
    {
      name: "숫자로 비교하기",
      track: "빅데이터트랙",
      course: "빅데이터기초",
      contrast: 2,
      tasks: [
        [
          "점심시간, 줄이 짧은 때는 언제일까요?",
          "세 번 세어 본 줄이에요. 친구에게 추천할 시간을 골라 보세요.",
          ["11:50 · 4명", "12:10 · 18명", "12:30 · 7명"],
          [
            "4명이면 가장 짧아요.",
            "18명이에요. 20분만 늦추면 11명 줄어요.",
            "7명이에요. 가장 붐빌 때보다 11명 적어요.",
          ],
        ],
        [
          "도서관에서 셋이 같이 앉으려면?",
          "빈자리 수를 보고 먼저 가 볼 층을 골라요.",
          ["2층 · 2석", "3층 · 5석", "4층 · 1석"],
          [
            "한 자리가 더 필요해요. 3층에는 다섯 자리가 있어요.",
            "모두 앉을 수 있어요. 자리가 붙어 있는지도 살펴볼까요?",
            "두 자리가 더 필요해요. 3층은 어때요?",
          ],
        ],
      ],
    },
    {
      name: "작동 규칙 만들기",
      track: "웹공학트랙",
      course: "웹 프로그래밍",
      contrast: 0,
      tasks: [
        [
          "학식 줄이 짧아지면 알려줄까요?",
          "대기 인원이 몇 명 이하일 때 알림을 보낼지 골라요.",
          ["3명 이하", "5명 이하", "20명 이하"],
          [
            "4명일 때도 18명일 때도 조용해요.",
            "4명일 때만 알림이 울려요. 18명일 땐 조용해요.",
            "4명과 18명 모두 알림이 울려요. 자주 울리면 기준을 낮춰 보세요.",
          ],
        ],
        [
          "강의실 조명을 언제 끌까요?",
          "사람이 나간 뒤 조명을 끄는 시간을 정해 보세요.",
          ["즉시", "5분 뒤", "30분 뒤"],
          [
            "빈 시간에 전기를 아껴요. 금방 돌아오면 다시 켜야 해요.",
            "3분 뒤에 돌아오면 불이 켜져 있어요.",
            "25분 뒤에도 켜져 있어요. 오래 비운다면 시간을 줄일 수 있어요.",
          ],
        ],
      ],
    },
    {
      name: "동선 바꾸기",
      track: "산업공학트랙",
      course: "산업공학개론",
      contrast: 3,
      tasks: [
        [
          "학식 주문 줄과 받는 줄이 엉켜요",
          "왼쪽에 주문대가 있고 오른쪽에 출구가 있어요. 수령대를 어디에 둘까요?",
          ["주문대 앞", "출구 옆"],
          [
            "주문 → 수령 ↩ 주문 줄을 다시 지나가요.",
            "주문 → 수령 → 출구로 한 방향으로 갈 수 있어요.",
          ],
        ],
        [
          "축제 입구가 붐벼요",
          "예매한 학생과 현장 구매 학생이 있어요. 줄을 나눠 볼까요?",
          ["한 줄로 서기", "예매 전용 줄 만들기"],
          [
            "안내는 쉬워요. 예매한 친구도 결제가 끝날 때까지 기다려요.",
            "예매한 친구는 바로 들어가요. 두 줄을 안내할 표지가 필요해요.",
          ],
        ],
      ],
    },
    {
      name: "눈에 띄게 표현하기",
      track: "시각디자인트랙",
      course: "크리에이티브워크숍",
      contrast: 1,
      tasks: [
        [
          "학식 혼잡도를 어떻게 보여 줄까요?",
          "처음 오는 친구가 줄 길이를 알도록 표시해 보세요.",
          ["● ● ●", "혼잡 · 18명", "약 12분 대기"],
          [
            "한눈에 보이지만 점의 뜻을 함께 알려주면 좋아요.",
            "사람 수와 혼잡한 정도를 함께 알 수 있어요.",
            "시간을 예상할 수 있어요. 예상치가 달라질 수도 있어요.",
          ],
        ],
        [
          "도서관 반납함을 찾고 있어요",
          "갈림길에서 어떤 표지를 보여 줄까요?",
          ["반납함", "오른쪽으로 20m", "반납함 → 20m"],
          [
            "방향이 바로 보여요.",
            "거리는 알지만 어디로 가는지 설명이 더 필요해요.",
            "장소와 방향, 거리가 함께 보여요.",
          ],
        ],
      ],
    },
  ];
  const dialog = $("practiceDialog"),
    body = $("practiceBody"),
    title = $("practiceTitle");
  const read = () => plan.practice || {};
  const ids = activities.flatMap((_, i) => [i * 2, i * 2 + 1]);
  const valid = (i) => [0, 1, 2].includes(read()[i]);
  const likes = (i) => [2 * i, 2 * i + 1].filter((j) => read()[j] === 0);
  // Keep the first recommendation stable on reload within this tab.
  const firstTask = (() => {
    const key="naedabugi.practice."+location.pathname;
    const random=Math.floor(Math.random()*activities.length)*2;
    try {
      const saved=sessionStorage.getItem(key);
      if(saved!==null && ids.includes(Number(saved)) && Number(saved)%2===0) return Number(saved);
      sessionStorage.setItem(key,String(random));
    } catch {}
    return random;
  })();
  window.firstPracticeName = () => ids.some(valid) ? "이전 답과 다음 활동" : "첫 활동 · " + activities[firstTask >> 1].tasks[0][0];
  const next = () =>
    ids.filter((i) => !valid(i)).sort((a, b) => (a % 2) - (b % 2))[0];
  const labels = ["다시 해볼래요", "다른 걸 해볼래요", "아직 모르겠어요"];
  function update() {
    const n = ids.filter(valid).length;
    if ($("practiceHint")) $("practiceHint").textContent = window.firstPracticeName();
    $("practiceHome").textContent = n
      ? "내가 해본 활동 " + n + "개 · 이어보기"
      : "공대생을 위한 1분 체험";
  }
  function page(s) {
    title.textContent = s;
    body.replaceChildren();
    dialog.scrollTop = 0;
    title.focus({ preventScroll: true });
  }
  function action(parent, label, fn, primary = false) {
    const b = btn(parent, label, fn);
    if (primary) b.className = "primary";
    return b;
  }
  function menu() {
    page("어떤 방법이 조금 더 재미있을까요?");
    el(
      body,
      "p",
      "수업 이름을 몰라도 돼요. 한 번 해 보고, 마음이 바뀌면 다른 걸 골라도 돼요.",
    );
    const primary = ids.some(valid) ? (next() ?? firstTask) : firstTask;
    action(
      body,
      "추천으로 시작 · " + activities[primary >> 1].tasks[primary % 2][0],
      () => task(primary),
      true,
    );
    el(body,"small","직접 고르기");
    const grid = el(body, "div", "", "practiceGrid");
    activities.forEach((a, i) =>
      action(grid, a.name, () =>
        task(i * 2 + (valid(i * 2) && !valid(i * 2 + 1) ? 1 : 0)),
      ),
    );
    [...grid.children].forEach((button, i) =>
      button.prepend(visuals.art(["data", "web", "flow", "art"][i])),
    );
    if (ids.some(valid))
      action(body, "내 답과 다음 활동 보기", () => summary());
  }
  function task(id) {
    const a = activities[id >> 1],
      [q, intro, options, feedback] = a.tasks[id % 2];
    page(q);
    el(
      body,
      "small",
      a.name + " · 연습용 상황 · 정답이나 속도는 기록하지 않아요.",
    );
    el(body, "p", intro);
    if (id < 2) {
      const chart = el(body, "div", "", "practiceChart");
      chart.setAttribute("aria-hidden", "true");
      const data = id ? [2, 5, 1] : [4, 18, 7];
      options.forEach((label, k) => {
        const line = el(chart, "div", "");
        el(line, "span", label.split(" · ")[0]);
        el(line, "i", "").style.width =
          (data[k] / Math.max(...data)) * 100 + "%";
        el(line, "b", label.split(" · ")[1]);
      });
    }
    const bar = el(body, "div", "", "practiceOptions"),
      result = el(body, "div", "");
    result.setAttribute("aria-live", "polite");
    const reflect = el(body, "div", "");
    options.forEach((label, i) =>
      action(bar, label, () => {
        [...bar.children].forEach((b, j) =>
          b.setAttribute("aria-pressed", String(i === j)),
        );
        result.className = "practiceResult";
        result.textContent = feedback[i];
        reflect.replaceChildren();
        el(reflect, "h3", "이런 방식으로 한 번 더 해볼래요?");
        const row = el(reflect, "div", "", "practiceOptions");
        labels.forEach((s, r) =>
          action(row, s, () => {
            plan.practice = { ...read(), [id]: r };
            save();
            update();
            summary(id);
          }).setAttribute("aria-pressed", String(read()[id] === r)),
        );
      }),
    );
    action(body, "다른 활동 고르기", menu);
  }
  function candidate(index, reason) {
    const a = activities[index],
      c = catalog.find(
        (c) => c[1] === a.track && c[0] === a.course && c[3] === 252,
      );
    if (!c) return;
    const card = el(body, "section", "", "practiceResult");
    card.append(visuals.art(visuals.subject(a.track)));
    el(card, "small", reason);
    el(card, "h3", a.track);
    el(card, "p", a.name + " · 수업 예시 " + a.course);
    action(card, "수업과 개설 근거 보기", () => {
      dialog.close();
      window.seeCourse(a.track, c[0], currentTerm(), true);
    });
    action(card, "진로와 계획 살펴보기", () => {
      dialog.close();
      window.exitGuide();
      window.tryMajor(a.track, true, c[0]);
      btn($("pageActions"), "← 체험 결과", window.openPractice);
    });
  }
  function summary(id) {
    const positive = activities.map((_, i) => i).filter((i) => likes(i).length);
    const strong = positive.filter((i) => likes(i).length === 2);
    const recent = id == null ? null : activities[id >> 1];
    page(
      strong.length
        ? "두 가지 방향을 비교해 보세요"
        : positive.length
          ? "한 번 더 해 보고 좁혀 볼까요?"
          : "아직 결정하지 않아도 돼요",
    );
    if (recent) el(body, "p", recent.name + " · " + labels[read()[id]]);
    if (strong.length) {
      el(
        body,
        "p",
        "다른 상황에서 두 번 더 해보고 싶다고 한 방식이에요. 적성 점수는 매기지 않아요. 소속과 신청 조건은 트랙 설계에서 따로 확인하세요.",
      );
      const first =
        strong.includes(id >> 1) && id != null ? id >> 1 : strong[0];
      const second =
        strong.find((i) => i !== first) ??
        positive.find((i) => i !== first) ??
        [activities[first].contrast, 0, 1, 2, 3].find(
          (i) => i !== first && !valid(2 * i) && !valid(2 * i + 1),
        );
      if (second == null)
        title.textContent = "다시 해보고 싶은 방법을 찾았어요";
      for (const i of [first, second].filter(Number.isInteger))
        candidate(
          i,
          likes(i).length === 2
            ? "두 상황에서 선택 · " +
                activities[i].tasks.map((t) => t[0]).join(" / ")
            : likes(i).length
              ? "한 번 더 해보고 싶었던 방법"
              : "아직 비교하지 않은 다른 방법",
        );
    } else if (!positive.length) {
      el(
        body,
        "p",
        "예를 들어 학식 줄이 4명, 18명, 7명이라면 4명일 때 가면 덜 기다려요. 헷갈렸다면 다른 상황을 해봐도 좋아요.",
      );
    }
    const i =
      id != null && read()[id] === 0
        ? id >> 1
        : positive.find((i) => likes(i).length === 1);
    if (i != null && likes(i).length === 1 && !valid(likes(i)[0] ^ 1)) {
      const other = likes(i)[0] ^ 1;
      action(
        body,
        activities[i].name + " · 다른 상황 해보기",
        () => task(other),
        true,
      );
    }
    const different =
      ids.find(
        (j) => j % 2 === 0 && !valid(j) && (id == null || j >> 1 !== id >> 1),
      ) ?? next();
    if (different != null)
      action(body, "다른 방법 · " + activities[different >> 1].name, () =>
        task(different),
      );
    action(body, "전체 활동 보기", menu);
    const history = el(body, "details", "");
    el(history, "summary", "내 답 바꾸기 · 같은 활동은 한 번만 반영해요");
    ids
      .filter(valid)
      .forEach((j) =>
        action(
          history,
          activities[j >> 1].tasks[j % 2][0] + " · " + labels[read()[j]],
          () => task(j),
        ),
      );
  }
  $("practiceClose").onclick = () => dialog.close();
  window.openPractice = () => {
    dialog.showModal();
    ids.some(valid) ? summary() : menu();
  };
  $("practiceHome").onclick = window.openPractice;
  $("practiceTracks").onclick = window.openPractice;
  window.paintPractice = update;
  update();
})();
