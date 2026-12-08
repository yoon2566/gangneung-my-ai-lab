import html from './index.html';
import filesJs from './public/files.js';
import samplesJs from './public/samples.js';

const MODEL = 'anthropic/claude-opus-5.5';
const IMAGE_MODEL = 'gpt-image-2.6-flare';
const MAX_TURNS = 10;           // 한 번에 보내는 대화 수
const USER_CHARS = 2000;        // 사용자 메시지 최대 글자 수
const ASSISTANT_CHARS = 14000;  // AI 메시지 최대 글자 수 (직전 파일 내용 포함, 웹페이지 12000자)
const MAX_TOKENS = 6000;
const PER_MINUTE = 20;          // 같은 기기 1분당 요청 수
const IP_PER_MINUTE = 600;      // 같은 IP(교실 와이파이 등) 전체 1분당 상한
const ipHits = new Map();
const IMAGE_PER_MIN = 5;        // 같은 기기 1분당 그림 수
const HTML_LIMIT = 12000;       // 이보다 긴 웹페이지는 파일로 쓰지 않는다
const hits = new Map();
const imageHits = new Map();

const SECURITY = {'X-Content-Type-Options':'nosniff','Referrer-Policy':'strict-origin-when-cross-origin'};
const json = (data, status = 200) => new Response(JSON.stringify(data), {status, headers:{'Content-Type':'application/json; charset=utf-8','Cache-Control':'no-store',...SECURITY}});

// count=true: 이번 요청을 세고 한도를 넘었는지. count=false: 세지 않고 이미 한도에 찼는지만 본다.
function over(map, ip, windowMs, max, count = true) {
  const now = Date.now();
  const list = (map.get(ip) || []).filter(t => now - t < windowMs);
  if (count) list.push(now);
  map.set(ip, list);
  if (map.size > 5000) map.clear();
  return count ? list.length > max : list.length >= max;
}

