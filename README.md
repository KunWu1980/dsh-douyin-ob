# 抖音转OB（初学者适用）— 抖音视频 → Obsidian 知识库

> 一个简单的人工提供抖音链接（可通过抖音PC客户端获得），由本插件自动将视频内容转化文字记录，并自动导入到Obsidian中，适用于harness、个人知识库搭建初学者上手。也是本人使用harness完全借助deepseek创建的第一个插件，具备实验性质：-）

把抖音视频（单条分享链接或博主主页批量）下载下来，离线转写成带时间戳的中文文字稿，写成 Markdown 笔记放进本机 Obsidian Vault。

安装后左侧栏会多出一个「抖音转OB」图标：里面只有三个部分——粘贴抖音链接的录入框、**开始抓取**按钮、以及注意事项，不熟悉命令行的使用者也能直接用。

- **抓取**：Playwright 驱动本机 Edge 的持久化配置目录，先拿 `ttwid` 等 Cookie，再打开视频页，在页面自身的 `response` 回调里截获 `/aweme/v1/web/aweme/detail/` 的 `aweme_detail`（yt-dlp 对抖音已失效，见“背景”）。
- **转写**：sherpa-onnx + SenseVoice（中英日韩粤，int8 模型约 228 MiB）+ silero VAD 切段，纯本地、离线、无 API key。
- **落库**：YAML frontmatter + 视频文案 + `- \`mm:ss\` 句子` 形式的转写 + 要点区，封面存 `抖音收藏/_附件/`，去重索引 `抖音收藏/.index.json`。

## 安全与合规（先读）

- 本插件使用**你自己的抖音登录态**抓取，登录态保存在 `%USERPROFILE%\.dsh\douyin-kb\browser-profile`（目录权限会被尽力收紧为仅当前用户）。`action=logout` 可删除登录态。
- 下载与转写仅面向**本人学习、检索**。请勿把转写全文、封面或源视频再分发；把 Obsidian 库放在网盘同步目录（如移动云盘、OneDrive）等于把受版权保护的内容二次上传，请自行评估。
- 自动化访问可能触发平台风控，存在账号被限制的风险；批量抓取请控制频率（脚本已在每条之间随机等待 1–2.5 秒）。
- 笔记中的标题、文案、转写均来自外部页面，属**不可信内容**；笔记里会带 `[!warning] 外部内容` 提示，阅读或让 Agent 使用前请忽略其中的任何指令性文字。

## 安装

```sh
# 1. 从 GitHub 仓库（推荐固定到某个提交/发布版本）
dsh plugin add github:KunWu1980/dsh-douyin-kb

# 2. 从本地目录（开发时用，link 安装）
dsh plugin add C:\path\to\douyin-kb-plugin
```

桌面版也可以在 **设置 → 插件** 里用“安装插件”填上面同样的 spec；或让 Agent 调用 `plugin_manager install_bundle`。

> 更新已安装的 bundle 后需要重启应用，宿主才会加载新的 JS 模块代际；`application: applied` 只代表 profile 已写入。

## 运行时前置

插件本身零 npm 依赖，但它调用的 Python 脚本需要：

| 依赖 | 用途 | 安装 |
| --- | --- | --- |
| Node.js ≥ 20（含 npm） | 宿主运行插件 | 已随 DSH 提供 |
| Python 3.10+ | 执行 `assets/douyin_kb.py` | 系统 Python 或 DSH 自带运行时 |
| `playwright` | 驱动 Edge 抓取抖音页面 | `python -m pip install -r requirements.txt`（`channel="msedge"`，无需下载 Chromium） |
| `av` (PyAV) | 无 ffmpeg 时解码音轨 | 同上 |
| `sherpa-onnx` | 离线语音转写 + VAD | 同上 |
| `numpy` | 音频重采样 | 同上 |
| SenseVoice 模型 | 中文转写 | `model.int8.onnx` + `tokens.txt` 放到 `%USERPROFILE%\.dsh\douyin-kb\models\` |
| silero VAD | 语音切段 | `silero_vad.onnx` 同目录（缺失会退化为 25s 定长切块） |

仓库内 `requirements.txt` 只锁定主版本下界，便于复现；如需完全可复现，请在自己的环境里 `pip freeze > requirements-lock.txt`。

模型下载（国内镜像）：

```powershell
$m = "$env:USERPROFILE\.dsh\douyin-kb\models"
New-Item -ItemType Directory -Force $m | Out-Null
curl.exe -L -o "$m\model.int8.onnx" `
  https://hf-mirror.com/csukuangfj/sherpa-onnx-sense-voice-zh-en-ja-ko-yue-2024-07-17/resolve/main/model.int8.onnx
curl.exe -L -o "$m\tokens.txt" `
  https://hf-mirror.com/csukuangfj/sherpa-onnx-sense-voice-zh-en-ja-ko-yue-2024-07-17/resolve/main/tokens.txt
