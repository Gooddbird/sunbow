<div align="center">

<img src="assets/logo.png" alt="Sunbow Logo" width="116" height="116" />

# Sunbow

**为 Codex Desktop 打造的纯前端视觉主题、动态特效与像素桌宠伴侣**

<p>
  <img src="https://img.shields.io/badge/version-v1.0.0-f59e0b?style=flat-square" alt="Version v1.0.0" />
  <img src="https://img.shields.io/badge/platform-macOS-111827?style=flat-square&logo=apple" alt="Platform macOS" />
  <img src="https://img.shields.io/badge/node-%3E%3D22.0.0-10b981?style=flat-square&logo=node.js&logoColor=white" alt="Node >= 22.0.0" />
  <img src="https://img.shields.io/badge/app_patching-zero-6366f1?style=flat-square" alt="Zero App Patching" />
</p>

<p>
  <a href="#第一部分项目简介与效果展示">项目简介与效果展示</a> ·
  <a href="#1-主题矩阵展示">主题矩阵</a> ·
  <a href="#2-炫酷特效与能量悬浮窗">特效与窗口</a> ·
  <a href="#3-桌面宠物互动">桌面宠物</a> ·
  <a href="#第二部分使用说明">安装与使用</a> ·
  <a href="#第三部分原理与安全声明">原理与安全声明</a>
</p>

</div>

---

## 第一部分：项目简介与效果展示

**Sunbow** 是一款面向 macOS 端 **Codex Desktop** 的非侵入式运行时视觉增强伴侣。它在**不修改任何客户端安装包文件、不破坏原有签名**的前提下，通过本地调试通道为桌面端注入精细化主题皮肤、专属场景插画、打字/回复动态特效、额度与上下文能量条，以及可交互的像素桌面宠物。

### 核心能力一览

| 模块 | 能力说明 |
| :--- | :--- |
| **主题矩阵** | 涵盖多套浅色系与深色系精选主题，覆盖工作区背景、气泡层次、代码块配色与边框光影。 |
| **专属场景插画与粒子** | 主题内置专属背景插画与氛围粒子（雪花、极光光斑、星尘、余烬等），可随主题自动切换。 |
| **实时交互特效** | 键入时触发霓虹火花粒子，AI 完成回复后触发底部庆祝特效，支持随时开关或调节强度。 |
| **额度与上下文能量条** | 在界面边缘提供紧凑能量胶囊，悬停即可展开查看 **5 小时 / 周额度详情** 与 **当前会话上下文窗口占比**。 |
| **多形态像素桌面宠物** | 内置多款像素萌宠（猫、柴犬、章鱼、外星人等），支持点击互动、情绪反馈与 **右键投喂零食追逐**。 |
| **无感守护与一键还原** | 支持 macOS 后台守护（LaunchAgent）自动识别客户端启动并挂载，也可随时点击还原恢复原版界面。 |

---

### 1. 主题矩阵展示

> 以下全部为真实录屏裁剪的高清实机效果，展示部分代表性主题：

#### 浅色系主题

<table>
  <tr>
    <td align="center" width="50%">
      <img src="assets/demos/theme-lemon.gif" alt="Lemon 柠檬浅黄" width="100%" />
      <br />
      <b>Lemon · 柠檬浅黄</b><br />
      <sub>明快清爽的暖黄工作区，轻盈通透</sub>
    </td>
    <td align="center" width="50%">
      <img src="assets/demos/theme-skyarc.gif" alt="SkyArc 晴空弧光" width="100%" />
      <br />
      <b>SkyArc · 晴空弧光</b><br />
      <sub>晴朗天蓝渐变基调，视觉干净利落</sub>
    </td>
  </tr>
  <tr>
    <td align="center" width="50%">
      <img src="assets/demos/theme-sunset.gif" alt="Sunset 晚霞暖橙" width="100%" />
      <br />
      <b>Sunset · 晚霞暖橙</b><br />
      <sub>柔和日落暖橘氛围，温暖不刺眼</sub>
    </td>
    <td align="center" width="50%">
      <img src="assets/demos/theme-matcha.gif" alt="Matcha 抹茶清绿" width="100%" />
      <br />
      <b>Matcha · 抹茶清绿</b><br />
      <sub>低饱和度护眼青绿，适合长时编码</sub>
    </td>
  </tr>
  <tr>
    <td align="center" width="50%">
      <img src="assets/demos/theme-rosecloud.gif" alt="RoseCloud 蔷薇云霞" width="100%" />
      <br />
      <b>RoseCloud · 蔷薇云霞</b><br />
      <sub>粉黛云雾柔光质感，细腻柔和</sub>
    </td>
    <td align="center" width="50%">
      <img src="assets/demos/theme-xmas-snow.gif" alt="Xmas Snow 圣诞初雪" width="100%" />
      <br />
      <b>Xmas Snow · 圣诞初雪</b><br />
      <sub>冬日暖白搭配飘雪粒子与节日插画</sub>
    </td>
  </tr>
