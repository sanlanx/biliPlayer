const paths={
wave:'<path d="M3 10v4m4-8v12m5-16v20m5-17v14m4-10v6"/>',
layout:'<rect x="3" y="3" width="7" height="7" rx="1.5"/><rect x="14" y="3" width="7" height="7" rx="1.5"/><rect x="3" y="14" width="7" height="7" rx="1.5"/><rect x="14" y="14" width="7" height="7" rx="1.5"/>',
library:'<path d="M4 4v16m5-16v16m5-16 5 16m-7-14 5-1"/>',
image:'<rect x="3" y="3" width="18" height="18" rx="3"/><circle cx="8" cy="8" r="1.4"/><path d="m4 17 5-5 3 3 4-6 5 7"/>',
heart:'<path d="M20.8 4.8a5.5 5.5 0 0 0-7.8 0l-1 1-1-1a5.5 5.5 0 0 0-7.8 7.8L12 21l8.8-8.4a5.5 5.5 0 0 0 0-7.8Z"/>',
clock:'<circle cx="12" cy="12" r="9"/><path d="M12 6v6l4 2"/>',
cloud:'<path d="M6 18a5 5 0 0 1-1-10 7 7 0 0 1 13-1 5.5 5.5 0 0 1 0 11"/><path d="m8 14 3 3 5-6"/>',
search:'<circle cx="10.5" cy="10.5" r="7"/><path d="m16 16 5 5"/>',radio:'<circle cx="12" cy="12" r="1.6"/><path d="M7.5 7.5a6.3 6.3 0 0 0 0 9m9-9a6.3 6.3 0 0 1 0 9M4 4a11 11 0 0 0 0 16M20 4a11 11 0 0 1 0 16"/>',
play:'<path d="m7 4 13 8-13 8z"/>',pause:'<path d="M6 4h4v16H6zm8 0h4v16h-4z"/>',plus:'<path d="M12 5v14M5 12h14"/>',sliders:'<path d="M3 6h5m4 0h9M3 17h10m4 0h4"/><circle cx="10" cy="6" r="2"/><circle cx="15" cy="17" r="2"/>',upload:'<path d="M12 16V3m-5 5 5-5 5 5M4 15v5h16v-5"/>',link:'<path d="m10 14 4-4m-6 2-2 2a3.5 3.5 0 0 0 5 5l3-3m-4-8 3-3a3.5 3.5 0 0 1 5 5l-2 2"/>',tv:'<rect x="2.5" y="7" width="19" height="14" rx="4"/><path d="m7 2 4 5m6-5-4 5m-6 5v3m10-3v3"/>',disc:'<circle cx="12" cy="12" r="9"/><path d="M12 8a4 4 0 1 0 4 4c0-3-3-4-3-8"/><circle cx="12" cy="12" r="1"/>',chevron:'<path d="m9 5 7 7-7 7"/>',shuffle:'<path d="M3 6h3c4 0 7 12 12 12h3m-3-3 3 3-3 3M3 18h3c2 0 3-2 4-4m4-5c1-2 2-3 4-3h3m-3-3 3 3-3 3"/>',prev:'<path d="M5 5v14m14-14L8 12l11 7z"/>',next:'<path d="M19 5v14M5 5l11 7-11 7z"/>',repeat:'<path d="M3 11V9a3 3 0 0 1 3-3h14l-3-3m3 3-3 3m4 4v2a3 3 0 0 1-3 3H4l3 3m-3-3 3-3"/>',volume:'<path d="M3 9h4l5-4v14l-5-4H3zm13-1a6 6 0 0 1 0 8m3-11a10 10 0 0 1 0 14"/>',mute:'<path d="M3 9h4l5-4v14l-5-4H3zm13 0 6 6m0-6-6 6"/>',queue:'<path d="M3 5h18M3 11h12M3 17h8m5-3 5 3-5 3z"/>',more:'<circle cx="4" cy="12" r="1"/><circle cx="12" cy="12" r="1"/><circle cx="20" cy="12" r="1"/>',check:'<path d="m5 12 4 4L19 6"/>',menu:'<path d="M3 5h18M3 12h18M3 19h18"/>',x:'<path d="m6 6 12 12M18 6 6 18"/>',trash:'<path d="M4 6h16M9 6V3h6v3M6 6l1 15h10l1-15"/>'
};
const ic=n=>'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">'+paths[n]+'</svg>';
document.querySelectorAll('[data-icon]').forEach(e=>e.innerHTML=ic(e.dataset.icon));
const $=s=>document.querySelector(s),audio=$('#audio'),modal=$('#modal');
const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const fmt=v=>[Math.floor((v||0)/60),Math.floor((v||0)%60)].map(n=>String(n).padStart(2,'0')).join(':');
const names={home:'音乐总览',library:'我的曲库',favorites:'我喜欢的',recent:'最近播放',themes:'背景空间'};
const scenes={midnight:['午夜漫游','戴上耳机，一起潜入城市的夜色。'],sakura:['樱色车站','在樱花落下的站台，听一首喜欢的歌。'],forest:['萤火之森','循着萤火的微光，听见森林的呼吸。'],custom:['自定义背景','在你的专属风景里聆听。']};
const sources={all:'全部歌曲',bili:'Bilibili',netease:'网易云'};
let state={tracks:[],favorites:[],recent:[],theme:'midnight'},view='home',filter='all',current,queue=[],shuffle=false,timer,menuId,sourceId,requestNo=0;
async function api(url,options){const r=await fetch(url,options);const j=await r.json();if(!r.ok)throw Error(j.error||'请求失败');return j}
const published=document.documentElement.hasAttribute('data-published');
const preferenceKey='starwave:'+new URL('.',location.href).pathname;
function loadPreferences(){
 try{return JSON.parse(localStorage.getItem(preferenceKey))||{}}catch{return {}}
}
function applyPreferences(prefs){
 if(prefs.theme && scenes[prefs.theme] && (prefs.theme!=='custom'||state.custom))state.theme=prefs.theme;
 state.favorites=state.tracks.filter(t=>prefs.likes?.[t.id]??state.favorites.includes(t.id)).map(t=>t.id);
 state.recent=(prefs.recent||[]).filter(get);
}
async function post(route,d){
 if(published){
  const prefs=loadPreferences();
  if(route==='theme')prefs.theme=d.value;
  else if(route==='favorite')prefs.likes={...prefs.likes,[d.id]:d.value};
  else if(route==='recent')prefs.recent=[d.id,...state.recent.filter(id=>id!==d.id)].slice(0,100);
  else throw Error('请在电脑管理端整理曲库');
  localStorage.setItem(preferenceKey,JSON.stringify(prefs));
  applyPreferences(prefs);
  render();
  return;
 }
 state=await api('/api/'+route,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(d)});render()}
