import html from './index.html';
import filesJs from './public/files.js';
import samplesJs from './public/samples.js';

const MODEL = 'anthropic/claude-opus-5.5';
const MAX_TURNS = 6;           // 한 번에 보내는 대화 수
const USER_CHARS = 2000;       // 사용자 메시지 최대 글자 수
const ASSISTANT_CHARS = 6000;  // AI 메시지 최대 글자 수 (직전 파일 내용 포함)
const HINT_CHARS = 150;
const PER_MINUTE = 8;          // 같은 접속자 1분당 요청 수 (인스턴스 단위 간이 제한)
const hits = new Map();

const KINDS = ['hwpx', 'pptx', 'xlsx', 'html', 'flow', 'poster'];
const MAX_TOKENS = {html: 6000};   // 나머지는 5000
const HTML_LIMIT = 12000;          // 프롬프트는 5000자, 이보다 길면 파일로 쓰지 않는다

const SECURITY = {'X-Content-Type-Options':'nosniff','Referrer-Policy':'strict-origin-when-cross-origin'};
const json = (data, status = 200) => new Response(JSON.stringify(data), {status, headers:{'Content-Type':'application/json; charset=utf-8','Cache-Control':'no-store',...SECURITY}});

function limited(ip) {
  const now = Date.now();
  const list = (hits.get(ip) || []).filter(t => now - t < 60000);
  list.push(now);
  hits.set(ip, list);
  if (hits.size > 5000) hits.clear();
  return list.length > PER_MINUTE;
}

// hwpx/pptx/xlsx 형식은 79_AI체험관 src/worker.js prompts와 같다.
const FILE_PROMPTS = {
  hwpx: '파일은 한글 문서다. ```json 코드블록에 다음 형식으로 넣는다: {"type":"hwpx","title":"제목","blocks":[{"type":"paragraph","text":"본문"},{"type":"heading","text":"소제목"},{"type":"table","rows":[["머리글1","머리글2"],["내용1","내용2"]]}]}. 표로 나타낼 내용은 반드시 table 블록으로 쓴다. 블록은 14개 이하, 표 하나는 6줄 이하.',
  pptx: '파일은 발표자료다. ```json 코드블록에 다음 형식으로 넣는다: {"type":"pptx","title":"제목","slides":[{"title":"표지","body":"부제"},{"title":"사례","body":[{"text":"상황","level":0},{"text":"구체적인 상황","level":1}]}]}. 첫 슬라이드는 표지로 쓴다. 묶음 제목은 level 0, 그 아래 항목은 level 1. 6장 이하, 한 장에 4줄 이하.',
  xlsx: '파일은 엑셀 표다. ```json 코드블록에 다음 형식으로 넣는다: {"type":"xlsx","title":"제목","rows":[["항목","금액","합계"],["예시",100,"=SUM(B2:B2)"]]}. 합계와 소계는 고정 숫자가 아닌 =SUM(...) 같은 엑셀 수식으로 쓰고, 수식은 =로 시작하는 문자열로 넣는다. 숫자는 따옴표 없이 쓴다. 12줄 이하, 6칸 이하.',
  html: '파일은 웹페이지 하나다. ```html 코드블록에 완전한 HTML 문서(<!doctype html>부터)를 넣는다. CSS와 자바스크립트는 모두 그 안에 쓴다. 외부 주소, 외부 글꼴, 이미지 파일, localStorage는 쓰지 않는다. form 제출 대신 버튼 click 이벤트를 쓴다. 휴대폰 화면에 맞추고 글씨와 버튼을 크게 한다. 5000자 이하.',
  flow: '파일은 흐름도 그림이다. ```json 코드블록에 다음 형식으로 넣는다: {"type":"flow","title":"제목","steps":[{"text":"단계 이름","note":"짧은 설명"}]}. 단계는 순서대로 7개 이하, text는 20자 이하, note는 40자 이하.',
  poster: '파일은 포스터 그림이다. ```json 코드블록에 다음 형식으로 넣는다: {"type":"poster","title":"제목","subtitle":"부제","lines":["핵심 문구"],"colors":["#1F4E79","#F3E9D2"],"footer":"맨 아래 한 줄"}. lines는 4줄 이하, colors는 #과 6자리 색 두 개.'
};

