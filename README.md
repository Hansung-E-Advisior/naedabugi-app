# 내다부기 · 기존 본체

**[▶ 내다부기 바로 실행](https://hansung-e-advisior.github.io/naedabugi-app/)** · [테스트 연결 지도 열기](https://hansung-e-advisior.github.io/naedabugi-map/) · [실행본 받기](https://github.com/Hansung-E-Advisior/naedabugi-app/releases/latest)

진로를 아직 정하지 않은 한성대 신입생이 1분 체험에서 출발해 트랙을 비교하고, 수업과 학기 계획을 정리하는 웹앱입니다.

[공모전 기획안과 초기 시연 ZIP](https://github.com/Hansung-E-Advisior/naedabugi-app/releases/download/v1.0.0/naedabugi-proposal.zip)

## 오프라인 실행

[본체 ZIP 다운로드](https://github.com/Hansung-E-Advisior/naedabugi-app/releases/latest/download/naedabugi-app.zip) 후 압축을 모두 풀고 `roadmap.html`을 여세요. 원문 자료를 보려면 같은 폴더의 `sources`도 유지하세요.

## 확인할 흐름

학부를 모르면 전공을 둘러보거나 1분 체험으로 시작하세요. 첫 화면에서 입학 연도와 학부를 고르면 ‘트랙 설계’로 이어집니다. 후보를 비교한 뒤 이번 학기 계획만 미리 보고 담을 수 있습니다. 기록은 사용 중인 브라우저에 저장됩니다. 학교 수강신청과 졸업 판정은 학교에서 별도로 확인하세요.

[디자인 규칙](DESIGN.md)

[본체 2.9 신입생 점검 21건과 화면 비교](Advisor/REVIEW-2.9.md)

[본체 2.8 신입생 점검 12건과 2학기 준비](Advisor/REVIEW-2.8.md)

[본체 2.7 졸업까지 이어지는 계획과 작업 화면 정리](Advisor/REVIEW-2.7.md)

[본체 2.6 PC 첫 화면과 디자인 규칙](Advisor/REVIEW-2.6.md)

[본체 2.5 PC 웹 사용 흐름 개선](Advisor/REVIEW-2.5.md)

[본체 2.4 화면 정리와 웹사이트 개편](Advisor/REVIEW-2.4.md)

[본체 2.3 신입생 점검 15건 반영](Advisor/REVIEW-2.3.md)

[본체 2.2 주소, 키보드와 메뉴 동작 개선](Advisor/REVIEW-2.2.md)

[본체 2.1 다른 서비스를 참고한 화면 개선](Advisor/REVIEW-2.1.md)

[본체 2.0 신입생 점검 20건 반영](Advisor/REVIEW-2.0.md)

[본체 1.9 그림으로 시작하는 전공 탐색](Advisor/REVIEW-1.9.md)

[본체 1.8 화면 정리](Advisor/REVIEW-1.8.md)

[본체 1.7 개선 사항 22건과 공대 체험](Advisor/REVIEW-1.7.md)

[본체 1.6 개선 사항 19건](Advisor/REVIEW-1.6.md)

[본체 1.5 개선 사항 20건](Advisor/REVIEW-1.5.md)

[본체 1.4 개선 사항 21건](Advisor/REVIEW-1.4.md)

[본체 1.3 개선 사항 30건](Advisor/REVIEW-1.3.md)

[본체 1.1 개선 사항 29건](Advisor/IMPROVEMENTS.md)

## 개발 자료

[공모전 기획안](Proposal/HSU-eAdvisor.pdf) · [사용 안내](Proposal/사용안내.txt) · [소스 및 검증 방법](Advisor/README.md)

저장소 루트에서 `python3 Advisor/package.py`를 실행하면 실행본과 소스 ZIP을 생성하고 재빌드 결과를 대조합니다.

[연결 지도 실험판](https://github.com/Hansung-E-Advisior/naedabugi-map)은 별도 저장소에서 관리합니다.

## 개발 및 배포

[테스트 메모](NOTES.md) · [Codespaces에서 소스 열기](https://codespaces.new/Hansung-E-Advisior/naedabugi-app)

로컬에서는 저장소 루트에서 `python3 serve.py`를 실행한 뒤 터미널에 표시되는 주소를 여세요. GitHub Pages는 `gh-pages` 브랜치의 루트에서 실행됩니다. `main` 수정 후 공개 사이트를 갱신하려면 빌드한 실행 파일을 `gh-pages`에 별도로 반영하세요.
