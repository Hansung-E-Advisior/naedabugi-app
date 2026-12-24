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
      [/모바일|앱개발|정보보안/, "phone"],
      [/경영|창업|마케팅/, "shop"],
      [/데이터|분석|금융|통계|인공지능|AI/, "data"],
      [/프로그래밍|컴퓨터|웹|소프트웨어|코딩|게임|가상현실|SW/, "web"],
      [/디자인|예술|공연|뷰티|패션|미술|그림|표현/, "art"],
      [/미디어|영상|콘텐츠|애니메이션/, "film"],
      [/무역|물류|산업공학/, "flow"],
      [/도시|공간|지리/, "map"],
      [/전자|기계|건축|로봇|공학/, "build"],
      [/언어|교육|영어|한국어|상담|외국|커뮤니케이션/, "talk"],
      [/역사|문화|박물관/, "photo"],
      [/행정|정책|법률|제도/, "list"],
      [/비교과|교외/, "calendar"],
    ])
      if (test.test(name)) return graphic;
    return "course";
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
  }
  return { art, subject, pair, term, scenes };
})();
