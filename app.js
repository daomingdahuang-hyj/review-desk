'use strict';
const $=id=>document.getElementById(id),enc=new TextEncoder(),dec=new TextDecoder(),repo='daomingdahuang-hyj/review-desk',prefix='RD1.',container=$('cards'),frame=$('report');
let recentOnly=false;const recent=new Set();let key,cards=[],current,reportHTML='',teamRows=[],generation=0;
const txt=(tag,value,cls='')=>{let e=document.createElement(tag);e.className=cls;e.textContent=value;return e};
async function file(name){const r=await fetch('./'+name,{cache:'no-store'});if(!r.ok)throw Error('network');return new Uint8Array(await r.arrayBuffer())}
function decrypt(k,bytes,tag){return crypto.subtle.decrypt({name:'AES-GCM',iv:bytes.slice(0,12),additionalData:enc.encode(tag)},k,bytes.slice(12))}
async function unpack(k,b,tag){const plain=await decrypt(k,b,tag);return new Response(new Blob([plain]).stream().pipeThrough(new DecompressionStream('gzip'))).text()}
$('login').onsubmit=async e=>{
 e.preventDefault();const button=e.target.querySelector('button');button.disabled=true;$('error').textContent='正在解锁…';
 try{
 const b=await file('catalog.bin'),raw=await crypto.subtle.importKey('raw',enc.encode($('secret').value.trim()),'PBKDF2',false,['deriveKey']);
 const k=await crypto.subtle.deriveKey({name:'PBKDF2',hash:'SHA-256',salt:b.slice(0,16),iterations:600000},raw,{name:'AES-GCM',length:256},false,['encrypt','decrypt']);
 cards=JSON.parse(await unpack(k,b.slice(16),'directory-v1'));key=k;$('secret').value='';$('gate').hidden=true;$('home').hidden=false;$('lock').hidden=false;render();openProof()
 }catch(err){$('error').textContent=err.name==='OperationError'?'密码不正确或文件已更新，请重试。':'目录加载失败。请检查网络，使用最新版浏览器通过网站访问。'}finally{button.disabled=false}
}
$('lock').onclick=()=>location.reload();
function render(){
 const term=$('term').value.trim().toLowerCase(),a=$('from').value,b=$('to').value;
 const list=cards.filter(c=>(!recentOnly||recent.has(c.id))&&(!a||c.date>=a)&&(!b||c.date<=b)&&[c.name,c.by,c.tag,...c.items.flat()].join(' ').toLowerCase().replaceAll('模版','模板').includes(term.replaceAll('模版','模板'))).sort((x,y)=>y.date.localeCompare(x.date));
 $('count').textContent=list.length+' 个项目';container.replaceChildren();$('notice').textContent=a&&b&&a>b?'开始日期不能晚于结束日期。':list.length?'':recentOnly&&!recent.size?'本次解锁后还没有查看报告。':'没有匹配的报告，请调整关键词或日期。';
 for(const c of list){
 const tile=txt('article','','card'),top=txt('div','','row'),foot=txt('div','','row'),open=txt('button','查看报告 →','main'),dl=txt('button','下载 HTML');
 top.append(txt('span',c.tag,'badge'),txt('time',c.date));foot.append(open,dl);const cover=txt('div','','cover');
 cover.innerHTML='<svg viewBox="0 0 180 120" aria-hidden="true"><defs><linearGradient id="blue" x2="0" y2="1"><stop stop-color="#78b2ff"/><stop offset="1" stop-color="#165dff"/></linearGradient></defs><g transform="rotate(12 108 65)"><rect x="67" y="17" width="82" height="92" rx="8" fill="#a0c5ff"/></g><g transform="rotate(-9 80 55)"><rect x="38" y="9" width="89" height="98" rx="8" fill="#fff" stroke="#bad7ff"/><rect x="50" y="24" width="29" height="6" rx="3" fill="#76a9fb"/><path d="M51 42h61M51 53h47" stroke="#deebff" stroke-width="4"/><path d="M55 91V72m14 19V64m14 27V77" stroke="#5899ff" stroke-width="8"/></g><circle cx="122" cy="81" r="26" fill="url(#blue)"/><path d="M110 80l9 9 16-18" stroke="white" fill="none" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"/></svg>';
 cover.prepend(txt('span',c.tag,'badge'));top.replaceChildren(txt('span','执行人　'+c.by),txt('time',c.date));tile.append(cover,txt('h2',c.name),top,foot);
 tile.onclick=async e=>{if(tile.dataset.busy)return;tile.dataset.busy='yes';const save=e.target===dl;open.disabled=dl.disabled=true;$('notice').textContent='正在解密报告…';
 try{let doc=await unpack(key,await file(c.f),c.id);$('notice').textContent='';if(save)download(c,doc);else view(c,doc)}catch{$('notice').textContent='报告加载失败，请刷新后重试。'}finally{delete tile.dataset.busy;open.disabled=dl.disabled=false}}
 container.append(tile)
 }
}
$('search').oninput=render;$('search').onreset=()=>requestAnimationFrame(render);$('search').onsubmit=e=>e.preventDefault();
function download(c,html){let a=document.createElement('a');a.href=URL.createObjectURL(new Blob([html],{type:'text/html;charset=utf-8'}));a.download=c.name+'-'+c.date+'.html';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),30000)}
$('download').onclick=()=>download(current,reportHTML);
function view(c,doc){
 tbReady=false;checkedTB.clear();levelsTB.clear();$('tbSearch').value=$('tbKind').value='';$('tbMode').selectedIndex=0;manage.disabled=true;
 recent.add(c.id);current=c;reportHTML=doc;$('title').textContent=c.name;$('home').hidden=document.querySelector('header').hidden=true;$('reader').hidden=false;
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
$('back').onclick=()=>{generation++;frame.onload=$('directory').onclick=$('personal').onclick=null;frame.removeAttribute('srcdoc');reportHTML='';current=null;teamRows=[];$('reader').hidden=true;$('home').hidden=document.querySelector('header').hidden=false;$('feed').replaceChildren();render()};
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

function mode(value){
 recentOnly=value;
 $('all').classList.toggle('chosen',!value);$('recent').classList.toggle('chosen',value);
 $('where').textContent=value?'最近查看':'全部项目';$('search').reset();render()
}
$('all').onclick=()=>mode(false);$('recent').onclick=()=>mode(true);$('all').classList.add('chosen');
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
<div class="tbTools"><span id="tbTotal"></span><button id="tbSave">下载 CSV</button><button class="main" id="tbZip">含图下载 ZIP</button></div>`;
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
const checkedTB=new Set(),levelsTB=new Map();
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
  const kind=n.dataset.kind,low=!!n.closest('#low'),module=current.name.replace(/^P\d+\s*/i,'');
  const brief=tbMeta.copy[current.id]?.[id];
  const desc=brief?'实际：'+brief[1]+'\n预期：'+brief[2]+'\n截图：'+proofURL+brief[3]:'实际：'+vals[0]+vals[1]+'\n预期：'+vals[2];
  title=brief?.[0]||title;
  return [{id,node:n,title,kind,module,desc,mode,sources:sources.join('\n')||'未评价',level:levelsTB.get(id)||(low?'轻微':'一般'),ok:mode==='已通过'&&vals.length>=3&&tbReady}]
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
  const level=txt('select','');level.setAttribute('aria-label',r.id+' 严重程度');for(const s of ['轻微','一般','严重','致命'])level.add(new Option(s,s));level.value=r.level;level.onchange=()=>levelsTB.set(r.id,level.value);cell(level);
  const dl=txt('button','下载');dl.disabled=!r.ok;dl.onclick=()=>exportTB(new Set([r.id]));const actions=txt('div','');const zip=txt('button','含图');zip.disabled=!r.ok;zip.onclick=()=>exportTB(new Set([r.id]),true);actions.append(dl,zip);cell(actions);list.append(tr)
 }
 function totals(){
  const n=eligible.filter(r=>checkedTB.has(r.id)).length;
  $('tbAll').checked=n>0&&n===eligible.length;$('tbAll').indeterminate=n>0&&n<eligible.length;$('tbAll').disabled=!eligible.length;
  $('tbTotal').textContent='已选 '+checkedTB.size+' 条（含其他筛选项）';$('tbZip').disabled=$('tbSave').disabled=!checkedTB.size||!tbReady
 }
 $('tbAll').onchange=()=>{for(const r of eligible)$('tbAll').checked?checkedTB.add(r.id):checkedTB.delete(r.id);drawTB()};totals()
}
function exportTB(ids,zip=false){
 const rows=tbRows().filter(r=>ids.has(r.id)&&r.ok);if(!rows.length||rows.length!==ids.size){drawTB();return}
 const data=[tbMeta.header,...rows.map(r=>[(r.kind==='UI'?'UI':'UE')+'-'+r.module+'-'+r.title,'','','',tbMeta.author,'','待处理',levelsTB.get(r.id)||r.level,'测试环境','',r.desc,'','','',''])];
 const csv='\uFEFF'+data.map(row=>row.map(v=>'"'+v.replaceAll('"','""')+'"').join(',')).join('\n')+'\n';
 const name=rows.length===1?data[1][0]:rows[0].module+'-'+rows.length+'条';
 const files=[['问题清单.csv',enc.encode(csv)]];
 if(zip)rows.forEach((r,i)=>pictures(r.node).forEach(([label,img],j)=>{
  const [meta,raw]=img.src.split(',');
  files.push([data[i+1][0]+'/'+label+(j+1)+(meta.includes('png')?'.png':'.jpg'),Uint8Array.from(atob(raw),x=>x.charCodeAt(0))])
 }));
 const a=txt('a','');a.href=URL.createObjectURL(zip?zipFiles(files):new Blob([csv],{type:'text/csv;charset=utf-8'}));a.download=name+(zip?'-含截图.zip':'.csv');a.click();setTimeout(()=>URL.revokeObjectURL(a.href),30000)
}
manage.onclick=async()=>{
 tbMeta=JSON.parse(dec.decode(await decrypt(key,Uint8Array.from(atob(tbConfig),c=>c.charCodeAt(0)),'tb-template-v1')));
 $('tbInfo').textContent=current.name+'　·　创建者 '+tbMeta.author+'　·　待处理　·　测试环境';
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
