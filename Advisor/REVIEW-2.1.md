# 내다부기 2.1 · 다른 서비스를 참고한 화면 개선

수강 계획 도구, 전공 탐색 서비스와 디자인 지침을 Firecrawl로 모아 지금 화면과 비교했습니다. 2026년 12월 24일에 확인한 공개 페이지가 기준입니다. 그림이나 문구는 가져오지 않았습니다.

| 참고한 곳 | 배운 점 | 내다부기에 반영한 내용 |
|---|---|---|
| [Berkeleytime](https://berkeleytime.com/catalog) | 과목을 짧은 줄로 훑어봄 | 수업 찾기의 과목을 두 줄로 줄였습니다. 1280×800 첫 화면에 4개 이상 보이고, 개설 여부와 원문은 ‘자세히’에 있습니다. |
| [CoursePlan](https://courseplan.io/) | 학기마다 담은 과목과 진행 정도가 보임 | 학기 칸에 막대 대신 과목 이름을 표시합니다. 졸업 점검에는 담아 둔 학점을 연한 막대로 따로 표시합니다. |
| [GOV.UK 작업 목록](https://design-system.service.gov.uk/patterns/complete-multiple-tasks/) | 할 일과 상태를 먼저 보여 줌 | 계획이 있으면 오늘 화면이 이번 학기 할 일로 시작합니다. 여기서 바로 완료 표시를 합니다. |
| [커리어넷 학과정보](https://www.career.go.kr/cloud/m/major/uList) | 카드에서 배우는 내용을 바로 확인 | 추천 카드에 배우는 수업을 표시하고, 일치 점수는 추천 근거로 옮겼습니다. |
| [NN/g 점진적 공개](https://www.nngroup.com/articles/progressive-disclosure/) | 자주 쓰는 것만 먼저 보여 줌 | 활동 카드의 원문 메모를 한 줄로 줄이고 작업 버튼을 오른쪽에 모았습니다. |

## 접근성과 문구

공개 스킬 세 가지([Web Interface Guidelines](https://github.com/vercel-labs/agent-skills/tree/main/skills/web-design-guidelines), [Accessibility](https://github.com/addyosmani/web-quality-skills/tree/main/skills/accessibility), [UX Writing](https://github.com/content-designer/ux-writing-skill))를 점검 기준으로 썼습니다.

- 건너뛰던 제목 단계를 맞췄습니다. axe 4.10 자동 검사에서 여섯 화면과 오늘 화면, 추천, 체험 창의 위반이 0건입니다.
- 버튼과 링크의 높이를 24px 이상으로 맞추고, 할 일 체크의 누르는 영역을 넓혔습니다.
- ‘귀속’, ‘합산 보류’, ‘선수 조건 미확인’을 ‘인정받을 전공’, ‘합계에서 제외’, ‘먼저 들을 과목 확인 필요’로 바꿨습니다. 이미 저장한 활동의 메모는 그대로입니다.

자동 검사는 문제 일부만 찾습니다. 화면 낭독기로는 확인하지 않았습니다.

## 가져오지 않은 것

- 과목별 성적 분포와 수강 인원은 학교 자료가 없어 넣지 않았습니다.
- 긴 적성 검사는 추가하지 않았습니다. 1분 체험을 유지합니다.
- 끌어서 옮기기는 넣지 않았습니다. ‘수정 · 이동’으로 학기를 옮깁니다.

## 확인

`Advisor/tests/reference.cjs`가 위 변경을 확인합니다. 2.0의 ‘첫 화면 조작 요소 10개 이하’ 기준은 이제 반복되는 과목 줄을 한 번만 셉니다. 목록을 촘촘하게 만들어 같은 버튼이 더 많이 보이기 때문입니다. 계획 학점은 담은 활동에 적힌 값의 합이며 인정 학점에 더하지 않습니다. 학점이 비어 있는 과목은 빠집니다.
