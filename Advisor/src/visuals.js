// Offline illustrations use the same vocabulary across questions and subjects.
// Labels stay in the DOM so keyboard and screen-reader users get the same choices.
const visuals = (() => {
  const palette = {
    shop: "peach",
    map: "sky",
    talk: "mint",
    data: "sky",
    flow: "mint",
    photo: "peach",
    film: "iris",
    web: "sky",
    phone: "mint",
    build: "peach",
    game: "iris",
    shield: "mint",
    screen: "iris",
    horn: "peach",
    coin: "sky",
    hanger: "iris",
    gear: "sky",
    robot: "mint",
    chip: "mint",
    dish: "peach",
    list: "mint",
    art: "peach",
    course: "sky",
    grad: "iris",
    calendar: "peach",
  };
  const scenes = [
    [
      ["map", "지도로 보여주기"],
      ["talk", "위치부터 묻고 설명하기"],
    ],
    [
      ["data", "요일별로 비교하기"],
      ["flow", "두 줄로 나눠 보기"],
    ],
    [
      ["photo", "옛 사진과 비교하기"],
      ["film", "짧은 영상 기획하기"],
    ],
    [
      ["phone", "모집 상태 먼저 보여주기"],
      ["web", "자동 마감 규칙 만들기"],
    ],
    [
      ["build", "우산 받침 만들기"],
      ["list", "보관 규칙 정하기"],
    ],
  ];
  function subject(name) {
    for (const [test, graphic] of [
      [/사고와\s*표현|영어커뮤니케이션/, "talk"],
      [/로봇/, "robot"],
      [/반도체|전자/, "chip"],
      [/기계|모빌리티/, "gear"],
      [/보안|암호/, "shield"],
      [/모바일|앱개발|안드로이드/, "phone"],
      [/게임|가상현실|VR/, "game"],
      [/패션|뷰티|의류/, "hanger"],
      [/마케팅|광고|브랜드/, "horn"],
      [/호텔|외식|조리/, "dish"],
      [/금융|회계|재무|경제|투자/, "coin"],
      [/경영|창업|비즈니스/, "shop"],
      [/무역|물류|산업공학/, "flow"],
      [/데이터|분석|통계|인공지능|AI/, "data"],
      [/UX|UI|시각디자인/, "screen"],
      [/도시|교통|부동산|공간|지리/, "map"],
      [/인테리어|건축|전시/, "build"],
      [/영상|콘텐츠|애니메이션|미디어/, "film"],
      [/프로그래밍|컴퓨터|웹|소프트웨어|코딩|SW/, "web"],
      [/디자인|예술|공연|미술|그림|표현|동양화|서양화|무용|발레/, "art"],
      [/공학/, "gear"],
      [/언어|교육|영어|한국어|상담|외국|커뮤니케이션/, "talk"],
      [/역사|문화|박물관/, "photo"],
      [/행정|정책|법|제도/, "list"],
      [/비교과|교외/, "calendar"],
    ])
      if (test.test(name)) return graphic;
    return "course";
  }
  // Illustrative exercises, not official assignments or ranking inputs.
  function exercise(name, course = "") {
    const examples = {
      web:"동아리 모집 페이지 만들기", phone:"시간표 앱 화면 만들기",
      data:"매출표에서 인기 상품 찾기", shop:"축제 가게의 가격 정하기",
      game:"게임 캐릭터의 이동 규칙 만들기", film:"학교 소개 영상 편집하기",
      art:"공연 포스터 그리기", screen:"수강신청 화면 다시 그리기",
      talk:"새내기를 위한 안내문 쓰기", map:"통학 경로를 지도에 표시하기",
      list:"학교 규칙의 개선점 찾기", photo:"동네의 옛 사진으로 전시 꾸리기",
      gear:"덜 흔들리는 거치대 설계하기", chip:"빛에 반응하는 회로 그리기",
      shield:"계정 보호 체크리스트 만들기", robot:"로봇 이동 경로 짜기",
      hanger:"계절별 의상 조합하기", horn:"축제 홍보 문구 비교하기",
      dish:"식당 메뉴 구성하기", coin:"동아리 예산 나누기",
      flow:"배송 순서 정하기", build:"전시 공간 배치하기"
    };
    return examples[subject(name)] || examples[subject(course)] || "첫 수업에서 풀고 싶은 문제 적기";
  }
  function art(id) {
    const node = document.createElementNS("http://www.w3.org/2000/svg", "svg");
    node.setAttribute("viewBox", "0 0 200 130");
    node.setAttribute("class", "nbArt " + palette[id]);
    node.setAttribute("aria-hidden", "true");
    node.setAttribute("focusable", "false");
    const use = document.createElementNS(node.namespaceURI, "use");
    use.setAttribute("href", "#nb-" + id);
    node.append(use);
    return node;
  }
  function pair(parent, left, right) {
    const row = el(parent, "div", "", "nbPair");
    row.setAttribute("aria-hidden", "true");
    row.append(
      art(subject(left)),
      document.createElement("i"),
      art(subject(right)),
    );
    parent.prepend(row);
  }
  function term(button, rows, max, done) {
    const chart = el(button, "div", "", "termChart");
    chart.setAttribute("aria-hidden", "true");
    const bar = el(chart, "i", "");
    bar.style.height = (100 * rows.length) / max + "%";
    if (rows.length)
      el(bar, "i", "").style.height =
        (100 * rows.filter(done).length) / rows.length + "%";
    button.prepend(chart);
    const names = el(button, "div", "", "termNames");
    for (const r of rows.slice(0, 3))
      el(names, "small", (done(r) ? "✓ " : "") + r.task);
    if (rows.length > 3) el(names, "small", "외 " + (rows.length - 3) + "건");
  }
  return { art, subject, pair, term, scenes, exercise };
})();
