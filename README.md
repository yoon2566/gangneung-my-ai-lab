# gangneung-my-ai-lab
강릉 주민 맞춤형 AI 교육·실습 플랫폼 — 전자책형 수업 안내와 AI 실습 웹앱

## 공개 시안
https://gangneung-my-ai-lab.yoon2566.workers.dev

처음 7개·익숙해지면 7개·도전 8개, 총 22개 수업. 왼쪽은 수업 안내, 오른쪽은 AI와 대화(Claude Opus 5.5)입니다.
대화에서 한글(.hwpx)·PPT(.pptx)·엑셀(.xlsx)·웹페이지(.html)·그림(.png)을 만들어 받을 수 있습니다.
AI 연결에 실패하면 수업별 미리 준비한 예시 답과 예시 파일을 보여줍니다.

## 파일
- index.html: 화면 원본 (files.js·samples.js를 상대경로로 불러옴. 없으면 파일 기능 없이 동작). AI 답의 마크다운(제목·굵게·목록·표)은 글자를 먼저 escape한 뒤 그림
- worker.js: Cloudflare Workers 응답 모듈 (/, /files.js, /samples.js, /api/chat)
- public/files.js: 결과물 파일 만들기 도구(window.LabFiles). 한글·PPT·엑셀·웹페이지·그림(흐름도/포스터 캔버스, AI 그림 PNG). JSZip·SheetJS·PptxGenJS는 받기 버튼을 누를 때 CDN에서 한 번만 불러옴
- public/samples.js: 22개 수업별 예시 파일(window.LabSamples). AI 연결 실패 시와 수업 탭 "예시 파일 받기"에서 사용

## AI 대화와 결과물 파일
- 시스템 프롬프트(worker.js SYSTEM_PROMPT)는 말투 한 줄 + 파일 규칙만. 수업 정보는 보내지 않음(요청 본문은 messages만)
- 사용자가 파일을 부탁하면 AI가 답 끝에 코드블록 1개를 붙임. splitReply가 블록 종류(o.type 또는 ```html)를 보고 검사·상한 자르기 후 {text, file, model}로 돌려줌. 어느 수업에서든 어떤 종류든 가능
- 상한: PPT 12장·한 장 6줄, 한글 블록 30개·표 30줄, 엑셀 30줄×8칸, 웹페이지 12000자, 흐름도 12단계
- 직전 파일은 "[방금 만든 파일]"로 다음 질문에 붙여 보냄(고쳐줘 용). 그림은 base64 없이 제목·설명만
- 환경변수 MOCK=1이면 OpenRouter·OpenAI를 부르지 않고 목 응답(질문 낱말로 종류 선택, 그림은 작은 PNG)을 돌려줌

## 비밀 환경변수 (Cloudflare Workers secret)
- OPENROUTER_API_KEY: 대화(anthropic/claude-opus-5.5, max_tokens 6000, reasoning medium). 402면 "오늘 쓸 수 있는 AI를 다 썼어요" 안내
- OPENAI_API_KEY: 그림. 답에 그림 블록이 있으면 worker가 OpenAI Images API(`gpt-image-2.6-flare`, 1024x1024, quality low, n 1)를 불러 PNG를 돌려줌. 키가 없거나 실패하면 글 답과 "그림을 만들지 못했어요" 안내만
- 등록: `npx wrangler secret put OPENAI_API_KEY`
- 제한: 같은 접속자 1분 8번(대화), 10분 3장(그림). 인스턴스 메모리 기준의 간이 제한
- 비용: 대화 비용은 로그 `usage cost=`(OpenRouter 달러), 그림은 로그 `image usage input= output= total=`(토큰). 그림 1장 단가는 OpenAI 요금표로 확인 필요(이 저장소에서 확인하지 않음). 그림이 있는 답은 대화 1번 + 그림 1장 비용이 함께 듦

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