function toast(msg){$('#toast').textContent=msg;$('#toast').classList.add('show');clearTimeout(timer);timer=setTimeout(()=>$('#toast').classList.remove('show'),4000)}
const get=id=>state.tracks.find(t=>t.id===id);
function list(){let arr=view==='recent'?state.recent.map(get).filter(Boolean):state.tracks;const q=$('#search').value.trim().toLowerCase();return arr.filter(t=>(view!=='favorites'||state.favorites.includes(t.id))&&(filter==='all'||t.source===filter)&&(t.title+' '+t.artist).toLowerCase().includes(q))}
const pic=t=>'<img src="'+esc(t.cover)+'" referrerpolicy="no-referrer" alt="">';
const btn=(a,icon,label,extra='')=>'<button class="ico '+extra+'" data-action="'+a+'" aria-label="'+esc(label)+'" title="'+esc(label)+'">'+ic(icon)+'</button>';
function render(){
 if(!get(current))current=state.tracks[0]?.id;
 document.body.classList.toggle('full',view!=='home');document.body.classList.toggle('themeFull',view==='themes');
 document.querySelectorAll('[data-view]').forEach(b=>b.classList.toggle('active',b.dataset.view===view));$('#pageTitle').textContent=names[view];$('#libTitle').textContent=['favorites','recent'].includes(view)?names[view]:names.library;
 const arr=list();$('#count').textContent=arr.length;$('#filters').innerHTML=Object.entries(sources).map(([k,n])=>'<button data-filter="'+k+'" class="'+(filter===k?'on':'')+'">'+n+'</button>').join('');
 $('#songs').innerHTML=arr.map((t,i)=>'<div class="track grid '+(current===t.id?'selected':'')+'" data-id="'+esc(t.id)+'"><button class="index" data-action="track" aria-label="播放 '+esc(t.title)+'">'+(current===t.id?ic('wave'):String(i+1).padStart(2,'0'))+'</button><button class="songinfo" data-action="track">'+pic(t)+'<span><b>'+esc(t.title)+'</b><small>'+esc(t.artist)+'</small></span></button><span class="badge '+t.source+'">'+ic(t.source==='bili'?'tv':'disc')+sources[t.source]+'</span><span class="duration">'+fmt(t.duration)+'</span>'+btn('more','more','歌曲操作')+'</div>').join('')||'<div class="empty">'+(view==='favorites'?'还没有收藏的歌曲':view==='recent'?'播放过的歌曲会出现在这里':'没有匹配的歌曲')+'</div>';
 const scene=state.theme,keys=Object.keys(scenes).filter(k=>k!=='custom'||state.custom),img=k=>k==='custom'?state.custom:'assets/'+k+'.webp';
 document.body.style.setProperty('--scene','url("'+img(scene)+'")');$('#hero').style.backgroundImage='var(--scene)';$('#heroTitle').textContent=scenes[scene][0];$('#heroDesc').textContent=scenes[scene][1];
 $('#themes').innerHTML=keys.map(k=>'<button class="theme '+(scene===k?'active':'')+'" data-theme="'+k+'" style="background-image:url('+img(k)+')"><b>'+scenes[k][0]+'</b>'+(scene===k?'<i>'+ic('check')+'</i>':'')+'</button>').join('');
 $('#herodots').innerHTML=keys.map(k=>'<button data-theme="'+k+'" class="'+(scene===k?'on':'')+'" aria-label="'+scenes[k][0]+'"></button>').join('');
 const t=get(current);$('#now').innerHTML=t?'<div class="nowtrack">'+pic(t)+'<div><b>'+esc(t.title)+'</b><small>'+esc(t.artist)+'</small></div>'+btn('like','heart',state.favorites.includes(current)?'取消收藏':'收藏歌曲',state.favorites.includes(current)?'fav':'')+'</div>':'尚未选择歌曲';updatePlayer()
}
function updatePlayer(){const playing=!audio.paused;$('#play').innerHTML=ic(playing?'pause':'play');$('#play').setAttribute('aria-label',playing?'暂停':'播放');$('#shuffle').classList.toggle('enabled',shuffle);$('#repeat').classList.toggle('enabled',audio.loop);$('#mute').innerHTML=ic(audio.muted||!audio.volume?'mute':'volume');$('#volume').style.setProperty('--fill',(audio.muted?0:audio.volume*100)+'%');timing()}
function timing(){const dur=Number.isFinite(audio.duration)?audio.duration:get(current)?.duration||0;$('#dur').textContent=fmt(dur);$('#pos').textContent=fmt(audio.currentTime);$('#seek').value=dur?1000*audio.currentTime/dur:0;$('#seek').style.setProperty('--fill',$('#seek').value/10+'%')}
function navigate(v){view=v;filter='all';$('#search').value='';$('.sidebar').classList.remove('open');render();window.scrollTo({top:0})}
async function start(id){if(!get(id))return toast('请先导入歌曲');const seq=++requestNo;current=id;audio.pause();audio.src=published?get(id).audio:'/audio/'+encodeURIComponent(id)+(get(id).source==='bili'&&!audio.canPlayType('audio/mp4; codecs="mp4a.40.2"')?'?format=mp3':'');sourceId=id;render();try{await audio.play();if(seq===requestNo)await post('recent',{id})}catch{if(seq===requestNo)toast('音源暂时无法播放，请检查网络或选择其他歌曲。')}}
function advance(n){let q=queue.filter(get);if(!q.length)q=state.tracks.map(t=>t.id);if(!q.length)return;let off=n;if(shuffle&&q.length>1)off=1+Math.floor(Math.random()*(q.length-1));return start(q[(Math.max(-1,q.indexOf(current))+off+q.length)%q.length])}
function dialog(title,content){$('#dialogBody').innerHTML='<div class="dialoghead"><h2>'+esc(title)+'</h2>'+btn('close','x','关闭')+'</div>'+content;if(!modal.open)modal.showModal()}
function importer(kind){dialog('导入歌曲','<form id="importform"><label for="link">'+(kind==='B'?'Bilibili 视频链接':kind==='N'?'网易云歌曲 ID':'视频链接或歌曲 ID')+'</label><input class="field" id="link" required autocomplete="off" placeholder="'+(kind==='B'?'https://www.bilibili.com/video/BV…':kind==='N'?'例如 28907016':'粘贴 Bilibili 链接或输入网易云歌曲 ID')+'"><div class="hint" id="feedback">导入后会保存到云端曲库，各设备均可访问。</div><div class="dialogbuttons"><button type="button" data-action="close">取消</button><button class="purple">导入曲库</button></div></form>');$('#link').focus();
 $('#importform').onsubmit=async e=>{e.preventDefault();const b=e.submitter;b.disabled=true;b.textContent='正在导入…';try{await post('import',{value:$('#link').value});modal.close();navigate('library');toast('歌曲已导入曲库')}catch(err){$('#feedback').textContent=err.message}finally{b.disabled=false;b.textContent='导入曲库'}}}