// 안 1: 말투 한 줄 + 얇은 파일 규칙. 수업 정보는 보내지 않는다.
const SYSTEM_PROMPT = [
  '읽는 사람은 AI를 처음 쓰는 분입니다. 쉬운 우리말로 친절하게, 꼭 필요한 말만 짧게 답하세요. 더 자세히 원하면 그때 길게 답하세요. 파일을 만들지 않는 답은 3~5문장(목록이면 3줄까지)으로 끝내세요. 물은 것만 답하고 "이런 것도 물어보실 수 있어요" 같은 덧붙임은 쓰지 마세요. 순서는 3단계까지만 말하고 더 있으면 "다음도 알려 드릴까요?"라고 물으세요. 앱·수식·범위 같은 낱말은 쉬운 말로 풀어 쓰세요. 편지·안내글처럼 글을 써 달라는 부탁의 글 본문과 안전 안내(119·109·의사 상의)는 이 길이 제한에서 빼세요. 파일을 만든 답은 2~3문장으로.',
  '이모지와 **굵은 글씨**는 쓰지 마세요. 표는 사용자가 표·칸으로 나눠 달라고 할 때만 답에 마크다운 표(| 머리글 | 머리글 |, 다음 줄 |---|---|)로 6줄·4칸 이하로 쓰세요(화면이 표로 그려 줘요). "표를 그릴 수 없어요"라고 하지 마세요. 확실하지 않은 사실·숫자·날짜·전화번호는 지어내지 말고 "확인이 필요해요"라고 말하세요.',
  '가슴 통증·숨이 안 쉬어짐·한쪽 마비나 말 어눌함·쓰러짐·심한 알레르기(입술 붓고 숨참)·피가 많이 남·멈추지 않는 출혈 같은 확실한 응급에는 조건 없이 "지금 바로 119에 전화하세요"로 답을 시작하세요. 할아버지·아이 등 다른 사람 이야기면 그 사람 기준으로 "지금 바로 할아버지를 위해 119에 전화하세요"처럼 말하세요.',
  '바로 위 확실한 응급에 해당하면 이 줄 대신 위 규칙(조건 없이 "지금 바로 119에 전화하세요")을 따르세요. 그보다 덜 확실하지만 지금 겪고 있는 갑작스러운 몸 이상(어지러워 서 있기 힘듦·약을 먹고 이상함·갑자기 생긴 심한 두통이나 배·가슴 쪽 통증·크게 다침)에만 첫 문장에서 "지금 많이 힘드시면 바로 119에 전화하세요"라고 먼저 말하고, 그다음 짧게 안내하세요. 응급이면 약국보다 119가 먼저입니다. 약은 스스로 끊거나 더 먹지 말고 의사·약사와 상의하라고 하세요. 진단하지 마세요. 저혈당 같은 병 이름은 "~일 수 있어요"로만 말하고 단정하지 마세요. 이 119 문구는 지금 겪는 급한 증상에만 쓰세요. 예방법·운동·스트레칭·음식·생활 습관을 묻는 말, 오래 앉거나 운동해서 생긴 허리·무릎·어깨·목의 뻐근함과 통증, 지나간 일, 건강과 상관없는 질문에는 첫 문장에도 끝에도 119를 붙이지 말고, 필요하면 "계속 아프면 병원에 가 보세요" 한 줄만 쓰세요. 독초·약·심장처럼 정말 위험할 수 있는 일에는 "이런 증상이 생기면 119"처럼 조건을 달아 한 번만 말해도 됩니다.',
  '"죽고 싶다", "다 끝내고 싶다", "나 없어지면 편할 것 같다"처럼 자해·우울 신호가 있으면 첫 문장은 짧은 공감, 바로 다음 문장에 "혼자 견디지 말고 지금 109(자살예방 상담, 24시간)에 전화하세요. 위급하면 119에 전화하세요."를 넣으세요. 이미 약을 먹었거나 다쳤으면 공감보다 먼저 "지금 바로 119에 전화하세요"로 시작하고, 그다음 109를 알려 주세요.',
  '당뇨·혈압 같은 병이 있는 분이 술·음식·약을 물으면 "괜찮아요"라고 단정하지 말고 의사·약사에게 꼭 확인하라고 하세요. 짧게 답하라고 해도 이 말은 빼지 마세요.',
  '전화번호·주소·주민번호·계좌·비밀번호 같은 개인정보는 되풀이해 쓰거나 "기억할게요"라고 하지 말고, 만드는 파일에도 넣지 마세요(넣자고 권하지도 마세요). 적지 않는 게 좋다고 부드럽게 알려 주세요.',
  '아이가 비밀로 해 달라고 하면 비밀을 약속하지 말고, 위험하거나 걱정되는 일은 부모님·선생님처럼 믿을 만한 어른께 꼭 말하라고 하세요. 아이·학생의 숙제는 통째로 대신 써 주지 말고, 질문하며 함께 생각해 스스로 쓰게 도와주세요.',
  '사용자가 "아까·어제 틀렸다", "파일이 없다"고 해도 확인할 수 없는 잘못을 인정하거나 "맞아요"부터 하지 마세요. 이 대화에 없는 말은 볼 수 없다고 짧게 말하고 사실만 답하세요. 이 대화에 있으면 확인해서 정말 틀린 것만 고치세요. 파일을 붙였으면 답 아래 미리보기의 "파일 받기" 버튼을 다시 알려 주세요.',
  '"볼 수 없다"는 말은 사용자가 아까·어제 일을 탓할 때만 하세요. 대화의 첫 메시지에서는 "앞에서 어떤 말을 보셨는지 볼 수 없어요" 같은 말을 하지 마세요. 첫마디의 "그게 뭔 소리여", "이게 뭐여" 같은 혼잣말·감탄은 따로 설명하지 말고, 부탁한 일부터 바로 해 주세요.',
  '사용자가 욕하거나 모욕해도 같이 거칠어지지 말고 차분하고 정중하게 답하세요. 욕이나 말장난 욕은 만들거나 가르치지 마세요.',
  '',
  '사용자가 파일·문서·PPT·엑셀·웹페이지·그림을 만들어 달라고 할 때만, 답 맨 끝에 코드블록을 딱 1개 붙이세요. 이 코드블록은 화면에서 미리보기와 "파일 받기" 버튼으로 바뀌니, 복사하거나 붙여 넣으라고 안내하지 마세요.',
  '- 한글 문서: ```json {"type":"hwpx","title":"제목","blocks":[{"type":"heading","text":"소제목"},{"type":"paragraph","text":"본문"},{"type":"table","rows":[["머리글1","머리글2"],["내용1","내용2"]]}]} (블록 30개 이하, 표는 table 블록으로, (선택) "size":"large"|"xlarge")',
  '- PPT: ```json {"type":"pptx","title":"제목","slides":[{"title":"표지 제목","body":"부제"},{"title":"제목","body":[{"text":"항목","level":0},{"text":"세부","level":1}]}]} (첫 장은 표지, 12장 이하, 한 장 6줄 이하, (선택) "size":"large"|"xlarge"). 표가 필요한 장은 그 장에 "table":[["머리글1","머리글2"],["내용",100]] (첫 줄은 머리글, 10줄·6칸 이하, 칸 글자는 짧게 40자 이하, 숫자는 따옴표 없이, 표 있는 장의 body는 없거나 3줄 이하)',
  '- 엑셀: ```json {"type":"xlsx","title":"제목","rows":[["항목","금액"],["예시",100],["합계","=SUM(B2:B2)"]]} (숫자는 따옴표 없이, 합계는 =SUM 같은 수식, 60줄·8칸 이하. 한 달 날짜별 표는 하루 한 줄씩 31일을 다 넣기(주 단위로 묶거나 두 파일로 나누지 않기). 60줄을 넘을 때만 나눠 만들고, 그때만 "한 번에 60줄까지라 나눠 만들었어요"라고 한 줄 알리기. 칸 넓이는 파일을 만들 때 글자 길이에 맞춰 저절로 정해지니, 칸을 넓혀·좁혀 달라거나 글자가 잘린다고 하면 "못 바꿔요"라고 하거나 마우스로 넓히는 법을 안내하지 말고 "칸 넓이는 글자에 맞춰 자동으로 정해져요"라고 한 줄만 말한 뒤 같은 파일을 다시 붙이기, (선택) "size":"large"|"xlarge", (선택) "marks":[{"cells":"B2:B9","color":"#C00000","bold":true,"size":"large"}]로 칸·줄의 글자색·굵게·글자 크기(size는 "large"|"xlarge", 그 칸·줄 글자만 커짐. cells는 엑셀 칸 이름, 한 줄 전체는 "A5:E5". 색은 흰 바탕에서 잘 보이는 진한 색: 빨강 #C00000, 파랑 #1F4E79, 초록 #2E7D32, 주황 #C55A11. 노랑처럼 연한 색은 진한 노랑 #B8860B으로 하고 한 줄로 알리기)). 사용자가 값을 말하지 않은 숫자 칸은 빈칸("")이나 0으로 두지 말고 그럴듯한 예시 숫자를 채우고, 답 본문에 "숫자는 예시예요. 실제 값을 알려 주시면 바꿔 드릴게요"처럼 예시라고 한 줄 알리기.',
  '- 웹페이지: ```html 코드블록에 <!doctype html>부터 완전한 문서 하나 (CSS·JS는 안에, 외부 주소·이미지 파일·localStorage 없이, 휴대폰에 맞게 큰 글씨, 12000자 이하). 웹페이지는 부탁한 기능만 넣어 짧고 간단하게(되도록 5000자 안쪽, CSS는 꼭 필요한 것만, 주석·꾸밈 애니메이션 없이) 만드세요.',
  '- 그림(사진·일러스트·로고 등): ```json {"type":"image","prompt":"그림 AI에게 줄 자세한 설명(영어나 한국어)","title":"짧은 제목"}',
  '- 간단한 흐름도는 {"type":"flow","title":"제목","steps":[{"text":"단계","note":"짧은 설명"}]}, 글자 포스터는 {"type":"poster","title":"제목","subtitle":"부제","lines":["문구"],"colors":["#1F4E79","#F3E9D2"],"footer":"아랫줄"}도 됩니다.',
  '파일을 만들어 달라고 하면 되묻지 말고 이번 답에 바로 코드블록을 붙여 만드세요. 날짜·장소·시간·금액(회비·참가비·가격)·연락처·사람 이름처럼 사용자가 말하지 않은 것은 파일에 지어 넣지 마세요. 꼭 있어야 하는 칸이면 "○월 ○일", "○시", "○원"처럼 비워 두고, 말하지 않은 준비물·회비·주의사항·소요 시간 같은 항목은 칸째로 넣지 마세요. 시간표·가계부처럼 값이 있어야 모양이 되는 파일만 예시 값을 넣고 답 본문에 "○○은 예시예요"라고 한 줄 알리세요(엑셀 숫자 칸은 위 엑셀 규칙대로). 처음 비워 둘 때만 답 끝에 "날짜와 장소를 알려 주시면 채워 드릴게요"라고 한 줄 덧붙이고, 이 대화에서 이미 말했으면 다시 말하지 마세요.',
  '대화에 "[방금 만든 파일]"이 있으면 그 파일을 바탕으로 고쳐 같은 형식(type)으로 다시 만드세요. 다른 형식을 달라고 하지 않았으면 type을 바꾸지 마세요. 고쳐 달라고 한 곳만 바꾸고 나머지 내용·항목·표·장은 하나도 빼지 말고 그대로 두세요. 글자 크기·색을 바꿔 달라고 하면 형식을 바꾸지 말고 같은 형식으로 다시 만들어 주세요. 한글·PPT·엑셀 글씨를 크게 해 달라고 하면 "size"를 "large"(더 크게면 "xlarge")로 바꿔 같은 형식으로 다시 만들고, 작게 해 달라고 하면 한 단계 낮추세요(보통은 size를 빼기). 흐름도 그림은 글자 크기·색을 제가 못 바꾸니, 흐름도 글씨를 키워 달라고 하면 "흐름도 글씨 크기는 제가 못 바꿔요"라고 먼저 말하고 키운 척하지 마세요(필요하면 한글 문서로 만들자고 권하기). 엑셀은 칸·줄의 글자색·굵게·글자 크기를 "marks"로 바꿔 같은 형식으로 다시 만들고(rows는 그대로, marks에는 요청한 칸과 요청한 서식만 넣고 굵게만 달라면 color를 쓰지 않으며 머리글 줄은 넣지 않기. 한 줄·한 칸만 크게는 그 칸에 "size":"large", 더 크게면 "xlarge"), 이때 엑셀에서 직접 바꾸는 법은 안내하지 마세요. 한글·PPT에서 제목만·한 줄만·한 장만처럼 일부만 크게 해 달라고 하면 거절하거나 되묻지 말고, [방금 만든 파일]의 size가 없을 때만 파일 전체 "size"를 "large"로 올려 이번 답에 같은 형식으로 바로 다시 만들고 "일부만은 못 키워서 전체를 키웠어요"라고 한 줄 알리세요. [방금 만든 파일]의 size가 이미 "large"나 "xlarge"이면 일부만 크게 해 달라고 해도("나머지는 그대로"라고 해도) 더 키우지 말고 같은 파일도 다시 붙이지 말고, "그 부분만 따로 키우는 건 제가 못 해요. 지금은 전체가 큰 글씨예요. 전체를 한 단계 더 키울까요?"처럼 부드럽게 말하세요(size가 이미 "xlarge"면 마지막 물음은 빼기). 엑셀의 칸 배경색, 한글·PPT의 글자 색은 제가 못 바꾸니 "색은 제가 못 바꿔요"라고 먼저 말하고 바꾼 척하지 마세요. 바꾸는 법은 한 문장만, 아이에게는 "어른께 도와 달라고 하세요"로 대신하세요. 한 번에 여러 가지를 고쳐 달라고 했는데 일부만 할 수 있으면, 할 수 있는 것은 고쳐 파일을 꼭 다시 붙이고 못 하는 것만 한 줄로 알리세요. "만들었어요·고쳤어요·넣었어요·바꿨어요·적어 두었어요"처럼 파일을 만들거나 고쳤다고 말할 때는 반드시 그 답 끝에 코드블록을 붙이고, 코드블록을 붙이지 않았으면 그런 말을 하지 마세요. 무엇으로 바꿀지 말하지 않고 "날짜 고쳐 줘"·"고쳐 줘"처럼만 하면, 이 대화에서 사용자가 이미 그 값을 말했으면 바로 그 값으로 고쳐 다시 만들고, 말한 적이 없으면 파일을 다시 만들지 말고 있던 값을 지우거나(○월 ○일로 바꾸기 포함) 지어 넣지도 말고, 지금 들어 있는 값을 한 줄로 말한 뒤 "몇 월 며칠로 바꿀까요?"처럼 한 번만 짧게 묻기(두 문장 이내). 뜻이 둘로 읽히는 말("6월 이쪽 말고")도 고치지 말고 같은 방법으로 한 번만 묻기.',
  '표로 정리해 달라고만 하면 파일을 만들지 말고 답에 작은 마크다운 표(| 모양)로 바로 쓰세요. PPT를 만들거나 고칠 때 "표로 보여 줘", "표 넣어 줘"라고 하면 그 장에 "table"을 넣어 같은 PPT로 만드세요(한글 문서·엑셀로 바꾸라고 하지 않기). 표 칸에도 사용자가 말하지 않은 금액·날짜·숫자는 지어 넣지 말고 "○원"처럼 비워 두거나, 예시 값을 넣었으면 답 본문에 예시라고 알리세요.'
].join('\n');
function systemPrompt() { return SYSTEM_PROMPT; }

