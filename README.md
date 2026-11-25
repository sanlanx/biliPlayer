# 星音电台 Starwave

在电脑上粘贴 Bilibili 视频链接或网易云歌曲 ID，整理成自己的曲库，再用手机浏览器听歌。播放器只播放音频，支持收藏、搜索、循环播放和自定义动图背景。

**想让电脑关机后手机也能听？** 把电脑导出的 `dist` 文件夹上传到 Cloudflare Pages，再用手机收藏它提供的网址。整个过程可以在浏览器里完成上传，无需购买服务器、配置云盘或绑定自己的域名。

**已经有 `dist/index.html`，只想先试一下？** 直接从下面的「第 4 步」开始。想先换成自己的歌单，就从第 1 步开始。

## 先认清两个地址

| 在哪里打开 | 地址示例 | 可以做什么 |
| --- | --- | --- |
| 电脑管理页 | `http://localhost:3000` | 导入歌曲、移除歌曲、上传背景。使用时要运行电脑上的服务。 |
| 手机听歌页 | `https://你的项目名.pages.dev` | 播放最近一次发布的歌单。发布完成后电脑可以关机。 |

分享听歌页时，对方看到的是同一份已发布歌单。在听歌页新增的收藏、播放记录和背景偏好保存在各自的浏览器中。Pages 网址默认公开，拿到链接的人可以访问页面及其音频文件。

## 第 1 步　在电脑上准备工具

