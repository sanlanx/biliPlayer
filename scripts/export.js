import fs from 'node:fs/promises';
import {createWriteStream} from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {pipeline} from 'node:stream/promises';

const root = fileURLToPath(new URL('../', import.meta.url));
const output = path.join(root, 'dist');
const origin = new URL(process.env.PLAYER_URL || 'http://127.0.0.1:' + (process.env.PORT || 3000));
const headers = process.env.APP_PASSWORD
  ? {Authorization: 'Basic ' + Buffer.from('music:' + process.env.APP_PASSWORD).toString('base64')}
  : {};
async function request(url) {
  const response = await fetch(new URL(url, origin), {headers, signal: AbortSignal.timeout(300000)});
  if (!response.ok) {
    const error = await response.json().catch(() => ({}));
    throw new Error(error.error || '读取失败 HTTP ' + response.status);
  }
  return response;
}

async function exportSite() {
  const library = await (await request('/api/library')).json();
  const stage = await fs.mkdtemp(path.join(root, '.export-'));
  try {
    await fs.cp(path.join(root, 'public'), stage, {recursive: true});
    await fs.mkdir(path.join(stage, 'music'));
    for (const track of library.tracks) {
      if (!/^[a-zA-Z0-9-]+$/.test(track.id)) throw new Error('无效的歌曲 ID');
      const audioPath = 'music/' + track.id + '.mp3';
      const audioFile = path.join(stage, audioPath);
      try {
        // Export through the same source resolver used by the desktop player.
        const response = await request('/audio/' + track.id + '?format=mp3');
        await pipeline(response.body, createWriteStream(audioFile));
        track.audio = audioPath;
        console.log('已打包：' + track.title);
      } catch (error) {
        await fs.rm(audioFile, {force:true});
        if (track.source !== 'netease') throw new Error(track.title + '：' + error.message);
        track.audio = 'https://music.163.com/song/media/outer/url?id=' + encodeURIComponent(track.key) + '.mp3';
        console.warn(track.title + '：未取得音频，保留网易云外链（' + error.message + '）');
      }
      if (track.cover.startsWith('/assets/')) track.cover = track.cover.slice(1);
    }
    if (library.custom) {
      const name = path.basename(library.custom);
      const response = await request(library.custom);
      library.custom = 'assets/' + name;
      await pipeline(response.body, createWriteStream(path.join(stage, library.custom)));
    }
    library.recent = [];
    await fs.writeFile(path.join(stage, 'library.json'), JSON.stringify(library));
    const html = await fs.readFile(path.join(stage, 'index.html'), 'utf8');
    await fs.writeFile(path.join(stage, 'index.html'), html.replace('<html lang="zh-CN">','<html lang="zh-CN" data-published>'));
    await fs.writeFile(path.join(stage, '.nojekyll'), '');
    await fs.writeFile(path.join(stage, '.starwave-export'), '');
    // Keep the last working export until every file for this one is ready.
    const backup = stage + '-previous';
    const existing = await fs.stat(output).catch(e => {if(e.code !== 'ENOENT') throw e});
    if (existing) {
      await fs.access(path.join(output, '.starwave-export')).catch(() => {throw Error('dist 包含其他文件，请先移走该目录')});
      await fs.rename(output, backup);
    }
    try {await fs.rename(stage, output)}
    catch (error) {if(existing) await fs.rename(backup, output); throw error}
    if (existing) await fs.rm(backup, {recursive:true});
    console.log('手机站点已生成：' + output);
  } finally {
    await fs.rm(stage, {recursive:true, force:true});
  }
}

try {await exportSite()}
catch (error) {
  console.error('导出失败：' + error.message + (error.cause?.code === 'ECONNREFUSED' ? '，请先启动电脑播放器。' : ''));
  process.exitCode = 1;
}