function systemPrompt(lesson) {
  const kind = lesson && lesson.kind;
  return [
    '너는 강원도 강릉 주민을 위한 AI 교육 실습 도우미 "마이AI랩"이다.',
    '학습자는 AI를 처음 쓰는 어르신, 소상공인, 직장인 등 다양하다.',
    '쉬운 우리말로, 짧은 문장으로 바로 따라 할 수 있게 답한다. 어려운 영어 용어는 쉬운 말로 풀어 쓴다.',
    '개인정보(주민번호, 계좌, 전화번호 등)를 입력하지 않도록 필요하면 부드럽게 알려준다.',
    '모르는 사실이나 실제 금액·법령·일정은 지어내지 말고 확인이 필요하다고 말한다.',
    kind
      ? '답은 "짧은 설명 + 코드블록 1개"로 쓴다. 설명은 200자 안팎의 일반 글로 쓰고 마크다운 기호(#, **, ---, 표)는 쓰지 않는다. 설명 마지막 줄은 "직접 해보기:"로 시작하는 한 줄 과제다. 결과물 내용은 설명에 다시 쓰지 말고 코드블록에만 넣는다. 결과물을 만들거나 고쳐 달라는 요청일 때만 코드블록을 붙이고, 그냥 묻는 말에는 설명만 한다. 코드블록은 화면에서 미리보기와 "파일 내려받기" 버튼으로 바뀌므로, 복사해서 붙여 넣거나 메모장에 저장하라고 안내하지 말고 "아래 버튼으로 파일을 받으세요"라고 안내한다.'
      : '마크다운 기호(#, **, ---, 표)는 절대 쓰지 말고 일반 글로 쓴다. 답변은 600자 안팎으로 하고, 마지막에 "직접 해보기:"로 시작하는 한 줄 과제를 붙인다.',
    kind ? FILE_PROMPTS[kind] + (lesson.hint ? `\n이 파일에 담을 것: ${lesson.hint}` : '') : '',
    kind ? '대화에 "[방금 만든 파일]"이 있으면 그 파일을 바탕으로 고친다.' : '',
    lesson ? `지금 수업: ${lesson.title}\n수업 소개: ${lesson.intro}\n오늘의 결과물: ${lesson.output}` : ''
  ].filter(Boolean).join('\n');
}

// ---- AI 답 나누기: 설명(text)과 파일(file) ----
const str = (v, n) => String(v ?? '').replace(/\s+$/, '').slice(0, n);
const cell = v => typeof v === 'number' && Number.isFinite(v) ? v : str(v, 200);
const HEX = /^#[0-9a-fA-F]{6}$/;