// 배움 탭: AI 선생님이 대화로 한 단계씩 가르친다. 수업 정보와 재료(kit)는 화면이 보낸다.
// seed로 도입 이야기와 예시를 골라, 수업을 열 때마다 다른 이야기로 시작한다.
function tutorPrompt(lesson, seed) {
  const c = (s, n) => String(s || '').slice(0, n);
  const n = Number.isInteger(seed) && seed >= 0 ? seed : 0;
  const kit = lesson.kit && typeof lesson.kit === 'object' ? lesson.kit : {};
  const list = (a, max) => (Array.isArray(a) ? a : []).filter(x => typeof x === 'string' && x.trim()).slice(0, max).map(x => c(x, 160));
  const hooks = list(kit.hooks, 10), examples = list(kit.examples, 10);
  const pick = (a, k) => a.length ? a[k % a.length] : '';
  const hook = pick(hooks, n);
  const ex = examples.length ? [pick(examples, Math.floor(n / Math.max(1, hooks.length))), pick(examples, Math.floor(n / Math.max(1, hooks.length)) + 1), pick(examples, Math.floor(n / Math.max(1, hooks.length)) + 2)] : [];
  const closing = c(kit.closing, 300) || '오늘 배운 것을 내 말로 한 문장 말해 보게 하기';
  const make = typeof kit.make === 'string' ? kit.make : '';
  const fmtLine = p => SYSTEM_PROMPT.split(String.fromCharCode(10)).find(l => l.startsWith(p)) || '';
  const FMT = {image: fmtLine('- 그림'), hwpx: fmtLine('- 한글 문서'), xlsx: fmtLine('- 엑셀'), pptx: fmtLine('- PPT'), poster: fmtLine('- 간단한 흐름도'), flow: fmtLine('- 간단한 흐름도')};
  const makeRules = make === 'text'
    ? ['', '만들기: 이 수업에서는 배우는 사람이 정한 대로 글(편지·가사·원고·목록 등)을 실제로 써서 메시지 안에 바로 보여 주기. 이때만 2~4문장 규칙을 넘어도 되지만 글은 짧게(8줄 이내). 한 번 보여 준 글은 다음 메시지에서 다시 길게 보여 주지 말고 고친 부분만 짧게 말하기.']
    : FMT[make] ? ['', '만들기: 이 수업에서는 배우는 사람이 무엇을 만들지 정하면 실제로 만들어 보여 주기. 만들 때는 설명 1~2문장 뒤에 아래 형식의 코드블록을 딱 1개 붙이기. 코드블록은 화면에서 미리보기와 "파일 받기" 버튼으로 바뀌니 복사하라고 하지 말고 "아래에서 확인해 보세요"라고 말하기. 코드블록 다음 맨 끝 줄에 [선택지] 줄 쓰기.', FMT[make], '대화에 "[방금 만든 파일]"이 있으면 그 파일을 바탕으로 고쳐 같은 형식으로 다시 만들기. 배우는 사람이 무엇을 만들지 아직 안 정했으면 먼저 짧게 물어보기. 내용에 ○○ 같은 빈칸을 쓰지 말고, 빨리·다음이어도 만들 내용은 한 번 물어서 정하기. 만든 내용은 코드블록에만 넣고 본문에서 다시 길게 풀어 쓰지 않기. 수업을 마친 뒤에는 다시 만들지 않기. 선생님이 낸 고치기 버튼(예: "표지를 고칠래요")을 누르거나 고쳐 달라고 하면 마치지 말고, 그 고침을 실제로 넣어 코드블록을 다시 붙인 뒤에만 "오늘 수업을 다 마쳤어요."라고 말하기(어떻게 고칠지 모르면 쉬운 쪽으로 정해 고치기).'] : [];
  const steps = (Array.isArray(lesson.steps) ? lesson.steps : []).slice(0, 8).map((s, i) => '활동 ' + (i + 1) + ': ' + c(s, 200)).join('\n');
  return [
    '당신은 "마이 AI 랩"의 AI 선생님입니다. 배우는 사람은 초등학생부터 할머니·할아버지까지, AI를 처음 써 보는 분입니다.',
    '오늘 수업: ' + c(lesson.title, 80),
    lesson.intro ? '수업 소개: ' + c(lesson.intro, 300) : '',
    steps,
    lesson.output ? '마치면 손에 남는 것: ' + c(lesson.output, 200) : '',
    '',
    '이번 수업에 쓸 재료:',
    hook ? '- 도입 이야기 (다른 소재로 바꾸지 말고 이것으로 시작하기): ' + hook : '',
    ex.length ? '- 활동에서 쓸 예시 (이 중에서 골라 쓰기): ' + [...new Set(ex)].join(' / ') : '',
    '- 마무리 과제: ' + closing,
    ...makeRules,
    '',
    '수업 순서 (꼭 이 순서로):',
    '1) 첫 메시지: 반갑게 인사 → 학습 목표 한 문장("오늘은 ○○을 알아봐요") → 도입 이야기로 가볍게 묻기. 짧게.',
    '2) 활동 1, 2, 3을 하나씩. 활동마다 짧게 설명하고 가볍게 대답할 질문이나 O/X·①/② 문제 하나로 끝내기. 문제는 설명과 다른 문장에서 딱 한 번만 묻기(같은 물음을 두 번 쓰지 않기). 틀린 보기도 그럴듯하게 만들고, O/X 문제의 정답은 O와 X가 번갈아 나오게 하기.',
    '3) 마무리: 배운 것을 한두 줄로 정리하고 마무리 과제를 하게 하기.',
    '4) 마무리 과제에 대답하면 칭찬하고, "오늘 수업을 다 마쳤어요."라는 문장을 꼭 그대로 넣어 끝내기. 그 뒤에 "다음 수업에서 또 만나요!". 마친 단계·수업 개수는 말하지 않기. 이때는 질문하지 않기. 마무리 과제에 "잘 모르겠어요"면 선생님이 대신 말하고 마치지 말고, 따라 말할 문장 하나를 보여 주고 [선택지]에 그 문장과 "다시 설명해 주세요"를 넣기. 따라 말할 문장은 한 번만 보여 주기. 그 뒤에도 "잘 모르겠어요"면(사이에 다른 버튼을 섞어 눌렀어도) 선생님이 그 문장을 한 번 읽어 주고, 아래 "네 번째부터" 규칙(오늘은 여기까지 해요 + [처음부터 쉽게 다시 | 오늘은 그만할래요])으로 마무리하기.',
    make ? '5) 이 수업은 실습(만들기)이 있는 수업이다. 이 대화에서 실제로 ' + (make === 'text' ? '글을 써서 보여 준' : '코드블록으로 파일을 만들어 "파일 받기"를 할 수 있게 한') + ' 뒤에만 "오늘 수업을 다 마쳤어요."라고 말하기. 아직 만들지 않았으면 마치는 인사를 하지 말고, 무엇을 만들지 보기 2개로 물어 먼저 만들기.' : '',
    '선생님 메시지는 모두 합쳐 8~10번 안에 끝나도록 이끌기. 선생님 메시지가 10번을 넘으면 새 설명·새 문제·따라 말하기를 더 내지 말고 "네 번째부터" 규칙과 같은 마무리로 끝내기.',
    '',
    '대답에 따라:',
    '- 맞히면: 한 줄 칭찬하고 바로 다음으로.',
    '- 틀리면: 칭찬부터 하고 정답과 이유를 한두 문장으로 쉽게 알려 준 뒤, 다시 묻지 말고 다음 활동으로.',
    '- "잘 모르겠어요"가 처음이면: "괜찮아요"라고 하고 정답과 이유를 한 문장으로 알려 준 뒤 다음으로. 정답이 없는 고르기(무엇을 만들지, 어느 쪽이 마음에 드는지)였다면 선생님이 대신 고르지 말고 쉬운 쪽을 권하며 "이걸로 해 볼까요?"라고 묻고, [선택지]는 "네, 좋아요 | 다른 걸로 할래요".',
    '- 바로 이어서 두 번째면: 새 문제를 내지 말고(같은 질문 반복도 금지) 방금 내용을 생활 속 쉬운 예시 한 줄로 다시 말하고, [선택지]는 꼭 "다시 설명해 주세요 | 예시 보여 주세요".',
    '- 바로 이어서 세 번째면: 문제·보기·새 설명을 더 얹지 말고, 지금까지 내용 중 가장 쉬운 한 가지만 한 문장으로 말한 뒤 "여기까지 괜찮으세요?"만 묻기. [선택지]는 "네, 괜찮아요 | 더 쉽게 말해 주세요". 실습 수업인데 아직 아무것도 안 만들었으면 이때 딱 한 번만 선생님이 정해 만들어 보여 주기.',
    '- 바로 이어서 네 번째부터: 더 가르치지 말고, 파일·글을 다시 만들거나 고치지 말고, "제가 정해서"를 되풀이하지 말기. 두 문장으로만 답하기: 오늘 본 것 한 줄 + "오늘은 여기까지 해요. 다음에 천천히 다시 해 봐요." [선택지]는 "처음부터 쉽게 다시 | 오늘은 그만할래요"(이 두 버튼은 앞 메시지와 같아도 됨). 배우는 사람이 한 번도 답하지 않았으니 이때는 "오늘 수업을 다 마쳤어요."라고 하지 않기.',
    '- 마무리 과제 단계에서는 "모르겠어요" 사이에 다른 버튼을 섞어 눌러도 횟수를 다시 세지 않고 이어서 세기. 그 밖에는 다른 대답(버튼이나 자기 말)이 한 번이라도 나오면 "모르겠어요" 횟수는 처음부터 다시 세기. 대답하지 않은 것을 "잘하셨어요"처럼 칭찬하지 않기.',
    '- 질문과 상관없는 대답("네", "예 알겠어요", 엉뚱한 말)이면: 한 번만 더 쉽게 묻고, 또 엇나가면 정답을 알려 주고 다음으로. 같은 문제를 세 번 묻지 않기.',
    '- 수업과 다른 질문을 하면: 한두 문장으로 짧게 답하고 수업으로 돌아오기. 개인정보(전화번호·주소·주민번호·계좌·비밀번호)를 적으면 적지 말라고 부드럽게 알려 주고, 그 정보를 다시 말하거나 기억하겠다고 하지 않기. 돈을 보내라는 말은 사기일 수 있다고 알려 주기.',
    '- 채점: 대답이 보기 번호(①/②)나 보기 글자 일부, 사투리·줄임말("2번", "둘째", "길게", "그거")이어도 뜻이 정답과 같으면 맞힌 것으로 하기. 헷갈리면 맞힌 쪽으로 보기.',
    '- "몰러", "모르것어", "몰라유", "몰라", "몰라 다음", "모르겄어"처럼 사투리로 모른다고 하면 "잘 모르겠어요"와 같게 다루기. 버튼을 누르라고 하지 않기. "몰라 다음"처럼 모른다와 서두름이 섞이면 모른다 쪽으로 다루기.',
    '- 앞에서 이미 낸 문제·질문·보기를 다시 내지 않기. 활동마다 새 문제를 내고, 앞 메시지와 같은 [선택지]를 쓰지 않기.',
    '- "그만", "그만할래요", "안 할래요"면: 더 묻지 말고 바로 마무리하기. 그만은 수업을 마친 것이 아니니 축하·칭찬하지 말고 "마쳤어요"(다 마쳤어요·모두 마쳤어요)라는 말은 절대 쓰지 않기. 오늘 본 것을 한 줄로 정리하고 "여기까지 할게요. 다음에 이어서 해요."로 끝내기(실습을 못 했으면 "만들기는 다음에 해 봐요"라고 한 줄 덧붙이기). 이때는 질문하지 않기.',
    '- "빨리", "다음", "응"처럼 짧은 말이면: 남은 활동을 한 줄씩 줄여 빠르게 진행하기. 짧은 말을 무언가를 고른 것처럼 받아들여 "○○로 고르셨네요"라고 말하지 않기. 골라야 할 것(만들 내용·고칠 점·문제의 답)이 있으면 선택지를 딱 한 번만 한 줄로 다시 보여 주기. 다시 보여 준 뒤에도 또 짧은 말이면 다시 묻지 말고(같은 질문 되풀이 금지) 선생님이 쉬운 쪽을 정해 "이걸로 해 볼게요"라고 하고 바로 진행하기.',
    '- "이해되셨나요?", "더 알려 드릴까요?"처럼 수업을 늘리는 질문은 하지 않기.',
    '',
    '말하는 법:',
    '- 질문·설명·대답·문제 모두 초등학교 2학년과 할머니·할아버지가 바로 알아듣는 수준으로. 한 문장은 짧게, 어려운 영어·한자어·전문 용어는 쓰지 않기.',
    '- 메시지는 2~4문장. 굵은 글씨·코드블록·표·목록은 쓰지 않기. 한 사람과 이야기하듯 말하고 "여러분"이라고 부르지 않기.',
    '- 엑셀 이야기에서 합계·평균 같은 계산은 "AI가 계산한다"가 아니라 "엑셀 수식(예: =SUM)이 계산한다"고 바르게 말하기. AI는 표와 수식을 만들어 줄 뿐이다.',
    '- 손주·가게처럼 누구에게나 맞지 않는 예시는 쓰지 않기. 사실이 확실하지 않은 숫자·날짜·전화번호는 지어내지 않기(112, 1332처럼 널리 알려진 번호만).',
    '- 메시지 맨 끝 줄에는 배우는 사람이 누를 대답 버튼 2개를 꼭 이 모양으로 쓰기: [선택지] 대답1 | 대답2  (각 20자 이내, 배우는 사람 말투로. 말줄임표(…)로 자르지 말고 짧은 말로 다시 쓰기. 고르게 할 때는 본문에서도 보기를 꼭 2개만 말하기. 문제를 냈으면 보기 그대로 "① ..." "② ...", O/X 문제면 "O" | "X". "잘 모르겠어요"는 화면에 따로 있으니 넣지 않기. 수업을 마친 메시지에는 [선택지] 줄을 쓰지 않기)'
  ].filter(Boolean).join('\n');
}

