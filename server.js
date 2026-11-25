import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import os from 'node:os';
import {spawn} from 'node:child_process';
import {once} from 'node:events';
import {Readable} from 'node:stream';
import {pipeline} from 'node:stream/promises';
import {fileURLToPath} from 'node:url';
const root=path.dirname(fileURLToPath(import.meta.url));
const dir=path.resolve(process.env.DATA_DIR || path.join(root,'data'));
fs.mkdirSync(dir,{recursive:true});
const db=path.join(dir,'library.json');
let state=fs.existsSync(db)?JSON.parse(fs.readFileSync(db)): {tracks:JSON.parse(fs.readFileSync(path.join(root,'seed.json'))),favorites:[],recent:[],theme:'midnight',custom:null};
function save(){fs.writeFileSync(db+'.tmp',JSON.stringify(state));fs.renameSync(db+'.tmp',db)}
if(!fs.existsSync(db))save();
const ua='Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 Chrome/130.0.0.0 Safari/537.36';
const bili='https://api.bilibili.com';
const net='https://music.163.com';
const bHeaders={'User-Agent':ua,Referer:'https://www.bilibili.com/'};
const nHeaders={'User-Agent':ua,Referer:net+'/'};
async function info(url,headers){const r=await fetch(url,{headers,signal:AbortSignal.timeout(12000)});if(!r.ok)throw Error('来源平台暂时无法访问，请稍后重试');return r.json()}
async function bInfo(key){const d=await info(bili+'/x/web-interface/view?'+(/^[0-9]+$/.test(key)?'aid=':'bvid=')+key,bHeaders);if(!d.data)throw Error('该视频暂时不可用');return d.data}
async function resolveTrack(raw){
 let val=String(raw||'').trim(),key,page=1,isB=false;
 if(/^https?:\/\//.test(val)){
  let u=new URL(val);
  if(u.hostname==='b23.tv'){const r=await fetch('https://b23.tv'+u.pathname,{redirect:'manual',signal:AbortSignal.timeout(10000)});u=new URL(r.headers.get('location'))}
  if(/(^|\.)bilibili\.com$/.test(u.hostname)){key=u.pathname.match(/\/video\/(BV[a-zA-Z0-9]{10}|av\d+)/)?.[1];page=Number(u.searchParams.get('p')||1);isB=true}
  else if(/(^|\.)music\.163\.com$/.test(u.hostname)){key=u.href.match(/[?&]id=(\d+)/)?.[1]}
 }else if(/^(BV\w{10}|av\d+)$/.test(val)){key=val;isB=true}else if(/^\d+$/.test(val)){key=val}
 if(!key)throw Error('请输入 Bilibili 视频链接或网易云歌曲 ID');
 if(isB){const d=await bInfo(key.replace(/^av/,'')),p=d.pages[page-1];if(!p)throw Error('视频分 P 不存在');return {id:'b'+d.bvid+(page>1?'-'+page:''),source:'bili',key:d.bvid,page,title:d.title+(page>1?' · '+p.part:''),artist:d.owner.name,cover:d.pic.replace(/^http:/,'https:'),duration:p.duration}}
 const j=await info(net+'/api/song/detail/?ids=%5B'+key+'%5D',nHeaders),s=j.songs?.[0];if(!s)throw Error('没有找到这首歌，请检查歌曲 ID');
 return {id:'n'+s.id,source:'netease',key:String(s.id),title:s.name,artist:s.artists.map(a=>a.name).join(' / '),duration:Math.floor(s.duration/1000),cover:s.album.picUrl.replace(/^http:/,'https:')};
}
const cache=new Map();
async function media(t){
 if(cache.get(t.id)?.until>Date.now())return cache.get(t.id).url;
 let url;
 if(t.source==='netease'){const j=await info(net+'/api/song/enhance/player/url?ids=%5B'+t.key+'%5D&br=128000',nHeaders);url=j.data?.[0]?.url;if(!url)throw Error('该歌曲在网易云暂无可用的公开音源')}
 else{const d=await bInfo(t.key),cid=d.pages[(t.page||1)-1]?.cid;const j=await info(bili+'/x/player/playurl?bvid='+d.bvid+'&cid='+cid+'&fnval=16&fourk=0',bHeaders);const streams=j.data?.dash?.audio||[];url=streams.find(a=>a.codecs?.startsWith('mp4a'))?.baseUrl||streams[0]?.baseUrl;if(!url)throw Error('该视频暂未提供可访问的音轨')}
 url=url.replace(/^http:/,'https:');cache.set(t.id,{until:Date.now()+120000,url});return url;
}
// Some Chromium builds omit AAC. Convert the audio track once for those clients.
const converted=new Map();
async function compatibleAudio(t){
 if(converted.has(t.id))return converted.get(t.id);
 const task=(async()=>{
  const tmp=await fs.promises.mkdtemp(path.join(os.tmpdir(),'starwave-'));
  const file=path.join(tmp,'audio.mp3');
  try{
   const r=await fetch(await media(t),{headers:bHeaders,signal:AbortSignal.timeout(120000)});
   if(!r.ok)throw Error('音轨下载失败');
   const worker=spawn('ffmpeg',['-hide_banner','-loglevel','error','-i','pipe:0','-vn','-codec:a','libmp3lame','-b:a','128k',file],{stdio:['pipe','ignore','ignore']});
   try{const [, [code]]=await Promise.all([pipeline(Readable.fromWeb(r.body),worker.stdin),once(worker,'close')]);if(code!==0)throw Error('转码失败')}
   catch{worker.kill();throw Error('服务器需要 FFmpeg 以兼容此浏览器')}
   setTimeout(()=>{converted.delete(t.id);fs.rm(tmp,{recursive:true,force:true},()=>{})},30*60*1000).unref();
   return file;
  }catch(e){await fs.promises.rm(tmp,{recursive:true,force:true});throw e}
 })();
 converted.set(t.id,task);try{return await task}catch(e){converted.delete(t.id);throw e}
}
function streamMp3(file,range,res){
 const size=fs.statSync(file).size;
 const m=range?.match(/^bytes=(\d*)-(\d*)$/);
 const start=m?(m[1]?Number(m[1]):Math.max(0,size-Number(m[2]))):0;
 const end=m?.[1]&&m[2]?Math.min(Number(m[2]),size-1):size-1;
 if(start>end||start>=size){res.writeHead(416,{'Content-Range':'bytes */'+size});return res.end()}
 const h={'Content-Type':'audio/mpeg','Content-Length':end-start+1,'Accept-Ranges':'bytes'};
 if(m)h['Content-Range']='bytes '+start+'-'+end+'/'+size;
 res.writeHead(m?206:200,h);return pipeline(fs.createReadStream(file,{start,end}),res);
}
async function body(req,limit){let size=0,parts=[];for await(const p of req){size+=p.length;if(size>limit)throw Error('文件过大');parts.push(p)}return Buffer.concat(parts)}
const types={'.html':'text/html; charset=utf-8','.js':'text/javascript','.css':'text/css','.webp':'image/webp','.gif':'image/gif','.jpg':'image/jpeg','.png':'image/png'};
const server=http.createServer(async(req,res)=>{
 const u=new URL(req.url,'http://localhost'),p=u.pathname;
 function json(d,status=200){res.writeHead(status,{'Content-Type':'application/json; charset=utf-8','Cache-Control':'no-store'});res.end(JSON.stringify(d))}
 try{
 if(process.env.APP_PASSWORD){const token=Buffer.from('music:'+process.env.APP_PASSWORD).toString('base64');if(req.headers.authorization!=='Basic '+token){res.writeHead(401,{'WWW-Authenticate':'Basic realm="Starwave"'});return res.end()}}
 if(req.method==='POST'&&req.headers.origin&&new URL(req.headers.origin).host!==req.headers.host)return json({error:'请求来源无效'},403);
 if(p==='/api/library'&&req.method==='GET')return json(state);
 if(p==='/api/background'&&req.method==='POST'){
  const data=await body(req,12*1024*1024);let ext=data.subarray(0,3).toString()==='GIF'?'gif':data.subarray(0,8).toString('hex')==='89504e470d0a1a0a'?'png':data.readUInt16BE(0)===0xffd8?'jpg':data.toString('ascii',8,12)==='WEBP'?'webp':null;
  if(!ext)throw Error('请选择 GIF、WebP、PNG 或 JPG 图片');const file='bg-'+crypto.randomUUID()+'.'+ext;fs.writeFileSync(path.join(dir,file),data);const old=state.custom;state.custom='/uploaded/'+file;state.theme='custom';save();if(old)fs.rmSync(path.join(dir,path.basename(old)),{force:true});return json(state)
 }
 if(p.startsWith('/api/')&&req.method==='POST'){const d=JSON.parse((await body(req,20000)).toString()||'{}');
  if(p==='/api/import'){const t=await resolveTrack(d.value);if(state.tracks.some(a=>a.id===t.id))throw Error('这首歌已在曲库中');state.tracks.unshift(t)}
  else if(p==='/api/theme'){if(!['midnight','sakura','forest',...(state.custom?['custom']:[])].includes(d.value))throw Error('背景不存在');state.theme=d.value}
  else{if(!state.tracks.some(t=>t.id===d.id))throw Error('歌曲不存在');
   if(p==='/api/favorite')state.favorites=d.value?[...new Set([...state.favorites,d.id])]:state.favorites.filter(i=>i!==d.id);
   else if(p==='/api/recent')state.recent=[d.id,...state.recent.filter(x=>x!==d.id)].slice(0,100);
   else if(p==='/api/remove'){state.tracks=state.tracks.filter(t=>t.id!==d.id);state.favorites=state.favorites.filter(i=>i!==d.id);state.recent=state.recent.filter(i=>i!==d.id)}
   else return json({error:'未知请求'},404)
  }save();return json(state)
 }
 if(p.startsWith('/audio/')){
  const t=state.tracks.find(a=>a.id===p.slice(7));if(!t)return json({error:'歌曲不存在'},404);
  if(t.source==='bili'&&u.searchParams.get('format')==='mp3')return await streamMp3(await compatibleAudio(t),req.headers.range,res);
  const url=await media(t),headers={...(t.source==='bili'?bHeaders:nHeaders)};if(req.headers.range)headers.Range=req.headers.range;
  const r=await fetch(url,{headers,signal:AbortSignal.timeout(120000)});if(!r.ok||r.headers.get('content-type')?.includes('text/html')){cache.delete(t.id);throw Error('音源暂时不可用')}
  const h={};for(const k of ['content-length','content-type','content-range','accept-ranges'])if(r.headers.has(k))h[k]=r.headers.get(k);if(t.source==='bili')h['content-type']='audio/mp4';res.writeHead(r.status,h);return await pipeline(Readable.fromWeb(r.body),res)
 }
 let file;if(p.startsWith('/uploaded/')){if(p!==state.custom)return json({},404);file=path.join(dir,path.basename(p))}
 else{file=path.resolve(root,'public','.'+(p==='/'?'/index.html':p));if(!file.startsWith(path.join(root,'public')+path.sep))return json({},404)}
 if(!fs.existsSync(file)||!fs.statSync(file).isFile())return json({},404);
 res.writeHead(200,{'Content-Type':types[path.extname(file)]||'application/octet-stream','X-Content-Type-Options':'nosniff'});fs.createReadStream(file).pipe(res)
 }catch(err){if(!res.headersSent&&!res.destroyed)json({error:err.message},400);else res.destroy()}
});
const port=Number(process.env.PORT||process.argv[process.argv.indexOf('--port')+1])||3000;
server.listen(port,'0.0.0.0',()=>console.log('Starwave listening on '+port));
