// 마이 AI 랩 수업별 준비된 예시 파일 (window.LabSamples)
// 순서는 index.html lessons와 같다. AI에 연결하지 못할 때와 "예시 파일 받기"에서 쓴다.
// 형식은 worker.js SYSTEM_PROMPT의 파일 형식과 같다 (hwpx/pptx/xlsx/html/flow/poster).
window.LabSamples=[
// 1.1 AI 기본 사용법
{type:'hwpx',title:'나의 첫 질문 카드',blocks:[
  {type:'paragraph',text:'AI에게 처음 해 본 질문과, 조건을 더해 고친 질문을 비교해 봐요.'},
  {type:'heading',text:'처음 질문'},
  {type:'paragraph',text:'AI 수업 소개글 써줘.'},
  {type:'heading',text:'고친 질문'},
  {type:'paragraph',text:'강릉에 사는 50대 주민에게 AI 수업을 소개하고 싶어. 처음 배우는 사람도 편하게 느끼도록 소개글을 3문장으로 써줘. 어려운 용어는 빼줘.'},
  {type:'heading',text:'질문에 넣은 조건'},
  {type:'table',rows:[['구분','내용'],['대상','강릉에 사는 50대 주민'],['목적','AI 수업을 편하게 소개하기'],['형식','3문장, 쉬운 말']]},
  {type:'heading',text:'AI 답변'},
  {type:'paragraph',text:'AI가 처음이어도 괜찮아요. 글을 쓰고 사진으로 이야기를 만드는 일을 함께 배워요. 강릉 이웃들과 천천히, 내 속도로 시작해 보세요.'}
]},
// 1.2 AI 윤리·개인정보·정보 검증
{type:'hwpx',title:'정보 확인 체크리스트',blocks:[
  {type:'paragraph',text:'AI로 강릉 행사 안내문을 만들기 전에 하나씩 확인하고 □에 표시해요.'},
  {type:'heading',text:'개인정보'},
  {type:'table',rows:[['확인 항목','확인 방법','확인'],['연락처·주소를 지웠나요','안내문에 개인 전화번호가 없는지 읽어 보기','□'],['얼굴 사진 동의를 받았나요','사진 속 사람에게 사용 동의 받기','□']]},
  {type:'heading',text:'사실 확인'},
  {type:'table',rows:[['확인 항목','확인 방법','확인'],['주최 기관이 맞나요','기관 홈페이지 공지와 비교하기','□'],['날짜·장소가 맞나요','공식 안내문과 한 번 더 대조하기','□']]},
  {type:'heading',text:'저작권'},
  {type:'table',rows:[['확인 항목','확인 방법','확인'],['이미지를 써도 되나요','이미지 이용 조건 읽어 보기','□'],['출처를 적었나요','필요하면 아래에 출처 표기하기','□']]}
]},
// 1.3 텍스트
{type:'hwpx',title:'강릉 바다 산책 소개글',blocks:[
  {type:'heading',text:'소개글'},
  {type:'paragraph',text:'파도 소리에 발걸음을 맞추고, 바닷바람에 잠깐 마음을 쉬어 보세요. 강릉의 바다는 서두르지 않는 하루와 잘 어울립니다.'},
  {type:'heading',text:'말투별 홍보 문구 비교'},
  {type:'table',rows:[['말투','홍보 문구'],['따뜻하게','당신의 하루에 파도 한 줄을 선물해요'],['짧게','오늘은 바다 쪽으로'],['정중하게','강릉 바다에서 편안한 산책을 즐겨 보시기 바랍니다'],['친근하게','천천히 걸어도 좋은 강릉, 같이 걸어요']]},
  {type:'paragraph',text:'운영시간이나 가격처럼 바뀌는 정보는 직접 확인한 뒤 넣어 주세요.'}
]},
// 1.4 이미지
{type:'poster',title:'바다 곁의 하루, 강릉',subtitle:'카드뉴스 표지 시안',lines:['파도 소리 따라 천천히 걷기','바닷가 산책길 추천','이번 주말, 강릉에서 쉬어 가요'],colors:['#1F4E79','#F3E9D2'],footer:'이미지 요청문: 완만한 파도와 해변 산책길을 그린 단순한 일러스트, 짙은 바다색과 크림색, 위쪽에 제목을 넣을 넓은 여백'},
// 1.5 음악
{type:'hwpx',title:'강릉 AI 배움 모임 홍보송',blocks:[
  {type:'heading',text:'노래 방향'},
  {type:'table',rows:[['항목','내용'],['분위기','밝고 따뜻하게'],['빠르기','조금 빠르게, 손뼉 리듬'],['길이','약 30초'],['악기','어쿠스틱 기타, 손뼉']]},
  {type:'heading',text:'1절'},
  {type:'paragraph',text:'오늘 처음 만나도 괜찮아\n작은 질문 하나로 시작해'},
  {type:'heading',text:'후렴'},
  {type:'paragraph',text:'함께 배워요, 함께 만들어요\n강릉에서 우리 꿈을 그려요'},
  {type:'heading',text:'2절'},
  {type:'paragraph',text:'어제는 몰랐던 새로운 길\n이웃과 나란히 걸어가요'},
  {type:'heading',text:'후렴'},
  {type:'paragraph',text:'함께 배워요, 함께 만들어요\n강릉에서 우리 꿈을 그려요'}
]},
// 1.6 영상
{type:'pptx',title:'강릉 바다 산책 15초 영상',slides:[
  {title:'강릉 바다 산책 15초 영상',body:'세로 영상 장면 구성표 · 3장면'},
  {title:'장면 1 (0~5초)',body:[{text:'화면: 파도가 들어오는 해변',level:0},{text:'자막: "잠깐, 쉬어가요"',level:0},{text:'움직임: 천천히 확대',level:1}]},
  {title:'장면 2 (5~10초)',body:[{text:'화면: 바다 곁 산책길',level:0},{text:'자막: "나만의 속도로"',level:0},{text:'움직임: 옆으로 이동',level:1}]},
  {title:'장면 3 (10~15초)',body:[{text:'화면: 수평선',level:0},{text:'자막: "오늘의 목적지, 강릉"',level:0},{text:'움직임: 부드럽게 어두워짐',level:1}]}
]},
// 1.7 종합
{type:'pptx',title:'작은 고양이, 바다를 만나다',slides:[
  {title:'작은 고양이, 바다를 만나다',body:'4쪽 동화책 구성'},
  {title:'1쪽',body:[{text:'고양이는 멀리서 들리는 파도 소리를 따라가요.',level:0},{text:'그림: 골목 끝의 작은 고양이',level:1}]},
  {title:'2쪽',body:[{text:'눈앞에 넓은 바다가 펼쳐져요.',level:0},{text:'그림: 바다를 바라보는 뒷모습',level:1}]},
  {title:'3쪽',body:[{text:'모래 위에 작은 발자국을 남겨요.',level:0},{text:'그림: 발자국과 조개',level:1}]},
  {title:'4쪽',body:[{text:'내일도 만나자고 바다에 인사해요.',level:0},{text:'그림: 노을 속 고양이',level:1}]}
]},
// 2.1 제미나이 노트북
{type:'hwpx',title:'노트북LM 질문 목록',blocks:[
  {type:'paragraph',text:'강릉 소개 자료를 넣었다고 생각하고 물어볼 질문이에요.'},
  {type:'table',rows:[['번호','질문','확인할 출처'],['1','자료에 나오는 주요 장소는 어디인가요?','장소가 나온 쪽'],['2','가족 방문객에게 알맞은 내용은 무엇인가요?','관련 문단'],['3','3분 발표의 핵심은 무엇인가요?','요약 근거 문장'],['4','두 사람이 나누는 팟캐스트로 구성하면?','인용된 부분'],['5','자료에서 확인할 수 없는 정보는 무엇인가요?','없음 표시']]},
  {type:'heading',text:'출처 확인 방법'},
  {type:'paragraph',text:'답변 옆의 인용 번호를 눌러 원문 문장과 비교해요. 원문에 없는 내용은 "확인 필요"라고 적어 둬요.'}
]},
// 2.2 구글 스티치
{type:'hwpx',title:'강릉 소개 홈페이지 디자인 요청서',blocks:[
  {type:'heading',text:'누구를 위한 화면인가요'},
  {type:'paragraph',text:'강릉을 처음 방문하는 성인이 바다와 볼거리를 빠르게 알 수 있는 화면이에요.'},
  {type:'heading',text:'화면 구성'},
  {type:'table',rows:[['순서','내용'],['첫 화면','바다 사진과 "천천히 만나는 강릉"'],['소개','강릉을 한 문단으로 소개'],['장소 카드','바다·시장·숲길 카드 3개'],['방문 전 확인','교통·운영시간은 공식 안내 확인']]},
  {type:'heading',text:'모양과 글씨'},
  {type:'paragraph',text:'바다색과 밝은 배경, 큰 본문 글씨, 넓은 버튼을 써 주세요.'},
  {type:'heading',text:'휴대폰 화면'},
  {type:'paragraph',text:'카드를 한 줄에 하나씩 놓고, 메뉴는 꼭 필요한 것만 남겨 주세요.'}
]},
// 2.3 Make
{type:'flow',title:'강릉 게시판 새 글 자동 정리',steps:[
  {text:'매일 오전 9시 실행',note:'예약 실행'},
  {text:'새 글 불러오기',note:'공식 RSS나 API를 먼저 사용'},
  {text:'중복 확인',note:'원문 링크로 이미 저장했는지 검색'},
  {text:'새 글만 노션에 저장',note:'제목·게시일·원문 링크·수집 시각'},
  {text:'실패하면 알림',note:'오류를 기록하고 관리자에게 알림'}
]},
// 2.4 한글 사업계획서
{type:'hwpx',title:'강릉 주민 AI 교육·실습 웹앱 사업계획서(초안)',blocks:[
  {type:'heading',text:'1. 사업 개요'},
  {type:'paragraph',text:'강릉 30~60대 주민이 AI를 쉽게 배우고 바로 실습하도록 수업 안내와 실습 화면을 한곳에서 제공합니다.'},
  {type:'heading',text:'2. 문제'},
  {type:'paragraph',text:'AI에 관심은 있지만 어디서부터 시작할지 몰라 첫 실습을 어려워하는 주민이 많습니다.'},
  {type:'heading',text:'3. 해결 방법'},
  {type:'paragraph',text:'기초·중급·고급 과정으로 나눈 전자책형 안내와 실습 화면을 만들고, 사용자 테스트로 화면을 고칩니다.'},
  {type:'heading',text:'4. 추진 일정'},
  {type:'table',rows:[['단계','내용','시기'],['준비','수업 내용 정리','확인 필요'],['제작','안내·실습 화면 만들기','확인 필요'],['시험','주민 사용자 테스트','확인 필요'],['개선','의견 반영 후 공개','확인 필요']]},
  {type:'heading',text:'5. 예산'},
  {type:'table',rows:[['항목','내용','금액'],['개발','웹앱 제작','확인 필요'],['운영','AI 사용료·서버','확인 필요'],['교육','강사·교재','확인 필요']]},
  {type:'paragraph',text:'확인되지 않은 수치와 성과는 넣지 않았습니다. 금액과 일정은 담당 기관과 확인해 채워 주세요.'}
]},
// 2.5 PPT
{type:'pptx',title:'강릉 주민 AI 교육 웹앱 사업계획',slides:[
  {title:'강릉 주민 AI 교육 웹앱',body:'5분 사업계획 발표'},
  {title:'문제: 배우고 싶지만 시작이 어려워요',body:[{text:'AI에 관심은 많아요',level:0},{text:'어디서부터 할지 몰라요',level:0},{text:'시각자료: 주민 상황 사진',level:1}]},
  {title:'대상: 강릉 30~60대 주민',body:[{text:'AI를 처음 쓰는 주민',level:0},{text:'생활·일에 쓰고 싶은 주민',level:0},{text:'시각자료: 대상 요약 그림',level:1}]},
  {title:'해결: 설명과 실습을 한 화면에',body:[{text:'수업을 읽고 바로 AI에게 물어봐요',level:0},{text:'결과물을 파일로 받아요',level:0},{text:'시각자료: 화면 시안',level:1}]},
  {title:'실행: 만들고, 시험하고, 고쳐요',body:[{text:'제작 → 주민 테스트 → 개선',level:0},{text:'일정은 확인 후 채우기',level:1},{text:'시각자료: 일정표',level:1}]},
  {title:'기대: 일상 속 AI 활용',body:[{text:'첫 실습의 부담이 줄어요',level:0},{text:'생활·일에 쓸 결과물이 생겨요',level:0},{text:'시각자료: 활용 사례',level:1}]}
]},
// 2.6 엑셀
{type:'xlsx',title:'AI 교육 견적서(가상 예시)',rows:[
  ['품목','수량','단가','금액'],
  ['교재',10,5000,'=B2*C2'],
  ['실습 자료',10,3000,'=B3*C3'],
  ['강의',2,100000,'=B4*C4'],
  ['다과',10,2000,'=B5*C5'],
  ['합계','','','=SUM(D2:D5)'],
  ['※ 모두 가상 값이에요. 실제 금액과 세금은 담당자와 확인하세요.','','','']
]},
// 2.7 노션·구글 드라이브
{type:'xlsx',title:'수업 자료실 정리표',rows:[
  ['폴더','넣을 자료','파일 이름 규칙','보기 권한','편집 권한'],
  ['01_기초','기초 수업 자료','날짜_수업번호_제목_버전','수강생','담당 강사'],
  ['02_중급','중급 수업 자료','날짜_수업번호_제목_버전','수강생','담당 강사'],
  ['03_고급','고급 수업 자료','날짜_수업번호_제목_버전','수강생','담당 강사'],
  ['04_결과물','수강생 결과물','날짜_이름대신번호_제목','수강생','관리자'],
  ['노션 목록','수업명·단계·설명·원본 링크','수업번호_수업명','수강생','관리자'],
  ['확인 방법','로그아웃 창에서 공유 링크 열어 보기','','','']
]},
// 3.1 브랜드
{type:'pptx',title:'바다 수제 비누 브랜드 기획안',slides:[
  {title:'바다 수제 비누 브랜드 기획안',body:'강릉 바다에서 영감을 받은 가상의 브랜드'},
  {title:'이름 후보',body:[{text:'물결담',level:0},{text:'바다한조각',level:0},{text:'해온',level:0},{text:'쓰기 전에 상표가 겹치는지 확인',level:1}]},
  {title:'브랜드 문장',body:[{text:'일상에 잠깐의 바다를',level:0},{text:'말투: 차분하고 다정하게',level:1}]},
  {title:'색과 로고 방향',body:[{text:'색: 바다 청록, 모래 베이지',level:0},{text:'로고: 물결 선 하나와 단정한 글자',level:0}]},
  {title:'제품 사진 방향',body:[{text:'밝은 배경, 자연광',level:0},{text:'과장 없는 질감',level:0},{text:'확인 안 된 효능은 쓰지 않기',level:1}]}
]},
// 3.2 상품페이지
{type:'html',title:'물결담 바다 비누',html:'<!doctype html><html lang="ko"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>물결담 바다 비누</title><style>body{margin:0;font:18px/1.7 "Malgun Gothic","Apple SD Gothic Neo",sans-serif;color:#1f1f1f;background:#fbf8f2}header{background:linear-gradient(160deg,#1f6f78,#9fd3c7);color:#fff;padding:48px 20px;text-align:center}h1{margin:0 0 8px;font-size:32px}main{max-width:640px;margin:0 auto;padding:20px}.card{background:#fff;border-radius:16px;padding:18px 20px;margin:14px 0;box-shadow:0 2px 8px rgba(0,0,0,.06)}h2{font-size:22px;margin:0 0 6px;color:#1f6f78}.note{font-size:15px;color:#666}</style></head><body><header><h1>물결담 바다 비누</h1><p>일상에 잠깐의 바다를</p></header><main><section class="card"><h2>제품 소개</h2><p>강릉 바다의 색을 담은 가상의 수제 비누예요. 하루를 마치고 손을 씻는 순간, 잠깐 바닷가를 걷는 기분을 느껴 보세요.</p></section><section class="card"><h2>특징 1 · 바다 색</h2><p>청록과 모래색 두 겹으로 만들었어요.</p></section><section class="card"><h2>특징 2 · 순한 향</h2><p>향을 세지 않게 맞췄어요.</p></section><section class="card"><h2>특징 3 · 손에 맞는 크기</h2><p>작고 둥글어 쥐기 편해요.</p></section><section class="card"><h2>문의</h2><p>가게에 직접 방문하거나 안내된 문의 창구를 이용해 주세요.</p><p class="note">이 페이지는 수업용 가상 예시예요. 가격·성분·배송은 실제 확인한 정보로 바꿔 주세요.</p></section></main></body></html>'},
// 3.3 생활 웹앱
{type:'html',title:'준비물 체크리스트',html:'<!doctype html><html lang="ko"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>준비물 체크리스트</title><style>body{margin:0;font:19px/1.6 "Malgun Gothic","Apple SD Gothic Neo",sans-serif;color:#1f1f1f;background:#f5f8fb}main{max-width:560px;margin:0 auto;padding:20px}h1{font-size:28px;margin:8px 0 16px;color:#1f3a5f}.row{display:flex;gap:8px}input{flex:1;min-width:0;font:inherit;padding:12px;border:2px solid #9fb3c8;border-radius:12px}button{font:inherit;min-height:52px;padding:0 18px;border:0;border-radius:12px;background:#1f3a5f;color:#fff}ul{list-style:none;padding:0;margin:16px 0}li{display:flex;align-items:center;gap:10px;background:#fff;border-radius:12px;padding:10px 12px;margin:8px 0}li span{flex:1;overflow-wrap:anywhere}li.done span{text-decoration:line-through;color:#888}li button{min-height:44px;padding:0 12px;font-size:16px}li .del{background:#c0392b}#left{font-weight:bold}#msg{color:#c0392b;min-height:1.6em}</style></head><body><main><h1>준비물 체크리스트</h1><div class="row"><input id="name" placeholder="준비물 이름" maxlength="40" aria-label="준비물 이름"><button id="add">추가</button></div><p id="msg"></p><ul id="list"></ul><p>남은 준비물: <span id="left">0</span>개</p></main><script>var items=[{t:"물병",d:false},{t:"모자",d:false}];var $=function(id){return document.getElementById(id)};function draw(){var ul=$("list");ul.innerHTML="";items.forEach(function(it,i){var li=document.createElement("li");if(it.d)li.className="done";var s=document.createElement("span");s.textContent=it.t;var b=document.createElement("button");b.textContent=it.d?"되돌리기":"완료";b.onclick=function(){it.d=!it.d;draw()};var x=document.createElement("button");x.className="del";x.textContent="삭제";x.onclick=function(){items.splice(i,1);draw()};li.append(s,b,x);ul.append(li)});$("left").textContent=items.filter(function(it){return !it.d}).length}function add(){var v=$("name").value.trim();if(!v){$("msg").textContent="준비물 이름을 적어 주세요.";return}$("msg").textContent="";items.push({t:v,d:false});$("name").value="";draw()}$("add").onclick=add;$("name").onkeydown=function(e){if(e.key==="Enter")add()};draw();</script></body></html>'},
// 3.4 AI API 연결
{type:'flow',title:'AI 연결 구조도',steps:[
  {text:'브라우저에서 질문',note:'화면에는 키를 넣지 않아요'},
  {text:'서버가 요청 확인',note:'글자 수와 1분 요청 횟수 확인'},
  {text:'서버가 AI 호출',note:'키는 서버 비밀 환경변수에만'},
  {text:'사용량 기록',note:'요청별 비용·하루 한도·전체 예산'},
  {text:'답을 화면에 표시',note:'실패하면 쉬운 말로 안내'}
]},
// 3.5 공공데이터
{type:'hwpx',title:'강릉 교육·행사 정보 찾기 서비스 기획서',blocks:[
  {type:'heading',text:'해결할 불편'},
  {type:'paragraph',text:'강릉의 교육·행사 정보가 여러 곳에 흩어져 있어 주민이 한 번에 찾기 어려워요.'},
  {type:'heading',text:'필요한 데이터 항목'},
  {type:'table',rows:[['항목','설명'],['제목','교육·행사 이름'],['장소·대상','어디서, 누가 참여하는지'],['기간','시작일과 종료일'],['신청 링크·출처','원문 주소와 제공 기관']]},
  {type:'heading',text:'검색 조건'},
  {type:'paragraph',text:'날짜, 대상, 분야로 찾을 수 있게 해요.'},
  {type:'heading',text:'출처와 갱신일 표시'},
  {type:'paragraph',text:'모든 정보에 원문 링크와 마지막 확인일을 함께 보여줘요. 종료 여부는 주최 기관 원문에서 최종 확인해요.'},
  {type:'heading',text:'정보가 없을 때 안내'},
  {type:'paragraph',text:'"조건을 넓혀 다시 찾아보세요."라고 안내해요. 실제 데이터 제공 여부와 호출 제한은 해당 기관에 확인이 필요해요.'}
]},
// 3.6 GitHub·Cloudflare 배포
{type:'hwpx',title:'배포 체크리스트',blocks:[
  {type:'paragraph',text:'단일 HTML 웹앱을 공개하기 전과 후에 하나씩 확인해요.'},
  {type:'table',rows:[['단계','확인할 일','확인'],['등록 전','비밀키·개인정보가 없는지, 라이선스를 정했는지','□'],['GitHub','index.html과 README, 변경 기록을 올렸는지','□'],['Cloudflare','프로젝트 연결과 배포 설정을 확인했는지','□'],['배포 후','실제 주소·휴대폰 화면·링크·오류를 점검했는지','□'],['되돌리기','직전 정상 버전과 되돌리는 방법을 적어 뒀는지','□']]},
  {type:'paragraph',text:'이 체크리스트는 실제 등록이나 배포를 대신하지 않아요.'}
]},
// 3.7 사용자 테스트
{type:'xlsx',title:'사용자 테스트 기록지',rows:[
  ['과제','성공 여부','막힌 곳','도움 요청','사용자 의견','고칠 점'],
  ['1. 한글 사업계획서 수업 찾기','','','','',''],
  ['2. 예시 질문을 고쳐서 보내기','','','','',''],
  ['3. 답을 읽고 다음 수업으로 가기','','','','',''],
  ['고칠 순서','진행 불가 → 헷갈림 → 보기 불편','','','','']
]},
// 3.8 선택 심화
{type:'hwpx',title:'심화 프로젝트 계획',blocks:[
  {type:'heading',text:'고른 분야'},
  {type:'paragraph',text:'피지컬 AI: 밝기에 반응하는 LED 만들기'},
  {type:'heading',text:'목표'},
  {type:'paragraph',text:'방이 어두워지면 LED가 켜지게 해요.'},
  {type:'heading',text:'준비물'},
  {type:'table',rows:[['준비물','용도'],['보드(예: 아두이노)','프로그램 실행'],['밝기 센서','주변 밝기 읽기'],['LED와 저항','불 켜기'],['USB 케이블','컴퓨터 연결']]},
  {type:'heading',text:'안전 확인'},
  {type:'paragraph',text:'연결을 바꿀 때는 먼저 전원을 뽑아요. 선이 서로 닿지 않는지 확인해요.'},
  {type:'heading',text:'첫 결과물과 시험 방법'},
  {type:'paragraph',text:'센서 값을 화면에 띄우고, 손으로 센서를 가렸을 때 LED가 켜지는지 확인해요.'}
]}
];