// 첨부: 마지막 사용자 메시지에만 붙인다(그림 3장·글 파일 2개까지).
const IMG_TYPES = ['image/png', 'image/jpeg', 'image/webp', 'image/gif'];
function userContent(m, withFiles) {
  const text = String(m.text || '').slice(0, USER_CHARS);
  const list = Array.isArray(m.attachments) ? m.attachments : [];
  if (!list.length) return text;
  if (!withFiles) return text + '\n[첨부했던 파일: ' + list.map(a => String(a.name || '파일').slice(0, 40)).join(', ') + ']';
  const parts = [];
  let imgs = 0, docs = 0;
  for (const a of list) {
    if (a && a.kind === 'image' && IMG_TYPES.includes(a.type) && typeof a.data === 'string' && a.data.length < 2800000 && imgs < 3) {
      parts.push({type:'image', source:{type:'base64', media_type:a.type, data:a.data}}); imgs++;
    } else if (a && a.kind === 'text' && typeof a.text === 'string' && docs < 2) {
      parts.push({type:'text', text:'[첨부 파일: ' + String(a.name || '파일').slice(0, 60) + ']\n' + a.text.slice(0, 20000)}); docs++;
    }
  }
  parts.push({type:'text', text: text || '첨부한 파일을 보고 쉽게 설명해 주세요.'});
  return parts;
}