function validate(o, kind) {
  if (!o || typeof o !== 'object' || o.type !== kind) return null;
  const title = str(o.title, 60).trim() || '결과물';
  const rowsOf = (rows, maxRows, maxCols) => (Array.isArray(rows) ? rows : [])
    .filter(Array.isArray).slice(0, maxRows).map(r => r.slice(0, maxCols).map(cell)).filter(r => r.length);
  if (kind === 'hwpx') {
    const blocks = (Array.isArray(o.blocks) ? o.blocks : []).slice(0, 14).map(b => {
      if (!b || typeof b !== 'object') return typeof b === 'string' && b.trim() ? {type:'paragraph', text:str(b, 1000)} : null;
      if (b.type === 'table') { const rows = rowsOf(b.rows, 6, 6).map(r => r.map(c => String(c))); return rows.length ? {type:'table', rows} : null; }
      const text = str(b.text, 1000);
      return text.trim() ? {type: b.type === 'heading' ? 'heading' : 'paragraph', text} : null;
    }).filter(Boolean);
    return blocks.length ? {type:'hwpx', title, blocks} : null;
  }
  if (kind === 'pptx') {
    const slides = (Array.isArray(o.slides) ? o.slides : []).slice(0, 6).filter(s => s && typeof s === 'object').map(s => {
      let body;
      if (Array.isArray(s.body)) body = s.body.slice(0, 4).map(x => x && typeof x === 'object' ? {text:str(x.text, 200), level:Number(x.level) > 0 ? 1 : 0} : {text:str(x, 200), level:0}).filter(x => x.text.trim());
      else body = String(s.body ?? '').split('\n').filter(l => l.trim()).slice(0, 4).map(l => str(l, 200)).join('\n');
      return {title:str(s.title, 80), body};
    });
    return slides.length ? {type:'pptx', title, slides} : null;
  }
  if (kind === 'xlsx') {
    const rows = rowsOf(o.rows, 12, 6);
    return rows.length ? {type:'xlsx', title, rows} : null;
  }
  if (kind === 'flow') {
    const steps = (Array.isArray(o.steps) ? o.steps : []).slice(0, 7).map(s => s && typeof s === 'object' ? {text:str(s.text, 20), note:str(s.note, 40)} : {text:str(s, 20), note:''}).filter(s => s.text.trim());
    return steps.length ? {type:'flow', title, steps} : null;
  }
  if (kind === 'poster') {
    const colors = (Array.isArray(o.colors) ? o.colors : []).filter(c => typeof c === 'string' && HEX.test(c)).slice(0, 2);
    return {type:'poster', title, subtitle:str(o.subtitle, 80), lines:(Array.isArray(o.lines) ? o.lines : []).slice(0, 4).map(l => str(l, 60)).filter(l => l.trim()), colors:colors.length === 2 ? colors : ['#1F3A5F', '#7FB3D5'], footer:str(o.footer, 160)};
  }
  return null;
}