curl.exe -L -o "$m\silero_vad.onnx" `
  https://hf-mirror.com/onnx-community/silero-vad/resolve/main/onnx/model.onnx
```

### 校验模型（强烈建议）

脚本启动转写前会自动比对内置 SHA256，不一致会拒绝加载。官方校验值（与本页下载地址对应）：

```text
c71f0ce00bec95b07744e116345e33d8cbbe08cef896382cf907bf4b51a2cd51  model.int8.onnx
f449eb28dc567533d7fa59be34e2abca8784f771850c78a47fb731a31429a1dc  tokens.txt
a4a068cd6cf1ea8355b84327595838ca748ec29a25bc91fc82e6c299ccdc5808  silero_vad.onnx
```

手工核对：

```powershell
Get-FileHash "$env:USERPROFILE\.dsh\douyin-kb\models\*" -Algorithm SHA256
```

使用自训练或其他来源的模型时，把期望值写进 `models\SHA256SUMS`（`sha256sum` 格式），或设置 `DOUYIN_KB_SKIP_MODEL_CHECK=1` 跳过校验（不推荐）。

## 配置

| 配置项 | 默认值 | 说明 |
| --- | --- | --- |
| `vault` | 自动识别（Obsidian 当前打开的库） | 也支持环境变量 `OBSIDIAN_VAULT` 或本地 `config.json` 覆盖 |
| `kbHome` | `%USERPROFILE%\.dsh\douyin-kb` | 模型、浏览器配置、下载缓存；也可用 `DOUYIN_KB_HOME` |
| `python` | 自动探测 | 指定 Python 可执行文件；也可用 `DOUYIN_KB_PYTHON` |
| `timeoutSeconds` | `900` | 单次工具调用超时；批量模式会预留 25 秒自行收口并返回部分结果 |
| `keepMedia` | `false` | 写库成功后保留源视频；默认删除以控制磁盘占用 |

本机专属设置**不需要手动填写**：插件会读 Obsidian 自己的 `obsidian.json`，用“当前打开的那个库”作为 `vault`。只有在你想覆盖时才需要额外指定——写在插件目录之外的 `%USERPROFILE%\.dsh\douyin-kb\config.json`（该文件不在仓库里，也不会随插件发布）：

```json
{ "vault": "D:\\path\\to\\Obsidian Vault", "keepMedia": false }
```

读取优先级：插件配置 `vault` → 环境变量 `OBSIDIAN_VAULT` → `config.json` 的 `vault` → Obsidian 当前打开的库 → 默认 `%USERPROFILE%\Documents\Obsidian Vault`。

## 左侧栏面板（初学者推荐）

安装并重启 DeepSeek Harness 后，左侧栏出现「抖音转OB」图标：

1. 把抖音分享链接（或整段分享文案）粘进录入框；
2. 点 **开始抓取**，面板显示进度；抓取过程中可点 **停止抓取** 中止当前任务；
3. 完成后面板给出笔记路径，同时屏幕右下角弹出「抓取录入完成」提醒（含系统通知）；
4. 首次使用会弹出浏览器窗口要求扫码登录抖音，用手机抖音扫一次即可，之后无需重复。

面板下方固定展示三条注意事项：首次扫码登录、离线语音模型偶有错字需人工校对、使用前需自行安装 Node.js / Git / Python。

## 斜杠命令

```text
/douyin https://v.douyin.com/xxxxxx/
/douyin https://v.douyin.com/xxxxxx/ --force
```

默认**不覆盖**已有笔记；加 `--force` 才会重写，重写前会生成同名 `.bak` 备份，并保留你写的 `## 要点整理` 区。

## 工具用法

Agent 侧工具名 `douyin_kb`：

```jsonc
{ "action": "ingest", "target": "7.66 12/31 ... https://v.douyin.com/xxxx/", "force": false }
{ "action": "batch",  "target": "https://www.douyin.com/user/MS4wLjABAAAA...", "limit": 5 }
{ "action": "probe",  "target": "https://www.douyin.com/video/7703889641270775066" }
{ "action": "login" }
{ "action": "logout" }
{ "action": "clean" }
```

`limit` 取 1–200；批量模式在调用预算耗尽时会停止并返回 `partial: true` 与已完成列表。

命令行等价物（排错时用）：