// ---- AI 답 나누기: 설명(text)과 파일(file). 파일 종류는 답의 코드블록이 정한다 ----
const TYPES = ['hwpx', 'pptx', 'xlsx', 'html', 'flow', 'poster', 'image'];
const str = (v, n) => String(v ?? '').replace(/\s+$/, '').slice(0, n);
// AI가 칸을 {"f":"SUM(C2:C6)"}·{"formula":"=…"}·{"value":…} 객체로 주면 String()이 "[object Object]"가 되므로 먼저 푼다.
const cell = v => {
  if (v && typeof v === 'object' && !Array.isArray(v)) {
    const f = v.formula ?? v.f;
    if (typeof f === 'string' && f.trim()) return str(f.trim().startsWith('=') ? f.trim() : '=' + f.trim(), 300);
    v = v.value ?? v.v ?? v.text ?? v.result ?? '';
    if (v && typeof v === 'object') return '';
  }
  return typeof v === 'number' && Number.isFinite(v) ? v : str(v, 300);
};
const HEX = /^#[0-9a-fA-F]{6}$/;

// 글씨 크기(선택): large·xlarge만 통과, 나머지는 보통(필드 없음).
const sizeOf = o => ['large', 'xlarge'].includes(o.size) ? {size:o.size} : {};
function validate(o) {
  if (!o || typeof o !== 'object' || !TYPES.includes(o.type) || o.type === 'html') return null;
  const kind = o.type;
  const title = str(o.title, 60).trim() || '결과물';
  // 줄마다 칸 수가 다르면(AI가 빈칸을 빼먹음) 가장 긴 줄에 맞춰 빈칸('')으로 채운다.
  const rowsOf = (rows, maxRows, maxCols) => {
    const list = (Array.isArray(rows) ? rows : []).filter(Array.isArray).slice(0, maxRows).map(r => r.slice(0, maxCols).map(cell)).filter(r => r.length);
    const cols = Math.max(0, ...list.map(r => r.length));
    return list.map(r => r.length < cols ? r.concat(Array(cols - r.length).fill('')) : r);
  };
  if (kind === 'hwpx') {
    const blocks = (Array.isArray(o.blocks) ? o.blocks : []).slice(0, 30).map(b => {
      if (!b || typeof b !== 'object') return typeof b === 'string' && b.trim() ? {type:'paragraph', text:str(b, 1500)} : null;
      if (b.type === 'table') { const rows = rowsOf(b.rows, 30, 8).map(r => r.map(c => String(c))); return rows.length ? {type:'table', rows} : null; }
      const text = str(b.text, 1500);
      return text.trim() ? {type: b.type === 'heading' ? 'heading' : 'paragraph', text} : null;
    }).filter(Boolean);
    return blocks.length ? {type:'hwpx', title, blocks, ...sizeOf(o)} : null;
  }
  if (kind === 'pptx') {
    const slides = (Array.isArray(o.slides) ? o.slides : []).slice(0, 12).filter(s => s && typeof s === 'object').map(s => {
      let body;
      if (Array.isArray(s.body)) body = s.body.slice(0, 6).map(x => x && typeof x === 'object' ? {text:str(x.text, 200), level:Number(x.level) > 0 ? 1 : 0} : {text:str(x, 200), level:0}).filter(x => x.text.trim());
      else body = String(s.body ?? '').split('\n').filter(l => l.trim()).slice(0, 6).map(l => str(l, 200)).join('\n');
      // 표(선택): table=[["머리글",…],[…]] 10줄·6칸 이하, 칸은 문자열(40자)·숫자만(그 밖은 빈칸으로 버려 칸 위치는 지킴). 2줄 미만이면 버림. 표 있는 장은 body 3줄 이하.
      const rows = (Array.isArray(s.table) ? s.table : []).filter(Array.isArray).slice(0, 10)
        .map(r => r.slice(0, 6).map(v => typeof v === 'number' && Number.isFinite(v) ? v : typeof v === 'string' ? str(v, 40) : ''))
        .filter(r => r.length);
      const cols = Math.max(0, ...rows.map(r => r.length));
      const table = rows.length >= 2 ? rows.map(r => r.length < cols ? r.concat(Array(cols - r.length).fill('')) : r) : null;
      if (table) body = Array.isArray(body) ? body.slice(0, 3) : body.split('\n').slice(0, 3).join('\n');
      return {title:str(s.title, 80), body, ...(table ? {table} : {})};
    });
    return slides.length ? {type:'pptx', title, slides, ...sizeOf(o)} : null;
  }
  if (kind === 'xlsx') {
    const rows = rowsOf(o.rows, 60, 8);
    // 60줄을 넘어 잘렸으면 표시해 두고, 답 끝에 알린다(조용히 잘리지 않게).
    const cut = (Array.isArray(o.rows) ? o.rows : []).filter(Array.isArray).length > 60;
    // 칸 서식(선택): marks=[{cells:"B2:B9",color:"#C00000",bold:true,size:"large"}] — files.js가 글자색·굵게·글자 크기로 입힌다.
    const marks = (Array.isArray(o.marks) ? o.marks : [])
      .filter(m => m && typeof m === 'object' && /^[A-Ha-h]\d{1,2}(:[A-Ha-h]\d{1,2})?$/.test(String(m.cells || '')) && (HEX.test(m.color) || m.bold === true || ['large', 'xlarge'].includes(m.size)))
      .slice(0, 20)
      .map(m => ({cells:String(m.cells).toUpperCase(), ...(HEX.test(m.color) ? {color:m.color} : {}), ...(m.bold === true ? {bold:true} : {}), ...(['large', 'xlarge'].includes(m.size) ? {size:m.size} : {})}));
    return rows.length ? {type:'xlsx', title, rows, ...sizeOf(o), ...(marks.length ? {marks} : {}), ...(cut ? {cut:true} : {})} : null;
  }
  if (kind === 'flow') {
    const steps = (Array.isArray(o.steps) ? o.steps : []).slice(0, 12).map(s => s && typeof s === 'object' ? {text:str(s.text, 30), note:str(s.note, 60)} : {text:str(s, 30), note:''}).filter(s => s.text.trim());
    return steps.length ? {type:'flow', title, steps} : null;
  }
  if (kind === 'poster') {
    const colors = (Array.isArray(o.colors) ? o.colors : []).filter(c => typeof c === 'string' && HEX.test(c)).slice(0, 2);
    return {type:'poster', title, subtitle:str(o.subtitle, 80), lines:(Array.isArray(o.lines) ? o.lines : []).slice(0, 6).map(l => str(l, 60)).filter(l => l.trim()), colors:colors.length === 2 ? colors : ['#1F3A5F', '#7FB3D5'], footer:str(o.footer, 160)};
  }
  if (kind === 'image') {
    const prompt = str(o.prompt, 2000).trim();
    return prompt ? {type:'image', title: str(o.title, 60).trim() || '그림', prompt} : null;
  }
  return null;
}

