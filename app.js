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
<div class="tbTools"><span id="tbTotal"></span><button id="tbSave">下载 CSV</button><button id="tbZip">原图 ZIP</button><button class="main" id="tbExcel">含图 Excel</button></div>`;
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
 const data=[tbMeta.header,...rows.map(r=>[(r.kind==='UI'?'UI':'UE')+'-'+r.module+'-'+r.title,'','','',tbMeta.author,'','待处理',levelsTB.get(r.id)||r.level,'测试环境','',r.desc,'','','',''])];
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
// XLSX browser
const bookTemplate={"xl/workbook.xml": "<?xml version='1.0' encoding='UTF-8'?>\n<x:workbook xmlns:x=\"http://schemas.openxmlformats.org/spreadsheetml/2006/main\"><x:sheets><x:sheet xmlns:r=\"http://schemas.openxmlformats.org/officeDocument/2006/relationships\" name=\"任务信息表\" sheetId=\"1\" r:id=\"R1eaa7ff7ea354f1e\"/><x:sheet xmlns:r=\"http://schemas.openxmlformats.org/officeDocument/2006/relationships\" name=\"问题截图\" sheetId=\"2\" r:id=\"R61029ba0763941ae\"/></x:sheets><x:definedNames><x:definedName name=\"_xlnm.Print_Titles\" localSheetId=\"0\">'任务信息表'!$1:$1</x:definedName><x:definedName name=\"_xlnm.Print_Titles\" localSheetId=\"1\">'问题截图'!$1:$5</x:definedName></x:definedNames><x:calcPr calcMode=\"autoNoTable\" iterate=\"1\" iterateCount=\"100\" iterateDelta=\"0.001\"/></x:workbook>", "xl/styles.xml": "<?xml version='1.0' encoding='UTF-8'?>\n<x:styleSheet xmlns:x=\"http://schemas.openxmlformats.org/spreadsheetml/2006/main\"><x:fonts count=\"5\"><x:font><x:sz val=\"11\"/><x:name val=\"Carlito\"/></x:font><x:font><x:sz val=\"10\"/><x:color rgb=\"FF1D2129\"/><x:name val=\"Helvetica Neue\"/></x:font><x:font><x:b/><x:sz val=\"10\"/><x:color rgb=\"FF14448A\"/><x:name val=\"Helvetica Neue\"/></x:font><x:font><x:b/><x:sz val=\"14\"/><x:color rgb=\"FF14448A\"/><x:name val=\"Helvetica Neue\"/></x:font><x:font><x:sz val=\"11\"/><x:name val=\"Helvetica Neue\"/></x:font></x:fonts><x:fills count=\"5\"><x:fill><x:patternFill patternType=\"none\"/></x:fill><x:fill><x:patternFill patternType=\"gray125\"/></x:fill><x:fill><x:patternFill patternType=\"solid\"><x:fgColor rgb=\"FFFFFFFF\"/></x:patternFill></x:fill><x:fill><x:patternFill patternType=\"solid\"><x:fgColor rgb=\"FFDBEBFF\"/></x:patternFill></x:fill><x:fill><x:patternFill patternType=\"solid\"><x:fgColor rgb=\"FFF5F9FF\"/></x:patternFill></x:fill></x:fills><x:borders count=\"2\"><x:border><x:left/><x:right/><x:top/><x:bottom/><x:diagonal/></x:border><x:border><x:left/><x:right/><x:top/><x:bottom style=\"thin\"><x:color rgb=\"FFB5D3FF\"/></x:bottom><x:diagonal/></x:border></x:borders><x:cellStyleXfs count=\"1\"><x:xf numFmtId=\"0\" fontId=\"4\" fillId=\"0\" borderId=\"0\" applyAlignment=\"1\"><x:alignment vertical=\"center\"/></x:xf></x:cellStyleXfs><x:cellXfs count=\"16\"><x:xf numFmtId=\"0\" fontId=\"4\" fillId=\"0\" borderId=\"0\" xfId=\"0\" applyAlignment=\"1\"><x:alignment vertical=\"center\"/></x:xf><x:xf numFmtId=\"0\" fontId=\"0\" fillId=\"2\" borderId=\"0\" xfId=\"0\" applyNumberFormat=\"1\" applyFont=\"1\" applyFill=\"1\" applyBorder=\"1\" applyAlignment=\"1\"><x:alignment vertical=\"center\"/></x:xf><x:xf numFmtId=\"0\" fontId=\"0\" fillId=\"0\" borderId=\"0\" xfId=\"0\" applyNumberFormat=\"1\" applyFont=\"1\" applyFill=\"1\" applyBorder=\"1\" applyAlignment=\"1\"><x:alignment vertical=\"center\"/></x:xf><x:xf numFmtId=\"0\" fontId=\"1\" fillId=\"2\" borderId=\"0\" xfId=\"0\" applyNumberFormat=\"1\" applyFont=\"1\" applyFill=\"1\" applyBorder=\"1\" applyAlignment=\"1\"><x:alignment vertical=\"center\"/></x:xf><x:xf numFmtId=\"0\" fontId=\"1\" fillId=\"2\" borderId=\"0\" xfId=\"0\" applyNumberFormat=\"1\" applyFont=\"1\" applyFill=\"1\" applyBorder=\"1\" applyAlignment=\"1\"><x:alignment wrapText=\"1\" vertical=\"center\"/></x:xf><x:xf numFmtId=\"0\" fontId=\"1\" fillId=\"2\" borderId=\"0\" xfId=\"0\" applyNumberFormat=\"1\" applyFont=\"1\" applyFill=\"1\" applyBorder=\"1\" applyAlignment=\"1\"><x:alignment horizontal=\"left\" wrapText=\"1\" vertical=\"center\"/></x:xf><x:xf numFmtId=\"0\" fontId=\"1\" fillId=\"2\" borderId=\"0\" xfId=\"0\" applyNumberFormat=\"1\" applyFont=\"1\" applyFill=\"1\" applyBorder=\"1\" applyAlignment=\"1\"><x:alignment horizontal=\"left\" vertical=\"center\" wrapText=\"1\"/></x:xf><x:xf numFmtId=\"0\" fontId=\"0\" fillId=\"3\" borderId=\"0\" xfId=\"0\" applyNumberFormat=\"1\" applyFont=\"1\" applyFill=\"1\" applyBorder=\"1\" applyAlignment=\"1\"><x:alignment vertical=\"center\"/></x:xf><x:xf numFmtId=\"0\" fontId=\"2\" fillId=\"3\" borderId=\"0\" xfId=\"0\" applyNumberFormat=\"1\" applyFont=\"1\" applyFill=\"1\" applyBorder=\"1\" applyAlignment=\"1\"><x:alignment vertical=\"center\"/></x:xf><x:xf numFmtId=\"0\" fontId=\"2\" fillId=\"3\" borderId=\"0\" xfId=\"0\" applyNumberFormat=\"1\" applyFont=\"1\" applyFill=\"1\" applyBorder=\"1\" applyAlignment=\"1\"><x:alignment wrapText=\"1\" vertical=\"center\"/></x:xf><x:xf numFmtId=\"0\" fontId=\"2\" fillId=\"3\" borderId=\"0\" xfId=\"0\" applyNumberFormat=\"1\" applyFont=\"1\" applyFill=\"1\" applyBorder=\"1\" applyAlignment=\"1\"><x:alignment horizontal=\"center\" wrapText=\"1\" vertical=\"center\"/></x:xf><x:xf numFmtId=\"0\" fontId=\"2\" fillId=\"3\" borderId=\"0\" xfId=\"0\" applyNumberFormat=\"1\" applyFont=\"1\" applyFill=\"1\" applyBorder=\"1\" applyAlignment=\"1\"><x:alignment horizontal=\"center\" vertical=\"center\" wrapText=\"1\"/></x:xf><x:xf numFmtId=\"0\" fontId=\"3\" fillId=\"2\" borderId=\"0\" xfId=\"0\" applyNumberFormat=\"1\" applyFont=\"1\" applyFill=\"1\" applyBorder=\"1\" applyAlignment=\"1\"><x:alignment horizontal=\"left\" vertical=\"center\" wrapText=\"1\"/></x:xf><x:xf numFmtId=\"0\" fontId=\"3\" fillId=\"2\" borderId=\"1\" xfId=\"0\" applyNumberFormat=\"1\" applyFont=\"1\" applyFill=\"1\" applyBorder=\"1\" applyAlignment=\"1\"><x:alignment horizontal=\"left\" vertical=\"center\" wrapText=\"1\"/></x:xf><x:xf numFmtId=\"0\" fontId=\"1\" fillId=\"2\" borderId=\"1\" xfId=\"0\" applyNumberFormat=\"1\" applyFont=\"1\" applyFill=\"1\" applyBorder=\"1\" applyAlignment=\"1\"><x:alignment horizontal=\"left\" vertical=\"center\" wrapText=\"1\"/></x:xf><x:xf numFmtId=\"0\" fontId=\"1\" fillId=\"4\" borderId=\"0\" xfId=\"0\" applyNumberFormat=\"1\" applyFont=\"1\" applyFill=\"1\" applyBorder=\"1\" applyAlignment=\"1\"><x:alignment horizontal=\"left\" vertical=\"center\" wrapText=\"1\"/></x:xf></x:cellXfs><x:cellStyles count=\"1\"><x:cellStyle name=\"Normal\" xfId=\"0\"/></x:cellStyles></x:styleSheet>", "xl/theme/theme1.xml": "<?xml version='1.0' encoding='UTF-8'?>\n<a:theme xmlns:a=\"http://schemas.openxmlformats.org/drawingml/2006/main\" name=\"ChatGPT\"><a:themeElements><a:clrScheme name=\"ChatGPT\"><a:dk1><a:sysClr val=\"windowText\" lastClr=\"000000\"/></a:dk1><a:lt1><a:sysClr val=\"window\" lastClr=\"FFFFFF\"/></a:lt1><a:dk2><a:srgbClr val=\"0E2841\"/></a:dk2><a:lt2><a:srgbClr val=\"E8E8E8\"/></a:lt2><a:accent1><a:srgbClr val=\"156082\"/></a:accent1><a:accent2><a:srgbClr val=\"E97132\"/></a:accent2><a:accent3><a:srgbClr val=\"196B24\"/></a:accent3><a:accent4><a:srgbClr val=\"0F9ED5\"/></a:accent4><a:accent5><a:srgbClr val=\"A02B93\"/></a:accent5><a:accent6><a:srgbClr val=\"4EA72E\"/></a:accent6><a:hlink><a:srgbClr val=\"467886\"/></a:hlink><a:folHlink><a:srgbClr val=\"96607D\"/></a:folHlink></a:clrScheme><a:fontScheme name=\"Office\"><a:majorFont><a:latin typeface=\"Helvetica Neue\"/><a:ea typeface=\"Calibri Light\"/><a:cs typeface=\"Calibri Light\"/></a:majorFont><a:minorFont><a:latin typeface=\"Helvetica Neue\"/><a:ea typeface=\"Calibri\"/><a:cs typeface=\"Calibri\"/></a:minorFont></a:fontScheme><a:fmtScheme name=\"ChatGPT\"><a:fillStyleLst><a:solidFill><a:schemeClr val=\"phClr\"/></a:solidFill><a:gradFill><a:gsLst><a:gs pos=\"0\"><a:schemeClr val=\"phClr\"><a:tint val=\"67000\"/><a:lumMod val=\"110000\"/><a:satMod val=\"105000\"/></a:schemeClr></a:gs><a:gs pos=\"50000\"><a:schemeClr val=\"phClr\"><a:tint val=\"73000\"/><a:lumMod val=\"105000\"/><a:satMod val=\"103000\"/></a:schemeClr></a:gs><a:gs pos=\"100000\"><a:schemeClr val=\"phClr\"><a:tint val=\"81000\"/><a:lumMod val=\"105000\"/><a:satMod val=\"109000\"/></a:schemeClr></a:gs></a:gsLst><a:lin ang=\"5400000\" scaled=\"0\"/></a:gradFill><a:gradFill><a:gsLst><a:gs pos=\"0\"><a:schemeClr val=\"phClr\"><a:tint val=\"94000\"/><a:lumMod val=\"102000\"/><a:satMod val=\"103000\"/></a:schemeClr></a:gs><a:gs pos=\"50000\"><a:schemeClr val=\"phClr\"><a:shade val=\"100000\"/><a:lumMod val=\"100000\"/><a:satMod val=\"110000\"/></a:schemeClr></a:gs><a:gs pos=\"100000\"><a:schemeClr val=\"phClr\"><a:shade val=\"78000\"/><a:lumMod val=\"99000\"/><a:satMod val=\"120000\"/></a:schemeClr></a:gs></a:gsLst><a:lin ang=\"5400000\" scaled=\"0\"/></a:gradFill></a:fillStyleLst><a:lnStyleLst><a:ln w=\"12700\"><a:solidFill><a:schemeClr val=\"phClr\"/></a:solidFill><a:prstDash val=\"solid\"/></a:ln><a:ln w=\"19050\"><a:solidFill><a:schemeClr val=\"phClr\"/></a:solidFill><a:prstDash val=\"solid\"/></a:ln><a:ln w=\"25400\"><a:solidFill><a:schemeClr val=\"phClr\"/></a:solidFill><a:prstDash val=\"solid\"/></a:ln></a:lnStyleLst><a:effectStyleLst><a:effectStyle><a:effectLst/></a:effectStyle><a:effectStyle><a:effectLst/></a:effectStyle><a:effectStyle><a:effectLst><a:outerShdw blurRad=\"57150\" dist=\"19050\" dir=\"5400000\"><a:srgbClr val=\"000000\"><a:alpha val=\"63000\"/></a:srgbClr></a:outerShdw></a:effectLst></a:effectStyle></a:effectStyleLst><a:bgFillStyleLst><a:solidFill><a:schemeClr val=\"phClr\"/></a:solidFill><a:solidFill><a:schemeClr val=\"phClr\"><a:tint val=\"95000\"/><a:satMod val=\"170000\"/></a:schemeClr></a:solidFill><a:gradFill><a:gsLst><a:gs pos=\"0\"><a:schemeClr val=\"phClr\"><a:tint val=\"93000\"/><a:shade val=\"98000\"/><a:lumMod val=\"102000\"/><a:satMod val=\"150000\"/></a:schemeClr></a:gs><a:gs pos=\"50000\"><a:schemeClr val=\"phClr\"><a:tint val=\"98000\"/><a:shade val=\"90000\"/><a:lumMod val=\"103000\"/><a:satMod val=\"130000\"/></a:schemeClr></a:gs><a:gs pos=\"100000\"><a:schemeClr val=\"phClr\"><a:shade val=\"63000\"/><a:satMod val=\"120000\"/></a:schemeClr></a:gs></a:gsLst><a:lin ang=\"5400000\" scaled=\"0\"/></a:gradFill></a:bgFillStyleLst></a:fmtScheme></a:themeElements></a:theme>", "xl/sharedStrings.xml": "<?xml version=\"1.0\" encoding=\"utf-8\"?><x:sst xmlns:x=\"http://schemas.openxmlformats.org/spreadsheetml/2006/main\" />", "xl/worksheets/sheet1.xml": "<?xml version='1.0' encoding='UTF-8'?>\n<x:worksheet xmlns:x=\"http://schemas.openxmlformats.org/spreadsheetml/2006/main\"><x:sheetPr><x:pageSetUpPr fitToPage=\"1\"/></x:sheetPr><x:sheetViews><x:sheetView showGridLines=\"0\" workbookViewId=\"0\"><x:pane ySplit=\"1\" topLeftCell=\"A2\" activePane=\"bottomLeft\" state=\"frozen\"/></x:sheetView></x:sheetViews><x:sheetFormatPr defaultRowHeight=\"15\"/><x:cols><x:col min=\"1\" max=\"1\" width=\"39\" hidden=\"0\" customWidth=\"1\"/><x:col min=\"2\" max=\"2\" width=\"12\" hidden=\"0\" customWidth=\"1\"/><x:col min=\"3\" max=\"3\" width=\"12\" hidden=\"0\" customWidth=\"1\"/><x:col min=\"4\" max=\"4\" width=\"18\" hidden=\"0\" customWidth=\"1\"/><x:col min=\"5\" max=\"5\" width=\"12\" hidden=\"0\" customWidth=\"1\"/><x:col min=\"6\" max=\"6\" width=\"14\" hidden=\"0\" customWidth=\"1\"/><x:col min=\"7\" max=\"7\" width=\"12\" hidden=\"0\" customWidth=\"1\"/><x:col min=\"8\" max=\"8\" width=\"12\" hidden=\"0\" customWidth=\"1\"/><x:col min=\"9\" max=\"9\" width=\"13\" hidden=\"0\" customWidth=\"1\"/><x:col min=\"10\" max=\"10\" width=\"14\" hidden=\"0\" customWidth=\"1\"/><x:col min=\"11\" max=\"11\" width=\"80\" hidden=\"0\" customWidth=\"1\"/><x:col min=\"12\" max=\"12\" width=\"12\" hidden=\"0\" customWidth=\"1\"/><x:col min=\"13\" max=\"13\" width=\"16\" hidden=\"0\" customWidth=\"1\"/><x:col min=\"14\" max=\"14\" width=\"16\" hidden=\"0\" customWidth=\"1\"/><x:col min=\"15\" max=\"15\" width=\"16\" hidden=\"0\" customWidth=\"1\"/></x:cols><x:sheetData><x:row r=\"1\" ht=\"24\" customHeight=\"1\"><x:c r=\"A1\" s=\"11\" t=\"str\"><x:v>标题</x:v></x:c><x:c r=\"B1\" s=\"11\" t=\"str\"><x:v>执行者</x:v></x:c><x:c r=\"C1\" s=\"11\" t=\"str\"><x:v>任务ID</x:v></x:c><x:c r=\"D1\" s=\"11\" t=\"str\"><x:v>任务 ObjectId</x:v></x:c><x:c r=\"E1\" s=\"11\" t=\"str\"><x:v>创建者</x:v></x:c><x:c r=\"F1\" s=\"11\" t=\"str\"><x:v>问题解决人</x:v></x:c><x:c r=\"G1\" s=\"11\" t=\"str\"><x:v>任务状态</x:v></x:c><x:c r=\"H1\" s=\"11\" t=\"str\"><x:v>严重程度</x:v></x:c><x:c r=\"I1\" s=\"11\" t=\"str\"><x:v>所属环境</x:v></x:c><x:c r=\"J1\" s=\"11\" t=\"str\"><x:v>修复的版本</x:v></x:c><x:c r=\"K1\" s=\"11\" t=\"str\"><x:v>问题描述</x:v></x:c><x:c r=\"L1\" s=\"11\" t=\"str\"><x:v>缺陷分类</x:v></x:c><x:c r=\"M1\" s=\"11\" t=\"str\"><x:v>创建时间</x:v></x:c><x:c r=\"N1\" s=\"11\" t=\"str\"><x:v>完成时间</x:v></x:c><x:c r=\"O1\" s=\"11\" t=\"str\"><x:v>更新时间</x:v></x:c></x:row>@@</x:sheetData><x:pageMargins left=\"0.25\" right=\"0.25\" top=\"0.25\" bottom=\"0.25\" header=\"0.3\" footer=\"0.3\"/><x:pageSetup orientation=\"landscape\" fitToWidth=\"1\" fitToHeight=\"0\"/></x:worksheet>", "xl/worksheets/sheet2.xml": "<?xml version='1.0' encoding='UTF-8'?>\n<x:worksheet xmlns:x=\"http://schemas.openxmlformats.org/spreadsheetml/2006/main\"><x:sheetPr><x:pageSetUpPr fitToPage=\"1\"/></x:sheetPr><x:sheetViews><x:sheetView showGridLines=\"0\" workbookViewId=\"0\"><x:pane ySplit=\"5\" topLeftCell=\"A6\" activePane=\"bottomLeft\" state=\"frozen\"/></x:sheetView></x:sheetViews><x:sheetFormatPr defaultRowHeight=\"15\"/><x:cols><x:col min=\"1\" max=\"1\" width=\"2.83203125\" hidden=\"0\" customWidth=\"1\"/><x:col min=\"2\" max=\"2\" width=\"38\" hidden=\"0\" customWidth=\"1\"/><x:col min=\"3\" max=\"3\" width=\"14\" hidden=\"0\" customWidth=\"1\"/><x:col min=\"4\" max=\"4\" width=\"120\" hidden=\"0\" customWidth=\"1\"/></x:cols><x:sheetData><x:row r=\"2\" ht=\"24\" customHeight=\"1\"><x:c r=\"B2\" s=\"13\" t=\"str\"><x:v>问题与截图</x:v></x:c><x:c r=\"C2\" s=\"14\"/><x:c r=\"D2\" s=\"14\"/></x:row><x:row r=\"3\"><x:c r=\"B3\" s=\"6\" t=\"str\"><x:v>问题截图</x:v></x:c><x:c r=\"C3\" s=\"6\"/><x:c r=\"D3\" s=\"6\"/></x:row><x:row r=\"5\" ht=\"24\" customHeight=\"1\"><x:c r=\"B5\" s=\"11\" t=\"str\"><x:v>问题与预期</x:v></x:c><x:c r=\"C5\" s=\"11\" t=\"str\"><x:v>图片类型</x:v></x:c><x:c r=\"D5\" s=\"11\" t=\"str\"><x:v>截图</x:v></x:c></x:row>@@</x:sheetData><x:pageMargins left=\"0.25\" right=\"0.25\" top=\"0.25\" bottom=\"0.25\" header=\"0.3\" footer=\"0.3\"/><x:pageSetup orientation=\"landscape\" fitToWidth=\"1\" fitToHeight=\"0\"/><x:drawing xmlns:r=\"http://schemas.openxmlformats.org/officeDocument/2006/relationships\" r:id=\"R3feea61ab2014aa5\"/></x:worksheet>", "xl/drawings/drawing1.xml": "<?xml version=\"1.0\" encoding=\"utf-8\"?><xdr:wsDr xmlns:xdr=\"http://schemas.openxmlformats.org/drawingml/2006/spreadsheetDrawing\">@@</xdr:wsDr>", "_rels/.rels": "<?xml version=\"1.0\" encoding=\"utf-8\"?><Relationships xmlns=\"http://schemas.openxmlformats.org/package/2006/relationships\"><Relationship Type=\"http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument\" Target=\"/xl/workbook.xml\" Id=\"Rd218b932c9774b8b\" /></Relationships>", "xl/drawings/_rels/drawing1.xml.rels": "<?xml version=\"1.0\" encoding=\"utf-8\"?><Relationships xmlns=\"http://schemas.openxmlformats.org/package/2006/relationships\">@@</Relationships>", "xl/_rels/workbook.xml.rels": "<?xml version=\"1.0\" encoding=\"utf-8\"?><Relationships xmlns=\"http://schemas.openxmlformats.org/package/2006/relationships\"><Relationship Type=\"http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles\" Target=\"/xl/styles.xml\" Id=\"Rc71f952fcc02458f\" /><Relationship Type=\"http://schemas.openxmlformats.org/officeDocument/2006/relationships/theme\" Target=\"/xl/theme/theme1.xml\" Id=\"R5774db003b854fbc\" /><Relationship Type=\"http://schemas.openxmlformats.org/officeDocument/2006/relationships/sharedStrings\" Target=\"/xl/sharedStrings.xml\" Id=\"R0e13fbea0f45491b\" /><Relationship Type=\"http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet\" Target=\"/xl/worksheets/sheet1.xml\" Id=\"R1eaa7ff7ea354f1e\" /><Relationship Type=\"http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet\" Target=\"/xl/worksheets/sheet2.xml\" Id=\"R61029ba0763941ae\" /></Relationships>", "xl/worksheets/_rels/sheet2.xml.rels": "<?xml version=\"1.0\" encoding=\"utf-8\"?><Relationships xmlns=\"http://schemas.openxmlformats.org/package/2006/relationships\"><Relationship Type=\"http://schemas.openxmlformats.org/officeDocument/2006/relationships/drawing\" Target=\"/xl/drawings/drawing1.xml\" Id=\"R3feea61ab2014aa5\" /></Relationships>", "[Content_Types].xml": "<?xml version=\"1.0\" encoding=\"utf-8\"?><Types xmlns=\"http://schemas.openxmlformats.org/package/2006/content-types\"><Default Extension=\"xml\" ContentType=\"application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml\" /><Default Extension=\"jpg\" ContentType=\"image/jpeg\" /><Default Extension=\"rels\" ContentType=\"application/vnd.openxmlformats-package.relationships+xml\" /><Override PartName=\"/xl/styles.xml\" ContentType=\"application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml\" /><Override PartName=\"/xl/theme/theme1.xml\" ContentType=\"application/vnd.openxmlformats-officedocument.theme+xml\" /><Override PartName=\"/xl/sharedStrings.xml\" ContentType=\"application/vnd.openxmlformats-officedocument.spreadsheetml.sharedStrings+xml\" /><Override PartName=\"/xl/worksheets/sheet1.xml\" ContentType=\"application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml\" /><Override PartName=\"/xl/worksheets/sheet2.xml\" ContentType=\"application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml\" /><Override PartName=\"/xl/drawings/drawing1.xml\" ContentType=\"application/vnd.openxmlformats-officedocument.drawing+xml\" /></Types>", "anchor": "<xdr:oneCellAnchor><xdr:from><xdr:col>3</xdr:col><xdr:colOff>95250</xdr:colOff><xdr:row>5</xdr:row><xdr:rowOff>95250</xdr:rowOff></xdr:from><xdr:ext cx=\"7239000\" cy=\"3276600\" /><xdr:pic><xdr:nvPicPr><xdr:cNvPr id=\"1\" name=\"7b106892-5c0f-4c23-99ea-cfebd3550bb3\" /><xdr:cNvPicPr><a:picLocks noChangeAspect=\"1\" xmlns:a=\"http://schemas.openxmlformats.org/drawingml/2006/main\" /></xdr:cNvPicPr></xdr:nvPicPr><xdr:blipFill><a:blip r:embed=\"R8b72802a05794b67\" xmlns:r=\"http://schemas.openxmlformats.org/officeDocument/2006/relationships\" xmlns:a=\"http://schemas.openxmlformats.org/drawingml/2006/main\" /><a:stretch xmlns:a=\"http://schemas.openxmlformats.org/drawingml/2006/main\"><a:fillRect /></a:stretch></xdr:blipFill><xdr:spPr><a:prstGeom prst=\"rect\" xmlns:a=\"http://schemas.openxmlformats.org/drawingml/2006/main\" /></xdr:spPr></xdr:pic><xdr:clientData /></xdr:oneCellAnchor>"};
$('tbExcel').onclick=()=>exportTB(checkedTB,'xlsx');
async function exportExcel(rows,data,name){
 const parts={...bookTemplate},anchor=parts.anchor;delete parts.anchor;
 const files=[],xml=v=>v.replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;');
 function row(n,style,h,start,vals){
  return '<x:row r="'+n+'" ht="'+h+'" customHeight="1">'+vals.map((v,i)=>'<x:c r="'+String.fromCharCode(start+i)+n+'" s="'+style+'" t="inlineStr"><x:is><x:t xml:space="preserve">'+xml(v)+'</x:t></x:is></x:c>').join('')+'</x:row>'
 }
 const put=(path,v)=>parts[path]=parts[path].replace('@@',()=>v);
 put('xl/worksheets/sheet1.xml',data.slice(1).map((r,i)=>row(i+2,i%2?15:6,66,65,r)).join(''));
 let drawing='',rels='',sheet='',k=0;
 try{
 for(const [i,r] of rows.entries()){
 const pics=pictures(r.node).sort(([a],[b])=>Number(a==='设计稿')-Number(b==='设计稿'));
 for(const [label,img] of pics){
  const pic=new Image();pic.src=img.src;await pic.decode();
  const scale=Math.min(760/pic.naturalWidth,470/pic.naturalHeight),w=Math.round(scale*pic.naturalWidth),h=Math.round(scale*pic.naturalHeight);
  k++;const file='xl/media/image'+k+(pic.src.startsWith('data:image/png')?'.png':'.jpg');
  files.push([file,Uint8Array.from(atob(pic.src.split(',')[1]),c=>c.charCodeAt(0))]);
  sheet+=row(k+5,i%2?15:6,Math.ceil(Math.max(190,h+20)*.75),66,[data[i+1][0]+'\n\n'+r.desc.split('\n截图')[0],label,'']);
  drawing+=anchor.replace('<xdr:row>5','<xdr:row>'+(k+4)).replace(/cx="\d+" cy="\d+"/,'cx="'+w*9525+'" cy="'+h*9525+'"').replace(/id="1" name="[^"]+"/,'id="'+k+'" name="Image '+k+'"').replace(/r:embed="[^"]+"/,'r:embed="rId'+k+'"');
  rels+='<Relationship Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/image" Target="/'+file+'" Id="rId'+k+'"/>';
 }
 }
 put('xl/worksheets/sheet2.xml',sheet);put('xl/drawings/drawing1.xml',drawing);put('xl/drawings/_rels/drawing1.xml.rels',rels);
 if(!parts['[Content_Types].xml'].includes('Extension="png"'))parts['[Content_Types].xml']=parts['[Content_Types].xml'].replace('<Override ','<Default Extension="png" ContentType="image/png"/><Override ');
 for(const [path,v] of Object.entries(parts))files.push([path,enc.encode(v)]);
 const a=txt('a','');a.href=URL.createObjectURL(zipFiles(files).slice(0,undefined,'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'));a.download=name+'-含截图.xlsx';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),30000)
 }catch{$('tbMsg').textContent='生成 Excel 失败，请刷新报告后重试。'}
}