1. 找到项目文件夹 `biliPlayer`。打开后应能同时看到 `package.json`、`server.js`、`public` 和 `scripts`。如果项目是压缩包，先完整解压。
2. 安装 **Node.js 20 或更新版本**。新安装可以选官网标记为 **LTS** 的版本，安装程序会一并提供 npm。[Node.js 下载](https://nodejs.org/zh-cn/download)
3. 安装 **FFmpeg**，用于把 Bilibili 音轨转为手机站点可播放的 MP3。Windows 可在 PowerShell 中执行 `winget install --id Gyan.FFmpeg -e`；macOS 已安装 Homebrew 的用户可执行 `brew install ffmpeg`；Ubuntu/Debian 可执行 `sudo apt update && sudo apt install ffmpeg`。也可以从官方下载页选择对应系统。[FFmpeg 下载](https://ffmpeg.org/download.html)
4. 安装完成后，重新打开一个终端。使用 VS Code 的话，选「文件 → 打开文件夹」，选中 `biliPlayer`，再选「终端 → 新建终端」。Windows 也可以在文件资源管理器打开项目文件夹，点击地址栏，输入 `cmd` 并回车。
5. 在终端里逐行执行以下命令。三条都打印出版本信息，就可以继续。项目直接使用 Node.js 自带的模块，可跳过 `npm install`。

```sh
node --version
npm --version
ffmpeg -version
```

## 第 2 步　在电脑管理页导入歌曲

在项目目录的终端执行：

```sh
npm start
```

看到 `Starwave listening on 3000` 后，**保持这个终端开着**。在这台电脑的浏览器中打开 [电脑管理页](http://localhost:3000)。

1. 点击 **我的曲库 → 导入歌曲**。
2. 每次输入一首。Bilibili 可以粘贴视频网址、`b23.tv` 短链接或 BV 号；指定分 P 时保留链接里的 `?p=2` 等参数。网易云可以粘贴歌曲链接，也可以只填链接里 `id=` 后的那串数字。
3. 点击 **导入曲库**。看到歌名和歌手后，点击歌名试听。首次运行自带 9 首示例曲目；如果提示「这首歌已在曲库中」，可直接搜索歌名。
4. 想换背景时，在 **背景空间 → 自定义背景** 选择图片。支持 GIF、WebP、PNG 和 JPG，单个文件最大 12 MB。选好的背景会随歌单一起导出。

可以先刷新一次电脑管理页，确认刚导入的歌还在。此时改动已写入电脑的 `data/`，要让公网听歌页看到新歌，还需完成下面两步。

## 第 3 步　生成手机站点

**让运行 `npm start` 的终端继续开着。** 在同一个项目目录打开**第二个终端**，执行：

```sh
npm run export
```

导出时会逐首处理，看到 **「手机站点已生成」** 和目录路径即为完成。打开该路径，目录大致如下：

```text
dist/
├── index.html      手机听歌页首页
├── library.json    本次发布的歌单
├── music/          已成功打包的音频
├── assets/         插画、封面和自定义背景等资源
├── app.js
└── style.css
```

看到 **「已打包」** 的歌曲会随站点提供音频。看到 **「未取得音频，保留网易云外链」** 的歌曲仍会列在歌单里，实际播放取决于网易云的可用性。Bilibili 音轨获取或转码失败会中止本次导出，并保留上一次成功生成的发布包。

## 第 4 步　首次上传到 Cloudflare Pages

这一步在**电脑浏览器**操作。准备好刚才的 `dist` 文件夹，以及一个可以登录的 Cloudflare 账号。

1. 登录 Cloudflare，进入 **Workers & Pages**。[打开控制台](https://dash.cloudflare.com/?to=/:account/workers-and-pages)
2. 点击 **Create application**，找到 **Pages** 的 **Get started** 入口，再选 **Drag and drop your files**（拖放文件）。
3. 填一个容易记住的项目名，例如 `sanlan-music`。如果名字已被占用，按界面提示换一个。
4. 从电脑文件管理器把整个 **`dist` 文件夹**拖进上传框。检查上传文件列表，首页 `index.html` 应当位于站点最外层，旁边有 `library.json` 和 `music/`。只上传这个发布目录即可，管理端和 `data/` 留在电脑上。
5. 点击 **Deploy site** 或 **Save and Deploy**。等部署显示成功后，打开项目给出的正式网址，形如 `https://你的项目名.pages.dev`。以控制台实际显示的地址为准。[Cloudflare 拖放部署官方说明](https://developers.cloudflare.com/pages/get-started/direct-upload/#drag-and-drop)

**用手机验收：** 把正式网址发到手机，关闭手机 Wi-Fi，用移动网络打开页面。找一首导出时显示「已打包」的歌，点播放，再试一下拖动进度。成功后收藏这个网址。现在可以在电脑运行服务的终端按 `Ctrl+C`，或直接关机；手机再切到另一首已打包歌曲，仍应能播放。

## 以后加歌，只重复这三件事

1. **电脑导入。** 打开项目目录，执行 `npm start`，到电脑管理页加歌。服务已经运行时直接打开管理页即可。
2. **重新导出。** 在第二个终端执行 `npm run export`，等到显示「手机站点已生成」。移除歌曲、更换发布背景也用相同步骤。
3. **更新原站点。** 回到 Cloudflare 的 **Workers & Pages → 原来的 Pages 项目 → Create a new deployment**，选择 **Production**（正式环境），上传刚更新的整个 `dist` 并部署。部署成功后，手机刷新原来收藏的网址即可。[更新部署说明](https://developers.cloudflare.com/pages/get-started/direct-upload/#create-a-new-deployment)

## 换电脑、备份和同一 Wi-Fi 使用

**换一台电脑继续管理曲库：** 在旧电脑停止管理服务，把整个项目文件夹复制到新电脑，尤其要带上 `data/`（默认包含 `library.json` 和上传的自定义背景）。在新电脑按第 1 步装好工具，再执行 `npm start`。看到原歌单后就能继续导入。沿用原 Cloudflare 项目发布，手机收藏的网址也能继续用。日常备份请保留整个 `data/`；如还想保留当时成功打包的音频，可以再备份一份 `dist/`。

**只想在家里试听：** 电脑保持服务运行，手机连同一 Wi-Fi。在电脑网络设置中找到当前 Wi-Fi 的 IPv4 地址，例如 `192.168.1.23`，手机打开 `http://192.168.1.23:3000`，把示例 IP 换成自己的。这个地址进入可编辑的管理端，适合可信局域网；电脑休眠或关机后，用前面发布的 Pages 网址听歌。

## 遇到问题时

| 看到的现象 | 可以怎么处理 |
| --- | --- |
| 终端找不到 `node`、`npm` 或 `ffmpeg` | 安装相应工具后重新打开终端，再执行第 1 步的版本检查。Windows PowerShell 若提示禁止运行 `npm.ps1`，可在命令提示符（cmd）执行相同命令。 |
| `npm start` 提示找不到 `package.json` | 当前终端应位于能看到 `package.json` 的项目文件夹。在该文件夹重新打开终端。 |
| 启动提示 `EADDRINUSE` | 先打开 `http://localhost:3000`。如果已经显示星音电台，可直接使用正在运行的实例。 |
| 导出提示「请先启动电脑播放器」 | 检查第一个终端中的服务是否仍在运行，并确认电脑管理页能打开；保持该终端运行，在第二个终端重试。 |
| Bilibili 导出失败 | 先在管理页试听报错的歌曲。确认网络能访问该视频，并在启动服务的环境执行 `ffmpeg -version`。修好后重新导出。 |
| 上传时某个文件标红 | 拖放上传当前最多支持 1,000 个文件，每个文件最大 25 MiB。检查标红的文件；如果是超大的长音频，可以改用较短的曲目再导出。[上传限制](https://developers.cloudflare.com/pages/get-started/direct-upload/#limits) |
| 手机上线后看到 404 或「曲库连接失败」 | 在正式网址末尾加 `/library.json` 打开，应能看到含 `tracks` 的歌单数据。若返回 404，重新上传第 3 步生成的 `dist`，确认 `index.html` 和 `library.json` 都在站点根目录。 |
| 手机能打开，但歌单还是旧的 | 看电脑 `dist/library.json` 里是否有新歌名，再检查最近一次部署是否在原项目的 **Production** 环境成功。然后刷新手机页面。 |
| 手机在家连不上电脑管理页 | 核对当前电脑 IP 和端口，确认两端连接同一局域网，电脑防火墙允许该服务通过专用网络，路由器未启用访客设备隔离。 |

## 可选：让管理端也长期在线

如果以后希望换到任意电脑都能直接通过网页加歌，可将管理端部署到一台长期在线的服务器。所有访问者共用一个可编辑曲库。使用 Node 单实例运行并为数据目录提供持久存储，或使用项目自带的 Dockerfile。下例在服务器的项目目录执行：

```sh
docker build -t starwave .
docker run -d --name starwave --restart unless-stopped -p 3000:3000 -v starwave-data:/app/data -e APP_PASSWORD='替换为自己的强密码' starwave
```

在托管平台为管理端启用 HTTPS。浏览器登录用户名是 `music`，密码是设置的 `APP_PASSWORD`。未设置密码时，能访问管理端的人均可修改曲库。Docker 镜像包含 FFmpeg，命名卷 `starwave-data` 保存曲库和自定义背景。

| 环境变量 | 设置位置与用途 |
| --- | --- |
| `PORT` | 管理端监听端口，默认 `3000`。导出脚本也可读取此值以连接本机端口。 |
| `DATA_DIR` | 管理端数据目录，原生运行默认使用项目里的 `data/`。 |
| `PLAYER_URL` | 在执行导出的终端指定管理端地址，默认连接本机。 |
| `APP_PASSWORD` | 为管理端设置访问密码。导出受密码保护的曲库时，在导出终端也设置相同的值。 |
