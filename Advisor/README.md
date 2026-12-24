# 내다부기 유지보수

아래 명령은 이 저장소의 최상위 폴더에서 실행하세요.

실행 파일은 Proposal/roadmap.html입니다. 변경할 때는 Advisor 안의 원본을 편집하고 프로젝트 루트에서 `python3 Advisor/build.py`를 실행합니다. 생성 파일을 직접 편집하면 다시 빌드할 때 사라집니다. 기존 브라우저 저장값을 유지하려면 같은 위치에서 여세요.

## 편람 갱신

- 수시 변경은 앱의 전공 탐색 → 수강편람에서 Proposal/data/offerings.csv 양식으로 가져옵니다. 등록한 전공·과목은 파일의 연도·학기만 사용합니다. 과목당 학점과 코드, 필수 선수 목록이 일관되어야 합니다. 기본 필수 조건은 계속 적용됩니다. 등록 정보는 계획 백업에 포함되지 않습니다.
- 캡스톤 일괄 갱신은 data/feeds.json에 공식 PDF URL, 학기, 고유 숫자 자료 번호를 추가합니다. 9001과 9002는 예약 번호입니다. 기존 자료 번호는 백업에서 참조하므로 다른 학기로 재사용하지 마세요. `python3 -m pip install pymupdf`로 PDF 읽기 의존성을 설치한 뒤 `python3 Advisor/sync.py`와 `python3 Advisor/build.py`를 순서대로 실행합니다. 기존 PDF 재처리는 sync.py --offline으로 가능합니다. 5열 표와 제목의 연도·학기가 맞지 않으면 저장 전에 중지합니다. 병합 셀로 전공명이 누락된 경우 같은 코드 또는 직전 전공을 쓰므로 신규 자료는 원본과 비교하세요.
- data/catalog.json은 수집 자료, data/rules.json은 공식 이수 순서·필수 선수·명칭 대응, data/links.json은 추천 전공 관계입니다. 학년별 키는 학년-학기 형식입니다. 새 선수 조건은 required에 전공, 과목, 학년-학기, 선수 과목명 배열, 출처와 쪽 번호를 기재하세요. 권장 화살표와 필수 이수를 구분합니다.
- 공식 전체 시간표 시스템은 접근 제한으로 실시간 동기화되지 않습니다. 캡스톤 PDF 외 학교 책자나 엑셀을 직접 읽지 않습니다. 확인된 과목을 CSV로 정리해 사용하세요. 과목명과 전공명으로 매칭하므로 동명이거나 개편된 과목은 원본 코드와 비교하세요.

## 코드 구성

| 파일 | 담당 |
| --- | --- |
| src/start.html, src/start.js, data/experiences.json | 신입생 첫 화면, 학기별 지원 활동, 상황별 선택지와 관련 전공 |
| src/outreach.js, src/outreach.html, data/outreach.json | 우선순위, 다음 날 체험 확인, 월별 안내, 일정 파일 |
| src/desktop.css, desktop-campus.svg | 너비 941px부터 적용되는 데스크톱 화면과 캠퍼스 삽화 |
| src/shell.html, shell.css, shell.js, campus.svg | 공통 메뉴, 화면 전환, 뒤로 가기, 홈 화면의 삽화 |
| src/site.css | 공통 색·글자 값, 상단 메뉴, 첫 화면, 과목 카드, 하단 안내 |
| src/book.js | 편람 검증, 연도별 편성, 선수 의존성, 학기 배치 |
| src/logic.js | 전공 순위, 목표별 활동, 생성 미리보기와 반영 |
| src/academic.js | 수동 과목 검색, 학사 자료, 졸업 점검 |
| src/planner.js | 활동 편집과 저장·복구 |
| src/index.html, advisor.html, panel.html | 화면과 스타일 |
| sync.py, build.py | 공식 PDF 수집과 오프라인 배포본 생성 |

검증은 Chrome과 Node.js에서 실행합니다. 루트에서 `npm install --no-save playwright-core` 후 아래 명령을 실행하세요. 기존 개발 폴더의 .firecrawl/node_modules를 쓰는 경우 설치 대신 `export NODE_PATH="$PWD/.firecrawl/node_modules"`를 사용합니다.

