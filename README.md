# 마이 AI 랩 (gangneung-my-ai-lab)
강릉 주민 누구나, 초등학생부터 할머니·할아버지까지 AI 선생님과 대화하며 배우는 AI 교실입니다. 가입 없이 주소만 열면 휴대폰·PC에서 바로 씁니다.

- 서비스: https://gangneung-my-ai-lab.yoon2566.workers.dev
- 만든 팀: My AI 랩 프로젝트 2팀 (윤정환 개발, 정혜옥 기획)
- 기준일: 2026-12-07

## 무엇을 하나
- **대화**: 무엇이든 묻고, 카메라·사진·파일을 올리고, 한글(.hwpx)·엑셀(.xlsx)·PPT(.pptx)·포스터·흐름도·웹페이지(.html)·그림(.png)을 만들어 미리 보고 받습니다. "가볍고 빠르게"(effort medium)와 "똑똑하고 신중하게"(effort max)를 고릅니다.
- **놀이터**: 셰르파 수업에서 쓴 활동 5개(공룡 게임 저학년·고학년, 플래피, AI 4컷 만화, AI 동화책)를 선생님 모드·게시판 없이 혼자 바로 해 봅니다. 활동마다 따로 배포한 Worker(`mylab-play-dino-low`, `mylab-play-dino-high`, `mylab-play-flappy`, `mylab-play-comic`, `mylab-play-storybook`)를 놀이터 탭 안에서 엽니다. 그림은 기기별 1분 5장입니다.
- **배움**: AI 선생님이 19개 수업을 대화로 가르칩니다. 앞 수업을 마쳐야 다음 수업이 열립니다.
  - 수업 흐름: 인사 → 학습 목표 → 도입 → 활동 1·2·3 → 마무리
  - 선생님 메시지마다 대답 버튼 3개(AI가 만든 대답 2개 + "잘 모르겠어요")
  - 말과 문제는 초등 2학년, 할머니·할아버지 눈높이
  - 수업을 열 때마다 도입 이야기와 예시가 바뀝니다(seed)

## 19개 수업
| 단계 | 수업 |
|---|---|
| 기본: AI 이해하고 바르게 쓰기 | AI(인공지능)는 무엇일까요? · AI는 바르게 써야 해요 · AI도 그럴듯하게 틀려요 · AI에게 잘 물어보면 더 잘 대답해요 · AI가 만든 사진과 목소리는 진짜가 아닐 수 있어요 · AI를 핑계로 돈을 달라는 말은 사기일 수 있어요 · AI가 만든 것도 남의 것처럼 아껴 써요 |
| 콘텐츠: AI로 만들기 | 글 · 그림 · 노래 가사 · 읽어 줄 글 · 영상 계획 · 정리하기 · 나만의 작품 |
| 문서: AI로 사무 일 하기 | 한글 문서 · 엑셀 표 · PPT · 포스터·전단 · 문서 고치기 |

영상과 소리는 이 앱이 직접 만들지 못합니다. 그 수업은 영상 계획표와 읽어 줄 글을 만들고, 그 사실을 수업에서 그대로 알려 줍니다.

## 구조
- `index.html`: 화면 전체(수업 데이터 포함). 진도와 대화는 각자 브라우저(localStorage)에 저장합니다. 서버에 개인 기록을 두지 않습니다.
- `worker.js`: Cloudflare Worker. `/`, `/files.js`, `/samples.js`, `/api/chat`
  - 대화·수업: 모노라우터(Anthropic 형식) `claude-opus-5-5`, `speed: fast`
  - 배움 요청은 `purpose: 'learn'`과 수업 정보(kit)를 보내고, 서버가 선생님 지침(tutorPrompt)을 만들어 `{text, choices, file}`로 돌려줍니다.
  - 그림: OpenAI Images(`gpt-image-2.6-flare`, 1024×1024, quality low)
  - AI가 답 끝에 붙인 코드블록을 splitReply가 검사해 파일 정보로 바꿉니다.
- `public/files.js`: 파일 정보를 실제 한글·엑셀·PPT 파일로 만드는 도구(브라우저에서 실행)
- `public/samples.js`: 예전 22개 수업용 예시 파일(지금 화면에서는 쓰지 않음)

## 사용량 관리
- 대화: 기기별 1분 20번(`X-Client-Id`), IP별 1분 600번
- 그림: 기기별 1분 5장
- 모노라우터가 429·503·529를 주면 2~5초 뒤 최대 3번 자동 재시도
- 비용 참고: AI 답 한 번 약 130 크레딧, 수업 하나 약 900 크레딧(모노라우터 기준)

## 비밀 환경변수 (Cloudflare Workers secret)
- `MONOROUTER_KEY`: 대화·수업
- `OPENAI_API_KEY`: 그림
- 값은 저장소에 넣지 않습니다. 등록: `npx wrangler secret put MONOROUTER_KEY`

## 배포 규칙 (wrangler)
public/*.js를 글자(Text) 모듈로 가져와야 합니다. `public/**`로 쓰면 JS로 묶여 시작 시 `window is not defined` 오류가 납니다.
```toml
rules = [{ type = "Text", globs = ["**/*.html", "**/public/*.js"], fallthrough = false }]
```

## 로컬 확인
유료 호출 없이 목 응답으로 확인합니다.
```
npx wrangler dev -c <설정파일> --local --port 8799 --var MOCK:1
```

## 검증
- 학습자 유형 6가지(정답형, 모름형, 오답형, 어르신 직접 입력, 엉뚱한 말·개인정보, 빨리 끝내기)로 모든 수업을 모의 진행해 끝까지 마치는지 확인했습니다.
- 새 12개 수업 72번 모두 완료, 수업에서 만든 파일 형식 오류 0건
- 동시 30명 요청 시험에서 모두 답을 받음(자동 재시도 적용 뒤)
- `검증/`: 여러 화면 크기 캡처
