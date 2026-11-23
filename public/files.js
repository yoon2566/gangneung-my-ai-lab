// 마이 AI 랩 파일 만들기 도구 (window.LabFiles)
// 79_AI체험관 public/artifacts.js·doc-themes.js의 문서 생성 코드를 '남색' 테마 하나로 옮겨 왔다.
// 전역 이름 충돌을 막으려고 IIFE 안에 둔다 (index.html의 save()/render()와 겹치지 않게).
(function(){
'use strict';

// 수업 순서(index.html lessons)와 같은 순서. kind: 파일 종류, hint: AI에게 알려 줄 파일 내용(150자 이하).
const LESSON_FILES=[
  {kind:'hwpx',hint:'나의 첫 질문 카드. 처음 질문과 고친 질문을 나란히 적고, 대상·목적·형식을 정리한 표를 넣어요.'},
  {kind:'hwpx',hint:'정보 확인 체크리스트 표. 열은 확인 항목, 확인 방법, 확인(□)으로 하고 개인정보·사실·저작권을 나눠요.'},
  {kind:'hwpx',hint:'강릉 소개글 한 편과, 같은 내용을 말투별(따뜻하게·짧게·정중하게)로 바꾼 문구 비교표.'},
  {kind:'poster',hint:'포스터 시안. 제목, 부제, 핵심 문구 2~4줄, 어울리는 색 2개. footer에는 이미지 만드는 AI에 넣을 이미지 요청문을 한 문장으로.'},
  {kind:'hwpx',hint:'홍보송 가사지. 분위기·빠르기·길이를 정리한 표 다음에 1절, 후렴, 2절 가사를 소제목과 함께 적어요.'},
  {kind:'pptx',hint:'15초 영상 장면 구성표. 첫 장은 표지, 그다음 장면마다 한 장씩 화면·자막·시간(초)을 적어요.'},
  {kind:'pptx',hint:'동화책이나 사진첩의 쪽별 구성. 첫 장은 표지, 쪽마다 한 장씩 짧은 이야기와 그림 설명을 적어요.'},
  {kind:'hwpx',hint:'노트북LM에 물어볼 질문 목록 표. 열은 번호, 질문, 확인할 출처로 하고 끝에 출처 확인 방법을 적어요.'},
  {kind:'hwpx',hint:'구글 스티치에 넣을 홈페이지 디자인 요청서. 대상, 첫 화면, 화면 순서, 색과 글씨, 휴대폰 화면 조건을 표와 문단으로.'},
  {kind:'flow',hint:'자동화 흐름도. 예약 실행부터 노션 저장, 실패 알림까지 순서대로 단계를 적고 단계마다 짧은 설명(note)을 붙여요.'},
  {kind:'hwpx',hint:'사업계획서 초안. 사업 개요, 문제, 해결 방법 문단과 일정표, 예산표를 넣어요. 확인 안 된 수치는 "확인 필요"로 적어요.'},
  {kind:'pptx',hint:'6장 발표자료. 표지, 문제, 대상, 해결, 실행 일정, 기대 효과 순서로 장마다 핵심 문장과 짧은 항목을 넣어요.'},
  {kind:'xlsx',hint:'견적서. 첫 줄은 품목·수량·단가·금액, 금액은 =B2*C2 같은 수식, 마지막 줄 합계는 =SUM 수식. 예시 값은 가상이라고 적어요.'},
  {kind:'xlsx',hint:'자료실 정리표. 폴더, 넣을 자료, 파일 이름 규칙, 보기 권한, 편집 권한 열로 기초·중급·고급·결과물 폴더를 정리해요.'},
  {kind:'pptx',hint:'브랜드 기획안 5장. 표지, 이름 후보, 브랜드 문장, 색과 로고 방향, 제품 사진 방향.'},
  {kind:'html',hint:'가상 상품 소개 페이지. 대표 문구, 제품 설명, 특징 3개, 문의 안내를 담고 휴대폰에서 한 줄로 보이게 해요.'},
  {kind:'html',hint:'실제로 동작하는 준비물 체크리스트 앱. 항목 추가, 완료 표시, 삭제, 남은 개수 표시. 큰 버튼과 쉬운 말.'},
  {kind:'flow',hint:'AI 연결 구조도. 브라우저 질문부터 서버 확인, AI 호출, 답 보여주기까지 단계와 짧은 설명. 키는 서버에만 둔다는 점을 넣어요.'},
  {kind:'hwpx',hint:'지역 서비스 기획서. 해결할 불편, 필요한 데이터 항목 표, 검색 조건, 출처·갱신일 표시, 정보가 없을 때 안내를 적어요.'},
  {kind:'hwpx',hint:'배포 체크리스트 표. 단계, 확인할 일, 확인(□) 열로 등록 전·GitHub·Cloudflare·배포 후·되돌리기를 나눠요.'},
  {kind:'xlsx',hint:'사용자 테스트 기록지. 과제, 성공 여부, 막힌 곳, 도움 요청, 사용자 의견, 고칠 점 열. 과제 3개를 줄마다 적어요.'},
  {kind:'hwpx',hint:'심화 프로젝트 계획. 고른 분야, 목표, 준비물 표, 안전 확인, 첫 결과물과 시험 방법을 적어요.'}
];

const LOAD_FAIL='파일 도구를 불러오지 못했어요. 인터넷 연결을 확인해 주세요.';
const BUILD_FAIL='파일을 만들지 못했어요. 잠시 후 다시 눌러 주세요.';
const KAKAO_MSG='오른쪽 위 메뉴에서 "다른 브라우저로 열기"를 눌러 주세요.';
const LABELS={hwpx:'한글(.hwpx)',pptx:'PPT(.pptx)',xlsx:'엑셀(.xlsx)',html:'웹페이지(.html)',flow:'그림(.png)',poster:'그림(.png)'};
const EXT={hwpx:'hwpx',pptx:'pptx',xlsx:'xlsx',html:'html',flow:'png',poster:'png'};
const MIME={hwpx:'application/hwp+zip',pptx:'application/vnd.openxmlformats-officedocument.presentationml.presentation',xlsx:'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',html:'text/html;charset=utf-8',png:'image/png'};
const HELP={hwpx:'한컴오피스나 한컴독스 앱에서 열려요',pptx:'오피스 앱이나 구글 문서에서 열려요',xlsx:'오피스 앱이나 구글 문서에서 열려요'};
const FONT='"Malgun Gothic","Apple SD Gothic Neo",sans-serif';

const escapeHtml=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const docThemes={'남색':{accent:'#1F3A5F',light:'#E8EEF5',line:'#9FB3C8',text:'#1F1F1F'}};
const docTheme='남색';

// 79_AI체험관 public/template.hwpx (빈 한글 문서 틀)
const TEMPLATE_B64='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';

// ---- 외부 도구는 버튼을 누를 때 한 번만 불러온다 ----
const LIBS={
  jszip:{url:'https://cdnjs.cloudflare.com/ajax/libs/jszip/3.10.1/jszip.min.js',ready:()=>window.JSZip},
  xlsx:{url:'https://cdnjs.cloudflare.com/ajax/libs/xlsx/0.18.5/xlsx.full.min.js',ready:()=>window.XLSX},
  pptx:{url:'https://cdn.jsdelivr.net/gh/gitbrent/pptxgenjs@3.12.0/dist/pptxgen.bundle.js',ready:()=>window.PptxGenJS}
};
const loading={};
function need(key){
  const lib=LIBS[key];
  if(lib.ready())return Promise.resolve();
  if(!loading[key])loading[key]=new Promise((ok,no)=>{
    const s=document.createElement('script');s.src=lib.url;s.async=true;
    s.onload=()=>lib.ready()?ok():fail();
    s.onerror=fail;
    function fail(){delete loading[key];s.remove();const e=new Error(LOAD_FAIL);e.userMessage=LOAD_FAIL;no(e)}
    document.head.appendChild(s);
  });
  return loading[key];
}

// ---- 79_AI체험관 artifacts.js에서 옮긴 문서 생성 코드 ----
function documentBlocks(o){
  const source=Array.isArray(o.blocks)?o.blocks:(o.paragraphs||[]);
  const out=[]; let rows=[];
  const flush=()=>{if(rows.length){out.push({type:'table',rows});rows=[]}};
  for(const item of source){
    if(typeof item==='string'){
      for(const line of item.split('\n')){
        if(/\|/.test(line)){const cells=line.replace(/^\s*\[표\]\s*/, '').replace(/^\s*\||\|\s*$/g,'').split('|').map(x=>x.trim());if(cells.length>1){rows.push(cells);continue}}
        flush();if(line.trim())out.push({type:'paragraph',text:line});
      }
    }else{flush();if(item&&item.type==='table'&&Array.isArray(item.rows))out.push(item);else if(item)out.push({type:item.type==='heading'?'heading':'paragraph',text:item.text||''})}
  }flush();return out;
}
function hwpxPara(text,para=0,char=0,id=1){return `<hp:p id="${id}" paraPrIDRef="${para}" styleIDRef="0" pageBreak="0" columnBreak="0" merged="0"><hp:run charPrIDRef="${char}"><hp:t>${escapeHtml(text)}</hp:t></hp:run></hp:p>`}
function hwpxTable(rows,id,title=false){
  const cols=Math.max(...rows.map(r=>r.length));if(!cols)return '';
  const weights=Array.from({length:cols},(_,i)=>Math.max(3,...rows.map(r=>Array.from(String(r[i]??'')).length)));let sum=weights.reduce((a,b)=>a+b,0),minimum=Math.floor(48190*Math.min(.2,.65/cols)),remaining=48190-minimum*cols,widths=weights.map(w=>minimum+Math.floor(remaining*w/sum));widths[cols-1]+=48190-widths.reduce((a,b)=>a+b,0);
  const heights=rows.map(row=>Math.max(2200,...widths.map((w,ci)=>{let text=String(row[ci]??'');let units=Array.from(text).reduce((n,c)=>n+(c.charCodeAt(0)>255?1000:550),0);return 600+Math.max(1,Math.ceil(units/Math.max(500,w-1600)))*1800})));
  let trs=rows.map((row,ri)=>'<hp:tr>'+widths.map((w,ci)=>`<hp:tc name="" header="${ri===0?1:0}" hasMargin="1" protect="0" editable="0" dirty="0" borderFillIDRef="${title?6:ri===0?4:3}"><hp:subList id="" textDirection="HORIZONTAL" lineWrap="BREAK" vertAlign="CENTER" linkListIDRef="0" linkListNextIDRef="0" textWidth="0" textHeight="0" hasTextRef="0" hasNumRef="0">${hwpxPara(row[ci]??'',ri===0?20:0,title?8:ri===0?10:7,id+ri*cols+ci+1)}</hp:subList><hp:cellAddr colAddr="${ci}" rowAddr="${ri}"/><hp:cellSpan colSpan="1" rowSpan="1"/><hp:cellSz width="${w}" height="${heights[ri]}"/><hp:cellMargin left="567" right="567" top="283" bottom="283"/></hp:tc>`).join('')+'</hp:tr>').join('');
  return `<hp:p id="${id}" paraPrIDRef="0" styleIDRef="0" pageBreak="0" columnBreak="0" merged="0"><hp:run charPrIDRef="7"><hp:tbl id="${id+10000}" zOrder="0" numberingType="TABLE" textWrap="TOP_AND_BOTTOM" textFlow="BOTH_SIDES" lock="0" dropcapstyle="None" pageBreak="CELL" repeatHeader="1" rowCnt="${rows.length}" colCnt="${cols}" cellSpacing="0" borderFillIDRef="${title?6:3}" noAdjust="0"><hp:sz width="48190" height="${heights.reduce((a,b)=>a+b,0)}" widthRelTo="ABSOLUTE" heightRelTo="ABSOLUTE" protect="0"/><hp:pos treatAsChar="1" affectLSpacing="0" flowWithText="1" allowOverlap="0" holdAnchorAndSO="0" vertRelTo="PARA" horzRelTo="COLUMN" vertAlign="TOP" horzAlign="LEFT" vertOffset="0" horzOffset="0"/><hp:outMargin left="0" right="0" top="0" bottom="0"/><hp:inMargin left="567" right="567" top="283" bottom="283"/>${trs}</hp:tbl></hp:run></hp:p>`;
}
async function buildHwpx(o,theme=docTheme){
  const t=docThemes[theme], themed=theme!=='흑백';
  const z=await JSZip.loadAsync(TEMPLATE_B64,{base64:true});let h=await z.file('Contents/header.xml').async('string'),s=await z.file('Contents/section0.xml').async('string');
  h=h.replace(/face="[^"]*"/g,'face="맑은 고딕"');
  const base=h.match(/<hh:charPr id="0"[\s\S]*?<\/hh:charPr>/)[0],cp=(id,size,bold)=>base.replace('id="0"',`id="${id}"`).replace(/height="\d+"/,`height="${size}"`).replace('</hh:charPr>',(bold?'<hh:bold/>':'')+'</hh:charPr>');
  const color=(xml,c)=>xml.replace(/textColor="[^"]*"/,`textColor="${c}"`);h=h.replace('<hh:charProperties itemCnt="7">','<hh:charProperties itemCnt="12">').replace('</hh:charProperties>',(themed?color(cp(7,1100,false),t.text||'#1F1F1F'):cp(7,1100,false))+(themed?color(cp(8,2000,true),t.accent):cp(8,2000,true))+(themed?color(cp(9,1300,true),t.accent):cp(9,1300,true))+(themed&&theme!=='베이지'?color(cp(10,1100,true),t.accent):cp(10,1100,true))+(themed?color(cp(11,1300,true),t.coral||t.accent):cp(11,1300,true))+'</hh:charProperties>');
  let para=h.match(/<hh:paraPr id="0"[\s\S]*?<\/hh:paraPr>/)[0],center=para.replace('id="0"','id="20"').replace('horizontal="JUSTIFY"','horizontal="CENTER"'),heading=para.replace('id="0"','id="21"').replace(/<hc:prev value="0"/g,'<hc:prev value="600"').replace('keepWithNext="0"','keepWithNext="1"'),keep=para.replace('id="0"','id="22"').replace('keepWithNext="0"','keepWithNext="1"');
  if(themed&&theme!=='민트')center=center.replace('borderFillIDRef="2"','borderFillIDRef="5"');h=h.replace('<hh:paraProperties itemCnt="20">','<hh:paraProperties itemCnt="23">').replace('</hh:paraProperties>',center+heading+keep+'</hh:paraProperties>');
  let baseBorder=h.match(/<hh:borderFill id="3"[\s\S]*?<\/hh:borderFill>/)[0];if(themed){let colored=baseBorder.replace(/color="#000000"/g,`color="${t.line}"`);h=h.replace(baseBorder,colored);baseBorder=colored}let border=baseBorder.replace('id="3"','id="4"').replace('</hh:borderFill>',`<hc:fillBrush><hc:winBrush faceColor="${themed?t.light:'#F2F2F2'}" hatchColor="#999999" alpha="0"/></hc:fillBrush></hh:borderFill>`);let blank=h.match(/<hh:borderFill id="1"[\s\S]*?<\/hh:borderFill>/)[0],underline=blank.replace('id="1"','id="5"').replace(/<hh:bottomBorder[^>]*\/>/,`<hh:bottomBorder type="${theme==='베이지'?'DOUBLE':'SOLID'}" width="0.35 mm" color="${t.accent}"/>`),titleFill=blank.replace('id="1"','id="6"').replace('</hh:borderFill>',`<hc:fillBrush><hc:winBrush faceColor="${t.light}" hatchColor="#999999" alpha="0"/></hc:fillBrush></hh:borderFill>`);h=h.replace('<hh:borderFills itemCnt="3">','<hh:borderFills itemCnt="6">').replace('</hh:borderFills>',border+underline+titleFill+'</hh:borderFills>');
  s=s.replace(/<hp:margin header="[^"]*" footer="[^"]*" gutter="[^"]*" left="[^"]*" right="[^"]*" top="[^"]*" bottom="[^"]*"\/>/,'<hp:margin header="2835" footer="2835" gutter="0" left="5669" right="5669" top="4252" bottom="4252"/>');let end=s.indexOf('</hp:p>')+7;s=s.slice(0,end)+(theme==='민트'?hwpxTable([[o.title||'문서']],1,true):hwpxPara(o.title||'문서',20,8,1))+hwpxPara('',0,7,2)+documentBlocks(o).map((b,i,blocks)=>b.type==='table'?hwpxTable(b.rows,100+i*1000):(b.type==='heading'&&themed?hwpxPara('',21,9,100+i*1000).replace('<hp:t></hp:t>',`<hp:t></hp:t></hp:run><hp:run charPrIDRef="11"><hp:t>${theme==='남색'?'■':theme==='민트'?'●':'◆'} </hp:t></hp:run><hp:run charPrIDRef="9"><hp:t>${escapeHtml(b.text)}</hp:t>`):hwpxPara(b.text,b.type==='heading'?21:blocks[i+1]?.type==='table'?22:0,b.type==='heading'?9:7,100+i*1000))).join('')+'</hs:sec>';z.file('Contents/header.xml',h);z.file('Contents/section0.xml',s);return z.generateAsync({type:'blob',mimeType:'application/hwp+zip',compression:'STORE'});
}
function themeXlsx(rows,sheet,styles,theme){
  const t=docThemes[theme],accent=t.accent.slice(1),header=theme==='베이지'?t.light.slice(1):accent,headerText=theme==='베이지'?accent:'FFFFFF',stripe={남색:'F5F8FB',민트:'F3FAF8',베이지:'FBF7F1'}[theme];
  const fill=c=>`<fill><patternFill patternType="solid"><fgColor rgb="FF${c}"/><bgColor indexed="64"/></patternFill></fill>`;
  const font=c=>`<font><b/><sz val="11"/><color rgb="FF${c}"/><name val="맑은 고딕"/></font>`;
  const border=theme==='남색'?`<border><left/><right/><top style="medium"><color rgb="FF${accent}"/></top><bottom/><diagonal/></border>`:theme==='베이지'?'<border><left/><right/><top style="double"><color rgb="FF000000"/></top><bottom/><diagonal/></border>':'<border><left/><right/><top/><bottom/><diagonal/></border>';
  const xf=(fontId,fillId,borderId,numFmtId=3)=>`<xf numFmtId="${numFmtId}" fontId="${fontId}" fillId="${fillId}" borderId="${borderId}" xfId="0" applyFont="1" applyFill="1" applyBorder="1" applyNumberFormat="1"/>`;
  styles=styles.replace('<fonts count="2">','<fonts count="4">').replace('</fonts>',font(headerText)+font('000000')+'</fonts>').replace('<fills count="3">','<fills count="6">').replace('</fills>',fill(header)+fill(stripe)+fill('FDE9E4')+'</fills>').replace('<borders count="2">','<borders count="3">').replace('</borders>',border+'</borders>').replace('<cellXfs count="3">','<cellXfs count="7">').replace('</cellXfs>',xf(2,3,1,0)+xf(0,4,0)+xf(3,0,2)+xf(3,5,0)+'</cellXfs>');
  const totals=new Set(rows.map((row,i)=>row.some(v=>typeof v==='string'&&/(?:합계|소계)/.test(v))?i+1:0));
  sheet=sheet.replace(/(<c\b[^>]*\br="[A-Z]+(\d+)"[^>]*\bs=")[^"]*(")/g,(m,a,n,b)=>{let row=Number(n),style=row===1?3:totals.has(row)?(theme==='민트'?6:5):row%2===0?4:2;return a+style+b});return {sheet,styles};
}
async function buildXlsx(o,theme=docTheme){
  let rows=o.rows||[], wb=XLSX.utils.book_new(),ws=XLSX.utils.aoa_to_sheet(rows.map(r=>r.map(v=>typeof v==='string'&&v.startsWith('=')?null:v)));
  rows.forEach((r,ri)=>r.forEach((v,ci)=>{if(typeof v==='string'&&v.startsWith('='))ws[XLSX.utils.encode_cell({r:ri,c:ci})]={t:'n',f:v.slice(1)}}));if(theme!=='흑백'){const cols=Math.max(1,...rows.map(r=>r.length));rows.forEach((r,ri)=>{if(r.some(v=>typeof v==='string'&&/(?:합계|소계)/.test(v)))for(let ci=0;ci<cols;ci++){let key=XLSX.utils.encode_cell({r:ri,c:ci});if(!ws[key])ws[key]={t:'s',v:''}}})}ws['!cols']=Array.from({length:Math.max(1,...rows.map(r=>r.length))},(_,i)=>({wch:Math.min(45,Math.max(10,...rows.map(r=>Array.from(String(r[i]??'')).length*1.8+2)))}));XLSX.utils.book_append_sheet(wb,ws,'시트1');let z=await JSZip.loadAsync(XLSX.write(wb,{type:'array',bookType:'xlsx'})),sheet=await z.file('xl/worksheets/sheet1.xml').async('string'),styles=await z.file('xl/styles.xml').async('string');
  sheet=sheet.replace(/<sheetViews>[\s\S]*?<\/sheetViews>/,'<sheetViews><sheetView workbookViewId="0"><pane ySplit="1" topLeftCell="A2" activePane="bottomLeft" state="frozen"/></sheetView></sheetViews>');sheet=sheet.replace(/<c\b([^>]*\br="([A-Z]+)(\d+)"[^>]*)>/g,(m,a,col,row)=>`<c${a} s="${row==='1'?1:2}">`);
  styles=styles.replace(/<fonts count="1">/,'<fonts count="2">').replace('</fonts>','<font><b/><sz val="11"/><name val="맑은 고딕"/></font></fonts>').replace(/<fills count="2">/,'<fills count="3">').replace('</fills>','<fill><patternFill patternType="solid"><fgColor rgb="FFF2F2F2"/><bgColor indexed="64"/></patternFill></fill></fills>').replace(/<borders count="1">/,'<borders count="2">').replace('</borders>','<border><left style="thin"><color rgb="FF000000"/></left><right style="thin"><color rgb="FF000000"/></right><top style="thin"><color rgb="FF000000"/></top><bottom style="thin"><color rgb="FF000000"/></bottom><diagonal/></border></borders>').replace(/<cellXfs count="1">/,'<cellXfs count="3">').replace('</cellXfs>','<xf numFmtId="0" fontId="1" fillId="2" borderId="1" xfId="0" applyFont="1" applyFill="1" applyBorder="1"/><xf numFmtId="3" fontId="0" fillId="0" borderId="0" xfId="0" applyNumberFormat="1"/></cellXfs>');if(theme!=='흑백')({sheet,styles}=themeXlsx(rows,sheet,styles,theme));z.file('xl/worksheets/sheet1.xml',sheet);z.file('xl/styles.xml',styles);return z.generateAsync({type:'blob'});
}
async function buildPptx(o,theme=docTheme){const t=docThemes[theme],colored=theme!=='흑백',accent=t.accent.slice(1),coral=(t.coral||t.accent).slice(1);let p=new PptxGenJS();p.layout='LAYOUT_WIDE';p.author='';for(let i=0;i<o.slides.length;i++){let item=o.slides[i],s=p.addSlide();s.background={color:theme==='베이지'?'FFFBF5':theme==='민트'&&i===0?'E6F5F2':'FFFFFF'};if(theme==='남색'&&i===0)s.addShape(p.ShapeType.rect,{x:0,y:0,w:.25,h:7.5,line:{color:accent,transparency:100},fill:{color:accent}});if(theme==='민트'&&i===0){s.addShape(p.ShapeType.ellipse,{x:11.45,y:.35,w:1.4,h:1.4,line:{color:coral,transparency:100},fill:{color:coral,transparency:30}});s.addShape(p.ShapeType.ellipse,{x:11.15,y:1.25,w:.7,h:.7,line:{color:accent,transparency:100},fill:{color:accent}});s.addShape(p.ShapeType.ellipse,{x:.35,y:6,w:1,h:1,line:{color:accent,transparency:100},fill:{color:accent,transparency:40}})}if(theme==='베이지'&&i>0)s.addShape(p.ShapeType.rect,{x:0,y:0,w:13.333333,h:.08,line:{color:accent,transparency:100},fill:{color:accent}});if(i===0){if(colored)s.addText('1',{x:12,y:7.05,w:.7,h:.25,fontFace:'맑은 고딕',fontSize:12,color:'8F8F8F',align:'right',margin:0});s.addText(String(item.title||o.title),{x:.6,y:2.4,w:12.1,h:1,fontFace:'맑은 고딕',fontSize:40,bold:true,...(colored?{color:accent}:{}),margin:0,breakLine:false});if(item.body)s.addText(String(item.body),{x:.6,y:3.6,w:12.1,h:1,fontFace:'맑은 고딕',fontSize:20,color:'5D5D5D',margin:0});if(theme==='베이지'){for(const dy of [0,3/72])s.addShape(p.ShapeType.line,{x:.6,y:3.48+dy,w:2,h:0,line:{color:accent,width:1}})}}else{if(theme==='민트')s.addShape(p.ShapeType.ellipse,{x:.32,y:.81,w:.18,h:.18,line:{color:coral,transparency:100},fill:{color:coral}});if(theme==='남색')s.addShape(p.ShapeType.line,{x:.6,y:1.35,w:1.2,h:0,line:{color:accent,width:2}});s.addText(String(item.title||''),{x:.6,y:.6,w:12.1,h:.65,fontFace:'맑은 고딕',fontSize:30,bold:true,margin:0});let lines=Array.isArray(item.body)?item.body:String(item.body||'').split('\n').filter(Boolean);let entries=[];function flatten(xs,level=0){for(const x of xs){if(Array.isArray(x)){flatten(x,1);continue}if(x&&typeof x==='object'){entries.push({text:String(x.text??''),level:Number(x.level??level),structured:true});for(const key of ['children','items'])if(Array.isArray(x[key]))flatten(x[key],1)}else entries.push({text:String(x),level,structured:level>0})}}flatten(lines);s.addText(entries.flatMap(x=>{const text=x.text.replace(/^\s*[-•–]\s*/,'');if(x.structured&&x.level>0&&(theme==='남색'||theme==='민트'))return [{text:'    '+(theme==='민트'?'•':'–')+' ',options:{color:theme==='민트'?coral:accent,fontSize:18}},{text,options:{fontSize:18,breakLine:true}}];return [{text,options:x.structured?(x.level>0?{bullet:{characterCode:'2013',indent:28.8},hanging:4,fontSize:18,breakLine:true}:{bold:true,...(theme==='남색'||theme==='민트'?{color:accent}:{}),breakLine:true}):{bullet:{indent:24},breakLine:true}}]}),{x:.6,y:1.55,w:12,h:5,fontFace:'맑은 고딕',fontSize:20,breakLine:false,paraSpaceAfterPt:6,lineSpacingMultiple:1.3,margin:0, valign:'top'});s.addText(String(i+1),{x:12,y:7.05,w:.7,h:.25,fontFace:'맑은 고딕',fontSize:12,color:'8F8F8F',align:'right',margin:0})}}return p.write({outputType:'blob'})}
// 표지(첫 장) 부제가 목록으로 오면 한 줄로 합친다. 원본 buildPptx는 표지 body를 글자로만 다룬다.
function pptxReady(o){const slides=(o.slides||[]).map((s,i)=>i===0&&Array.isArray(s.body)?{...s,body:s.body.map(x=>x&&typeof x==='object'?x.text:x).filter(Boolean).join(' · ')}:s);return {...o,slides:slides.length?slides:[{title:o.title||'발표자료',body:''}]}}

// ---- 그림(PNG): 흐름도와 포스터 ----
const ACCENT='#1F3A5F',LIGHT='#E8EEF5',LINE='#9FB3C8';
function wrapText(ctx,text,max){
  const lines=[];
  for(const para of String(text??'').split('\n')){
    let line='',lastSpace=-1;
    for(const ch of Array.from(para)){
      const next=line+ch;
      if(line&&ctx.measureText(next).width>max){
        if(ch!==' '&&lastSpace>0){lines.push(line.slice(0,lastSpace));line=line.slice(lastSpace+1)+ch}
        else{lines.push(line);line=ch===' '?'':ch}
        lastSpace=line.lastIndexOf(' ');
      }else{line=next;if(ch===' ')lastSpace=line.length-1}
    }
    lines.push(line);
  }
  return lines.map(s=>s.trim()).filter((s,i,a)=>s||a.length===1);
}
function roundRect(x,left,top,w,h,r){x.beginPath();x.moveTo(left+r,top);x.lineTo(left+w-r,top);x.quadraticCurveTo(left+w,top,left+w,top+r);x.lineTo(left+w,top+h-r);x.quadraticCurveTo(left+w,top+h,left+w-r,top+h);x.lineTo(left+r,top+h);x.quadraticCurveTo(left,top+h,left,top+h-r);x.lineTo(left,top+r);x.quadraticCurveTo(left,top,left+r,top);x.closePath()}
function drawFlow(o){
  const W=1080,P=80,BW=W-P*2,TX=P+140,TW=BW-170,GAP=76,c=document.createElement('canvas'),x=c.getContext('2d');
  const steps=(o.steps||[]).length?o.steps:[{text:'단계를 적어 주세요'}];
  x.font='bold 56px '+FONT;const titleLines=wrapText(x,o.title||'흐름도',BW);
  const items=steps.map(s=>{x.font='bold 40px '+FONT;const t=wrapText(x,s.text,TW);x.font='30px '+FONT;const n=s.note?wrapText(x,s.note,TW):[];const inner=t.length*52+n.length*42+(n.length?8:0);return {t,n,inner,h:Math.max(130,inner+60)}});
  const H=P+titleLines.length*72+48+items.reduce((a,b)=>a+b.h,0)+GAP*(items.length-1)+P;
  c.width=W;c.height=H;
  x.fillStyle='#FFFFFF';x.fillRect(0,0,W,H);
  x.textBaseline='top';x.textAlign='center';x.fillStyle=ACCENT;x.font='bold 56px '+FONT;
  let y=P;for(const l of titleLines){x.fillText(l,W/2,y);y+=72}y+=48;
  items.forEach((it,i)=>{
    roundRect(x,P,y,BW,it.h,28);x.fillStyle=LIGHT;x.fill();x.lineWidth=3;x.strokeStyle=LINE;x.stroke();
    x.beginPath();x.arc(P+70,y+it.h/2,36,0,Math.PI*2);x.fillStyle=ACCENT;x.fill();
    x.fillStyle='#FFFFFF';x.font='bold 36px '+FONT;x.textAlign='center';x.textBaseline='middle';x.fillText(String(i+1),P+70,y+it.h/2+2);
    x.textAlign='left';x.textBaseline='top';
    let ty=y+(it.h-it.inner)/2;
    x.fillStyle='#1F1F1F';x.font='bold 40px '+FONT;for(const l of it.t){x.fillText(l,TX,ty);ty+=52}
    if(it.n.length)ty+=8;
    x.fillStyle='#4A5868';x.font='30px '+FONT;for(const l of it.n){x.fillText(l,TX,ty);ty+=42}
    y+=it.h;
    if(i<items.length-1){const ax=W/2;x.strokeStyle=ACCENT;x.lineWidth=6;x.beginPath();x.moveTo(ax,y+10);x.lineTo(ax,y+GAP-30);x.stroke();x.beginPath();x.moveTo(ax-20,y+GAP-34);x.lineTo(ax+20,y+GAP-34);x.lineTo(ax,y+GAP-10);x.closePath();x.fillStyle=ACCENT;x.fill();y+=GAP}
  });
  return c;
}
const HEX=/^#[0-9a-fA-F]{6}$/;
function brightness(hex){const n=parseInt(hex.slice(1),16);return ((n>>16&255)*.299+(n>>8&255)*.587+(n&255)*.114)/255}
function drawPoster(o){
  const W=1080,H=1350,M=80,c=document.createElement('canvas'),x=c.getContext('2d');c.width=W;c.height=H;
  const cs=(Array.isArray(o.colors)?o.colors:[]).filter(v=>HEX.test(v)),c1=cs[0]||'#1F3A5F',c2=cs[1]||'#7FB3D5';
  const g=x.createLinearGradient(0,0,0,H);g.addColorStop(0,c1);g.addColorStop(1,c2);x.fillStyle=g;x.fillRect(0,0,W,H);
  // 글자색은 바로 뒤 배경색에 맞춘다: 위쪽 글자는 첫 색, 맨 아래 문구는 둘째 색 기준.
  const ink=brightness(c1)>.6?'#1F1F1F':'#FFFFFF',footInk=brightness(c2)>.6?'#1F1F1F':'#FFFFFF';
  x.textBaseline='top';x.textAlign='center';x.fillStyle=ink;
  let y=150;
  x.font='bold 100px '+FONT;for(const l of wrapText(x,o.title||'포스터',W-M*2).slice(0,3)){x.fillText(l,W/2,y);y+=122}
  if(o.subtitle){y+=24;x.font='44px '+FONT;for(const l of wrapText(x,o.subtitle,W-M*2).slice(0,2)){x.fillText(l,W/2,y);y+=60}}
  const lines=(Array.isArray(o.lines)?o.lines:[]).filter(Boolean);
  x.font='bold 40px '+FONT;
  const wrapped=lines.map(l=>wrapText(x,l,W-M*2-120));
  x.font='28px '+FONT;const foot=o.footer?wrapText(x,o.footer,W-M*2).slice(0,4):[];
  const footTop=H-70-foot.length*40;
  if(wrapped.length){
    const ph=wrapped.reduce((a,b)=>a+b.length*56,0)+(wrapped.length-1)*22+80;
    let py=Math.max(y+60,Math.min(H*0.52,footTop-40-ph));
    roundRect(x,M,py,W-M*2,ph,32);x.fillStyle='rgba(255,255,255,0.9)';x.fill();
    x.fillStyle='#1F1F1F';x.font='bold 40px '+FONT;let ty=py+40;
    wrapped.forEach((ls,i)=>{for(const l of ls){x.fillText(l,W/2,ty);ty+=56}ty+=22});
  }
  if(foot.length){x.fillStyle=footInk;x.globalAlpha=.9;x.font='28px '+FONT;let fy=footTop;for(const l of foot){x.fillText(l,W/2,fy);fy+=40}x.globalAlpha=1}
  return c;
}
function canvasOf(o){return o.type==='flow'?drawFlow(o):drawPoster(o)}
const previewCache=new WeakMap();
function pngData(o){if(!previewCache.has(o))previewCache.set(o,canvasOf(o).toDataURL('image/png'));return previewCache.get(o)}

// ---- 공개 기능 ----
function kindOf(i){return (LESSON_FILES[i]||{}).kind||null}
function sample(i){const s=(window.LabSamples||[])[i];return s?JSON.parse(JSON.stringify(s)):null}
// 미리보기용 간단 계산: 셀 참조(B2), + - * / ( ), SUM/AVERAGE/MIN/MAX(범위). 못 풀면 수식 그대로 둔다.
function calcRows(rows){
  const col=s=>s.split('').reduce((n,ch)=>n*26+ch.charCodeAt(0)-64,0)-1;
  const memo={},busy={};
  const val=(r,c)=>{const k=r+','+c;if(k in memo)return memo[k];if(busy[k])throw 0;busy[k]=1;const raw=(rows[r]||[])[c];let v=raw;
    if(typeof raw==='string'&&raw.startsWith('='))v=evalF(raw.slice(1));else if(typeof raw==='string'&&raw.trim()!==''&&!isNaN(raw))v=Number(raw);
    busy[k]=0;return memo[k]=v};
  const num=v=>typeof v==='number'?v:(v===''||v==null?0:(isNaN(v)?(()=>{throw 0})():Number(v)));
  const range=(a,b)=>{const m1=a.match(/^([A-Z]+)(\d+)$/),m2=b.match(/^([A-Z]+)(\d+)$/);const out=[];for(let r=Math.min(+m1[2],+m2[2]);r<=Math.max(+m1[2],+m2[2]);r++)for(let c=Math.min(col(m1[1]),col(m2[1]));c<=Math.max(col(m1[1]),col(m2[1]));c++){const v=val(r-1,c);if(typeof v==='number')out.push(v);else if(typeof v==='string'&&v.trim()!==''&&!isNaN(v))out.push(Number(v))}return out};
  const FN={SUM:a=>a.reduce((s,x)=>s+x,0),AVERAGE:a=>a.length?a.reduce((s,x)=>s+x,0)/a.length:0,MIN:a=>a.length?Math.min(...a):0,MAX:a=>a.length?Math.max(...a):0};
  function evalF(f){
    let s=f.toUpperCase().replace(/\s+/g,'');
    s=s.replace(/(SUM|AVERAGE|MIN|MAX)\(([A-Z]+\d+):([A-Z]+\d+)\)/g,(_,fn,a,b)=>'('+FN[fn](range(a,b))+')');
    s=s.replace(/\$?([A-Z]+)\$?(\d+)/g,(_,c,r)=>'('+num(val(+r-1,col(c)))+')');
    if(!/^[\d.+\-*/()eE]+$/.test(s))throw 0;
    const v=Function('return ('+s+')')();if(typeof v!=='number'||!isFinite(v))throw 0;return Math.round(v*100)/100;
  }
  return rows.map((r,ri)=>r.map((c,ci)=>{if(typeof c==='string'&&c.startsWith('=')){try{return val(ri,ci)}catch{return c}}return c}));
}
function previewHTML(o){
  if(!o)return '';
  const e=escapeHtml,table=rows=>'<table>'+rows.map((r,i)=>'<tr>'+r.map(c=>'<'+(i?'td':'th')+'>'+e(c)+'</'+(i?'td':'th')+'>').join('')+'</tr>').join('')+'</table>';
  if(o.type==='hwpx')return '<div class="pv-doc"><h3>'+e(o.title)+'</h3>'+documentBlocks(o).map(b=>b.type==='table'?table(b.rows):b.type==='heading'?'<h4>'+e(b.text)+'</h4>':'<p>'+e(b.text)+'</p>').join('')+'</div>';
  if(o.type==='xlsx'){const rows=calcRows(o.rows||[]);return '<div class="pv-doc"><h3>'+e(o.title)+'</h3><div class="pv-scroll"><table class="pv-sheet">'+rows.map((r,i)=>'<tr>'+r.map(c=>{const t=i?'td':'th',n=typeof c==='number';return '<'+t+(n?' class="num"':'')+'>'+e(n?c.toLocaleString('ko-KR'):c)+'</'+t+'>'}).join('')+'</tr>').join('')+'</table></div></div>'}
  if(o.type==='pptx')return '<div class="pv-slides">'+(o.slides||[]).map((s,i)=>{const body=Array.isArray(s.body)?'<ul>'+s.body.map(x=>{const t=x&&typeof x==='object'?x.text:x,lv=x&&typeof x==='object'&&Number(x.level)>0?' class="sub"':'';return '<li'+lv+'>'+e(t)+'</li>'}).join('')+'</ul>':s.body?'<p>'+e(s.body)+'</p>':'';return '<div class="pv-slide'+(i?'':' cover')+'"><span class="pv-num">'+(i+1)+'</span><strong>'+e(s.title)+'</strong>'+body+'</div>'}).join('')+'</div>';
  if(o.type==='flow'||o.type==='poster')return '<img class="pv-img" alt="'+e(o.title)+' 그림 미리보기" src="'+pngData(o)+'">';
  if(o.type==='html')return '<iframe class="pv-frame" sandbox="allow-scripts" title="웹페이지 미리보기" srcdoc="'+e(o.html)+'"></iframe>';
  return '';
}
function safeName(t){return (String(t||'').replace(/[\\/:*?"<>|\u0000-\u001f]/g,'_').trim().slice(0,40)||'결과물')}
async function make(o){
  const ext=o&&EXT[o.type];if(!ext)throw new Error('unknown type');
  let blob;
  if(o.type==='hwpx'){await need('jszip');blob=await buildHwpx(o)}
  else if(o.type==='xlsx'){await need('jszip');await need('xlsx');blob=new Blob([await buildXlsx(o)],{type:MIME.xlsx})}
  else if(o.type==='pptx'){await need('pptx');blob=new Blob([await buildPptx(pptxReady(o))],{type:MIME.pptx})}
  else if(o.type==='html')blob=new Blob([o.html||''],{type:MIME.html});
  else blob=await new Promise((ok,no)=>canvasOf(o).toBlob(b=>b?ok(b):no(new Error('png')),'image/png'));
  return {blob,name:safeName(o.title)+'.'+ext,label:LABELS[o.type]};
}
function downloadBlob(blob,name){const url=URL.createObjectURL(blob),a=document.createElement('a');a.href=url;a.download=name;a.rel='noopener';document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),60000)}
function tell(msg){if(typeof window.notify==='function')window.notify(msg);else alert(msg)}
const inKakao=()=>/KAKAOTALK/i.test(navigator.userAgent||'');
// 버튼 글자: "만드는 중…" → 끝나면 doneText(기본 "다시 받기"). 성공하면 true.
async function download(o,button,doneText='다시 받기'){
  if(button&&button.disabled)return false;
  const old=button?button.textContent:'';
  if(button){button.disabled=true;button.textContent='만드는 중…'}
  try{
    const r=await make(o);
    if(inKakao()){
      let file=null;try{file=new File([r.blob],r.name,{type:r.blob.type})}catch{}
      if(file&&navigator.canShare&&navigator.canShare({files:[file]})){try{await navigator.share({files:[file],title:r.name})}catch(e){if(e&&e.name==='AbortError'){if(button)button.textContent=old;return false}throw e}}
      else{tell(KAKAO_MSG);if(button)button.textContent=old;return false}
    }else downloadBlob(r.blob,r.name);
    if(button)button.textContent=doneText;
    return true;
  }catch(e){console.error(e);tell(e&&e.userMessage||BUILD_FAIL);if(button)button.textContent=old;return false}
  finally{if(button)button.disabled=false}
}
// 웹페이지는 새 창에서도 sandbox 안에서만 실행한다 (앱 저장 공간에 접근하지 못하게).
function openHtml(o){
  const page='<!doctype html><html lang="ko"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>'+escapeHtml(o.title||'웹페이지')+'</title><style>html,body{margin:0;height:100%}iframe{display:block;border:0;width:100%;height:100%}</style><iframe sandbox="allow-scripts" title="'+escapeHtml(o.title||'웹페이지')+'" srcdoc="'+escapeHtml(o.html||'')+'"></iframe></html>';
  const url=URL.createObjectURL(new Blob([page],{type:'text/html;charset=utf-8'}));
  const w=window.open(url,'_blank');if(!w)tell('새 창을 열지 못했어요. 파일 내려받기를 눌러 주세요.');
  setTimeout(()=>URL.revokeObjectURL(url),60000);
}

window.LabFiles={LESSON_FILES,LABELS,HELP,kindOf,sample,previewHTML,make,download,openHtml};
})();