</table>

#### 深色系主题

<table>
  <tr>
    <td align="center" width="50%">
      <img src="assets/demos/theme-arclight.gif" alt="Arclight 极光深蓝" width="100%" />
      <br />
      <b>Arclight · 极光深蓝</b><br />
      <sub>招牌深空蓝紫光晕，高对比代码高亮</sub>
    </td>
    <td align="center" width="50%">
      <img src="assets/demos/theme-obsidian.gif" alt="Obsidian 黑曜极简" width="100%" />
      <br />
      <b>Obsidian · 黑曜极简</b><br />
      <sub>深邃纯黑极简质地，专注沉浸体验</sub>
    </td>
  </tr>
  <tr>
    <td align="center" width="50%">
      <img src="assets/demos/theme-cyberpunk.gif" alt="Cyberpunk 赛博霓虹" width="100%" />
      <br />
      <b>Cyberpunk · 赛博霓虹</b><br />
      <sub>霓虹洋红与青色碰撞，科幻张力十足</sub>
    </td>
    <td align="center" width="50%">
      <img src="assets/demos/theme-sunset-dark.gif" alt="Sunset Dark 暮色余晖" width="100%" />
      <br />
      <b>Sunset Dark · 暮色余晖</b><br />
      <sub>暗调紫橙暮光过渡，兼顾对比与氛围</sub>
    </td>
  </tr>
  <tr>
    <td align="center" width="50%">
      <img src="assets/demos/theme-goldnoir.gif" alt="GoldNoir 黑金尊享" width="100%" />
      <br />
      <b>GoldNoir · 黑金尊享</b><br />
      <sub>哑光黑底点缀流金描边，沉稳质感</sub>
    </td>
    <td align="center" width="50%">
      <img src="assets/demos/theme-fireplace.gif" alt="Fireplace 暖炉圣诞" width="100%" />
      <br />
      <b>Fireplace · 暖炉圣诞</b><br />
      <sub>壁炉微光与余烬氛围，冬夜专属陪伴</sub>
    </td>
  </tr>
</table>

---

### 2. 炫酷特效与能量悬浮窗

<table>
  <tr>
    <td align="center" width="50%">
      <img src="assets/demos/fx-typing-sparks.gif" alt="打字火花特效" width="100%" />
      <br />
      <b>打字火花特效（Typing Sparks）</b><br />
      <sub>在输入框连续键入时，光标位置实时迸发灵动火花粒子</sub>
    </td>
    <td align="center" width="50%">
      <img src="assets/demos/fx-reply-cheer.gif" alt="回复完成特效" width="100%" />
      <br />
      <b>回复完成特效（Reply Cheer）</b><br />
      <sub>AI 响应输出完毕瞬间触发底部庆祝动效，反馈感拉满</sub>
    </td>
  </tr>
  <tr>
    <td align="center" width="50%">
      <img src="assets/demos/fx-quota-popover.gif" alt="额度窗口" width="100%" />
      <br />
      <b>额度悬浮窗（Quota Popover）</b><br />
      <sub>鼠标移入右上角能量条，直观查看 5 小时窗口与周额度使用占比</sub>
    </td>
    <td align="center" width="50%">
      <img src="assets/demos/fx-context-popover.gif" alt="上下文窗口" width="100%" />
      <br />
      <b>上下文悬浮窗（Context Popover）</b><br />
      <sub>实时掌握当前对话的上下文 Token 消耗与剩余容量</sub>
    </td>
  </tr>