```sh
node Advisor/tests/novice.cjs
node Advisor/tests/tracks.cjs
node Advisor/tests/outreach.cjs
node Advisor/tests/freshman.cjs
node Advisor/tests/navigation.cjs
node Advisor/tests/guide.cjs
node Advisor/tests/catalog.cjs
node Advisor/tests/registration.cjs
node Advisor/tests/regression.cjs
node Advisor/tests/freshman19.cjs
node Advisor/tests/reference.cjs
node Advisor/tests/guidelines.cjs
node Advisor/tests/newcomer.cjs
node Advisor/tests/site.cjs
node Advisor/tests/pc.cjs
```

연속 8학기를 가정합니다. 선수로 계획·신청 상태도 허용하는 것은 장기 계획용입니다. 실제 이수 판정, 폐강 확인, 복학 시 비연속 학기 관리와 강의 시간 충돌 검사는 지원하지 않습니다.

## 개인별 안내 원칙

처음에는 바로 답할 수 있는 생활 장면을 먼저 제시합니다. 개인 기록에서 발견한 수강 조건, 반복해서 망설인 상황, 완료한 체험과 관련된 수업, 월별 학교 안내 순으로 우선순위를 계산합니다. 학생이 선택한 체험은 한국 날짜 기준 다음 날부터 완료를 물어봅니다. ‘확인했어요’는 안내만 숨기고 ‘해봤어요’는 활동 기록을 완료로 변경합니다. 학생이 알림 설정에서 유형별로 끌 수 있습니다.

월별 정보는 2026 트랙가이드북 PDF 3쪽의 일반 일정입니다. 정확한 신청 기간과 대상은 학사 공지에서 확인합니다. 일정 파일에는 안내 제목과 내용이 포함되며 자동 발송하지 않습니다. 앱을 닫으면 안내가 갱신되지 않습니다. 이미 캘린더에 추가한 일정은 앱과 따로 관리합니다.

## 새 사용자 흐름 검증

Chrome과 playwright-core가 있는 환경에서 저장소 루트에서 `node Advisor/tests/post29.cjs`를 실행하면 PR #6의 첫 체험, 검색 복원, 결과 초점, 조합 미리 보기, 기존 과목 학점 입력, 자료 뒤로가기, 편성표 필터를 점검합니다. 검색 초안은 탭의 sessionStorage에서 새로고침할 때 복원합니다. 화면에 표시하는 활동 예시는 `visuals.js`의 exercise에서 수정합니다. 활동 예시는 공식 수업 과제나 점수 산정에 사용하지 않습니다.

freshman.cjs는 새 브라우저에서 첫 체험 중 새로고침, 미결정 응답, 2학기 선택, 관련 수업 열기, 한 학기만 저장, 저장 취소, 검색 실패 복구, 중복 방지, 활동 완료 취소와 전체 계획 복원을 확인합니다. 기존 사용자 자료를 읽거나 수정하지 않습니다. 사용성 평가 참여자의 피드백은 별도로 수집해야 합니다.

실행 파일과 소스 배포본을 함께 만들려면 프로젝트 루트에서 `python3 Advisor/package.py`를 실행하세요. 임시 폴더에서 소스로 다시 빌드해 HTML과 ZIP 구성 파일을 대조합니다.

## 트랙 설계 유지보수

- 모집단위와 과목 조건은 data/track-policy.json, 판정과 학점 추정은 src/track-rules.js, 조합 비교와 저장은 src/track-lab.js에서 관리합니다.
- [2027학년도 1학기 트랙선택 공지](https://www.hansung.ac.kr/bbs/hansung/2127/225681/artclView.do)와 [전공트랙제도](https://www.hansung.ac.kr/hansung/6213/subview.do)를 기준으로 했습니다. 다음 공지 적용 시 조건과 tests/tracks.cjs의 경계 사례를 함께 갱신하세요.
- 가이드북을 교체하면 catalog.json 쪽수를 확인하고 PyMuPDF가 설치된 환경에서 프로젝트 루트 기준 python3 Advisor/pairs.py를 실행하세요. data/pairs.json에 원문 전공명과 매칭한 방향별 연계 자료가 생성됩니다. 연계 사례는 신청 가능 여부를 보장하지 않습니다.
- 과거 전공은 formerTracks에 기록하며 원래 활동을 유지합니다. 변경 예상치는 이수 기록에 따라 달라집니다. 실제 전부(과), 정원 승인과 학점 인정은 학교에서 처리합니다.
