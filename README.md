<div align="center">
  <img src="assets/banner.png" alt="DSH Task Pet — 会看你正在做什么的 macOS 桌宠" width="100%" />
</div>

<p align="center">
  <a href="README.en.md">English</a> · <b>中文</b>
</p>

<p align="center">
  <a href="LICENSE"><img alt="License: MIT" src="https://img.shields.io/badge/license-MIT-22c55e.svg" /></a>
  <img alt="Platform: macOS 13+" src="https://img.shields.io/badge/platform-macOS%2013%2B-0f172a.svg?logo=apple&logoColor=white" />
  <img alt="DeepSeek Harness plugin" src="https://img.shields.io/badge/DeepSeek%20Harness-plugin-4d6bfe.svg" />
  <img alt="Swift + AppKit + WKWebView" src="https://img.shields.io/badge/Swift-AppKit%20%2B%20WKWebView-f05138.svg?logo=swift&logoColor=white" />
</p>

<p align="center">
  <a href="https://lapis098.github.io/dsh-task-pet/"><b>在线试玩介绍页 →</b></a>
  &nbsp;·&nbsp;
  <a href="https://github.com/Lapis098/dsh-task-pet/releases">下载 Release</a>
</p>

**DSH Task Pet** 是一个跑在 macOS 桌面上的 [DeepSeek Harness](https://github.com/deepseek-ai/deepseek-harness) 桌宠插件。

它不只是会动：任务运行时气泡会一直显示你**当前在做什么**并计时，任务完成后挥手提醒；拖动时播放对应方向的**奔跑动画**，松手即停、**零惯性**；大小和位置都能自己调，最近完成也会记下来。自带 DeepSeek 拟人「蓝色大肥鱼」示例宠物包，也可以换成任何 Petdex / Codex 宠物包。

![演示：任务气泡、拖动奔跑动画、完成挥手](assets/demo.gif)

## 为什么做

平时让 AI 在后台跑任务，最难受的不是慢，而是它做完了你不知道：人还在等，或者任务早就结束、后台却像还在空转。

DSH Task Pet 把“任务正在进行”和“任务已结束”变成桌面上看得见的反馈：当前任务和计时都在气泡里，完成时挥手提醒，最近 5 条完成记录也会留下。就像 ChatGPT 的桌宠一样，它陪在旁边，让你不用一直切窗口确认。

一句话：**让后台任务的完成，被看见。**

已有不少优秀的 DSH 桌宠项目。我们把重点放在 macOS 的原生体验上，同时把宠物包、状态文件和源码开放出来，给其他开发者留足扩展空间。

## 为什么是它

| | 你得到什么 |
|---|---|
| **当前任务气泡** | 任务运行中持续显示最新一条任务提示；结束后切换为「这一轮结束啦！」，10 秒后收起。气泡是独立点击穿透窗口，不挡鼠标。 |
| **任务计时** | 运行中的气泡实时显示「已用时」，完成时显示总用时；长任务不用切回窗口看进度。 |
| **最近完成记录** | 自动记下最近 5 个完成任务的时间、标题和用时，右键菜单 →「最近完成」随时查看，也可以一键清空。 |
| **拖动有动画，松手就停** | 左右拖动播放 `run-left` / `run-right` 帧，上下拖动播放活动帧；松开鼠标立即恢复。没有速度、没有惯性、不会被甩飞。 |
| **大小随手调** | 右键选择 50%–150%，或按住 `⌥` / `⌘` 滚动（触控板双指也可）在 40%–150% 连续缩放；位置和大小自动保存。 |
| **小热区** | 窗口只覆盖精灵实际内容并每边多留 2 px，默认 75% 时约 **117×152 pt**；点空白处不会抓到宠物。 |
| **macOS 原生** | Swift + AppKit 两个非激活面板 + WKWebView 渲染，不抢焦点、不占 Dock、可跨桌面和全屏显示；不依赖 Electron 或 Petdex Desktop。 |
| **跟着 DSH 走** | DSH 插件启动时拉起宠物，禁用插件就退出；只响应顶层会话，子代理不会乱弹提示。 |
| **可换宠物** | 默认自带 DeepSeek 拟人「蓝色大肥鱼」示例包；`scripts/import-pet.py` 可以直接导入 Petdex slug、Codex 宠物包文件夹或 zip。 |
| **轻量** | 零 npm 运行时依赖；构建好的 `TaskPet.app` 随仓库发布，装插件即用（首次使用不需要编译）。 |

## 安装

### 前置条件

- macOS 13 或更新版本
- 已安装并登录 DeepSeek Harness（桌面版使用 `desktop` profile；Web 版把下面的 `desktop` 换成你的 profile 名）
- 想从源码重新构建时，需要 Xcode Command Line Tools（`xcode-select --install`）

### 从 GitHub 一键安装

```sh
dsh plugin --profile desktop add github:Lapis098/dsh-task-pet
```

装好后**重启 DSH Desktop**（或重载 profile），桌面上就会出现宠物。若插件没有自动启用，到 DSH 的插件设置里打开 **DSH Task Pet**。

> 如果上面这条命令提示 `pnpm was not found`，先安装 pnpm（例如 `npm i -g pnpm`）再重试；DSH 的插件命令通过 pnpm 安装插件。

### 从本地目录安装

```sh
git clone https://github.com/Lapis098/dsh-task-pet.git
dsh plugin --profile desktop add ./dsh-task-pet
```

### 卸载

```sh
dsh plugin --profile desktop remove dsh-task-pet
```

关闭插件会同时结束宠物进程。用户导入的宠物包在 `~/.dsh/data/task-pet/`，卸载插件不会删除；要彻底清干净可以手动移除该目录。

> 第一次启动如果没看到宠物：确认 DSH 已重启、插件已启用，然后看 [docs/troubleshooting.md](docs/troubleshooting.md)。

## 使用

| 操作 | 效果 |
|---|---|
| 左键按住拖动 | 移动宠物；左右拖动播放对应方向的奔跑动画，松开即停，无惯性 |
| 右键单击宠物 | 大小（50/60/75/100/125/150%）、最近完成、打开宠物包文件夹、重新载入宠物包、重置位置和大小 |
| `⌥` 或 `⌘` + 滚轮 / 双指滑动 | 40%–150% 连续缩放，右下角为锚点 |
| 任务运行中 | 气泡持续显示当前任务提示 + 已用时（最多 3 行，超出省略） |
| 任务完成 | 挥手 + 「这一轮结束啦！」 + 用时，10 秒后隐藏 |
| 点击气泡或宠物外的区域 | 不会抢焦点、不会挡住下面的窗口 |

位置和大小保存在 `local.dsh.task-pet` 的偏好设置里；换显示器或分辨率时会自动夹回可见区域。

## 换成你的宠物

仓库自带的是 **蓝色大肥鱼** 示例包（Petdex 上的 `deepseek-2`，作者 dengqingnian；DeepSeek 民间拟人二创，非官方角色）。要换别的宠物：

```sh
python3 -m pip install pillow
python3 scripts/import-pet.py <petdex-slug | 宠物包目录 | 宠物包.zip>
```

例如：

```sh
python3 scripts/import-pet.py anon
python3 scripts/import-pet.py ~/.codex/pets/deepseek-2
```

导入后会写到 `~/.dsh/data/task-pet/pack/`，优先级高于自带包。导入后可以右键宠物 →「重新载入宠物包」立即生效，不用重启；下次启动也会自动加载。用 `--name "新名字"` 可以改显示名。

更多格式说明（8×9 / 8×11 图集、裁剪规则、元数据字段）见 [docs/pet-packs.md](docs/pet-packs.md)。

## 只做 macOS

Mac 上的体验是这个项目唯一的重点：把原生、轻量和顺手这几件事做到最好。

- **原生 Swift + AppKit 双面板 + WKWebView**：不是 Electron 套壳；启动快、内存省，零 npm 运行时依赖。
- **不抢焦点、不占 Dock**：非激活窗口；气泡点击穿透；你打字、开会、切窗口，它都不打扰。
- **多桌面 / 全屏 / 多屏**：加入所有 Spaces，全屏应用旁边也能待；换显示器或分辨率会自动夹回可见区域（避让菜单栏和 Dock）。
- **Mac 的输入方式**：鼠标拖动、原生右键菜单、触控板双指缩放、`⌥` / `⌘` + 滚轮连续缩放。
- **系统细节**：气泡跟随浅色 / 深色外观；靠近屏幕顶部时自动翻到宠物下方并翻转尾巴；Retina 下依然清楚。
- **资源占用低**：一个轻量原生进程，无后台服务；关闭插件即退出。

只支持 macOS。Windows / Linux 不在计划里，所有精力都放在 Mac 上。

## 和同类项目的关系

做这个项目之前，我们认真看了社区里已有的 DSH 桌宠。它们各有取舍；DSH Task Pet 专注在 **macOS 原生窗口 + 任务文本气泡 + 任务计时/完成记录 + 拖拽手感** 这一条线上，不去做多宠、市集和大设置页。

| | **DSH Task Pet** | [ysyyhhh/dsh-pet](https://github.com/ysyyhhh/dsh-pet) | [sereinmono/dsh-desktop-pet](https://github.com/sereinmono/dsh-desktop-pet) | [NattoCB/dsh-plugin-petdex-market](https://github.com/NattoCB/dsh-plugin-petdex-market) |
|---|---|---|---|---|
| 平台 | **macOS** | Windows / Linux（macOS 未实现） | Windows / Linux（macOS 渲染层待打包） | macOS |
| 窗口 | **Swift + AppKit 原生双面板** | 原生 Win32 / X11 窗口 | Neutralino 透明层 | Swift + AppKit 原生 |
| 运行中显示当前任务 | **✅ 持续显示任务文本 + 计时** | ❌ 状态动画为主 | ❌ 状态动画为主 | ❌ 完成时显示助手回复 |
| 拖动动画 | **✅ 左右奔跑 / 上下活动，松手即停** | ❌ 只移动窗口 | ❌ 只移动窗口 | ❌ 拖后冻结 3 秒 |
| 甩动惯性 | **无** | 无 | 无 | 无（自动行走） |
| 任务计时 / 完成记录 | **✅ 运行中计时 + 最近 5 条** | ❌ | ❌ | ❌ |
| 大小调整 | **右键预设 + 滚轮连续 40%–150%** | 设置页 | 设置页 | 设置页 0.4–2.5× |
| 设置页 / 多宠 / 市集 | ❌ 专注单宠、轻量 | ✅ 设置页、多宠 | ✅ 设置页 | ✅ 市集、自动行走 |
| 导入 Petdex 包 | ✅ 导入脚本 | ✅ 界面导入 | ✅ | ✅ 市集 |

> 对比信息基于各项目在 2026-12-17 的 README 与源码；项目更新后请以各自仓库为准。它们把路探出来了，值得点进去看看。

## 它是怎么工作的

```mermaid
flowchart LR
    DSH[DSH Host] -->|session status| Bridge[index.js<br/>Host bridge]
    Bridge -->|state.json| App[TaskPet.app<br/>Swift + AppKit]
    App --> Pet[宠物窗口<br/>可交互]
    App --> Bubble[气泡窗口<br/>点击穿透]
    Pack[宠物包<br/>pet.json + sprite.png] --> App
```

- `index.js`：DSH Host 插件。监听顶层会话状态，把最新用户任务写入 `~/.dsh/data/task-pet/state.json`，并负责启动/回收原生进程。
- `app/main.swift`：原生 AppKit 程序。两个透明、非激活、置顶的 `NSPanel`：宠物窗口接收鼠标，气泡窗口完全穿透；拖动只做鼠标位移映射，不做物理模拟。
- `app/web/`：两个 WKWebView 页面，分别渲染 8×9 精灵图动画和气泡。
- `resources/TaskPet.app`：构建好的原生应用，随仓库一起提交，安装时不用编译。
- 详细设计（窗口、状态机、为什么用文件、拖动/缩放细节）见 [docs/architecture.md](docs/architecture.md)。

## 给开发者的扩展点

- **宠物包**：遵循 Codex / Petdex 的 8×9（也支持 8×11）图集约定，`scripts/import-pet.py` 可直接导入 Petdex slug、文件夹或 zip。见 [docs/pet-packs.md](docs/pet-packs.md)。
- **状态接口**：任何工具都能往 `~/.dsh/data/task-pet/state.json` 写任务状态，驱动当前任务气泡、计时和完成记录；`scripts/pet-state.py` 是一个方便的命令行入口。见 [docs/extending.md](docs/extending.md)。
- **源码与构建**：MIT 许可；`app/main.swift`、`app/web/`、`index.js`、`lib/task.js` 都可读可改，`bash app/build.sh` 一条命令重建，`node --test` 跑测试。
- **欢迎 PR**：保持以人为本和 macOS 优先；扩展文档在 [docs/extending.md](docs/extending.md)。

## 从源码构建

```sh
git clone https://github.com/Lapis098/dsh-task-pet.git
cd dsh-task-pet

# 1. 构建原生 app（输出到 resources/TaskPet.app）
bash app/build.sh

# 2. 跑测试
node --test

# 3. 本地开发时可单独启动 app（不经过 DSH）
mkdir -p /tmp/task-pet-dev
printf '%s' '{"state":"running","summary":"正在处理「测试任务」","updatedAt":0}' > /tmp/task-pet-dev/state.json
TASK_PET_STATE=/tmp/task-pet-dev/state.json resources/TaskPet.app/Contents/MacOS/TaskPet

# 4. 本地预览介绍页
python3 -m http.server 8137 --directory docs
# 打开 http://127.0.0.1:8137/
```

项目结构：

```text
dsh-task-pet/
├── index.js                # DSH Host 桥
├── client.js               # 空 Client 模块（热重载兼容）
├── lib/task.js             # 任务文本提取 / 气泡文案（纯函数，有测试）
├── cordis.patch.yml        # DSH bundle 入口
├── app/
│   ├── main.swift          # Swift + AppKit 原生窗口与拖动/缩放
│   ├── web/                # 宠物动画、气泡页面
│   ├── resources/pack/     # 默认宠物包（蓝色大肥鱼）
│   └── build.sh            # 构建脚本
├── scripts/
│   ├── import-pet.py       # Petdex / Codex 宠物包导入
│   ├── pet-state.py        # 给外部工具的状态接口示例
│   └── make_assets.py      # 生成 README 横幅、动图和截图
├── docs/                   # 在线试玩页 + 架构、扩展、宠物包、排错
├── resources/TaskPet.app   # 构建好的原生应用（随仓库提交）
├── tests/                  # node:test 单元测试
└── assets/                 # README 使用的图
```

## 已知边界

- **只支持 macOS**：原生窗口使用 AppKit / WKWebView；Windows / Linux 不在计划里。
- **单宠物**：同时只展示一只；需要多只可以看上面的同类项目。
- **任务提示最多显示 3 行**：超长任务会被省略；气泡内容来自最新一条直接用户提示。
- **完成记录保存在本机**：最多最近 5 条，存在 `local.dsh.task-pet` 偏好里；清空后不可恢复。
- **计时以任务开始为起点**：起点取最新一条用户提示的时间；如果插件在任务中途才启动，会从提示时间补算。
- **子代理不触发**：只有顶层会话的状态变化会显示。
- **不是聊天窗口**：宠物只负责显示任务状态和完成提醒，不提供对话或历史记录。
- **骨架式的设置**：大小/位置通过右键和滚轮调整，没有单独的设置页。
- **截图里的宠物是示例包**：蓝色大肥鱼同人图不随 MIT 许可发布，见下方许可说明。

## 路线图

这些是可能的下一步，不代表已承诺：

- [ ] 可配置的提示音 / 静音
- [ ] 把 zip 拖到宠物上直接导入
- [ ] 可选的菜单栏图标与启动项
- [ ] 多任务提示（同时运行多个顶层会话时）
- [ ] 完成记录的导出 / 统计

有想法欢迎开 [Issue](https://github.com/Lapis098/dsh-task-pet/issues)；也可以直接看 [CONTRIBUTING.md](CONTRIBUTING.md)。

## 许可与致谢

- **代码**：MIT，见 [LICENSE](LICENSE)。
- **默认宠物包（蓝色大肥鱼）**：DeepSeek 民间拟人二创的同人作品，**非官方角色**，**不**包含在 MIT 许可内。来源 [Petdex · deepseek-2](https://petdex.dev/pets/deepseek-2)，提交者 **dengqingnian**；版权归原作者与相关权利方所有，仅作为可替换的示例随仓库提供，保留署名。如权利方要求，会立即移除。详见 [NOTICE.md](NOTICE.md)。
- **体型格式**：遵循 Codex / Petdex 的 8×9（以及 8×11）宠物图集约定。
- **参考与感谢**：[ysyyhhh/dsh-pet](https://github.com/ysyyhhh/dsh-pet)、[sereinmono/dsh-desktop-pet](https://github.com/sereinmono/dsh-desktop-pet)、[NattoCB/dsh-plugin-petdex-market](https://github.com/NattoCB/dsh-plugin-petdex-market)、[Petdex](https://petdex.dev/) 和 [Codex](https://github.com/openai/codex) 的桌宠格式。没有复制它们的代码；感谢它们把 DSH 桌宠这条路探出来。

---

<p align="center"><sub>为 DeepSeek Harness 做的一只小桌宠 · Made on a Mac, for the Mac.</sub></p>
