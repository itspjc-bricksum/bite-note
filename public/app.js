import {methods,preparation,validPrep} from './prep.mjs'
const $=s=>document.querySelector(s), modal=$('dialog')
const cloud=location.protocol==='https:'
const db=await fetch('/data').then(r=>{
 if(!r.ok)throw Error('HTTP '+r.status)
 return r.json()
}).catch(error=>{
 $('main').innerHTML='<section class="panel">기록을 불러오지 못했어요. <a href="/">다시 열기</a></section>'
 throw error
})
const esc=s=>String(s??'').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('"','&quot;')
const day=86400000, dateKey=t=>new Date(t).toISOString().slice(0,10)
const today=new Date().toLocaleDateString('sv-SE',{timeZone:'Asia/Seoul'})
const dow=d=>'일월화수목금토'[new Date(d).getUTCDay()]
let selected=today,month=false,page=0
const paths={
 cal:'M5 5h14q2 0 2 2v12q0 2-2 2H5q-2 0-2-2V7q0-2 2-2M7 3v4m10-4v4M3 10h18m-13 5h2m4 0h2',
 book:'M12 6Q7 3 2 5v15q5-2 10 1 5-3 10-1V5q-5-2-10 1v15',
 heart:'M12 21 3 12C-2 5 7-1 12 6c5-7 14-1 9 6Z',
 gear:'M9 4l1-2h4l1 2 3 1 2 0 2 4-2 2v2l2 2-2 4-3-1-2 2-1 2h-4l-1-2-3-2-2 1-2-4 2-2v-2L2 9l2-4 3 1ZM16 12a4 4 0 1 1-8 0 4 4 0 1 1 8 0',
 plus:'M5 12h14M12 5v14',left:'m15 6-6 6 6 6',right:'m9 6 6 6-6 6',close:'M6 6l12 12M18 6 6 18',
 edit:'M4 16 16 4q2-2 4 0t0 4L8 20l-5 1zM14 6l4 4',
 shield:'M12 2q4 3 9 3 1 12-9 17Q2 17 3 5q5 0 9-3Zm-4 10 3 3 5-6',
 check:'m5 12 5 5L20 7',copy:'M9 9h12v12H9zM5 15H3V3h12v2',
 leaf:'M4 20 15 9M6 18C-1 3 15 7 21 2q1 21-15 16Z',
 list:'M5 4h14v17H5zM9 9h6m-6 5h6'
}
const icon=k=>`<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${paths[k]}"/></svg>`
const button=(a,label,cl='',title='')=>`<button type="button" data-act="${esc(a)}" class="${cl}" ${title?'aria-label="'+esc(title)+'" title="'+esc(title)+'"':''}>${label}</button>`
const foods='쌀미음 오트밀 소고기 애호박 청경채 브로콜리 단호박 당근 양배추 오이 우유 땅콩 밀 달걀 사과 닭고기'.split(' ')
const emoji={시금치:'🥬',양파:'🧅',감자:'🥔',고구마:'🍠',가지:'🍆',토마토:'🍅',흰살생선:'🐟',연어:'🐟',딸기:'🍓',바나나:'🍌',치즈:'🧀',콩:'🫘',아보카도:'🥑',파프리카:'🫑',두부:'◻️',새송이버섯:'🍄',표고버섯:'🍄'}
const norm=x=>({'쌀':'쌀미음','계란':'달걀','달걀 노른자':'달걀','노른자':'달걀'}[x]??x)
function pic(x){
 const n=foods.indexOf(norm(x))
 return n<0?`<i>${Object.hasOwn(emoji,x)?emoji[x]:'🌱'}</i>`:`<i style="background-position:${n%4*100/3}% ${Math.floor(n/4)*100/3}%"></i>`
}
const art=n=>`<i class="art a${n}"></i>`
const names=m=>Object.keys(m.items)
const meals=d=>db.meals.filter(m=>m.date===d)
const allFoods=()=>[...new Set([...foods,...db.meals.flatMap(names),...db.combos.flat(),...db.good.flat(),...db.bad.flat()].map(norm))]
const matches=(arr,list)=>arr.filter(pair=>pair.every(x=>list.includes(norm(x))))
const warning=x=>db.status[norm(x)]==='반응 의심'||db.meals.some(m=>m.reaction==='반응 의심'&&names(m).includes(norm(x)))
function advice(list){
 const warnings=list.filter(warning)
 const bad=matches(db.bad,list).map(p=>p.join(' + '))
 const good=matches(db.good,list).map(p=>p.join(' + ')).filter(x=>!bad.includes(x))
 const notes=[]
 const nitrate=list.filter(x=>'시금치 무 당근 청경채 케일 비트'.split(' ').includes(x))
 if(nitrate.length>1)notes.push('가족 기준 · 한 끼에 한 가지만 선택하기 · '+nitrate.join(', '))
 if(warnings.length)notes.push('반응 의심 기록이 있는 식단에 포함된 재료예요. 다시 먹이기 전 의료진과 상담하세요. '+warnings.join(', '))
 if(bad.length)notes.push('가족 주의 조합 · '+bad.join(', '))
 const crucifers=list.filter(x=>'브로콜리 양배추 배추 무 청경채 콜리플라워 케일'.split(' ').includes(x))
 if(crucifers.length>1)notes.push('가족 기준 · 배추과 채소가 겹쳐요. '+crucifers.join(', '))
 return {good,notes}
}
function menu(m){
 if(m.title)return esc(m.title)
 const a=names(m)
 if(m.kind==='미진행')return '이유식 미진행'
 if(m.kind==='간식'||a.length<2||!a.some(x=>['오트밀','쌀미음'].includes(x)))return esc(a.join(' · '))
 return esc([a.find(x=>['닭고기','소고기','흰살생선'].includes(x)),a.length>3?'채소':'',a.includes('오트밀')?'오트밀죽':a.includes('쌀미음')?'쌀죽':a.slice(-2).join(' · ')].filter(Boolean).join(' '))
}
const tabs=['식단 캘린더','재료 도감','음식 궁합','먹방 일지']
function render(){
 const now=new Date(today),birth=new Date(db.birth),age=Math.floor((now-birth)/day)
 const months=(now.getUTCFullYear()-birth.getUTCFullYear())*12+now.getUTCMonth()-birth.getUTCMonth()-(now.getUTCDate()<birth.getUTCDate()?1:0)
 $('header').innerHTML=`<div class="wrap bar"><button data-act="home" class="brand"><svg viewBox="0 0 50 48"><path fill="#ff894a" stroke="none" d="M3 18Q2 39 20 41h10q16-3 17-23Z"/><path stroke="#ff894a" stroke-width="4" d="M3 18h44M30 18 42 4"/><path stroke="#fff" stroke-width="3" d="M15 26v1m19-1v1m-13 3q3 5 7 0"/><path stroke="#82ac65" stroke-width="4" d="M21 12q-2-6-8-6 1 4 8 6 3-7 7-8"/></svg>한입노트</button>
 <nav>${tabs.map((t,i)=>button('tab:'+i,icon(['cal','book','heart','list'][i])+t,page===i?'active':'')).join('')}</nav>
 <div class="profile">${art(1)}<b>${esc(db.name)}</b><small>${months}개월 · D+${age}</small>${button('settings',icon('gear'),'','설정 및 백업')}</div></div>`
 $('main').innerHTML=page===0?calendar():page===1?library():page===2?guide():journal()
}
function calendar(){
 const [year,mo,num]=selected.split('-').map(Number)
 const first=Date.parse(month?selected.slice(0,8)+'01':selected)
 const start=first-((new Date(first).getUTCDay()+6)%7)*day
 const count=month?Math.ceil((Date.UTC(year,mo,1)-start)/day/7)*7:7
 const cells=Array.from({length:count},(_,i)=>{
  const d=dateKey(start+i*day),ms=meals(d),a=ms.flatMap(names)
  const unique=[...new Set([...ms.flatMap(m=>m.tests),...a.slice(-3),...a])]
  const pics=unique.slice(0,3).map(x=>'<div>'+pic(x)+'<small>'+esc(x)+'</small></div>').join('')
  const extra=unique.slice(3).map(esc).join(' · ')
  return button('day:'+d,`<span>${dow(d)} <b>${+d.slice(-2)}</b></span><div class="pics">${pics|| (ms.length?'쉼':'')}</div>${extra?'<small class="extra">'+extra+'</small>':''}${unique.length>1?'<small class="more">+'+(unique.length-1)+'</small>':''}${ms.some(m=>m.tests.length)?'<em></em>':''}`, 'cell '+(d===selected?'chosen ':'')+(d===today?'today ':'')+(+d.slice(5,7)!==mo?'dim':''),d+' '+a.join(' '))
 }).join('')
 const ms=meals(selected)
 return `<section class="panel calendar"><div class="toolbar"><h1>${year}년 ${mo}월</h1>${button('prev',icon('left'),'','이전')}${button('next',icon('right'),'','다음')}${button('home','오늘','outline')}<div class="switch">${button('week','주간',month?'':'on')}${button('month','월간',month?'on':'')}</div>${button('add',icon('plus')+'식단 추가','primary')}</div>
 <div class="grid ${month?'month':''}">${cells}</div></section>
 <div class="columns"><div><div class="row heading"><h2>${mo}월 ${num}일 ${dow(selected)}요일</h2>${selected===today?'<span class="tag">오늘</span>':''}<span class="push muted">총 ${ms.filter(m=>names(m).length).length}끼</span>${button('add',icon('plus')+'식단 추가','primary')}</div>
 ${ms.map(card).join('')||'<section class="panel empty">'+art(0)+'아직 등록한 식단이 없어요.'+button('add','식단 추가','primary')+'</section>'}</div>
 <aside>${tip(ms)}${allergy()}</aside></div>`
}
function card(m){
 const id=db.meals.indexOf(m),snack=m.kind==='간식', total=Object.values(m.items).reduce((a,b)=>a+Number(b),0)
 const feedback=[m.rating,m.amount&&m.amount+'g 섭취',m.reaction,m.note].filter(Boolean).join(' · ')
 return `<article class="panel"><div class="row"><span class="tag ${snack?'green':''}">${esc(m.kind)}</span><b>${esc(m.time)}</b>${m.prep?'<small class="method">'+methods[m.prep.mode]+'</small>':''}${m.tests.length?'<small class="purple">'+esc(m.tests.join(', '))+' 테스트</small>':''}<div class="push">${button('copy:'+id,icon('copy'),'','식단 복사')}${button('edit:'+id,icon('edit'),'','식단 수정')}</div></div>
 <div class="dish">${snack&&names(m).includes('사과')?art(3):names(m).includes('소고기')?art(names(m).includes('단호박')?2:0):pic(names(m)[0])}<div><h2>${menu(m)} <small>${total?total+'g':''}</small></h2>
 <div class="chips">${names(m).map(x=>button('food:'+x,pic(x)+esc(x)+' <small>'+ (m.items[x]?m.items[x]+'g':'')+'</small>','chip')).join('')}</div></div></div>
 ${m.prep&&m.prep.mode!=='fresh'?'<div class="plan">'+prepInfo(m)+prepGuide+'</div>':''}
 <div class="feedback">${feedback?'<p>'+esc(feedback)+'</p>':''}${button('record:'+id,icon('edit')+(feedback?'기록 수정':'먹은 기록 남기기'),'record')}</div></article>`
}
function tip(ms){
 const tips=ms.map(m=>advice(names(m))),good=tips.filter(t=>!t.notes.length).flatMap(t=>t.good),notes=tips.flatMap(t=>t.notes)
 return `<section class="tip panel"><h3>${icon('leaf')} 식재료 궁합</h3>${art(1)}
 ${good.length?'<h2>'+esc(good[0])+'</h2><p>우리 집 추천 조합이에요!</p>':'<p>우리 집 식단표에 있는<br>재료 조합을 살펴보세요.</p>'}
 ${notes.map(n=>'<p class="warn">'+esc(n)+'</p>').join('')}
 ${button('tab:2','궁합 더보기'+icon('right'))}</section>`
}
function allergy(){
 return `<section class="panel allergy"><div class="row"><h3>${icon('shield')} 알레르기 테스트</h3>${button('tab:1','전체보기'+icon('right'),'push muted')}</div>
 ${Object.entries(db.status).map(([x,s])=>[x,warning(x)?'반응 확인':s]).map(([x,s])=>button('food:'+x,pic(x)+esc(x)+'<span class="push tag '+(s==='PASS'||s==='반응 없음'?'green':s==='반응 확인'?'':'neutral')+'">'+(s==='PASS'?icon('check')+'통과':esc(s))+'</span>','test')).join('')}</section>`
}
function library(){
 return `<h1>재료 도감</h1><p>식단에 넣은 횟수예요. 재료를 눌러 먹은 기록과 알레르기 상태를 확인하세요.</p><div class="library">${allFoods().map(x=>button('food:'+x,pic(x)+'<b>'+esc(x)+'</b><small>'+db.meals.filter(m=>names(m).includes(x)).length+'회 · '+esc(warning(x)?'반응 확인':db.status[x]||(db.tried.map(norm).includes(x)?'먹어봄':'미확인'))+'</small>','panel')).join('')}</div>`
}
function guide(){
 const show=arr=>arr.map(p=>button('combo:'+db.combos.indexOf(p),p.map(x=>pic(x)+esc(x)).join(' + '),'chip')).join('')
 const pairs=arr=>arr.map(p=>'<span class="chip">'+p.map(x=>pic(x)+esc(x)).join(' + ')+'</span>').join('')
 return `<h1>음식 궁합</h1><p>가족 엑셀에 적어둔 참고 기준으로, 의학적 금기나 안전 판정은 아니에요. 달걀과 시금치는 두 목록에 모두 있어요.</p>
 <section class="panel"><h3>함께 먹는 조합</h3><div class="chips">${pairs(db.good.filter((p,i,a)=>a.findIndex(q=>q.join()===p.join())===i))}</div>
 <h3>우리 집 주의 조합</h3><div class="chips">${pairs(db.bad)}</div>
 <p>두부나 렌틸콩의 철분 흡수에는 브로콜리 등 비타민 C가 풍부한 채소가 도움이 돼요. <a href="https://www.cdc.gov/infant-toddler-nutrition/vitamins-minerals/iron.html">CDC 자료</a></p></section>
 <section class="panel"><h3>식단표 속 메뉴 ${db.combos.length}가지</h3><p>조합을 눌러 ${selected} 식단에 추가하세요. 처음 먹는 재료는 한 번에 한 가지씩 시도하세요.</p><div class="chips">${show(db.combos)}</div></section>`
}
const history=list=>list.slice().sort((a,b)=>b.date.localeCompare(a.date)).map(m=>button('day:'+m.date,'<small>'+m.date+'</small><b>'+menu(m)+'</b><span>'+esc([m.rating,m.amount&&m.amount+'g 섭취',m.reaction,m.note].filter(Boolean).join(' · '))+'</span>','entry')).join('')||'<p>기록이 없어요.</p>'
function journal(){
 return '<h1>먹방 일지</h1><section class="panel">'+history(db.meals.filter(m=>m.note||m.rating||m.amount||m.reaction))+'</section>'
}
function open(title,html,save){
 modal.innerHTML=`<form><div class="row"><h2>${title}</h2>${button('close',icon('close'),'push','닫기')}</div>${html}${save?'<button class="primary save">저장하기</button>':''}</form>`
 $('dialog form').onsubmit=e=>{e.preventDefault();if(save)save(new FormData(e.target))}
 if(!modal.open)modal.showModal()
 modal.scrollTop=0
}
async function persist(meals,status=db.status,date){
 const save=$('.save')
 save.disabled=true
 try{
  const r=await fetch('/data',{method:'PUT',headers:{'Content-Type':'application/json'},body:JSON.stringify({version:db.version,meals,status})})
  if(r.status===401)throw Error('로그인이 만료됐어요. 새 탭에서 한입노트에 로그인한 후 이 창에서 다시 저장해 주세요.')
  if(r.status===413)throw Error('저장 용량을 초과했어요. 기존 기록은 그대로 유지됩니다.')
  if(!r.ok)throw Error(r.status===409?'다른 창에서 변경했어요. 새로고침 후 다시 시도하세요.':'저장에 실패했어요.')
  Object.assign(db,{meals,status,version:db.version+1})
  if(date){selected=date;page=0}
  modal.close();render()
 }catch(e){alert(e.message)}finally{save.disabled=false}
}
const select=(key,list,value)=>`<select name="${key}">${list.map(x=>`<option ${value===x?'selected':''}>${x}</option>`).join('')}</select>`
const safety='<p class="warn">의심 반응이 있으면 다시 먹이기 전 의료진과 상담하세요. 입술·혀가 갑자기 붓거나 호흡이 어렵다면 즉시 119에 연락하세요. <a href="https://www.nhs.uk/conditions/food-allergy/">NHS 안내</a></p>'
function foodDetail(x){
 const list=db.meals.filter(m=>names(m).includes(x))
 open(pic(x)+esc(x),`<label>알레르기 테스트 상태${select('status',['미확인','테스트 중','반응 없음','반응 의심',...(db.status[x]==='PASS'?['PASS']:[])],db.status[x])}</label><p>PASS는 기존 식단표에 표시한 결과예요. 앞으로의 안전을 보장하지 않아요.</p>${safety}<h3>식단과 반응 · ${list.length}회</h3>${history(list)}`,f=>persist(db.meals,{...db.status,[x]:f.get('status')}))
}
function record(id){
 const m=db.meals[id]
 open('먹은 기록 · '+m.date,`<h3>${menu(m)}</h3><label>실제로 먹은 양 (g)<input name="amount" type="number" min="0" step="0.1" value="${esc(m.amount)}"></label>
 <label>잘 먹었나요?${select('rating',['','잘 먹었어요','보통이에요','거부했어요'],m.rating)}</label>
 <label>이상 반응${select('reaction',['','반응 없음','관찰 중','반응 의심'],m.reaction)}</label>
 <label>메모<textarea name="note" placeholder="입맛, 증상과 나타난 시간 등을 적어주세요.">${esc(m.note)}</textarea></label>${safety}`,f=>persist(db.meals.map((v,i)=>i===+id?{...m,...Object.fromEntries(f)}:v)))
}
const prepGuide=`<details class="guide"><summary>냉동·해동할 때 확인해 주세요</summary>
<p>조리 후 빠르게 식혀 한 끼씩 밀봉해요. 쌀이 들어간 죽은 1시간 안에 식혀 바로 냉장 또는 냉동하세요.</p>
<p>큐브는 깨끗한 틀에 담아 덮고, 얼면 밀봉해 재료명과 날짜를 적어요. 냉동 1개월을 참고 기준으로 표시해요.</p>
<p>실온 대신 냉장실이나 전자레인지 해동 기능으로 완전히 해동하고 24시간 안에 사용하세요. 속까지 뜨겁게 한 번만 데워 골고루 섞은 뒤 식혀요. 먹다 남은 음식은 버리세요.</p>
<a href="https://www.nhs.uk/best-start-in-life/baby/weaning/safe-weaning/storing-and-reheating-food/" target="_blank" rel="noopener">NHS 보관·재가열</a> · <a href="https://www.sd.gov/wic?id=kb_article_view&sysparm_article=KB0042414" target="_blank" rel="noopener">미국 사우스다코타 WIC</a></details>`

