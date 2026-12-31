'use strict';
const $=id=>document.getElementById(id),enc=new TextEncoder(),dec=new TextDecoder(),repo='daomingdahuang-hyj/review-desk',prefix='RD1.',container=$('cards'),frame=$('report');
let section='all',examples=[];let key,cards=[],current,reportHTML='',teamRows=[],generation=0;
const txt=(tag,value,cls='')=>{let e=document.createElement(tag);e.className=cls;e.textContent=value;return e};
async function file(name){const r=await fetch('./'+name,{cache:'no-store'});if(!r.ok)throw Error('network');return new Uint8Array(await r.arrayBuffer())}
function decrypt(k,bytes,tag){return crypto.subtle.decrypt({name:'AES-GCM',iv:bytes.slice(0,12),additionalData:enc.encode(tag)},k,bytes.slice(12))}
async function unpack(k,b,tag){const plain=await decrypt(k,b,tag);return new Response(new Blob([plain]).stream().pipeThrough(new DecompressionStream('gzip'))).text()}
$('login').onsubmit=async e=>{
 e.preventDefault();const button=e.target.querySelector('button');button.disabled=true;$('error').textContent='正在解锁…';
 try{
 const b=await file('catalog.bin'),raw=await crypto.subtle.importKey('raw',enc.encode($('secret').value.trim()),'PBKDF2',false,['deriveKey']);
 const k=await crypto.subtle.deriveKey({name:'PBKDF2',hash:'SHA-256',salt:b.slice(0,16),iterations:600000},raw,{name:'AES-GCM',length:256},false,['encrypt','decrypt']);
 cards=JSON.parse(await unpack(k,b.slice(16),'directory-v1'));key=k;$('secret').value='';$('gate').hidden=true;$('home').hidden=false;$('how').hidden=$('lock').hidden=false;mode(location.hash==='#ui'?'ui':location.hash==='#cases'?'cases':location.hash==='#news'?'news':'all');openProof()
 }catch(err){$('error').textContent=err.name==='OperationError'?'密码不正确或文件已更新，请重试。':'目录加载失败。请检查网络，使用最新版浏览器通过网站访问。'}finally{button.disabled=false}
}
$('lock').onclick=()=>location.reload();
// Shuffle once per visit. Filtered cards keep their original palette.
const prototypeHues=[257,20,197,338,152,222,43,285,174,5,108,314];
for(let i=prototypeHues.length-1;i>0;i--){
 const j=Math.floor(Math.random()*(i+1));
 [prototypeHues[i],prototypeHues[j]]=[prototypeHues[j],prototypeHues[i]];
}
function render(){
 const term=$('term').value.trim().toLowerCase(),a=$('from').value,b=$('to').value;
 const isCase=section==='cases'||section==='ui';
 const source=isCase?examples.filter(c=>!!c.ui===(section==='ui')):cards;
 const list=source.filter(c=>(!a||c.date>=a)&&(!b||c.date<=b)&&[c.name,c.by,c.tag,...c.items.flat()].join(' ').toLowerCase().replaceAll('模版','模板').includes(term.replaceAll('模版','模板'))).sort((x,y)=>y.date.localeCompare(x.date));
 $('count').textContent=list.length+(isCase?' 个原型':' 份报告');container.replaceChildren();$('notice').textContent=a&&b&&a>b?'开始日期不能晚于结束日期。':list.length?'':'没有匹配的内容，请调整关键词或日期。';
 for(const [position,c] of list.entries()){
 const tile=txt('article','','card'),top=txt('div','','row'),foot=txt('div','','row'),open=txt('button','查看报告 →','main'),dl=txt('button','下载 HTML');
 top.append(txt('span',c.tag,'badge'),txt('time',c.date));foot.append(open,dl);const cover=txt('div','','cover');
 if(/复验|复查|复测/.test(c.tag || c.name)) tile.classList.add('retest');
 const gradient='report-gradient-'+position;
 cover.innerHTML='<svg viewBox="0 0 180 120" aria-hidden="true"><defs><linearGradient id="'+gradient+'" x2="0" y2="1"><stop stop-color="#78b2ff"/><stop offset="1" stop-color="#165dff"/></linearGradient></defs><g transform="rotate(12 108 65)"><rect x="67" y="17" width="82" height="92" rx="8" fill="#a0c5ff"/></g><g transform="rotate(-9 80 55)"><rect x="38" y="9" width="89" height="98" rx="8" fill="#fff" stroke="#bad7ff"/><rect x="50" y="24" width="29" height="6" rx="3" fill="#76a9fb"/><path d="M51 42h61M51 53h47" stroke="#deebff" stroke-width="4"/><path d="M55 91V72m14 19V64m14 27V77" stroke="#5899ff" stroke-width="8"/></g><circle cx="122" cy="81" r="26" fill="url(#'+gradient+')"/><path d="M110 80l9 9 16-18" stroke="white" fill="none" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"/></svg>';
 if(c.prototype){
  tile.classList.add('prototype');
  const hue=prototypeHues[examples.indexOf(c)%prototypeHues.length];
  const tint=(s,l)=>'hsl('+hue+', '+s+'%, '+l+'%)';
  cover.style.background='linear-gradient(115deg,'+tint(85,96)+','+tint(78,90)+' 68%,'+tint(72,81)+')';
  cover.style.color=tint(65,39);
  cover.style.setProperty('--badge-ink',tint(72,26));
  cover.style.setProperty('--line',tint(61,64));
  cover.style.setProperty('--wash',tint(71,92));
  open.textContent='查看原型 →';
  cover.innerHTML='<svg viewBox="0 0 180 120" aria-hidden="true"><g transform="rotate(-7 90 60)"><rect x="38" y="17" width="112" height="85" rx="9" fill="#fff" stroke="var(--line)"/><path d="M39 36h110" stroke="var(--wash)"/><path d="M50 27h1m7 0h1m7 0h1" stroke="currentColor" stroke-width="4" stroke-linecap="round"/><rect x="48" y="46" width="22" height="45" rx="3" fill="var(--wash)"/><path d="M81 52h49M81 64h35M81 76h23" stroke="var(--line)" stroke-width="5" stroke-linecap="round"/></g><path d="M109 61l45 18-17 6 10 18-10 6-11-19-11 13z" fill="currentColor" stroke="white" stroke-width="3" stroke-linejoin="round"/></svg>';
 }
 const badge=txt('span',c.tag,'badge');if(c.prototype)badge.style.color='var(--badge-ink)';cover.prepend(badge);top.replaceChildren(txt('span',(c.prototype?'设计师　':'执行人　')+c.by),txt('time',c.date));tile.append(cover,txt('h2',c.name),top,foot);
 tile.onclick=async e=>{if(tile.dataset.busy)return;tile.dataset.busy='yes';const save=e.target===dl;open.disabled=dl.disabled=true;$('notice').textContent='正在加载…';
 try{let doc=await unpack(key,await file(c.f),c.id);$('notice').textContent='';if(save)download(c,doc);else if(tile.isConnected)view(c,doc)}catch{$('notice').textContent='内容加载失败，请刷新后重试。'}finally{delete tile.dataset.busy;open.disabled=dl.disabled=false}}
 container.append(tile)
 }
}
$('search').oninput=render;$('search').onreset=()=>requestAnimationFrame(render);$('search').onsubmit=e=>e.preventDefault();
function download(c,html){let a=document.createElement('a');a.href=URL.createObjectURL(new Blob([html],{type:'text/html;charset=utf-8'}));a.download=c.name+'-'+c.date+'.html';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),30000)}
$('download').onclick=()=>download(current,reportHTML);
const reader=$('reader');
function showTools(open){
 $('tools').hidden=!open;
 $('reveal').hidden=open;
 $('reveal').setAttribute('aria-expanded',String(open));
}
function syncScreen(){
 $('fullscreen').textContent=document.fullscreenElement===reader?'退出全屏':'全屏';
}
$('reveal').onclick=()=>{showTools(true);$('back').focus()};
$('collapse').onclick=()=>{showTools(false);$('reveal').focus()};
$('tools').onkeydown=e=>{
 if(current?.prototype&&e.key==='Escape')$('collapse').click();
};
document.addEventListener('fullscreenchange',syncScreen);
$('fullscreen').onclick=async()=>{
 try{
  if(document.fullscreenElement===reader)await document.exitFullscreen();
  else await reader.requestFullscreen();
  showTools(false);
  $('reveal').focus();
 }catch{$('fullscreen').textContent='全屏不可用'}
};
function view(c,doc){
 tbReady=false;checkedTB.clear();$('tbSearch').value=$('tbKind').value='';$('tbMode').selectedIndex=0;manage.disabled=true;
 current=c;reportHTML=doc;$('title').textContent=c.name;$('home').hidden=document.querySelector('header').hidden=true;$('reader').hidden=false;
 const demo=!!c.prototype;
 for(const el of [manage,$('directory'),$('personal'),$('team')])el.hidden=demo;
 $('reader').classList.toggle('demo',demo);
 $('back').textContent='← '+$('where').textContent;
 $('download').textContent=demo?'下载 HTML':'下载报告';
 frame.title=demo?c.name+(c.ui?'UI 原型':'可交互原型'):'走查报告';
 $('collapse').hidden=!demo;
 $('fullscreen').hidden=!demo||!document.fullscreenEnabled;
 syncScreen();
 showTools(!demo);
 if(demo){
  frame.onload=()=>frame.contentDocument?.addEventListener('pointerdown',()=>{
   if(current===c&&!$('tools').hidden)showTools(false);
  },true);
  frame.srcdoc=doc;
  return
 }
 $('topic').replaceChildren(...c.items.map(([id,title])=>new Option(id+' · '+title,id)));$('compose').reset();$('fallback').hidden=true;
 doc=doc.replace('<body ','<body class="embedded" ');
 frame.onload=()=>{
  const root=frame.contentDocument;
  const toggle=root?.querySelector('#toggle'),summary=root?.querySelector('#bar .rv button');
  if(!toggle||!summary||!current)return;
  const syncBar=()=>{
   $('directory').textContent=toggle.getAttribute('aria-expanded')==='true'?'收起目录':'目录';
   $('personal').textContent=summary.textContent.replace('评价汇总','个人评价');
  };
  $('directory').onclick=()=>toggle.click();
  $('personal').onclick=()=>summary.click();
  const observer=new MutationObserver(syncBar);
  for(const el of [toggle,summary])observer.observe(el,{childList:true,subtree:true,attributes:true,characterData:true});
  syncBar();
  attachTeam(root);manage.disabled=false;
 };
 frame.srcdoc=doc.replaceAll('<a href="https://','<a rel="noopener noreferrer" target="_blank" href="https://').replace('location.hash=a.hash','location.hash=a.hash').replace("if(location.hash!==a.hash)location.hash=a.hash","").replace("location.hash=id;document.getElementById(id)","document.getElementById(id)");window.scrollTo(0,0);
}
$('back').onclick=()=>{if(document.fullscreenElement===reader)document.exitFullscreen().catch(()=>{});generation++;frame.onload=$('directory').onclick=$('personal').onclick=null;frame.removeAttribute('srcdoc');reportHTML='';current=null;teamRows=[];$('reader').hidden=true;$('home').hidden=document.querySelector('header').hidden=false;$('feed').replaceChildren();render()};
$('close').onclick=()=>$('panel').close();
$('team').onclick=()=>{
 const doc=frame.contentDocument,active=current.items.map(([k])=>doc?.getElementById(k)).filter(n=>n&&n.getBoundingClientRect().bottom>64&&n.getBoundingClientRect().top<frame.clientHeight).sort((a,b)=>Number(!!b.querySelector('details[open]'))-Number(!!a.querySelector('details[open]')));
 if(active.length&&!$('comment').value&&!$('note').value&&$('fallback').hidden)$('topic').value=active[0].id;
 if(!$('fallback').hidden)resetDraft();$('panel').showModal();loadTeam()
};
$('jump').onclick=()=>{const node=frame.contentDocument?.getElementById($('topic').value);if(!node)return;$('panel').close();if(typeof frame.contentWindow.locate==='function')frame.contentWindow.locate(node.id);else{for(let el=node;el;el=el.parentElement)if(el.matches('details'))el.open=true;node.scrollIntoView()}}
function draw(){
 const rows=teamRows.filter(x=>x.topic===$('topic').value);
 updateCounts();
 $('status').textContent='本报告 '+teamRows.length+' 条团队记录 · '+countVotes(rows)+'（每人只计最后一票）';$('feed').replaceChildren();
 for(const x of rows){const card=txt('article','');card.append(txt('b',x.actor+' · '+x.vote),txt('div',new Date(x.date).toLocaleString(),'hint'));if(x.comment)card.append(txt('div','批注　'+x.comment));if(x.note)card.append(txt('div','备注　'+x.note));$('feed').append(card)}
}
async function loadTeam(){
 if(!current)return;lastSync=Date.now();tbWait=true;tbReady=false;drawTB();const serial=++generation,card=current,entries=[];$('status').textContent='正在读取 GitHub 评价…';$('feed').replaceChildren();
 try{for(let page=1;;page++){
 const r=await fetch('https://api.github.com/repos/'+repo+'/issues?state=all&per_page=100&page='+page,{cache:'no-store',credentials:'omit'});if(!r.ok)throw Error();
 const rows=await r.json();if(serial!==generation)return;
 for(const issue of rows){
 const body=(issue.body||'').trim();if(issue.pull_request||!body.startsWith(prefix)||body.length>24000)continue;
 try{let b=Uint8Array.from(atob(body.slice(prefix.length)),s=>s.charCodeAt(0)),x=JSON.parse(dec.decode(await decrypt(key,b,'feedback-v1/'+card.id)));
 if(card.items.some(([id])=>id===x.topic)&&['通过','不通过','仅批注'].includes(x.vote)&&typeof x.comment==='string'&&typeof x.note==='string')entries.push({...x,actor:issue.user.login,uid:issue.user.id,seq:issue.number,date:issue.created_at})}catch{}
 }
 if(rows.length<100)break
 }
 if(serial===generation){tbWait=false;tbReady=true;teamRows=entries.sort((a,b)=>b.seq-a.seq);draw();drawTB()}
 }catch{if(serial===generation){tbWait=false;drawTB()}if(serial===generation)$('status').textContent='无法读取团队评价。请检查 GitHub 网络或稍后刷新。'}
}
$('refresh').onclick=loadTeam;$('topic').onchange=()=>{resetDraft();draw()};
$('compose').oninput=()=>{$('fallback').hidden=true};
$('compose').onsubmit=async e=>{
 e.preventDefault();const x={topic:$('topic').value,vote:$('vote').value,comment:$('comment').value.trim(),note:$('note').value.trim()};
 if(x.vote==='仅批注'&&!x.comment&&!x.note){$('comment').focus();return}
 const iv=crypto.getRandomValues(new Uint8Array(12)),body=await crypto.subtle.encrypt({name:'AES-GCM',iv,additionalData:enc.encode('feedback-v1/'+current.id)},key,enc.encode(JSON.stringify(x)));
 const cipher=prefix+btoa(String.fromCharCode(...iv,...new Uint8Array(body))),base='https://github.com/'+repo+'/issues/new?title=Review%20'+crypto.randomUUID().slice(0,8),url=base+'&body='+encodeURIComponent(cipher);
 $('fallback').hidden=false;$('cipher').value=cipher;$('post').href=url.length<1850?url:base;
 if(url.length<1850){$('fallback').querySelector('p').textContent='请在 GitHub 确认创建 Issue。若未弹出新页面，请点击下方链接。';window.open(url,'_blank','noopener,noreferrer')}
 else{$('fallback').querySelector('p').textContent='请复制以下密文并粘贴到 GitHub 的 Issue 正文。';$('cipher').select()}
}

