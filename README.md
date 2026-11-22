# gangneung-my-ai-lab
강릉 주민 맞춤형 AI 교육·실습 플랫폼 — 전자책형 수업 안내와 AI 실습 웹앱

## 공개 시안
https://gangneung-my-ai-lab.yoon2566.workers.dev

기초 7개·중급 7개·고급 8개, 총 22개 주제의 단일 HTML 실습 시안입니다.
목차 검색, 수업 이동, 예시 질문 적용, 체크리스트 저장을 제공합니다.
현재 AI API는 연결되지 않았으며 수업별 준비된 예시 응답을 표시합니다.

## 파일
- index.html: 화면 원본 (files.js·samples.js를 상대경로로 불러옴. 없으면 파일 기능 없이 동작)
- worker.js: Cloudflare Workers 응답 모듈 (/, /files.js, /samples.js, /api/chat)
- public/files.js: 결과물 파일 만들기 도구(window.LabFiles). 한글(.hwpx)·PPT(.pptx)·엑셀(.xlsx)·웹페이지(.html)·그림(.png 흐름도/포스터). JSZip·SheetJS·PptxGenJS는 내려받기 버튼을 누를 때 CDN에서 한 번만 불러옴
- public/samples.js: 22개 수업별 준비된 예시 파일(window.LabSamples). AI 연결 실패 시와 수업 탭 "예시 파일 받기"에서 사용

## 결과물 파일
- AI 답은 "짧은 설명 + 코드블록 1개". worker의 splitReply가 코드블록을 꺼내 형식 검사·상한 자르기 후 {text, file, model}로 돌려줌
- 수업별 파일 종류와 담을 내용은 files.js의 LESSON_FILES(kind, hint)
- 환경변수 MOCK=1이면 OpenRouter를 부르지 않고 목 응답을 돌려줌

## 배포 규칙 (wrangler)
public/*.js를 글자(Text) 모듈로 가져와야 합니다. `public/**`로 쓰면 wrangler 4.152가 JS로 묶어 버려 시작 시 `window is not defined` 오류가 납니다(2026-11-22 dry-run으로 확인).
```toml
rules = [{ type = "Text", globs = ["**/*.html", "**/public/*.js"], fallthrough = false }]
```

## 로컬 확인
index.html을 그냥 열면 files.js 경로가 맞지 않아 파일 기능이 꺼집니다. 위 규칙을 넣은 wrangler 설정으로 로컬 서버를 띄워 확인합니다(배포 아님, 유료 호출 없음).
```
npx wrangler dev -c <설정파일> --local --port 8799 --var MOCK:1
```
http://127.0.0.1:8799 에서 열면 /files.js, /samples.js가 함께 서비스됩니다.
- 시안_설계메모.md: 참고 분석과 구현 범위
- 시안_PC.png / 시안_모바일.png: 화면 캡처

2026-11-08 Cloudflare 배포 후 HTTP 200 및 로컬 HTML과 응답 본문 일치를 확인했습니다.

## 모바일 디자인 개정
Craft Anything으로 공식 실습 화면을 분석하고 디자인을 재구현했습니다.
모바일은 수업/실습 탭으로 분리했으며 키보드로 화면 높이가 줄어드는 상황을 고려했습니다.
360·390px, 글자 125% 확대, 390×400px 화면과 태블릿·PC에서 검증했습니다.
자세한 변경과 검증 한계는 모바일_디자인_개선.md에 기록했습니다.