function prepInfo(m) {
 if(!m.prep)return ''
 const {lines,warnings}=preparation(m)
 return lines.map(x=>'<div>'+esc(x)+'</div>').join('')+warnings.map(x=>'<p class="warn">'+esc(x)+'</p>').join('')
}

function plannedPrep() {
 const {mode,portions,frozenOn,cubes,thawedAt}=draft
 if(!mode || $('select[name=kind]').value!=='이유식')return
 if(mode==='fresh')return {mode}
 if(mode==='batch')return {mode,portions,frozenOn,thawedAt}
 return {mode,thawedAt,cubes:Object.fromEntries(names(draft).map(x=>[x,cubes[x]]))}
}

function updatePlan() {
 const preview=$('#preview')
 if(preview)preview.innerHTML=prepInfo({items:draft.items,prep:plannedPrep(),date:$('[name=date]').value,time:$('[name=time]').value})
}

function prepFields() {
 const box=$('#prep')
 if($('select[name=kind]').value!=='이유식'){box.innerHTML='';return}
 const {mode}=draft
 const frozen=mode==='batch'||mode==='cubes'
 const list=names(draft)
 for(const x of list)draft.cubes[x]??={size:10,frozenOn:''}
 box.innerHTML=`<h3>조리 방식</h3><div class="modes" role="group" aria-label="조리 방식">${Object.entries(methods).map(([k,v])=>button('mode:'+k, v,mode===k?'picked':'')).join('')}</div>
 ${mode==='batch'?`<div class="row"><label>소분 수 (팩)<input id="portions" type="number" min="1" step="1" required value="${draft.portions}"></label><label>죽 냉동일<input id="frozen" type="date" value="${draft.frozenOn}"></label></div>`:''}
 ${mode==='cubes'?`<p class="sub">한 끼에 필요한 큐브 수를 계산해요. 실제 큐브 한 개의 무게로 바꿔 주세요.</p>
 <div class="cube"><b>재료</b><b>1개 (g)</b><b>냉동일</b></div>${list.map(x=>`<div class="cube unit"><span>${esc(x)}</span><input type="number" aria-label="${esc(x)} 큐브 중량" min="0.1" step="0.1" required value="${draft.cubes[x].size}"><input type="date" aria-label="${esc(x)} 냉동일" value="${draft.cubes[x].frozenOn}"></div>`).join('')}`:''}
 ${frozen?`<label>해동 완료 시각 (선택 · 한국 시간)<input type="datetime-local" id="thaw" value="${draft.thawedAt}"></label>`:''}
 ${mode?'<div class="plan" id="preview" aria-live="polite"></div>':''}${frozen?prepGuide:''}`
 document.querySelectorAll('.modes button').forEach(b=>b.setAttribute('aria-pressed',String(b.classList.contains('picked'))))
 if(mode==='batch'){
  $('#portions').oninput=e=>{draft.portions=Number(e.target.value);updatePlan()}
  $('#frozen').oninput=e=>{draft.frozenOn=e.target.value;updatePlan()}
 }
 document.querySelectorAll('.unit').forEach((row,i)=>{
  const cube=draft.cubes[list[i]]
  row.querySelector('[type=number]').oninput=e=>{cube.size=Number(e.target.value);updatePlan()}
  row.querySelector('[type=date]').oninput=e=>{cube.frozenOn=e.target.value;updatePlan()}
 })
 if(frozen)$('#thaw').oninput=e=>{draft.thawedAt=e.target.value;updatePlan()}
 updatePlan()
}