async function action(a,id){
 switch(a){
 case 'nav':$('.sidebar').classList.toggle('open');break;
 case 'themes':navigate('themes');break;
 case 'all':queue=state.tracks.map(t=>t.id);await start(queue[0]);break;
 case 'track':queue=list().map(t=>t.id);await start(id);break;
 case 'play':if(!audio.paused)audio.pause();else if(sourceId===current&&!audio.error)await audio.play();else{if(!queue.length)queue=list().map(t=>t.id);await start(current)}break;
 case 'next':case 'prev':await advance(a==='next'?1:-1);break;
 case 'shuffle':shuffle=!shuffle;updatePlayer();toast(shuffle?'已开启随机播放':'已恢复顺序播放');break;
 case 'repeat':audio.loop=!audio.loop;updatePlayer();toast(audio.loop?'已开启单曲循环':'已恢复列表循环');break;
 case 'mute':audio.muted=!audio.muted;updatePlayer();break;
 case 'like':case 'favorite':{const key=a==='like'?current:menuId;if(key)await post('favorite',{id:key,value:!state.favorites.includes(key)});if(modal.open)modal.close();break}
 case 'more':menuId=id;dialog(get(id).title,'<button class="option" data-action="favorite">'+ic('heart')+(state.favorites.includes(id)?'取消收藏':'加入我喜欢的')+'</button><button class="option danger" data-action="remove">'+ic('trash')+'从曲库移除</button>');break;
 case 'remove':dialog('移除歌曲','<p class="hint">从所有设备的曲库中移除《'+esc(get(menuId).title)+'》？</p><div class="dialogbuttons"><button data-action="close">取消</button><button class="danger" data-action="confirmRemove">确认移除</button></div>');break;
 case 'confirmRemove':if(current===menuId){requestNo++;audio.pause();audio.removeAttribute('src');audio.load();sourceId=null}await post('remove',{id:menuId});modal.close();break;
 case 'close':modal.close();break;
 case 'import':case 'importB':case 'importN':importer(a.slice(6));break;
 case 'upload':$('#file').click();break;
 case 'queue':{const q=(queue.length?queue:state.tracks.map(t=>t.id)).map(get).filter(Boolean);dialog('播放队列 · '+q.length,q.map(t=>'<button class="queueitem '+(t.id===current?'active':'')+'" data-queued="'+t.id+'">'+pic(t)+esc(t.title)+'</button>').join('')||'<p class="hint">队列为空</p>');break}
 }}