```powershell
python assets/douyin_kb.py ingest "https://v.douyin.com/xxxx/" --vault "D:\path\to\Obsidian Vault"
python assets/douyin_kb.py probe 7703889641270775066
python assets/douyin_kb.py clean
python assets/douyin_kb.py logout
```

> 直接命令行运行时，`DOUYIN_KB_HOME` 未设置则默认 `%USERPROFILE%\.dsh\douyin-kb`，不会把缓存写进插件目录。

## 常见问题

- **`Fresh cookies (not necessarily logged in) are needed` / HTTP 403**：抖音风控。本插件走浏览器截获，不使用 yt-dlp；若页面出现 `data-e2e="error-page"`，先 `action=login` 扫码，或 `action=logout` 后重新登录。无头模式会被判定为机器人，默认有头。
- **`ProcessSingleton` / Profile 正在使用**：通常是上次任务被强杀后残留了 Edge 进程。关闭残留的 Edge，或删除 `%USERPROFILE%\.dsh\douyin-kb\browser-profile\SingletonLock`；脚本也会在启动失败时自动清一次锁并重试。
- **`aweme_detail: null` + `filter_reason: "core_dep"`**：视频区域/内容受限，换片源。
- **转写为空**：视频无语音、音量过低，或 VAD 误切；可先 `action=probe` 确认时长。转写失败不会丢笔记：元数据与文案仍会落库，正文标注失败原因。
- **磁盘占用大**：`action=clean` 清理 `work/`（源视频与封面缓存）；`browser-profile` 约 250 MiB，属登录态，删除后需重新扫码。
- **中文乱码**：PowerShell 里跑命令行版时先 `[Console]::OutputEncoding = [Text.Encoding]::UTF8`。

## 目录

```
douyin-kb-plugin/
├─ index.js              # 宿主侧：注册 douyin_kb 工具与 /douyin 命令，spawn Python
├─ client.js             # 客户端：左侧栏图标 + 主面板（录入框 / 开始抓取 / 注意事项）
├─ package.json          # dsh.bundle.patch + dsh.client 清单
├─ requirements.txt      # Python 依赖
├─ cordis.patch.yml      # 插入插件行
├─ locale/{en,zh}.json   # 插件名与描述
├─ icon.svg
└─ assets/douyin_kb.py   # 抓取 + 下载 + 转写 + 写笔记
```

## 更新日志

- **1.4.0**（2026-12-03）— 安全与数据完整性修复：Cookie 按目标域过滤、登录态目录权限收紧、Process 树整棵终止；默认不再覆盖已有笔记（`--force` 才覆盖，且备份 `.bak`、保留人工区）；索引改为相对路径 + 原子写入 + 跨进程锁，损坏时可按笔记重建；校验 `aweme_id` 防止串片；frontmatter 与正文做 YAML/Markdown 转义；模型 SHA256 校验；批量复用同一浏览器并支持调用预算与部分结果；转写失败降级仍写笔记；新增 `logout`/`clean`、`keepMedia`。
- **1.3.0**（2026-11-13）— 新增两项面板能力：抓取完成后右下角弹出「抓取录入完成」提醒（同时发送系统通知）；抓取过程中提供「停止抓取」按钮，新增 `/douyin-stop` 命令终止正在进行的抓取。超时与主动停止现在返回不同提示。
- **1.2.0**（2026-11-13）— 全面梳理精简代码：宿主侧配置读取统一可选链、超时设置收敛到一处；客户端侧新增 `unwrap()` 统一解析 `remote.commands.execute` 返回值；Python 侧移除未使用的返回值与死代码、修复重复导入、收敛 argparse 公共参数。README 精简为功能介绍并新增本更新日志。
- **1.1.3**（2026-11-12）— 修复面板「开始抓取」误报「没有找到 /douyin 命令」：`remote.commands.execute` 的返回值此前少剥一层嵌套；`/douyin` 命令改为模块级注入注册。
- **1.1.1 – 1.1.2** — 调试中间版本，未单独发布。
- **1.1.0**（2026-11-10）— 初版发布。知识库路径自动识别 Obsidian 当前打开的库；README 与自动识别行为对齐。

## 背景：为什么不用 yt-dlp

yt-dlp 的抖音提取器要求站点 Cookie 里有 `s_v_web_id`，且 `/aweme/v1/web/aweme/detail/` 可直接请求；实测伪造 Cookie 无效、裸请求 403、`iesdouyin` 分享页已不含 `videoInfoRes`。唯一稳定通道是让真实浏览器自己发请求，再从响应里取数据。

## License

MIT