let draft
function editor(m,id){
 const prep=m.prep
 draft={items:{...m.items},tests:[...m.tests],id,mode:prep?.mode??(id==null?'fresh':''),
  portions:prep?.mode==='batch'?prep.portions:3,frozenOn:prep?.mode==='batch'?prep.frozenOn:'',
  thawedAt:prep?.thawedAt||'',cubes:prep?.mode==='cubes'?structuredClone(prep.cubes):{}}
 open(id==null?'식단 추가':'식단 수정',`<div class="row"><label>날짜<input required type="date" name="date" value="${m.date}"></label><label>구분${select('kind',['이유식','간식','미진행'],m.kind)}</label><label>시간<input type="time" name="time" value="${esc(m.time)}"></label></div>
 <label>메뉴 이름<input name="title" value="${esc(m.title)}" placeholder="비워두면 자동으로 만들어요"></label>
 <h3>한 끼 재료와 중량</h3><div id="parts"></div><div class="row"><input id="new" list="options" placeholder="재료 검색 또는 직접 입력" maxlength="24"><datalist id="options">${allFoods().map(x=>'<option value="'+esc(x)+'">').join('')}</datalist>${button('ingredient','추가','outline')}</div>
 <div id="prep"></div><div id="advice"></div>${id==null?'':button('delete','식단 삭제','danger')}`,f=>{
  const data=Object.fromEntries(f)
  if((data.kind==='미진행')!==!names(draft).length)return alert('이유식과 간식에는 재료가 필요해요. 미진행은 재료를 모두 빼주세요.')
  if($('#new').value.trim())return alert('입력한 재료를 추가하거나 지워주세요.')
  const next=db.meals.slice()
  const status={...db.status}
  for(const x of draft.tests)status[x]??='미확인'
  const meal={...m,...data,items:draft.items,tests:draft.tests,prep:plannedPrep()}
  if(!validPrep(meal))return alert('냉동일은 해동일이나 식사일보다 늦을 수 없어요. 날짜와 분량을 확인해 주세요.')
  next[id??next.length]=meal
  persist(next,status,data.date)
 })
 $('#new').onkeydown=e=>{if(e.key==='Enter'){e.preventDefault();addIngredient()}}
 $('input[name=date]').oninput=parts
 $('input[name=time]').oninput=updatePlan
 $('select[name=kind]').onchange=prepFields
 parts()
}
function addIngredient(){
 const x=norm($('#new').value.trim())
 if(!x||typeof x!=='string'||x in draft.items)return alert('새 재료 이름을 입력해주세요.')
 draft.items[x]='';$('#new').value='';parts()
}
function parts(){
 prepFields()
 const list=names(draft),d=$('input[name=date]').value
 $('#parts').innerHTML=list.map((x,i)=>`<div class="part">${pic(x)}<b>${esc(x)}</b><input aria-label="${esc(x)} 중량" type="number" min="0" step="0.1" value="${draft.items[x]}">g<label><input type="checkbox" ${draft.tests.includes(x)?'checked':''}>테스트</label>${button('remove:'+i,icon('close'),'','재료 빼기')}</div>`).join('')
 document.querySelectorAll('.part').forEach((row,i)=>{
  row.querySelector('input').oninput=e=>{draft.items[list[i]]=e.target.value===''?'':Number(e.target.value);updatePlan()}
  row.querySelector('[type=checkbox]').onchange=e=>draft.tests=e.target.checked?[...draft.tests,list[i]]:draft.tests.filter(x=>x!==list[i])
 })
 const {good,notes}=advice(list)
 const fresh=list.filter(x=>!db.tried.map(norm).includes(x)&&db.status[x]!=='PASS'&&db.status[x]!=='반응 없음'&&!db.meals.some(m=>m.date<d&&names(m).includes(x)&&(m.reaction==='반응 없음'||+m.amount>0)))
 if(fresh.length)notes.push((dow(d)==='일'?'일요일은 새 재료를 쉬는 날이에요. ':'')+'섭취 여부 확인 · '+fresh.join(', ')+' — 처음 먹는 음식은 한 번에 한 가지씩 시도하세요.')
 const last=db.meals.filter(m=>names(m).some(x=>list.includes(x))&&(m.rating||m.note||m.reaction)&&m.date<d).sort((a,b)=>b.date.localeCompare(a.date))[0]
 $('#advice').innerHTML=notes.map(n=>'<p class="warn">'+esc(n)+'</p>').join('')+(good.length&&!list.some(warning)?'<p>가족 추천 · '+esc(good.join(', '))+'</p>':'')+(last?'<p>지난 기록 · '+last.date+' '+esc([last.rating,last.reaction,last.note].filter(Boolean).join(' '))+'</p>':'')
}
document.addEventListener('click',e=>{
 const btn=e.target.closest('[data-act]')
 if(!btn)return
 const [a,...rest]=btn.dataset.act.split(':'),v=rest.join(':'),m=db.meals[v]
 switch(a){
 case 'close':return modal.close()
 case 'settings':return open(esc(db.name)+'의 한입노트','<p>생일 '+esc(db.birth)+' · 한국 시간 기준</p><p>달력의 보라색 점은 알레르기 테스트 일정이에요. 작은 화면에서는 날짜를 누르면 전체 재료를 볼 수 있어요.</p><p>'+(cloud?'가족이 함께 쓰는 Cloudflare D1에 저장됩니다.':'이 Mac에만 저장됩니다.')+' 다운로드 파일에는 아이의 식단과 건강 기록이 포함되니 안전하게 보관하세요.</p><a download="한입노트-'+today+'.json" href="/data">전체 기록 백업 받기</a><br><a href="https://www.cdc.gov/infant-toddler-nutrition/faqs/index.html">새 음식 시작 안내 · CDC</a>'+(cloud?'<p><button form="logout" class="outline">로그아웃</button></p>':'') )
 case 'food':return foodDetail(v)
 case 'add':return editor({date:selected,items:{},tests:[]})
 case 'combo':return editor({date:selected,items:Object.fromEntries(db.combos[v].map(x=>[x,''])),tests:[]})
 case 'edit':return editor(m,+v)
 case 'copy':return editor({date:dateKey(Date.parse(selected)+day),title:m.title,kind:m.kind,items:m.items,tests:m.tests,time:m.time,prep:m.prep?{...m.prep,thawedAt:''}:undefined})
 case 'record':return record(v)
 case 'delete':if(confirm('이 식단과 먹은 기록을 삭제할까요?'))persist(db.meals.filter((_,i)=>i!==draft.id));return
 case 'mode':draft.mode=v;prepFields();return $('.modes .picked').focus({preventScroll:true})
 case 'ingredient':return addIngredient()
 case 'remove':{const x=names(draft)[v];delete draft.items[x];draft.tests=draft.tests.filter(t=>t!==x);return parts()}
 case 'home':selected=today;page=0;break
 case 'tab':page=+v;break
 case 'day':selected=v;page=0;modal.close();break
 case 'month':case 'week':month=a==='month';break
 case 'prev':case 'next':{
  const d=new Date(selected),n=a==='next'?1:-1
  if(month)d.setUTCMonth(d.getUTCMonth()+n,1)
  else d.setUTCDate(d.getUTCDate()+7*n)
  selected=dateKey(d);break
 }
 }
 render()
 if(a==='tab'||a==='home')window.scrollTo(0,0)
})
render()