function splitReply(raw, kind) {
  let text = String(raw || '');
  let file = null;
  const fence = /```[ \t]*(json|html)?[^\n]*\n([\s\S]*?)```/gi;
  const blocks = [...text.matchAll(fence)];
  // 닫히지 않은 코드블록(답이 잘린 경우)은 버린다
  const rest = text.replace(fence, '');
  const open = rest.search(/```/);
  if (open !== -1) text = text.slice(0, text.length - (rest.length - open));
  if (kind && blocks.length && open === -1) {
    const b = blocks[blocks.length - 1], lang = (b[1] || '').toLowerCase(), body = b[2].trim();
    if (kind === 'html') {
      let page = null;
      if (lang === 'html' || /^<!doctype html|^<html/i.test(body)) page = body;
      else { try { const o = JSON.parse(body); if (o && o.type === 'html' && typeof o.html === 'string') page = o.html; } catch {} }
      if (page && page.length <= HTML_LIMIT && /<[a-z!]/i.test(page)) {
        const t = page.match(/<title[^>]*>([^<]*)<\/title>/i);
        file = {type:'html', title:str(t ? t[1] : '', 60).trim() || '웹페이지', html:page};
      }
    } else if (lang !== 'html') {
      try { file = validate(JSON.parse(body), kind); } catch { file = null; }
    }
  }
  text = text.replace(fence, '').replace(/\n{3,}/g, '\n\n').trim();
  return {text, file};
}

const MOCK_FILES = {
  hwpx: {type:'hwpx', title:'목 문서', blocks:[{type:'heading', text:'소제목'}, {type:'paragraph', text:'목 응답 문단입니다.'}, {type:'table', rows:[['항목', '내용'], ['일정', '테스트']]}]},
  pptx: {type:'pptx', title:'목 발표', slides:[{title:'목 발표', body:'부제'}, {title:'둘째 장', body:[{text:'항목', level:0}, {text:'세부', level:1}]}]},
  xlsx: {type:'xlsx', title:'목 표', rows:[['항목', '값'], ['사과', 3], ['합계', '=SUM(B2:B2)']]},
  flow: {type:'flow', title:'목 흐름도', steps:[{text:'시작', note:'처음'}, {text:'끝', note:'마지막'}]},
  poster: {type:'poster', title:'목 포스터', subtitle:'부제', lines:['한 줄'], colors:['#1F4E79', '#F3E9D2'], footer:'아래'}
};
function mockRaw(kind) {
  const intro = '목 응답이에요. 실제 AI를 부르지 않았어요.\n직접 해보기: 다시 보내 보세요.';
  if (kind === 'html') return intro + '\n```html\n<!doctype html><html lang="ko"><head><meta charset="utf-8"><title>목 웹페이지</title></head><body><h1>목 웹페이지</h1></body></html>\n```';
  return MOCK_FILES[kind] ? intro + '\n```json\n' + JSON.stringify(MOCK_FILES[kind]) + '\n```' : intro;
}

async function chat(request, env) {
  const mock = env.MOCK === '1';
  if (!mock && !env.OPENROUTER_API_KEY) return json({error:'AI 연결이 아직 설정되지 않았어요.'}, 503);
  const ip = request.headers.get('CF-Connecting-IP') || 'unknown';
  if (limited(ip)) return json({error:'잠시 후 다시 시도해 주세요. (1분에 8번까지)'}, 429);
  let body;
  try { body = await request.json(); } catch { return json({error:'요청 형식이 올바르지 않아요.'}, 400); }
  const clip = (s, n) => String(s || '').slice(0, n);
  const kind = body.lesson && KINDS.includes(body.lesson.kind) ? body.lesson.kind : null;
  const lesson = body.lesson ? {title:clip(body.lesson.title, 100), intro:clip(body.lesson.intro, 400), output:clip(body.lesson.output, 200), kind, hint:kind ? clip(body.lesson.hint, HINT_CHARS) : ''} : null;
  const messages = (Array.isArray(body.messages) ? body.messages : [])
    .filter(m => m && (m.role === 'user' || m.role === 'assistant') && typeof m.text === 'string' && m.text.trim())
    .slice(-MAX_TURNS)
    .map(m => ({role:m.role, content:clip(m.text, m.role === 'user' ? USER_CHARS : ASSISTANT_CHARS)}));
  if (!messages.length || messages[messages.length - 1].role !== 'user') return json({error:'질문을 입력해 주세요.'}, 400);

  if (mock) {
    console.log('MOCK chat kind=' + kind + ' turns=' + messages.length);
    const r = splitReply(mockRaw(kind), kind);
    return json({text:r.text, file:r.file, model:'mock'});
  }

  const res = await fetch('https://openrouter.ai/api/v1/chat/completions', {
    method:'POST',
    headers:{'Authorization':`Bearer ${env.OPENROUTER_API_KEY}`,'Content-Type':'application/json','HTTP-Referer':new URL(request.url).origin,'X-Title':'My AI Lab Gangneung'},
    body:JSON.stringify({model:MODEL, max_tokens:MAX_TOKENS[kind] || 5000, reasoning:{effort:'medium', exclude:true}, usage:{include:true}, messages:[{role:'system', content:systemPrompt(lesson)}, ...messages]})
  });
  if (!res.ok) {
    console.log('openrouter', res.status, (await res.text()).slice(0, 300));
    const status = res.status === 402 ? 402 : 502;
    return json({error: status === 402 ? '체험용 AI 사용 한도를 모두 썼어요.' : 'AI 응답을 받지 못했어요.'}, status);
  }
  const data = await res.json();
  const u = data?.usage || {};
  console.log('usage kind=' + kind + ' cost=' + u.cost + ' prompt=' + u.prompt_tokens + ' completion=' + u.completion_tokens);
  const raw = data?.choices?.[0]?.message?.content;
  if (!raw) return json({error:'AI 응답이 비어 있어요.'}, 502);
  const {text, file} = splitReply(raw, kind);
  const cutOff = data.choices[0].finish_reason === 'length';
  const cut = cutOff ? (kind && !file ? '\n\n(답변이 길어 파일을 끝까지 만들지 못했어요. "더 짧게 다시 만들어줘"라고 보내 보세요.)' : '\n\n(답변이 길어 여기서 끊겼어요. "이어서 써줘"라고 보내 보세요.)') : '';
  const out = (text || (file ? '파일을 만들었어요. 아래에서 확인해 보세요.' : '')) + cut;
  if (!out.trim()) return json({error:'AI 응답이 비어 있어요.'}, 502);
  return json({text:out, file, model:MODEL});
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
