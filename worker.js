import html from './index.html';
import filesJs from './public/files.js';
import samplesJs from './public/samples.js';

const MODEL = 'anthropic/claude-opus-5.5';
const IMAGE_MODEL = 'gpt-image-2.6-flare';
const MAX_TURNS = 10;           // 한 번에 보내는 대화 수
const USER_CHARS = 2000;        // 사용자 메시지 최대 글자 수
const ASSISTANT_CHARS = 14000;  // AI 메시지 최대 글자 수 (직전 파일 내용 포함, 웹페이지 12000자)
const MAX_TOKENS = 6000;
const PER_MINUTE = 8;           // 같은 접속자 1분당 요청 수 (인스턴스 단위 간이 제한)
const IMAGE_PER_10MIN = 3;      // 같은 접속자 10분당 그림 수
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
  '읽는 사람은 AI를 처음 쓰는 분입니다. 쉬운 우리말로 친절하게, 꼭 필요한 말만 짧게 답하세요. 더 자세히 원하면 그때 길게 답하세요.',
  '',
  '사용자가 파일·문서·PPT·엑셀·웹페이지·그림을 만들어 달라고 할 때만, 답 맨 끝에 코드블록을 딱 1개 붙이세요. 이 코드블록은 화면에서 미리보기와 "파일 받기" 버튼으로 바뀌니, 복사하거나 붙여 넣으라고 안내하지 마세요.',
  '- 한글 문서: ```json {"type":"hwpx","title":"제목","blocks":[{"type":"heading","text":"소제목"},{"type":"paragraph","text":"본문"},{"type":"table","rows":[["머리글1","머리글2"],["내용1","내용2"]]}]} (블록 30개 이하, 표는 table 블록으로)',
  '- PPT: ```json {"type":"pptx","title":"제목","slides":[{"title":"표지 제목","body":"부제"},{"title":"제목","body":[{"text":"항목","level":0},{"text":"세부","level":1}]}]} (첫 장은 표지, 12장 이하, 한 장 6줄 이하)',
  '- 엑셀: ```json {"type":"xlsx","title":"제목","rows":[["항목","금액"],["예시",100],["합계","=SUM(B2:B2)"]]} (숫자는 따옴표 없이, 합계는 =SUM 같은 수식, 30줄·8칸 이하)',
  '- 웹페이지: ```html 코드블록에 <!doctype html>부터 완전한 문서 하나 (CSS·JS는 안에, 외부 주소·이미지 파일·localStorage 없이, 휴대폰에 맞게 큰 글씨, 12000자 이하)',
  '- 그림(사진·일러스트·로고 등): ```json {"type":"image","prompt":"그림 AI에게 줄 자세한 설명(영어나 한국어)","title":"짧은 제목"}',
  '- 간단한 흐름도는 {"type":"flow","title":"제목","steps":[{"text":"단계","note":"짧은 설명"}]}, 글자 포스터는 {"type":"poster","title":"제목","subtitle":"부제","lines":["문구"],"colors":["#1F4E79","#F3E9D2"],"footer":"아랫줄"}도 됩니다.',
  '대화에 "[방금 만든 파일]"이 있으면 그 파일을 바탕으로 고쳐 같은 형식으로 다시 만드세요.'
].join('\n');
function systemPrompt() { return SYSTEM_PROMPT; }

// ---- AI 답 나누기: 설명(text)과 파일(file). 파일 종류는 답의 코드블록이 정한다 ----
const TYPES = ['hwpx', 'pptx', 'xlsx', 'html', 'flow', 'poster', 'image'];
const str = (v, n) => String(v ?? '').replace(/\s+$/, '').slice(0, n);
const cell = v => typeof v === 'number' && Number.isFinite(v) ? v : str(v, 300);
const HEX = /^#[0-9a-fA-F]{6}$/;

