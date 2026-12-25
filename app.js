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
 cards=JSON.parse(await unpack(k,b.slice(16),'directory-v1'));key=k;$('secret').value='';$('gate').hidden=true;$('home').hidden=false;$('lock').hidden=false;render()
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
const tbConfig='OR+1SGhHHoXUpCcKy3XDKaj1sW8ckb5/75ah7p+tC+LUKJf57gzJT2RpgsvsHu3J9AhGFxOs4f/953Zq8dO3hNDyKH0/g2ov4M5SoTBKy1WAx1A6LXDAZvK0aFA3/SF5/vcWONfWqRxJ8BagtU4Q7hX4OCVhT9Rda9heNCXKPcy5GD5u8rnSrLDoja6l4jdXSvk/buJnRkwFeHZLjNIO73jzm6Vb5qSKCLj8sW8KgR2Qrlp+0IlxO8bnFfxe54CuEfSPVRaYLpVFoNxUz81cZyIIlQQE6MCIZ6l3s+67kYtkE7UFkMgsUgvNO3eNsmyIeslqw2UGE0BxBnnOAc1PvVlioCtw4zGjjGRQl5rznEZ5iCbVjWCg';
let tbMeta,tbReady=false,tbWait=false;
const manage=txt('button','问题管理');
$('download').before(manage);
const tb=txt('dialog','');tb.id='tb';
tb.innerHTML=`<div class="row"><h2>问题管理</h2><button id="tbExit" style="margin-left:auto">关闭 ×</button></div>
<p id="tbInfo"></p><p class="hint">个人或团队评价通过且无人反对的问题可下载。团队每个账号取最新一票。有分歧的条目单独列出。</p>
<div class="tbTools"><input id="tbSearch" placeholder="搜索编号、标题" type="search" aria-label="搜索问题"><select id="tbKind" aria-label="维度"><option value="">全部维度</option><option>功能</option><option>交互</option><option>UI</option></select><select id="tbMode" aria-label="评价范围"><option>已通过</option><option>有分歧</option><option>未通过或未评价</option></select><button id="tbRefresh">刷新评价</button></div>
<p role="status" id="tbMsg"></p><div class="tbTable"><table><thead><tr><th><input aria-label="全选筛选结果" id="tbAll" type="checkbox"></th><th>问题</th><th>维度</th><th>评价来源</th><th>严重程度</th><th>操作</th></tr></thead><tbody id="tbList"></tbody></table></div>
<div class="tbTools"><span id="tbTotal"></span><button class="main" id="tbSave">下载选中 CSV</button></div>`;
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
  const desc=['前置条件：进入'+module+'（测试环境）','操作步骤：'+vals[0],'实际结果：'+vals[1],'期望结果：'+vals[2],'走查编号：'+id+' · '+kind].join('\n');
  return [{id,title,kind,module,desc,mode,sources:sources.join('\n')||'未评价',level:levelsTB.get(id)||(low?'轻微':'一般'),ok:mode==='已通过'&&vals.length>=3&&tbReady}]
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
  const dl=txt('button','下载');dl.disabled=!r.ok;dl.onclick=()=>exportTB(new Set([r.id]));cell(dl);list.append(tr)
 }
 function totals(){
  const n=eligible.filter(r=>checkedTB.has(r.id)).length;
  $('tbAll').checked=n>0&&n===eligible.length;$('tbAll').indeterminate=n>0&&n<eligible.length;$('tbAll').disabled=!eligible.length;
  $('tbTotal').textContent='已选 '+checkedTB.size+' 条（含其他筛选项）';$('tbSave').disabled=!checkedTB.size||!tbReady
 }
 $('tbAll').onchange=()=>{for(const r of eligible)$('tbAll').checked?checkedTB.add(r.id):checkedTB.delete(r.id);drawTB()};totals()
}
function exportTB(ids){
 const rows=tbRows().filter(r=>ids.has(r.id)&&r.ok);if(!rows.length||rows.length!==ids.size){drawTB();return}
 const data=[tbMeta.header,...rows.map(r=>[(r.kind==='UI'?'UI':'UE')+'-'+r.module+'-'+r.title,'','','',tbMeta.author,'','待处理',levelsTB.get(r.id)||r.level,'测试环境','',r.desc,'','','',''])];
 const csv='\uFEFF'+data.map(row=>row.map(v=>'"'+v.replaceAll('"','""')+'"').join(',')).join('\n')+'\n';
 const a=txt('a','');a.href=URL.createObjectURL(new Blob([csv],{type:'text/csv;charset=utf-8'}));a.download='TB-'+current.name+'-'+(rows.length===1?rows[0].id:rows.length+'条')+'.csv';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),30000)
}
manage.onclick=async()=>{
 tbMeta=JSON.parse(dec.decode(await decrypt(key,Uint8Array.from(atob(tbConfig),c=>c.charCodeAt(0)),'tb-template-v1')));
 $('tbInfo').textContent=current.name+'　·　创建者 '+tbMeta.author+'　·　待处理　·　测试环境';
 tb.showModal();drawTB()
};
$('tbExit').onclick=()=>tb.close();$('tbRefresh').onclick=loadTeam;
for(const id of ['tbSearch','tbKind','tbMode'])$(id).oninput=drawTB;
$('tbSave').onclick=()=>exportTB(checkedTB);