async function mode(value){
 section=value;
 $('library').hidden=value==='news';$('building').hidden=value!=='news';
 for(const id of ['all','cases','ui','news']){
  $(id).classList.toggle('chosen',id===value);
  if(id===value)$(id).setAttribute('aria-current','page');else $(id).removeAttribute('aria-current');
 }
 $('sectionTitle').textContent=$('where').textContent=$(value).textContent;
 if(value==='news')return;
 $('term').placeholder=(value==='cases'||value==='ui')?'原型名称、设计师或类型':'项目名称、执行人或问题';
 $('search').reset();
 if((value==='cases'||value==='ui')&&!examples.length){
  container.replaceChildren();$('count').textContent='';$('notice').textContent='正在加载…';
  try{examples=JSON.parse(await unpack(key,await file('cases.bin'),'cases-v1'))}
  catch{if(section===value){render();$('notice').textContent='原型目录加载失败，请重新点击当前菜单。'}return}
 }
 if(section===value)render()
}
for(const id of ['all','cases','ui','news'])$(id).onclick=()=>{
 history.replaceState(null,'',location.pathname+location.search+(id==='all'?'':'#'+id));
 mode(id)
};
$('how').onclick=()=>$('guide').showModal()

let lastSync=0;
function countVotes(rows){
 const people=new Map();
 for(const x of rows)if(x.vote!=='仅批注'&&!people.has(x.uid))people.set(x.uid,x.vote);
 const yes=[...people.values()].filter(v=>v==='通过').length;
 return '通过 '+yes+' · 不通过 '+(people.size-yes)
}
function resetDraft(){
 $('comment').value=$('note').value=$('cipher').value='';
 $('fallback').hidden=true;$('vote').value='仅批注';
}
function updateCounts(){
 const root=frame.contentDocument;
 for(const b of root?.querySelectorAll('[data-team-id]')||[]){
  const rows=teamRows.filter(x=>x.topic===b.dataset.teamId);
  b.textContent=rows.length?'团队 · '+countVotes(rows)+' · 查看记录':'团队评价';
 }
}
function attachTeam(root){
 for(const [id] of current.items){
  const ed=root.getElementById(id)?.querySelector('.rv.box');
  if(!ed||ed.querySelector('[data-team-id]'))continue;
  ed.querySelector('strong').textContent='个人评价';
  const send=txt('button','同步到团队','primary'),log=txt('button','团队评价');
  log.dataset.teamId=id;
  ed.querySelector('.flex').append(send,log);
  ed.append(txt('div','选择后保存在本机。同步时会带入评价和批注，个人备注不会上传。请在 GitHub 确认提交。','hint'));
  function openRecord(sync){
   if(($('comment').value||$('note').value)&&$('fallback').hidden&&($('topic').value!==id||sync)&&!confirm('替换尚未提交的团队评价草稿？'))return;
   if(sync||$('topic').value!==id||!$('fallback').hidden)resetDraft();
   $('topic').value=id;
   if(sync){
    const v=ed.querySelector('[aria-pressed="true"][data-v]')?.dataset.v;
    $('vote').value=v==='通过'||v==='不通过'?v:'仅批注';
    $('comment').value=ed.querySelector('[name=comment]').value;
   }
   $('panel').showModal();loadTeam()
  }
  send.onclick=()=>openRecord(true);log.onclick=()=>openRecord(false);
 }
 resetDraft();loadTeam()
}
function syncVisible(){
 if(current&&!document.hidden&&Date.now()-lastSync>5000)loadTeam()
}
document.addEventListener('visibilitychange',syncVisible);
window.addEventListener('focus',syncVisible);
setInterval(()=>{if(Date.now()-lastSync>115000)syncVisible()},120000);

