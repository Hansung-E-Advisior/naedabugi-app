# 내다부기 · 기존 본체

[GitHub Codespaces에서 열기](https://codespaces.new/Hansung-E-Advisior/naedabugi-app) · [실행본 받기](https://github.com/Hansung-E-Advisior/naedabugi-app/releases/latest)

진로를 아직 정하지 않은 한성대 신입생이 1분 체험에서 출발해 트랙을 비교하고, 수업과 학기 계획을 정리하는 웹앱입니다.

## 실행 파일

[본체 ZIP 다운로드](https://github.com/Hansung-E-Advisior/naedabugi-app/releases/download/v1.0.0/naedabugi-app.zip) 후 압축을 모두 풀고 `roadmap.html`을 여세요. 원문 자료를 보려면 같은 폴더의 `sources`도 유지하세요.

## 확인할 흐름

‘오늘’에서 활동을 한 가지 골라 관련 수업을 확인하세요. ‘트랙 설계’에서 입학 학부를 선택해 후보를 비교하고 이번 학기만 담을 수 있습니다. 기록은 사용 중인 브라우저에 저장됩니다. 학교 수강신청과 졸업 판정은 학교에서 별도로 확인하세요.

## 개발 자료

[공모전 기획안](Proposal/HSU-eAdvisor.pdf) · [사용 안내](Proposal/사용안내.txt) · [소스 및 검증 방법](Advisor/README.md)

저장소 루트에서 `python3 Advisor/package.py`를 실행하면 실행본과 소스 ZIP을 생성하고 재빌드 결과를 대조합니다.

[연결 지도 실험판](https://github.com/Hansung-E-Advisior/naedabugi-map)은 별도 저장소에서 관리합니다.

## 브라우저에서 개발용 미리보기

Codespaces를 사용할 수 있는 계정에서는 위 링크에서 환경을 시작하면 미리보기 서버가 실행됩니다. 화면이 열리지 않으면 **Ports** 탭에서 8080번을 여세요. 이용 가능 여부와 사용량은 GitHub 계정 및 조직 설정에 따릅니다.

로컬에서는 이 저장소의 최상위 폴더에서 `python3 serve.py`를 실행하고 [미리보기](http://localhost:8080/)를 열 수 있습니다.

[분리 전 통합 보관본](https://github.com/Hansung-E-Advisior/naedabugi/tree/57b2b6f33b16e69a84f4a240ed4c1201f752cd0c)