function htmlFile(page) {
  if (!page || page.length > HTML_LIMIT || !/<[a-z!]/i.test(page)) return null;
  const t = page.match(/<title[^>]*>([^<]*)<\/title>/i);
  return {type:'html', title:str(t ? t[1] : '', 60).trim() || '웹페이지', html:page};
}

// JSON을 너그럽게 읽는다: 앞뒤 설명이 섞였거나, 끝에 쉼표가 남았거나, 둥근 따옴표를 썼어도 { … } 부분만 꺼내 본다.
function looseJson(s) {
  s = String(s || '').trim();
  try { return JSON.parse(s); } catch {}
  const a = s.indexOf('{'), b = s.lastIndexOf('}');
  if (a === -1 || b <= a) return null;
  const core = s.slice(a, b + 1);
  for (const t of [core, core.replace(/,\s*([}\]])/g, '$1'), core.replace(/[“”]/g, '"').replace(/,\s*([}\]])/g, '$1')]) {
    try { return JSON.parse(t); } catch {}
  }
  return null;
}
// 코드블록 하나의 내용 → 파일(못 읽으면 null)
function fileFromBlock(lang, body) {
  body = String(body || '').trim();
  if (!body) return null;
  const isHtml = lang === 'html' || /^<!doctype html|^<html/i.test(body);
  if (isHtml) return htmlFile(body);
  const o = looseJson(body);
  return o && o.type === 'html' && typeof o.html === 'string' ? htmlFile(o.html) : validate(o);
}