document.addEventListener('click',async e=>{if(e.target===modal){modal.close();return}const b=e.target.closest('button');if(!b)return;try{if(b.dataset.view)navigate(b.dataset.view);else if(b.dataset.theme)await post('theme',{value:b.dataset.theme});else if(b.dataset.filter){filter=b.dataset.filter;render()}else if(b.dataset.queued){modal.close();await start(b.dataset.queued)}else if(b.dataset.action)await action(b.dataset.action,b.closest('[data-id]')?.dataset.id)}catch(err){toast(err.message)}});
$('#search').oninput=()=>{if(view==='themes')view='library';render()};
document.addEventListener('keydown',e=>{if(!modal.open&&e.key==='/'&&document.activeElement.tagName!=='INPUT'){e.preventDefault();$('#search').focus()}});
$('#file').onchange=async e=>{const f=e.target.files[0];if(!f)return;try{if(f.size>12*1024*1024)throw Error('请选择 12 MB 以内的图片');state=await api('/api/background',{method:'POST',body:f});render();toast('自定义背景已保存')}catch(err){toast(err.message)}e.target.value=''};
audio.volume=.75;$('#volume').oninput=e=>{audio.muted=false;audio.volume=e.target.value/100;updatePlayer()};$('#seek').oninput=e=>{if(Number.isFinite(audio.duration))audio.currentTime=audio.duration*e.target.value/1000;timing()};
audio.onplay=audio.onpause=audio.onloadedmetadata=updatePlayer;audio.ontimeupdate=timing;audio.onended=()=>advance(1);audio.onerror=()=>{if(sourceId)toast('音源暂时无法播放，请检查网络或选择其他歌曲。')};
document.addEventListener('error',e=>{if(e.target.tagName==='IMG'&&!e.target.src.endsWith('midnight.webp'))e.target.src='assets/midnight.webp'},true);
async function sync(){try{state=await api(published?'library.json':'/api/library',{cache:'no-store'});if(published)applyPreferences(loadPreferences());if(sourceId&&!get(sourceId)){audio.pause();sourceId=null;audio.removeAttribute('src');audio.load()}render();$('#sync').textContent=published?'已载入发布歌单':'已连接曲库'}catch{$('#sync').textContent='连接失败';toast('曲库连接失败，请刷新重试')}}
await sync();document.addEventListener('visibilitychange',()=>{if(!document.hidden)sync()});