// TB export. The submitter and the template header are decrypted only after unlock.
const tbConfig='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';
let tbMeta,tbReady=false,tbWait=false;
const manage=txt('button','问题管理');
$('download').before(manage);
const tb=txt('dialog','');tb.id='tb';
tb.innerHTML=`<div class="row"><h2>问题管理</h2><button id="tbExit" style="margin-left:auto">关闭 ×</button></div>
<p id="tbInfo"></p><p class="hint">个人或团队评价通过且无人反对的问题可下载。团队每个账号取最新一票。有分歧的条目单独列出。</p>
<div class="tbTools"><input id="tbSearch" placeholder="搜索编号、标题" type="search" aria-label="搜索问题"><select id="tbKind" aria-label="维度"><option value="">全部维度</option><option>功能</option><option>交互</option><option>UI</option></select><select id="tbMode" aria-label="评价范围"><option>已通过</option><option>有分歧</option><option>未通过或未评价</option></select><button id="tbRefresh">刷新评价</button></div>
<p role="status" id="tbMsg"></p><div class="tbTable"><table><thead><tr><th><input aria-label="全选筛选结果" id="tbAll" type="checkbox"></th><th>问题</th><th>维度</th><th>评价来源</th><th>严重程度</th><th>操作</th></tr></thead><tbody id="tbList"></tbody></table></div>
<div class="tbTools"><span id="tbTotal"></span><button id="tbSave">下载 CSV</button><button id="tbZip">原图 ZIP</button><button class="main" id="tbExcel">单表含图 Excel</button></div>`;
document.body.append(tb);
const tbStyle=txt('style',`
#tb{width:min(1040px,96vw);max-width:96vw;max-height:92dvh;padding:22px;overflow:auto;color:#1d2129}
#tb h2{margin:0}#tb p{margin:10px 0}#tb input,#tb select{margin:0;width:auto;max-width:100%}#tb input[type=checkbox]{width:16px;height:16px;accent-color:#165dff;cursor:pointer}
.tbTools{display:flex;align-items:center;gap:10px;flex-wrap:wrap;padding:8px 0}.tbTools input{flex:1}#tbSave{margin-left:auto}#tb button:disabled{cursor:not-allowed;opacity:.48}
.tbTable{overflow:auto;max-height:49vh}#tb table{width:100%;min-width:720px;border-collapse:collapse;text-align:left;font-size:14px}
#tb th{background:#f2f3f5;position:sticky;top:0;font-weight:500;white-space:nowrap}#tb td,#tb th{padding:10px;border-bottom:1px solid #f2f3f5}#tb td:nth-child(2){width:38%}#tb td:nth-child(4){overflow-wrap:anywhere;max-width:210px;color:#4e5969;font-size:13px;white-space:pre-line}
#tb tr:hover{background:#f7faff}#tb td button{background:transparent;color:#165dff;padding:4px;white-space:nowrap}#tb td select{font-size:13px;padding:4px}#tb td details summary{cursor:pointer}#tb td p{font-size:13px;white-space:pre-line}#tbMsg{color:#687487;font-size:13px}
@media(max-width:880px){#reader nav{gap:4px;padding:0 6px}#reader nav button{font-size:12px;padding:5px}#reader #title{display:none}}
@media(max-width:600px){#reader nav{display:grid;grid-template-columns:repeat(3,1fr);height:84px}#reader nav button{width:100%;margin:0!important}#report{height:calc(100dvh - 84px)}#tb{padding:14px}}
`);document.head.append(tbStyle);
const checkedTB=new Set();
function tbRows(){
 const doc=frame.contentDocument;
 return current.items.flatMap(([id,title])=>{
  const n=doc?.getElementById(id);
  if(!n?.matches('article[data-kind]'))return [];
  const vals=Array.from(n.querySelectorAll('dl dd'),d=>d.textContent.trim());
  const personal=n.querySelector('.rv [aria-pressed="true"][data-v]')?.dataset.v;
  const people=new Map();
  for(const r of teamRows)if(r.topic===id&&r.vote!=='仅批注'&&!people.has(r.uid))people.set(r.uid,r);
  const votes=[...people.values()].map(x=>x.vote),sources=[...people.values()].map(x=>'@'+x.actor+' · '+x.vote);
  if(['通过','不通过'].includes(personal)){votes.push(personal);sources.unshift('本机 · '+personal)}
  const mode=votes.includes('通过')?(votes.includes('不通过')?'有分歧':'已通过'):'未通过或未评价';
  const kind=n.dataset.kind,module=current.name.replace(/^P\d+\s*/i,'');
  const brief=tbMeta.copy[current.id]?.[id];
  const desc=brief?'实际：'+brief[1]+'\n预期：'+brief[2]+'\n截图：'+proofURL+brief[3]:'实际：'+vals[0]+vals[1]+'\n预期：'+vals[2];
  title=brief?.[0]||title;
  return [{id,node:n,title,kind,module,desc,mode,sources:sources.join('\n')||'未评价',ok:mode==='已通过'&&vals.length>=3&&tbReady}]
 })
}
function tbFilter(rows){const q=$('tbSearch').value.trim().toLowerCase();return rows.filter(r=>r.mode===$('tbMode').value&&(!$('tbKind').value||r.kind===$('tbKind').value)&&(r.id+r.title).toLowerCase().includes(q))}
function drawTB(){
 if(!tb.open||!current)return;
 const rows=tbRows(),shown=tbFilter(rows),list=$('tbList');list.replaceChildren();
 const eligible=shown.filter(r=>r.ok);
 for(const id of checkedTB)if(!rows.some(r=>r.id===id&&r.mode==='已通过'))checkedTB.delete(id);
 $('tbMsg').textContent=(tbWait?'正在同步团队评价…':!tbReady?'团队评价未加载，暂不可下载，请刷新。':'已通过 '+rows.filter(r=>r.ok).length+' 条 · 有分歧 '+rows.filter(r=>r.mode==='有分歧').length+' 条')+'　当前筛选 '+shown.length+' 条';
 if(!shown.length){const tr=txt('tr',''),td=txt('td',$('tbMode').value==='已通过'?'暂无匹配项。在报告中评价「通过」后即可在这里查看。':'暂无匹配问题');td.colSpan=6;tr.append(td);list.append(tr)}
 for(const r of shown){
  const tr=txt('tr',''),cell=x=>{const td=txt('td','');td.append(x);tr.append(td)};
  const box=txt('input','');box.type='checkbox';box.checked=checkedTB.has(r.id);box.disabled=!r.ok;box.setAttribute('aria-label',r.id);box.onchange=()=>{box.checked?checkedTB.add(r.id):checkedTB.delete(r.id);totals()};cell(box);
  const detail=txt('details','');detail.append(txt('summary',r.id+'　'+r.title),txt('p',r.desc));cell(detail);cell(r.kind);cell(r.sources);
  cell('一般');
  const dl=txt('button','下载');dl.disabled=!r.ok;dl.onclick=()=>exportTB(new Set([r.id]));const actions=txt('div','');const zip=txt('button','含图');zip.disabled=!r.ok;zip.onclick=()=>exportTB(new Set([r.id]),true);const xl=txt('button','Excel');xl.disabled=!r.ok;xl.onclick=()=>exportTB(new Set([r.id]),'xlsx');dl.textContent='CSV';zip.textContent='ZIP';actions.append(xl,dl,zip);cell(actions);list.append(tr)
 }
 function totals(){
  const n=eligible.filter(r=>checkedTB.has(r.id)).length;
  $('tbAll').checked=n>0&&n===eligible.length;$('tbAll').indeterminate=n>0&&n<eligible.length;$('tbAll').disabled=!eligible.length;
  $('tbTotal').textContent='已选 '+checkedTB.size+' 条（含其他筛选项）';$('tbExcel').disabled=$('tbZip').disabled=$('tbSave').disabled=!checkedTB.size||!tbReady
 }
 $('tbAll').onchange=()=>{for(const r of eligible)$('tbAll').checked?checkedTB.add(r.id):checkedTB.delete(r.id);drawTB()};totals()
}
function exportTB(ids,zip=false){
 const rows=tbRows().filter(r=>ids.has(r.id)&&r.ok);if(!rows.length||rows.length!==ids.size){drawTB();return}
 const data=[tbMeta.header,...rows.map(r=>[(current.id==='a1'?tbMeta.prefix:r.module)+'-'+(r.kind==='UI'?'UI':'UE')+'-'+r.title,'','','',tbMeta.author,tbMeta.resolver,'待处理','一般','测试环境','V20270331',r.desc,'','','','','体验问题','总是','V20270331'])];
 const csv='\uFEFF'+data.map(row=>row.map(v=>'"'+v.replaceAll('"','""')+'"').join(',')).join('\n')+'\n';
 const name=rows.length===1?data[1][0]:rows[0].module+'-'+rows.length+'条';
 if(zip==='xlsx')return exportExcel(rows,data,name);
 const files=[['问题清单.csv',enc.encode(csv)]];
 if(zip)rows.forEach((r,i)=>pictures(r.node).forEach(([label,img],j)=>{
  const [meta,raw]=img.src.split(',');
  files.push([data[i+1][0]+'/'+label+(j+1)+(meta.includes('png')?'.png':'.jpg'),Uint8Array.from(atob(raw),x=>x.charCodeAt(0))])
 }));
 const a=txt('a','');a.href=URL.createObjectURL(zip?zipFiles(files):new Blob([csv],{type:'text/csv;charset=utf-8'}));a.download=name+(zip?'-含截图.zip':'.csv');a.click();setTimeout(()=>URL.revokeObjectURL(a.href),30000)
}
manage.onclick=async()=>{
 tbMeta=JSON.parse(dec.decode(await decrypt(key,Uint8Array.from(atob(tbConfig),c=>c.charCodeAt(0)),'tb-template-v1')));
 $('tbInfo').textContent=current.name+'　·　创建者 '+tbMeta.author+'　·　解决人 '+tbMeta.resolver+'　·　体验问题　·　总是复现　·　V20270331';
 tb.showModal();drawTB()
};
$('tbExit').onclick=()=>tb.close();$('tbRefresh').onclick=loadTeam;
for(const id of ['tbSearch','tbKind','tbMode'])$(id).oninput=drawTB;
$('tbSave').onclick=()=>exportTB(checkedTB);
$('tbZip').onclick=()=>exportTB(checkedTB,true);
const proofURL='https://daomingdahuang-hyj.github.io/review-desk/#proof=';
function pictures(n){
 return [...n.querySelectorAll('figure')].map(f=>[f.querySelector('figcaption')?.textContent.includes('UI 设计')?'设计稿':'测试截图',f.querySelector('img')]).filter(([,img])=>img?.src.startsWith('data:image/'))
}
async function openProof(){
 const token=location.hash.slice(7);
 if(!key||!/^#proof=[a-f0-9]{14}$/.test(location.hash))return;
 try{
 const meta=JSON.parse(dec.decode(await decrypt(key,Uint8Array.from(atob(tbConfig),c=>c.charCodeAt(0)),'tb-template-v1')));
 for(const c of cards){
 const entry=Object.entries(meta.copy[c.id]||{}).find(([,v])=>v[3]===token);
 if(!entry)continue;
 const doc=new DOMParser().parseFromString(await unpack(key,await file(c.f),c.id),'text/html');
 const gallery=txt('dialog',''),close=txt('button','关闭'),head=txt('div','','row');
 gallery.style.cssText='width:min(1280px,96vw);max-width:96vw;max-height:94vh;padding:16px;overflow:auto';
 head.style.cssText='position:sticky;top:0;background:white;justify-content:space-between;padding:6px 0';
 head.append(txt('b',entry[1][0]),close);gallery.append(head,txt('p','实际：'+entry[1][1]),txt('p','预期：'+entry[1][2]));
 const pics=pictures(doc.getElementById(entry[0])).sort(([a],[b])=>Number(a==='设计稿')-Number(b==='设计稿'));
 if(!pics.length)throw Error();
 for(const [label,img] of pics){
 const big=txt('img','');big.src=img.src;big.alt=label;big.style.cssText='width:100%;display:block;cursor:zoom-in;margin:8px 0 20px';
 big.onclick=()=>{big.style.width=big.style.width==='100%'?'auto':'100%'};gallery.append(txt('b',label),big)
 }
 close.onclick=()=>gallery.close();gallery.onclose=()=>{gallery.remove();history.replaceState(null,'',location.pathname+location.search)};
 document.body.append(gallery);gallery.showModal();return
 }
 throw Error()
 }catch{$('notice').textContent='截图未能加载，请刷新重试。'}
}
window.addEventListener('hashchange',openProof);
function zipFiles(files){
 const table=Uint32Array.from({length:256},(_,i)=>{for(let j=0;j<8;j++)i=(i>>>1)^((i&1)?0xedb88320:0);return i});
 const u16=n=>[n&255,n>>>8&255],u32=n=>[...u16(n),...u16(n>>>16)];
 const parts=[],dir=[];let pos=0,size=0;
 for(const [path,data] of files){
  const name=enc.encode(path);let crc=-1;
  for(const b of data)crc=(crc>>>8)^table[(crc^b)&255];
  const h=[20,0,0,8,0,0,0,0,33,0,...u32(~crc),...u32(data.length),...u32(data.length),...u16(name.length),0,0];
  const local=new Uint8Array([80,75,3,4,...h,...name]);
  const central=new Uint8Array([80,75,1,2,20,0,...h,...Array(10).fill(0),...u32(pos),...name]);
  parts.push(local,data);dir.push(central);pos+=local.length+data.length;size+=central.length
 }
 return new Blob([...parts,...dir,new Uint8Array([80,75,5,6,0,0,0,0,...u16(files.length),...u16(files.length),...u32(size),...u32(pos),0,0])],{type:'application/zip'})
}
// XLSX browser
const bookTemplate={"xl/workbook.xml": "<?xml version='1.0' encoding='UTF-8'?>\n<x:workbook xmlns:x=\"http://schemas.openxmlformats.org/spreadsheetml/2006/main\"><x:sheets><x:sheet xmlns:r=\"http://schemas.openxmlformats.org/officeDocument/2006/relationships\" name=\"任务信息表\" sheetId=\"1\" r:id=\"Rf67470d4ffa44a79\"/></x:sheets><x:definedNames><x:definedName name=\"_xlnm.Print_Titles\" localSheetId=\"0\">'任务信息表'!$1:$1</x:definedName></x:definedNames><x:calcPr calcMode=\"autoNoTable\" iterate=\"1\" iterateCount=\"100\" iterateDelta=\"0.001\"/></x:workbook>", "xl/styles.xml": "<?xml version='1.0' encoding='UTF-8'?>\n<x:styleSheet xmlns:x=\"http://schemas.openxmlformats.org/spreadsheetml/2006/main\"><x:fonts count=\"4\"><x:font><x:sz val=\"11\"/><x:name val=\"Carlito\"/></x:font><x:font><x:sz val=\"10\"/><x:color rgb=\"FF1D2129\"/><x:name val=\"Helvetica Neue\"/></x:font><x:font><x:b/><x:sz val=\"10\"/><x:color rgb=\"FF14448A\"/><x:name val=\"Helvetica Neue\"/></x:font><x:font><x:sz val=\"11\"/><x:name val=\"Helvetica Neue\"/></x:font></x:fonts><x:fills count=\"5\"><x:fill><x:patternFill patternType=\"none\"/></x:fill><x:fill><x:patternFill patternType=\"gray125\"/></x:fill><x:fill><x:patternFill patternType=\"solid\"><x:fgColor rgb=\"FFFFFFFF\"/></x:patternFill></x:fill><x:fill><x:patternFill patternType=\"solid\"><x:fgColor rgb=\"FFDBEBFF\"/></x:patternFill></x:fill><x:fill><x:patternFill patternType=\"solid\"><x:fgColor rgb=\"FFF5F9FF\"/></x:patternFill></x:fill></x:fills><x:borders count=\"1\"><x:border><x:left/><x:right/><x:top/><x:bottom/><x:diagonal/></x:border></x:borders><x:cellStyleXfs count=\"1\"><x:xf numFmtId=\"0\" fontId=\"3\" fillId=\"0\" borderId=\"0\"/></x:cellStyleXfs><x:cellXfs count=\"14\"><x:xf numFmtId=\"0\" fontId=\"3\" fillId=\"0\" borderId=\"0\" xfId=\"0\"/><x:xf numFmtId=\"0\" fontId=\"0\" fillId=\"2\" borderId=\"0\" xfId=\"0\" applyNumberFormat=\"1\" applyFont=\"1\" applyFill=\"1\" applyBorder=\"1\"/><x:xf numFmtId=\"0\" fontId=\"0\" fillId=\"0\" borderId=\"0\" xfId=\"0\" applyNumberFormat=\"1\" applyFont=\"1\" applyFill=\"1\" applyBorder=\"1\"/><x:xf numFmtId=\"0\" fontId=\"1\" fillId=\"2\" borderId=\"0\" xfId=\"0\" applyNumberFormat=\"1\" applyFont=\"1\" applyFill=\"1\" applyBorder=\"1\"/><x:xf numFmtId=\"0\" fontId=\"1\" fillId=\"2\" borderId=\"0\" xfId=\"0\" applyNumberFormat=\"1\" applyFont=\"1\" applyFill=\"1\" applyBorder=\"1\" applyAlignment=\"1\"><x:alignment wrapText=\"1\"/></x:xf><x:xf numFmtId=\"0\" fontId=\"1\" fillId=\"2\" borderId=\"0\" xfId=\"0\" applyNumberFormat=\"1\" applyFont=\"1\" applyFill=\"1\" applyBorder=\"1\" applyAlignment=\"1\"><x:alignment horizontal=\"left\" wrapText=\"1\"/></x:xf><x:xf numFmtId=\"0\" fontId=\"1\" fillId=\"2\" borderId=\"0\" xfId=\"0\" applyNumberFormat=\"1\" applyFont=\"1\" applyFill=\"1\" applyBorder=\"1\" applyAlignment=\"1\"><x:alignment horizontal=\"left\" vertical=\"center\" wrapText=\"1\"/></x:xf><x:xf numFmtId=\"0\" fontId=\"0\" fillId=\"3\" borderId=\"0\" xfId=\"0\" applyNumberFormat=\"1\" applyFont=\"1\" applyFill=\"1\" applyBorder=\"1\"/><x:xf numFmtId=\"0\" fontId=\"2\" fillId=\"3\" borderId=\"0\" xfId=\"0\" applyNumberFormat=\"1\" applyFont=\"1\" applyFill=\"1\" applyBorder=\"1\"/><x:xf numFmtId=\"0\" fontId=\"2\" fillId=\"3\" borderId=\"0\" xfId=\"0\" applyNumberFormat=\"1\" applyFont=\"1\" applyFill=\"1\" applyBorder=\"1\" applyAlignment=\"1\"><x:alignment wrapText=\"1\"/></x:xf><x:xf numFmtId=\"0\" fontId=\"2\" fillId=\"3\" borderId=\"0\" xfId=\"0\" applyNumberFormat=\"1\" applyFont=\"1\" applyFill=\"1\" applyBorder=\"1\" applyAlignment=\"1\"><x:alignment horizontal=\"center\" wrapText=\"1\"/></x:xf><x:xf numFmtId=\"0\" fontId=\"2\" fillId=\"3\" borderId=\"0\" xfId=\"0\" applyNumberFormat=\"1\" applyFont=\"1\" applyFill=\"1\" applyBorder=\"1\" applyAlignment=\"1\"><x:alignment horizontal=\"center\" vertical=\"center\" wrapText=\"1\"/></x:xf><x:xf numFmtId=\"0\" fontId=\"1\" fillId=\"2\" borderId=\"0\" xfId=\"0\" applyNumberFormat=\"1\" applyFont=\"1\" applyFill=\"1\" applyBorder=\"1\" applyAlignment=\"1\"><x:alignment horizontal=\"left\" vertical=\"top\" wrapText=\"1\"/></x:xf><x:xf numFmtId=\"0\" fontId=\"1\" fillId=\"4\" borderId=\"0\" xfId=\"0\" applyNumberFormat=\"1\" applyFont=\"1\" applyFill=\"1\" applyBorder=\"1\" applyAlignment=\"1\"><x:alignment horizontal=\"left\" vertical=\"top\" wrapText=\"1\"/></x:xf></x:cellXfs><x:cellStyles count=\"1\"><x:cellStyle name=\"Normal\" xfId=\"0\"/></x:cellStyles></x:styleSheet>", "xl/theme/theme1.xml": "<?xml version='1.0' encoding='UTF-8'?>\n<a:theme xmlns:a=\"http://schemas.openxmlformats.org/drawingml/2006/main\" name=\"ChatGPT\"><a:themeElements><a:clrScheme name=\"ChatGPT\"><a:dk1><a:sysClr val=\"windowText\" lastClr=\"000000\"/></a:dk1><a:lt1><a:sysClr val=\"window\" lastClr=\"FFFFFF\"/></a:lt1><a:dk2><a:srgbClr val=\"0E2841\"/></a:dk2><a:lt2><a:srgbClr val=\"E8E8E8\"/></a:lt2><a:accent1><a:srgbClr val=\"156082\"/></a:accent1><a:accent2><a:srgbClr val=\"E97132\"/></a:accent2><a:accent3><a:srgbClr val=\"196B24\"/></a:accent3><a:accent4><a:srgbClr val=\"0F9ED5\"/></a:accent4><a:accent5><a:srgbClr val=\"A02B93\"/></a:accent5><a:accent6><a:srgbClr val=\"4EA72E\"/></a:accent6><a:hlink><a:srgbClr val=\"467886\"/></a:hlink><a:folHlink><a:srgbClr val=\"96607D\"/></a:folHlink></a:clrScheme><a:fontScheme name=\"Office\"><a:majorFont><a:latin typeface=\"Helvetica Neue\"/><a:ea typeface=\"Calibri Light\"/><a:cs typeface=\"Calibri Light\"/></a:majorFont><a:minorFont><a:latin typeface=\"Helvetica Neue\"/><a:ea typeface=\"Calibri\"/><a:cs typeface=\"Calibri\"/></a:minorFont></a:fontScheme><a:fmtScheme name=\"ChatGPT\"><a:fillStyleLst><a:solidFill><a:schemeClr val=\"phClr\"/></a:solidFill><a:gradFill><a:gsLst><a:gs pos=\"0\"><a:schemeClr val=\"phClr\"><a:tint val=\"67000\"/><a:lumMod val=\"110000\"/><a:satMod val=\"105000\"/></a:schemeClr></a:gs><a:gs pos=\"50000\"><a:schemeClr val=\"phClr\"><a:tint val=\"73000\"/><a:lumMod val=\"105000\"/><a:satMod val=\"103000\"/></a:schemeClr></a:gs><a:gs pos=\"100000\"><a:schemeClr val=\"phClr\"><a:tint val=\"81000\"/><a:lumMod val=\"105000\"/><a:satMod val=\"109000\"/></a:schemeClr></a:gs></a:gsLst><a:lin ang=\"5400000\" scaled=\"0\"/></a:gradFill><a:gradFill><a:gsLst><a:gs pos=\"0\"><a:schemeClr val=\"phClr\"><a:tint val=\"94000\"/><a:lumMod val=\"102000\"/><a:satMod val=\"103000\"/></a:schemeClr></a:gs><a:gs pos=\"50000\"><a:schemeClr val=\"phClr\"><a:shade val=\"100000\"/><a:lumMod val=\"100000\"/><a:satMod val=\"110000\"/></a:schemeClr></a:gs><a:gs pos=\"100000\"><a:schemeClr val=\"phClr\"><a:shade val=\"78000\"/><a:lumMod val=\"99000\"/><a:satMod val=\"120000\"/></a:schemeClr></a:gs></a:gsLst><a:lin ang=\"5400000\" scaled=\"0\"/></a:gradFill></a:fillStyleLst><a:lnStyleLst><a:ln w=\"12700\"><a:solidFill><a:schemeClr val=\"phClr\"/></a:solidFill><a:prstDash val=\"solid\"/></a:ln><a:ln w=\"19050\"><a:solidFill><a:schemeClr val=\"phClr\"/></a:solidFill><a:prstDash val=\"solid\"/></a:ln><a:ln w=\"25400\"><a:solidFill><a:schemeClr val=\"phClr\"/></a:solidFill><a:prstDash val=\"solid\"/></a:ln></a:lnStyleLst><a:effectStyleLst><a:effectStyle><a:effectLst/></a:effectStyle><a:effectStyle><a:effectLst/></a:effectStyle><a:effectStyle><a:effectLst><a:outerShdw blurRad=\"57150\" dist=\"19050\" dir=\"5400000\"><a:srgbClr val=\"000000\"><a:alpha val=\"63000\"/></a:srgbClr></a:outerShdw></a:effectLst></a:effectStyle></a:effectStyleLst><a:bgFillStyleLst><a:solidFill><a:schemeClr val=\"phClr\"/></a:solidFill><a:solidFill><a:schemeClr val=\"phClr\"><a:tint val=\"95000\"/><a:satMod val=\"170000\"/></a:schemeClr></a:solidFill><a:gradFill><a:gsLst><a:gs pos=\"0\"><a:schemeClr val=\"phClr\"><a:tint val=\"93000\"/><a:shade val=\"98000\"/><a:lumMod val=\"102000\"/><a:satMod val=\"150000\"/></a:schemeClr></a:gs><a:gs pos=\"50000\"><a:schemeClr val=\"phClr\"><a:tint val=\"98000\"/><a:shade val=\"90000\"/><a:lumMod val=\"103000\"/><a:satMod val=\"130000\"/></a:schemeClr></a:gs><a:gs pos=\"100000\"><a:schemeClr val=\"phClr\"><a:shade val=\"63000\"/><a:satMod val=\"120000\"/></a:schemeClr></a:gs></a:gsLst><a:lin ang=\"5400000\" scaled=\"0\"/></a:gradFill></a:bgFillStyleLst></a:fmtScheme></a:themeElements></a:theme>", "xl/sharedStrings.xml": "<?xml version=\"1.0\" encoding=\"utf-8\"?><x:sst xmlns:x=\"http://schemas.openxmlformats.org/spreadsheetml/2006/main\" />", "xl/worksheets/sheet1.xml": "<?xml version='1.0' encoding='UTF-8'?>\n<x:worksheet xmlns:x=\"http://schemas.openxmlformats.org/spreadsheetml/2006/main\"><x:sheetPr><x:pageSetUpPr fitToPage=\"1\"/></x:sheetPr><x:sheetViews><x:sheetView showGridLines=\"0\" workbookViewId=\"0\"><x:pane ySplit=\"1\" topLeftCell=\"A2\" activePane=\"bottomLeft\" state=\"frozen\"/></x:sheetView></x:sheetViews><x:sheetFormatPr defaultRowHeight=\"15\"/><x:cols><x:col min=\"1\" max=\"1\" width=\"52\" hidden=\"0\" customWidth=\"1\"/><x:col min=\"2\" max=\"2\" width=\"12\" hidden=\"0\" customWidth=\"1\"/><x:col min=\"3\" max=\"3\" width=\"12\" hidden=\"0\" customWidth=\"1\"/><x:col min=\"4\" max=\"4\" width=\"18\" hidden=\"0\" customWidth=\"1\"/><x:col min=\"5\" max=\"5\" width=\"12\" hidden=\"0\" customWidth=\"1\"/><x:col min=\"6\" max=\"6\" width=\"14\" hidden=\"0\" customWidth=\"1\"/><x:col min=\"7\" max=\"7\" width=\"12\" hidden=\"0\" customWidth=\"1\"/><x:col min=\"8\" max=\"8\" width=\"12\" hidden=\"0\" customWidth=\"1\"/><x:col min=\"9\" max=\"9\" width=\"13\" hidden=\"0\" customWidth=\"1\"/><x:col min=\"10\" max=\"10\" width=\"16\" hidden=\"0\" customWidth=\"1\"/><x:col min=\"11\" max=\"11\" width=\"120\" hidden=\"0\" customWidth=\"1\"/><x:col min=\"12\" max=\"12\" width=\"12\" hidden=\"0\" customWidth=\"1\"/><x:col min=\"13\" max=\"13\" width=\"16\" hidden=\"0\" customWidth=\"1\"/><x:col min=\"14\" max=\"14\" width=\"16\" hidden=\"0\" customWidth=\"1\"/><x:col min=\"15\" max=\"15\" width=\"16\" hidden=\"0\" customWidth=\"1\"/><x:col min=\"16\" max=\"16\" width=\"14\" hidden=\"0\" customWidth=\"1\"/><x:col min=\"17\" max=\"17\" width=\"14\" hidden=\"0\" customWidth=\"1\"/><x:col min=\"18\" max=\"18\" width=\"16\" hidden=\"0\" customWidth=\"1\"/></x:cols><x:sheetData><x:row r=\"1\" ht=\"24\" customHeight=\"1\"><x:c r=\"A1\" s=\"11\" t=\"str\"><x:v>标题</x:v></x:c><x:c r=\"B1\" s=\"11\" t=\"str\"><x:v>执行者</x:v></x:c><x:c r=\"C1\" s=\"11\" t=\"str\"><x:v>任务ID</x:v></x:c><x:c r=\"D1\" s=\"11\" t=\"str\"><x:v>任务 ObjectId</x:v></x:c><x:c r=\"E1\" s=\"11\" t=\"str\"><x:v>创建者</x:v></x:c><x:c r=\"F1\" s=\"11\" t=\"str\"><x:v>问题解决人</x:v></x:c><x:c r=\"G1\" s=\"11\" t=\"str\"><x:v>任务状态</x:v></x:c><x:c r=\"H1\" s=\"11\" t=\"str\"><x:v>严重程度</x:v></x:c><x:c r=\"I1\" s=\"11\" t=\"str\"><x:v>所属环境</x:v></x:c><x:c r=\"J1\" s=\"11\" t=\"str\"><x:v>修复的版本</x:v></x:c><x:c r=\"K1\" s=\"11\" t=\"str\"><x:v>问题描述</x:v></x:c><x:c r=\"L1\" s=\"11\" t=\"str\"><x:v>缺陷分类</x:v></x:c><x:c r=\"M1\" s=\"11\" t=\"str\"><x:v>创建时间</x:v></x:c><x:c r=\"N1\" s=\"11\" t=\"str\"><x:v>完成时间</x:v></x:c><x:c r=\"O1\" s=\"11\" t=\"str\"><x:v>更新时间</x:v></x:c><x:c r=\"P1\" s=\"11\" t=\"str\"><x:v>缺陷类型</x:v></x:c><x:c r=\"Q1\" s=\"11\" t=\"str\"><x:v>复现概率</x:v></x:c><x:c r=\"R1\" s=\"11\" t=\"str\"><x:v>影响的版本</x:v></x:c></x:row>@@</x:sheetData><x:pageMargins left=\"0.25\" right=\"0.25\" top=\"0.25\" bottom=\"0.25\" header=\"0.3\" footer=\"0.3\"/><x:pageSetup orientation=\"landscape\" fitToWidth=\"1\" fitToHeight=\"0\"/><x:drawing xmlns:r=\"http://schemas.openxmlformats.org/officeDocument/2006/relationships\" r:id=\"Rf697c5e3ff584736\"/></x:worksheet>", "xl/drawings/drawing1.xml": "<?xml version=\"1.0\" encoding=\"utf-8\"?><xdr:wsDr xmlns:xdr=\"http://schemas.openxmlformats.org/drawingml/2006/spreadsheetDrawing\">@@</xdr:wsDr>", "_rels/.rels": "<?xml version=\"1.0\" encoding=\"utf-8\"?><Relationships xmlns=\"http://schemas.openxmlformats.org/package/2006/relationships\"><Relationship Type=\"http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument\" Target=\"/xl/workbook.xml\" Id=\"Rca61155be63c4771\" /></Relationships>", "xl/drawings/_rels/drawing1.xml.rels": "<?xml version=\"1.0\" encoding=\"utf-8\"?><Relationships xmlns=\"http://schemas.openxmlformats.org/package/2006/relationships\">@@</Relationships>", "xl/_rels/workbook.xml.rels": "<?xml version=\"1.0\" encoding=\"utf-8\"?><Relationships xmlns=\"http://schemas.openxmlformats.org/package/2006/relationships\"><Relationship Type=\"http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles\" Target=\"/xl/styles.xml\" Id=\"R4995c1b662a84e94\" /><Relationship Type=\"http://schemas.openxmlformats.org/officeDocument/2006/relationships/theme\" Target=\"/xl/theme/theme1.xml\" Id=\"Rf89546d341c742af\" /><Relationship Type=\"http://schemas.openxmlformats.org/officeDocument/2006/relationships/sharedStrings\" Target=\"/xl/sharedStrings.xml\" Id=\"R775fab66c48448d4\" /><Relationship Type=\"http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet\" Target=\"/xl/worksheets/sheet1.xml\" Id=\"Rf67470d4ffa44a79\" /></Relationships>", "xl/worksheets/_rels/sheet1.xml.rels": "<?xml version=\"1.0\" encoding=\"utf-8\"?><Relationships xmlns=\"http://schemas.openxmlformats.org/package/2006/relationships\"><Relationship Type=\"http://schemas.openxmlformats.org/officeDocument/2006/relationships/drawing\" Target=\"/xl/drawings/drawing1.xml\" Id=\"Rf697c5e3ff584736\" /></Relationships>", "[Content_Types].xml": "<?xml version=\"1.0\" encoding=\"utf-8\"?><Types xmlns=\"http://schemas.openxmlformats.org/package/2006/content-types\"><Default Extension=\"xml\" ContentType=\"application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml\" /><Default Extension=\"jpg\" ContentType=\"image/jpeg\" /><Default Extension=\"rels\" ContentType=\"application/vnd.openxmlformats-package.relationships+xml\" /><Override PartName=\"/xl/styles.xml\" ContentType=\"application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml\" /><Override PartName=\"/xl/theme/theme1.xml\" ContentType=\"application/vnd.openxmlformats-officedocument.theme+xml\" /><Override PartName=\"/xl/sharedStrings.xml\" ContentType=\"application/vnd.openxmlformats-officedocument.spreadsheetml.sharedStrings+xml\" /><Override PartName=\"/xl/worksheets/sheet1.xml\" ContentType=\"application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml\" /><Override PartName=\"/xl/drawings/drawing1.xml\" ContentType=\"application/vnd.openxmlformats-officedocument.drawing+xml\" /></Types>", "anchor": "<xdr:oneCellAnchor><xdr:from><xdr:col>10</xdr:col><xdr:colOff>95250</xdr:colOff><xdr:row>1</xdr:row><xdr:rowOff>933450</xdr:rowOff></xdr:from><xdr:ext cx=\"3409950\" cy=\"1543050\" /><xdr:pic><xdr:nvPicPr><xdr:cNvPr id=\"1\" name=\"ae3fe592-d61b-412f-ba2c-69241528f5c5\" /><xdr:cNvPicPr><a:picLocks noChangeAspect=\"1\" xmlns:a=\"http://schemas.openxmlformats.org/drawingml/2006/main\" /></xdr:cNvPicPr></xdr:nvPicPr><xdr:blipFill><a:blip r:embed=\"Re87c4f8b7878412f\" xmlns:r=\"http://schemas.openxmlformats.org/officeDocument/2006/relationships\" xmlns:a=\"http://schemas.openxmlformats.org/drawingml/2006/main\" /><a:stretch xmlns:a=\"http://schemas.openxmlformats.org/drawingml/2006/main\"><a:fillRect /></a:stretch></xdr:blipFill><xdr:spPr><a:prstGeom prst=\"rect\" xmlns:a=\"http://schemas.openxmlformats.org/drawingml/2006/main\" /></xdr:spPr></xdr:pic><xdr:clientData /></xdr:oneCellAnchor>"};
$('tbExcel').onclick=()=>exportTB(checkedTB,'xlsx');
async function exportExcel(rows,data,name){
 const parts={...bookTemplate},anchor=parts.anchor;delete parts.anchor;
 const files=[],xml=v=>v.replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;');
 function row(n,style,h,start,vals){
  return '<x:row r="'+n+'" ht="'+h+'" customHeight="1">'+vals.map((v,i)=>'<x:c r="'+String.fromCharCode(start+i)+n+'" s="'+style+'" t="inlineStr"><x:is><x:t xml:space="preserve">'+xml(v)+'</x:t></x:is></x:c>').join('')+'</x:row>'
 }
 const put=(path,v)=>parts[path]=parts[path].replace('@@',()=>v);
 put('xl/worksheets/sheet1.xml',data.slice(1).map((r,i)=>row(i+2,i%2?13:12,390,65,r)).join(''));
 let drawing='',rels='',k=0;
 try{
 for(const [i,r] of rows.entries()){
 const pics=pictures(r.node).sort(([a],[b])=>Number(a==='设计稿')-Number(b==='设计稿'));
 for(const [idx,[label,img]] of pics.entries()){
  const pic=new Image();pic.src=img.src;await pic.decode();
  const scale=Math.min((pics.length===1?740:358)/pic.naturalWidth,(pics.length>2?193:384)/pic.naturalHeight),w=Math.round(scale*pic.naturalWidth),h=Math.round(scale*pic.naturalHeight);
  k++;const file='xl/media/image'+k+(pic.src.startsWith('data:image/png')?'.png':'.jpg');
  files.push([file,Uint8Array.from(atob(pic.src.split(',')[1]),c=>c.charCodeAt(0))]);
  const x=10+376*(idx%2),y=98+204*Math.floor(idx/2);
  drawing+=anchor.replace(/<xdr:row>\d+/,'<xdr:row>'+(i+1)).replace(/<xdr:rowOff>\d+/,'<xdr:rowOff>'+y*9525).replace(/<xdr:colOff>\d+/,'<xdr:colOff>'+x*9525).replace(/cx="\d+" cy="\d+"/,'cx="'+w*9525+'" cy="'+h*9525+'"').replace(/id="1" name="[^"]+"/,'id="'+k+'" name="Image '+k+'"').replace(/r:embed="[^"]+"/,'r:embed="rId'+k+'"');
  rels+='<Relationship Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/image" Target="/'+file+'" Id="rId'+k+'"/>';
 }
 }
 put('xl/drawings/drawing1.xml',drawing);put('xl/drawings/_rels/drawing1.xml.rels',rels);
 if(!parts['[Content_Types].xml'].includes('Extension="png"'))parts['[Content_Types].xml']=parts['[Content_Types].xml'].replace('<Override ','<Default Extension="png" ContentType="image/png"/><Override ');
 for(const [path,v] of Object.entries(parts))files.push([path,enc.encode(v)]);
 const a=txt('a','');a.href=URL.createObjectURL(zipFiles(files).slice(0,undefined,'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'));a.download=name+'-含截图.xlsx';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),30000)
 }catch{$('tbMsg').textContent='生成 Excel 失败，请刷新报告后重试。'}
}