</table>

---

### 3. 桌面宠物互动

<table>
  <tr>
    <td align="center" width="50%">
      <img src="assets/demos/pet-click-fx.gif" alt="点击宠物互动" width="100%" />
      <br />
      <b>多宠物切换与点击互动</b><br />
      <sub>自由切换像素宠物外观，点击可触发爱心、对话气泡与趣味动作</sub>
    </td>
    <td align="center" width="50%">
      <img src="assets/demos/pet-treat-chase.gif" alt="投喂零食追逐" width="100%" />
      <br />
      <b>投喂零食追逐（Treat Chase）</b><br />
      <sub>在界面内投喂小零食，桌面宠物会主动跑动追逐并开心地吃掉</sub>
    </td>
  </tr>
</table>

---

## 第二部分：使用说明

### 环境要求

| 依赖项 | 要求 |
| :--- | :--- |
| **操作系统** | macOS（支持 Apple Silicon 与 Intel） |
| **目标客户端** | 已安装 Codex Desktop（默认路径 `/Applications/ChatGPT.app`） |
| **Node.js** | `>= 22.0.0`（用于运行注入器与本地守护脚本） |
| **Xcode CLI Tools** | 仅源码构建 `Sunbow.app` 时需要（`xcode-select --install`） |

---

### 下载与安装

#### 方式一：下载预编译 `Sunbow.app`（推荐）