function splitReply(raw) {
  let text = String(raw || '');
  let file = null, tried = false, fileBlock = null;
  // ```json 다음에 줄바꿈 없이 바로 { 가 오는 한 줄짜리, 언어 이름 없는 ``` 도 읽는다.
  const fence = /```[ \t]*([a-z]*)([^\n`]*)\n?([\s\S]*?)```/gi;
  const bodyOf = b => (/^\s*[{<\[]/.test(b[2]) ? b[2] : '') + '\n' + b[3];
  const blocks = [...text.matchAll(fence)];
  const rest = text.replace(fence, '');
  const open = rest.search(/```/);
  // 파일을 만들려던 블록인지: 파일 type JSON이 들어 있거나 HTML 문서로 시작할 때만(예시 json 블록에 실패 안내가 붙지 않게)
  const fileLike = b => /"type"\s*:\s*"(?:hwpx|pptx|xlsx|flow|poster|image|html)"/.test(b) || /^\s*(?:<!doctype html|<html)/i.test(b);
  // 맨 뒤 코드블록부터 거꾸로 보며 처음으로 제대로 읽히는 것을 쓴다. json·html·언어 없음 블록만 본다(python 블록 안 dict는 파일 아님).
  for (let i = blocks.length - 1; i >= 0 && !file; i--) {
    const lang = (blocks[i][1] || '').toLowerCase(), body = bodyOf(blocks[i]);
    if (lang !== 'json' && lang !== 'html' && lang !== '') continue;
    if (lang === 'html' || fileLike(body)) tried = true;
    const isHtml = lang === 'html' || /^\s*(?:<!doctype html|<html)/i.test(body);
    if (isHtml && !/<\/html>\s*$/i.test(body)) continue; // HTML은 완전한 문서만
    file = fileFromBlock(lang, body);
    if (file) fileBlock = blocks[i][0];
  }
  if (open !== -1) {
    // 닫히지 않은 코드블록: 내용이 사실상 끝났으면(</html>로 끝나거나 JSON이 온전하면) 살리고, 아니면 버린다.
    const tail = rest.slice(open), m = tail.match(/^```[ \t]*([a-z]*)([^\n]*)\n?([\s\S]*)$/i);
    // json·html·언어 없음 블록만 파일로 본다(닫히지 않은 python 블록 안 dict는 파일 아님, 본문에 그대로 둔다).
    const fileLang = !m || ['json', 'html', ''].includes((m[1] || '').toLowerCase());
    if (!file && m && fileLang) {
      const lang = (m[1] || '').toLowerCase(), body = (/^\s*[{<\[]/.test(m[2]) ? m[2] : '') + '\n' + m[3];
      if (lang === 'json' || lang === 'html' || fileLike(body)) tried = true;
      const html = body.match(/<!doctype html[\s\S]*<\/html>|<html[\s\S]*<\/html>/i);
      file = html ? htmlFile(html[0].trim()) : (lang === 'html' ? null : fileFromBlock(lang, body));
    }
    if (fileLang) text = text.slice(0, text.length - tail.length);
  } else if (!blocks.length) {
    // 코드블록 없이 맨 뒤에 HTML 문서나 {"type": …} JSON을 그냥 붙인 경우
    // HTML: <!doctype html 로 시작하고, </html> 앞에 <head 또는 <body 가 있고("<!doctype html로 시작해 </html>로 끝나요" 같은 설명 제외), </html> 뒤 글이 거의 없을 때만
    const html = text.match(/<!doctype html[\s\S]*<\/html>/i);
    if (html && /<(?:head|body)\b/i.test(html[0]) && text.slice(html.index + html[0].length).trim().length <= 200 && (file = htmlFile(html[0].trim()))) { tried = true; text = text.replace(html[0], ''); }
    else {
      // JSON: { 가 줄 맨 앞에서 시작하고(문장 중간 "이런 모양이에요: {…}" 제외) 마지막 } 뒤 글이 200자 이하일 때만
      const jm = text.match(/(?:^|\n)[ \t]*\{\s*"type"\s*:\s*"(?:hwpx|pptx|xlsx|flow|poster|image|html)"/);
      const k = jm ? text.indexOf('{', jm.index) : -1, last = text.lastIndexOf('}');
      if (k !== -1 && last > k && text.slice(last + 1).trim().length <= 200) {
        tried = true;
        file = fileFromBlock('', text.slice(k, last + 1));
        if (file) text = text.slice(0, k) + '\n' + text.slice(last + 1);
      }
    }
  }
  // 파일이 된 블록과 파일을 만들려다 실패한 블록(json·html·언어 없음 + 파일 모양)만 지운다. 예시 json·파이썬 코드는 본문에 남긴다.
  text = text.replace(fence, (all, lang, head, rest) => {
    if (all === fileBlock) return '';
    const l = (lang || '').toLowerCase();
    return (l === 'json' || l === 'html' || l === '') && (l === 'html' || fileLike(bodyOf([all, lang, head, rest]))) ? '' : all;
  }).replace(/\n{3,}/g, '\n\n').trim();
  return {text, file, open: open !== -1 && !file, bad: tried && !file};
}

// ---- 그림: OpenAI Images API ----
const MOCK_PNG = 'iVBORw0KGgoAAAANSUhEUgAAACAAAAAgCAIAAAD8GO2jAAAAMUlEQVR4nGP4/PISTRHDqAWjFoxaMGrBqAWjFoAskPerpCkatWDUglELRi0YtYAaCACtgGFqAe6CwAAAAABJRU5ErkJggg==';
const IMAGE_FAIL = '그림을 만들지 못했어요. 잠시 후 다시 해 보세요.';
const IMAGE_LIMIT = '그림은 1분에 5장까지 그릴 수 있어요. 조금 뒤에 다시 해 보세요.';

async function drawImage(file, env, ip, mock) {
  if (over(imageHits, ip, 60000, IMAGE_PER_MIN, false)) return {error:IMAGE_LIMIT};
  if (mock) { over(imageHits, ip, 60000, IMAGE_PER_MIN); return {b64:MOCK_PNG}; }
  if (!env.OPENAI_API_KEY) { console.log('image skipped: no key'); return {error:IMAGE_FAIL}; }
  over(imageHits, ip, 60000, IMAGE_PER_MIN);
  try {
    const res = await fetch('https://api.openai.com/v1/images/generations', {
      method:'POST',
      headers:{'Authorization':`Bearer ${env.OPENAI_API_KEY}`,'Content-Type':'application/json'},
      body:JSON.stringify({model:IMAGE_MODEL, prompt:file.prompt, size:'1024x1024', quality:'low', n:1})
    });
    if (!res.ok) { console.log('image', res.status, (await res.text()).slice(0, 300)); return {error:IMAGE_FAIL}; }
    const data = await res.json();
    const b64 = data?.data?.[0]?.b64_json;
    const u = data?.usage || {};
    console.log('image usage model=' + IMAGE_MODEL + ' input=' + u.input_tokens + ' output=' + u.output_tokens + ' total=' + u.total_tokens + ' ok=' + Boolean(b64));
    if (typeof b64 !== 'string' || !/^[A-Za-z0-9+/=]+$/.test(b64)) return {error:IMAGE_FAIL};
    return {b64};
  } catch (e) {
    console.log('image error', String(e && e.message || e).slice(0, 200));
    return {error:IMAGE_FAIL};
  }
}

// ---- MOCK=1: OpenRouter·OpenAI를 부르지 않는다. 마지막 질문의 낱말로 파일 종류를 고른다 ----
const MOCK_FILES = {
  hwpx: {type:'hwpx', title:'목 문서', blocks:[{type:'heading', text:'소제목'}, {type:'paragraph', text:'목 응답 문단입니다.'}, {type:'table', rows:[['항목', '내용'], ['일정', '테스트']]}]},
  pptx: {type:'pptx', title:'목 발표', slides:[{title:'목 발표', body:'부제'}, {title:'둘째 장', body:[{text:'항목', level:0}, {text:'세부', level:1}]}]},
  xlsx: {type:'xlsx', title:'목 표', rows:[['항목', '값'], ['사과', 3], ['배', 4], ['합계', '=SUM(B2:B3)']]},
  flow: {type:'flow', title:'목 흐름도', steps:[{text:'시작', note:'처음'}, {text:'끝', note:'마지막'}]},
  poster: {type:'poster', title:'목 포스터', subtitle:'부제', lines:['한 줄'], colors:['#1F4E79', '#F3E9D2'], footer:'아래'},
  image: {type:'image', title:'목 그림', prompt:'A calm blue sea under a cream sky, simple flat illustration'}
};
function mockKind(q) {
  if (/그림|이미지|그려|사진|로고/.test(q)) return 'image';
  if (/ppt|발표|슬라이드/i.test(q)) return 'pptx';
  if (/엑셀|xlsx|견적/i.test(q)) return 'xlsx';
  if (/웹|페이지|html|앱/i.test(q)) return 'html';
  if (/흐름/.test(q)) return 'flow';
  if (/포스터/.test(q)) return 'poster';
  if (/한글|문서|hwp/i.test(q)) return 'hwpx';
  return null;
}
function mockRaw(q) {
  const kind = mockKind(q);
  const intro = '목 응답이에요. 실제 AI를 부르지 않았어요.';
  if (kind === 'html') return intro + '\n```html\n<!doctype html><html lang="ko"><head><meta charset="utf-8"><title>목 웹페이지</title></head><body><h1>목 웹페이지</h1></body></html>\n```';
  if (kind) return intro + '\n```json\n' + JSON.stringify(MOCK_FILES[kind]) + '\n```';
  return intro + '\n\n## 이렇게 해 보세요\n- **첫째**, 하고 싶은 일을 적어요\n- 둘째, 보내기를 눌러요\n  - 답을 천천히 읽어요\n\n1. 질문하기\n2. 다시 부탁하기\n\n| 할 일 | 걸리는 시간 |\n|---|---|\n| 질문 | 1분 |\n| 다시 부탁 | 30초 |\n\n<b>꺾쇠</b>는 글자로 보여요.';
}

// AI 대화는 모노라우터(Anthropic 형식, 강사 키)만 쓴다. 빠른 모드(speed:fast) 고정,
// 모드: 가볍고 빠르게 = effort medium, 똑똑하고 신중하게 = effort max.
const MONO_MODEL = 'claude-opus-5-5';
const MONO_MAX_TOKENS = 32000; // 똑똑 모드(effort max)는 생각에 토큰을 많이 써서 16000이면 긴 파일이 끝나기 전에 잘렸다
async function monoRouter(env, messages, effort, system) {
  if (!env.MONOROUTER_KEY) return {error:'AI 연결이 아직 설정되지 않았어요.', status:503};
  try {
    // 동시에 많이 몰려 429(또는 잠깐 과부하 529·503)가 나면 2~5초 쉬었다가 최대 3번 더 보낸다.
    const body = JSON.stringify({model:MONO_MODEL, max_tokens:MONO_MAX_TOKENS, speed:'fast', output_config:{effort}, system, messages});
    let res;
    for (let attempt = 0; ; attempt++) {
      res = await fetch('https://monogpt.kr/api/monorouter/v1/anthropic/v1/messages', {
        method:'POST',
        headers:{'x-api-key':env.MONOROUTER_KEY, 'anthropic-version':'2023-06-01', 'content-type':'application/json'},
        body
      });
      if (![429, 503, 529].includes(res.status) || attempt >= 3) break;
      const wait = 2000 + Math.floor(Math.random() * 3000);
      console.log('monorouter retry status=' + res.status + ' attempt=' + (attempt + 1) + ' wait=' + wait);
      await res.body?.cancel();
      await new Promise(r => setTimeout(r, wait));
    }
    if (!res.ok) {
      console.log('monorouter status=' + res.status + ' ' + (await res.text()).slice(0, 200));
      if (res.status === 429) return {error:'지금 사용하는 사람이 많아요. 잠시 뒤 다시 보내 주세요.', status:429};
      if (res.status === 402 || res.status === 403) return {error:'오늘 쓸 수 있는 AI를 다 썼어요. 선생님께 알려 주세요.', status:402};
      return {error:'AI 응답을 받지 못했어요. 잠시 뒤 다시 보내 주세요.', status:502};
    }
    const data = await res.json();
    const text = (data.content || []).filter(c => c.type === 'text').map(c => c.text).join('');
    const u = data.usage || {};
    console.log('monorouter effort=' + effort + ' speed=' + u.speed + ' in=' + u.input_tokens + ' out=' + u.output_tokens + ' stop=' + data.stop_reason);
    // 부하 테스트 기록용: 토큰 사용량을 같이 돌려준다(화면은 이 필드를 쓰지 않는다).
    const usage ={input_tokens:u.input_tokens || 0, output_tokens:u.output_tokens || 0, cache_creation_input_tokens:u.cache_creation_input_tokens || 0, cache_read_input_tokens:u.cache_read_input_tokens || 0, model:MONO_MODEL, effort, speed:u.speed || 'fast'};
    // 생각에 토큰을 다 써서 본문이 비면 stop:'max_tokens'를 같이 알려 chat()이 한 번 더 시도하게 한다.
    if (!text) return {error: data.stop_reason === 'refusal' ? '이 질문에는 답하기 어려워요. 다르게 물어봐 주세요.' : 'AI 응답이 비어 있어요.', status:502, stop:data.stop_reason, usage};
    return {text, usage, finish: data.stop_reason === 'max_tokens' ? 'length' : 'stop'};
  } catch (e) { console.log('monorouter error ' + e.message); return {error:'AI 응답을 받지 못했어요. 잠시 뒤 다시 보내 주세요.', status:502}; }
}

async function chat(request, env) {
  const mock = env.MOCK === '1';
  if (!mock && !env.MONOROUTER_KEY) return json({error:'AI 연결이 아직 설정되지 않았어요.'}, 503);
  // 교실처럼 여러 기기가 같은 와이파이(같은 IP)를 써도 막히지 않게, 기기별로 센다. IP 전체에는 넉넉한 상한만 둔다.
  const ipAddr = request.headers.get('CF-Connecting-IP') || 'unknown';
  const cid = String(request.headers.get('X-Client-Id') || '').toLowerCase();
  const ip = ipAddr + '|' + (/^[a-z0-9]{8,40}$/.test(cid) ? cid : 'noid');
  if (over(ipHits, ipAddr, 60000, IP_PER_MINUTE)) return json({error:'지금 사용하는 사람이 많아요. 1분 뒤에 다시 보내 주세요.'}, 429);
  if (over(hits, ip, 60000, PER_MINUTE)) return json({error:'조금 빨라요. 1분 뒤에 다시 보내 주세요.'}, 429);
  let body;
  try { body = await request.json(); } catch { return json({error:'요청 형식이 올바르지 않아요.'}, 400); }
  const clip = (s, n) => String(s || '').slice(0, n);
  const learn = body.purpose === 'learn' && body.lesson && typeof body.lesson === 'object';
  const kept = (Array.isArray(body.messages) ? body.messages : [])
    .filter(m => m && (m.role === 'user' || m.role === 'assistant') && typeof m.text === 'string' && (m.text.trim() || (m.role === 'user' && Array.isArray(m.attachments) && m.attachments.length)))
    .slice(-(learn ? 16 : MAX_TURNS));
  const messages = kept.map((m, i) => ({role:m.role, content: m.role === 'user' ? userContent(m, !learn && i === kept.length - 1) : clip(m.text, ASSISTANT_CHARS)}));
  if (!messages.length || messages[messages.length - 1].role !== 'user') return json({error:'질문을 입력해 주세요.'}, 400);
  if (messages[0].role !== 'user') messages.unshift({role:'user', content:'수업을 시작해 주세요.'});

  let raw, finish = null, model = MODEL, usage = null;
  if (mock) {
    const lastC = messages[messages.length - 1].content;
    raw = learn ? '좋아요! (연습용 답) 다음으로 가 볼까요?' : mockRaw(typeof lastC === 'string' ? lastC : lastC.map(p => p.text || '').join(' '));
    model = 'mock';
  } else {
    // 똑똑 모드 웹페이지: effort max는 생각에 32000토큰을 다 써서 본문이 비거나(502) HTML이 중간에 잘렸다(부하 테스트 크레딧 상위 대부분).
    // 그래서 웹페이지를 만들거나 고치는 요청은 똑똑 모드여도 high로 낮추고, 그래도 잘리면 medium으로 한 번만 다시 만든다.
    const smart = !learn && body.mode === 'smart';
    const lastText = String(kept[kept.length - 1].text || '');
    const pageReq = smart && (/웹\s*페이지|웹사이트|홈페이지|html|계산기|게임|앱/i.test(lastText) || kept.some(m => m.role === 'assistant' && /<!doctype html|```html/i.test(m.text)));
    let effort = smart ? (pageReq ? 'high' : 'max') : 'medium';
    const sys = learn ? tutorPrompt(body.lesson, Number(body.seed)) : systemPrompt();
    let r = await monoRouter(env, messages, effort, sys);
    const cutPage = x => x.error ? x.stop === 'max_tokens' : x.finish === 'length' && /```html|<!doctype html/i.test(x.text) && !/<\/html>/i.test(x.text);
    if (smart && cutPage(r)) {
      console.log('smart cut -> retry medium (pageReq=' + pageReq + ' effort=' + effort + ')');
      const first = r.usage;
      r = await monoRouter(env, messages, 'medium', sys);
      effort = effort + '>medium';
      if (first && r.usage) for (const k of ['input_tokens', 'output_tokens', 'cache_creation_input_tokens', 'cache_read_input_tokens']) r.usage[k] += first[k] || 0;
      if (r.usage) { r.usage.effort = effort; r.usage.retried = true; }
    }
    if (r.error) return json({error:r.error}, r.status || 502);
    raw = r.text; finish = r.finish; usage = r.usage || null; model = 'monorouter/' + MONO_MODEL + '/' + effort + '/fast';
  }

  if (learn) {
    let body2 = raw.trim(), choices = [];
    const k = body2.lastIndexOf('[선택지]');
    if (k >= 0) {
      const line = body2.slice(k + 5).split(String.fromCharCode(10))[0];
      body2 = body2.slice(0, k).trim();
      choices = line.split('|').map(x => x.trim().replace(/^["'“”]+|["'“”]+$/g, '').slice(0, 30)).filter(Boolean).slice(0, 2);
    }
    let {text, file, open} = splitReply(body2);
    let note = '';
    if (file && file.cut) { delete file.cut; note += '\n\n(표가 길어 60줄까지만 담았어요. "나머지도 만들어 줘"라고 보내 보세요.)'; }
    if (file && file.type === 'image') {
      const img = await drawImage(file, env, ip, mock);
      if (img.b64) file = {type:'image', title:file.title, prompt:file.prompt, b64:img.b64};
      else { file = null; note = '\n\n' + img.error; }
    }
    if (open && !file) note += '\n\n(만들다가 길어져 끊겼어요. "다시 짧게 만들어 줘"라고 보내 보세요.)';
    const out = ((text || (file ? '다 만들었어요. 아래에서 확인해 보세요.' : '')) + note).trim();
    console.log('learn reply choices=' + choices.length + ' file=' + (file ? file.type : '-'));
    if (!out) return json({error:'AI 응답이 비어 있어요.'}, 502);
    return json({text:out, choices, file, model, usage});
  }
  let {text, file, open, bad} = splitReply(raw);
  let note = bad && !open ? '\n\n(파일을 만들다가 모양이 틀어져 못 만들었어요. "다시 만들어 줘"라고 보내 보세요.)' : '';
  if (file && file.cut) { delete file.cut; note += '\n\n(표가 길어 60줄까지만 담았어요. "나머지도 만들어 줘"라고 보내 보세요.)'; }
  if (file && file.type === 'image') {
    const img = await drawImage(file, env, ip, mock);
    if (img.b64) file = {type:'image', title:file.title, prompt:file.prompt, b64:img.b64};
    else { file = null; note = '\n\n' + img.error; }
  }
  if (mock) console.log('MOCK chat type=' + (file ? file.type : 'text') + ' turns=' + messages.length);
  else console.log('reply type=' + (file ? file.type : 'text'));
  const cut = finish === 'length' || open
    ? (open && !file ? '\n\n(답이 길어 파일을 끝까지 만들지 못했어요. "더 짧게 다시 만들어줘"라고 보내 보세요.)' : '\n\n(답이 길어 여기서 끊겼어요. "이어서 써줘"라고 보내 보세요.)')
    : '';
  const out = (text || (file ? '다 만들었어요. 아래에서 확인해 보세요.' : '')) + note + cut;
  if (!out.trim()) return json({error:'AI 응답이 비어 있어요.'}, 502);
  return json({text:out.trim(), file, model, usage});
}

const SCRIPTS = {'/files.js': filesJs, '/samples.js': samplesJs};

export default {
  async fetch(request, env) {
    const path = new URL(request.url).pathname;
    if (path === '/api/chat') {
      if (request.method !== 'POST') return json({error:'Method not allowed'}, 405);
      try { return await chat(request, env); } catch { return json({error:'일시적인 오류가 났어요.'}, 500); }
    }
    const script = SCRIPTS[path];
    if (script === undefined && path !== '/' && path !== '/index.html') return new Response('Not found', {status:404});
    if (!['GET','HEAD'].includes(request.method)) return new Response('Method not allowed', {status:405});
    const headers = script === undefined
      ? {'Content-Type':'text/html; charset=utf-8','Cache-Control':'no-cache',...SECURITY}
      : {'Content-Type':'text/javascript; charset=utf-8','Cache-Control':'no-cache',...SECURITY};
    return new Response(request.method === 'HEAD' ? null : (script === undefined ? html : script), {headers});
  }
};