function validate(o) {
  if (!o || typeof o !== 'object' || !TYPES.includes(o.type) || o.type === 'html') return null;
  const kind = o.type;
  const title = str(o.title, 60).trim() || '결과물';
  const rowsOf = (rows, maxRows, maxCols) => (Array.isArray(rows) ? rows : [])
    .filter(Array.isArray).slice(0, maxRows).map(r => r.slice(0, maxCols).map(cell)).filter(r => r.length);
  if (kind === 'hwpx') {
    const blocks = (Array.isArray(o.blocks) ? o.blocks : []).slice(0, 30).map(b => {
      if (!b || typeof b !== 'object') return typeof b === 'string' && b.trim() ? {type:'paragraph', text:str(b, 1500)} : null;
      if (b.type === 'table') { const rows = rowsOf(b.rows, 30, 8).map(r => r.map(c => String(c))); return rows.length ? {type:'table', rows} : null; }
      const text = str(b.text, 1500);
      return text.trim() ? {type: b.type === 'heading' ? 'heading' : 'paragraph', text} : null;
    }).filter(Boolean);
    return blocks.length ? {type:'hwpx', title, blocks} : null;
  }
  if (kind === 'pptx') {
    const slides = (Array.isArray(o.slides) ? o.slides : []).slice(0, 12).filter(s => s && typeof s === 'object').map(s => {
      let body;
      if (Array.isArray(s.body)) body = s.body.slice(0, 6).map(x => x && typeof x === 'object' ? {text:str(x.text, 200), level:Number(x.level) > 0 ? 1 : 0} : {text:str(x, 200), level:0}).filter(x => x.text.trim());
      else body = String(s.body ?? '').split('\n').filter(l => l.trim()).slice(0, 6).map(l => str(l, 200)).join('\n');
      return {title:str(s.title, 80), body};
    });
    return slides.length ? {type:'pptx', title, slides} : null;
  }
  if (kind === 'xlsx') {
    const rows = rowsOf(o.rows, 30, 8);
    return rows.length ? {type:'xlsx', title, rows} : null;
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

function splitReply(raw) {
  let text = String(raw || '');
  let file = null;
  const fence = /```[ \t]*([a-z]*)[^\n]*\n([\s\S]*?)```/gi;
  const blocks = [...text.matchAll(fence)];
  // 닫히지 않은 코드블록(답이 잘린 경우)은 버린다
  const rest = text.replace(fence, '');
  const open = rest.search(/```/);
  if (open !== -1) text = text.slice(0, text.length - (rest.length - open));
  if (blocks.length && open === -1) {
    const b = blocks[blocks.length - 1], lang = (b[1] || '').toLowerCase(), body = b[2].trim();
    if (lang === 'html' || /^<!doctype html|^<html/i.test(body)) file = htmlFile(body);
    else {
      try {
        const o = JSON.parse(body);
        file = o && o.type === 'html' && typeof o.html === 'string' ? htmlFile(o.html) : validate(o);
      } catch { file = null; }
    }
  }
  text = text.replace(fence, '').replace(/\n{3,}/g, '\n\n').trim();
  return {text, file, open: open !== -1};
}

// ---- 그림: OpenAI Images API ----
const MOCK_PNG = 'iVBORw0KGgoAAAANSUhEUgAAACAAAAAgCAIAAAD8GO2jAAAAMUlEQVR4nGP4/PISTRHDqAWjFoxaMGrBqAWjFoAskPerpCkatWDUglELRi0YtYAaCACtgGFqAe6CwAAAAABJRU5ErkJggg==';
const IMAGE_FAIL = '그림을 만들지 못했어요. 잠시 후 다시 해 보세요.';
const IMAGE_LIMIT = '그림은 10분에 3장까지 그릴 수 있어요. 조금 쉬었다가 다시 해 보세요.';

async function drawImage(file, env, ip, mock) {
  if (over(imageHits, ip, 600000, IMAGE_PER_10MIN, false)) return {error:IMAGE_LIMIT};
  if (mock) { over(imageHits, ip, 600000, IMAGE_PER_10MIN); return {b64:MOCK_PNG}; }
  if (!env.OPENAI_API_KEY) { console.log('image skipped: no key'); return {error:IMAGE_FAIL}; }
  over(imageHits, ip, 600000, IMAGE_PER_10MIN);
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

// 1순위: 모노라우터(Anthropic 형식, 강사 키). 실패하면 null → OpenRouter로 넘어감.
const MONO_MODEL = 'claude-opus-5-5';
async function monoRouter(env, messages) {
  try {
    const res = await fetch('https://monogpt.kr/api/monorouter/v1/anthropic/v1/messages', {
      method:'POST',
      headers:{'x-api-key':env.MONOROUTER_KEY, 'anthropic-version':'2023-06-01', 'content-type':'application/json'},
      body:JSON.stringify({model:MONO_MODEL, max_tokens:MAX_TOKENS, system:systemPrompt(), messages})
    });
    if (!res.ok) { console.log('monorouter-fallback status=' + res.status + ' ' + (await res.text()).slice(0, 200)); return null; }
    const data = await res.json();
    const text = (data.content || []).filter(c => c.type === 'text').map(c => c.text).join('');
    const u = data.usage || {};
    console.log('monorouter usage in=' + u.input_tokens + ' out=' + u.output_tokens + ' stop=' + data.stop_reason);
    if (!text) { console.log('monorouter-fallback empty'); return null; }
    return {text, finish: data.stop_reason === 'max_tokens' ? 'length' : 'stop'};
  } catch (e) { console.log('monorouter-fallback error ' + e.message); return null; }
}

async function chat(request, env) {
  const mock = env.MOCK === '1';
  if (!mock && !env.MONOROUTER_KEY && !env.OPENROUTER_API_KEY) return json({error:'AI 연결이 아직 설정되지 않았어요.'}, 503);
  const ip = request.headers.get('CF-Connecting-IP') || 'unknown';
  if (over(hits, ip, 60000, PER_MINUTE)) return json({error:'조금 빨라요. 1분 뒤에 다시 보내 주세요.'}, 429);
  let body;
  try { body = await request.json(); } catch { return json({error:'요청 형식이 올바르지 않아요.'}, 400); }
  const clip = (s, n) => String(s || '').slice(0, n);
  const messages = (Array.isArray(body.messages) ? body.messages : [])
    .filter(m => m && (m.role === 'user' || m.role === 'assistant') && typeof m.text === 'string' && m.text.trim())
    .slice(-MAX_TURNS)
    .map(m => ({role:m.role, content:clip(m.text, m.role === 'user' ? USER_CHARS : ASSISTANT_CHARS)}));
  if (!messages.length || messages[messages.length - 1].role !== 'user') return json({error:'질문을 입력해 주세요.'}, 400);

  let raw, finish = null, model = MODEL;
  if (mock) {
    raw = mockRaw(messages[messages.length - 1].content);
    model = 'mock';
  } else if (env.MONOROUTER_KEY && (raw = await monoRouter(env, messages))?.text) {
    finish = raw.finish; model = 'monorouter/' + MONO_MODEL; raw = raw.text;
  } else {
    raw = null;
    if (!env.OPENROUTER_API_KEY) return json({error:'AI 응답을 받지 못했어요.'}, 502);
    const res = await fetch('https://openrouter.ai/api/v1/chat/completions', {
      method:'POST',
      headers:{'Authorization':`Bearer ${env.OPENROUTER_API_KEY}`,'Content-Type':'application/json','HTTP-Referer':new URL(request.url).origin,'X-Title':'My AI Lab Gangneung'},
      body:JSON.stringify({model:MODEL, max_tokens:MAX_TOKENS, reasoning:{effort:'medium', exclude:true}, usage:{include:true}, messages:[{role:'system', content:systemPrompt()}, ...messages]})
    });
    if (!res.ok) {
      console.log('openrouter', res.status, (await res.text()).slice(0, 300));
      const status = res.status === 402 ? 402 : 502;
      return json({error: status === 402 ? '오늘 쓸 수 있는 AI를 다 썼어요. 선생님께 알려 주세요.' : 'AI 응답을 받지 못했어요.'}, status);
    }
    const data = await res.json();
    raw = data?.choices?.[0]?.message?.content;
    finish = data?.choices?.[0]?.finish_reason;
    const u = data?.usage || {};
    console.log('usage cost=' + u.cost + ' prompt=' + u.prompt_tokens + ' completion=' + u.completion_tokens + ' finish=' + finish);
    if (!raw) return json({error:'AI 응답이 비어 있어요.'}, 502);
  }

  let {text, file, open} = splitReply(raw);
  let note = '';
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
  return json({text:out.trim(), file, model});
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