1. 前往本仓库的 [Releases](https://github.com/Gooddbird/sunbow/releases) 页面，下载最新的 `Sunbow.app.zip`。
2. 解压后将 `Sunbow.app` 拖入 `/Applications` 或 `~/Applications` 目录。
3. 双击启动 `Sunbow.app`：若首次打开遇到 macOS 未签名提示，在「系统设置 → 隐私与安全性」中点击 **仍要打开** 即可。

#### 方式二：从源码克隆并打包构建 `Sunbow.app`

```bash
# 1. 克隆仓库
git clone https://github.com/Gooddbird/sunbow.git
cd sunbow

# 2. 一键编译 macOS 原生启动器并安装至 ~/Applications/Sunbow.app
./macos/build-app.sh
```

#### 方式三：使用命令行或便捷脚本运行

无需打包桌面 App，也可直接通过仓库自带脚本或 `npm` 启动：

```bash
# 方式 A：单次启动并挂载
npm start

# 方式 B：以守护模式运行（持续监听客户端启动并自动挂载）
npm run daemon

# 方式 C：快速预览主题效果（默认 35 秒后自动还原）
npm run preview
```

> 仓库中的 `macos/启动 Sunbow.command` 与 `macos/预览 Sunbow.command` 也可在访达中直接双击运行。

---

### 日常使用指南

> [!IMPORTANT]
> **强烈建议首次安装后点一次「启动 Sunbow」开启自动守护：**
> 打开 `Sunbow.app` 并点击右下角 **「启动 Sunbow」** 后，会自动开启 **开机静默守护（LaunchAgent）**。之后你可以直接关闭 Sunbow 窗口——**无论重启电脑还是自己直接从桌面 / Dock 打开 Codex Desktop，Sunbow 都会在后台自动无感生效**，无需每次手动先开 Sunbow。如需停用，随时点击 **「撤回效果」** 即可。

1. **开机静默守护与自动挂载**
   点击 **「启动 Sunbow」** 或勾选 **「随 Codex 自动应用」** 后，系统会自动注册后台守护（`com.sunbow.codex.daemon`），每当你打开 Codex Desktop 时自动接管并加载主题与桌宠。
2. **界面控制面板**
   挂载成功后，界面右上角会出现 Sunbow 悬浮入口：
   - **主题切换**：随时切换浅色 / 深色主题矩阵，并可独立开关场景插画与背景粒子。
   - **特效开关**：单独控制打字火花、回复庆祝动效的开启状态。
   - **桌宠互动**：切换宠物种类；点击宠物触发互动表情；在空白处投喂零食让宠物追逐玩耍。
   - **一键还原**：点击面板内的还原按钮，或直接关闭 Sunbow 守护并重启客户端，即可立即恢复原版原生 UI。

### CLI 命令速查

```bash
node ./sunbow.mjs start                 # 单次启动/接管客户端并挂载 Sunbow
node ./sunbow.mjs daemon                # 守护模式，持续监听并自动重新挂载
node ./sunbow.mjs preview --seconds=35  # 限时预览模式（支持 3 ~ 120 秒）
npm run check                           # 对核心脚本执行语法自检
npm run build:macos                     # 重新构建 macOS 启动器应用
```

---

### 常见问题（FAQ）

<details>
<summary><b>1. 启动 Sunbow 后没有看到主题效果怎么办？</b></summary>

- 请确认已安装 **Node.js 22 或更高版本**（终端执行 `node -v` 检查）。
- 如果客户端此前已通过非调试端口打开，Sunbow 守护进程会自动提示或重拉起客户端以开启本地调试端口；若未能自动重启，手动完全退出客户端（`Cmd + Q`）后通过 `Sunbow.app` 启动即可。

</details>

<details>
<summary><b>2. 如何临时恢复原版界面？</b></summary>

- 直接在 Sunbow 悬浮设置面板点击**还原默认样式**，或者退出 Sunbow 守护后重启 Codex Desktop，界面即刻恢复为 100% 原生状态，无任何文件残留。

</details>

<details>
<summary><b>3. 如何彻底卸载 Sunbow？</b></summary>

1. 退出 `Sunbow.app`（若开启了后台守护，先在应用菜单或终端停止 `com.sunbow.codex.daemon`）。
2. 删除 `~/Applications/Sunbow.app`（或 `/Applications/Sunbow.app`）。
3. 如不再需要源码，删除克隆的 `sunbow` 文件夹即可；原版 Codex Desktop 无需重装。

</details>

---

## 第三部分：原理与安全声明

### 实现原理

Sunbow 采用 **本地进程间前端渲染注入** 方案，与桌面端官方业务逻辑和云端通信完全解耦：

```mermaid
flowchart LR
    A[Sunbow.app / sunbow.mjs] -->|仅限 127.0.0.1 本地回环 CDP| B[Codex Desktop 渲染层]
    B -->|注入 CSS 变量 / Canvas 特效 / 桌宠 DOM| C[视觉增强界面]
    B <-->|完全独立 · 零经过 Sunbow| D[官方云端服务]
```

1. **本地调试端口通信**：通过 Electron 原生提供的 `--remote-debugging-port=0` 仅在 `127.0.0.1` 本机回环地址建立 CDP（Chrome DevTools Protocol）连接。
2. **纯渲染层增强**：向前端渲染进程注入独立的 CSS 样式变量、轻量 Canvas 粒子层与悬浮控件 DOM，不会篡改任何核心业务 JS 逻辑。
3. **热卸载能力**：所有样式与节点均在内存中动态挂载，断开或退出后随页面刷新/重启自然消失。

---

### 安全与隐私承诺

- **零二进制修改与零重签名**：Sunbow **绝不会**修改 `/Applications/ChatGPT.app` 包内的任何二进制文件、ASAR 资源或 Info.plist，完整保留官方客户端原始数字签名。
- **仅限本地回环通信**：所有控制通道严格限制在 `127.0.0.1` 本机回环接口，不监听公网端口，也不加载任何第三方远程脚本。
- **零网络劫持与零数据采集**：不安装代理证书、不拦截任何 HTTP/WebSocket 请求、不读取或存储你的账号 Token、Cookie、API Key 或对话隐私内容，无任何数据上传行为。
- **与账号状态完全隔离**：仅在客户端视图层做视觉与交互渲染美化，不涉及请求频率修改、并发绕过、付费权益破解或任何自动化刷量行为。

### 免责声明

- **合规性说明**：基于上述“零文件篡改、零网络拦截、纯前端本地渲染”的技术边界，Sunbow 不违反常规客户端使用安全红线，**理论上不会对你的账号安全、额度计算或正常使用产生任何影响**。
- **版本兼容提示**：本项目为个人开源视觉增强工具，与 OpenAI / Codex 官方无隶属关系。如遇官方客户端大版本重构界面结构导致局部样式偏移，可随时一键还原或关闭 Sunbow 等待后续适配。

---

<div align="center">
  <sub>Made with ❤️ for Codex Desktop · Sunbow v1.0.0</sub>
</div>
