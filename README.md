# CloudGuard · 云哨

> **专为独立开发者、AI 重度玩家与多云运维打造的 macOS 原生「48 家多云资产、域名到期、多 Key AI 额度与本机 CLI 切号」只读哨台。**

[![Latest Release](https://img.shields.io/badge/macOS_14+-v7.9.6_Pure_AppKit-0066CC?style=flat-square)](https://github.com/raylenzed/cloudguard-releases/releases/latest)
[![Built-in Providers](https://img.shields.io/badge/内置厂商与插件-48_家_&_开放_.cgplugin-188A3A?style=flat-square)](./PLUGINS.md)
[![Chrome Extension](https://img.shields.io/badge/Chrome_扩展-云哨助手_v1.0.0_(OpenAI_真余额提取)-0A84FF?style=flat-square)](./chrome-extension/CloudGuard-Chrome-Helper)
[![Zero Telemetry](https://img.shields.io/badge/隐私架构-零自有后端_·_默认只读-1D1D1F?style=flat-square)](https://cloudguard.openrowan.com/privacy.html)

- 📦 **下载 macOS 安装包（`.dmg`）**：[**前往 GitHub Releases 下载最新版 v7.9.6 ↗**](https://github.com/raylenzed/cloudguard-releases/releases/latest)
- 🌐 **下载 OpenAI 余额提取 Chrome 扩展（`.zip` / 开源目录）**：[**Releases 下载 `.zip` ↗**](https://github.com/raylenzed/cloudguard-releases/releases/latest/download/CloudGuard-Chrome-Helper-v1.0.0.zip) · [**查看扩展源码目录 (`chrome-extension/`) ↗**](./chrome-extension/CloudGuard-Chrome-Helper) · [**官网高速直下 `.zip` ↗**](https://cloudguard.openrowan.com/downloads/CloudGuard-Chrome-Helper-v1.0.0.zip)
- 🏠 **产品官网**：[https://cloudguard.openrowan.com](https://cloudguard.openrowan.com)
- 📖 **48 家完整 API 配置教程**：[https://cloudguard.openrowan.com/guide.html](https://cloudguard.openrowan.com/guide.html)
- 🧩 **`.cgplugin` 插件开发规范**：[https://cloudguard.openrowan.com/plugins.html](https://cloudguard.openrowan.com/plugins.html)（或本仓库 [`PLUGINS.md`](./PLUGINS.md)）
- 💬 **许愿新厂商 / 提需求 / 报 Bug**：[**提交 GitHub Issue ↗**](https://github.com/raylenzed/cloudguard-releases/issues/new/choose)

---

## 🖥️ 界面速览

![CloudGuard 跨云资产与免装 CLI 双模哨台](./assets/preview-overview.svg)

![多 Key AI 额度矩阵与本机 CLI 登录防串号](./assets/preview-aikeys-switcher.svg)

---

## 🎯 CloudGuard 是干嘛的？它解决哪 4 件最烦人的事？

如果你手里同时散落着好几家云服务器、海外 VPS 小鸡、十几二十个域名，以及一堆不同平台/中转站的 AI API Key，你一定遇到过这些糟心事——**CloudGuard 就是把它们收进一个毫秒级响应的 macOS 原生面板里：**

### 1. 防忘续费、防流量超额、防吃灰扣费（免装臃肿 CLI 双模直连）
不用再一个个网页扫码登录各大云后台：
- **一屏看清 48 家厂商**的实例运行状态、**轻量/VPS 月流量包已用进度条与重置日**、**预付费服务器与域名/SSL 证书到期倒计时**、账户现金余额以及闲置计费的弹性公网 IP / 孤儿云盘。
- **五大云「免装 CLI 纯原生直连 + 本地 CLI」双模**：
  - 本机装了 `gcloud` / `aws` / `aliyun` / `tccli` / `cf`？**开箱自动免密复用**；
  - 不想装几百 MB 的 Python CLI 或懒得折腾 `coscli` 配置？**直接在密钥库填入只读 AK/SK 或 API Token，内置纯 Go 引擎原生直连签名**（AWS SigV4、阿里云 OpenAPI + OSS、腾讯云 TC3 + 免 `coscli` 直列 COS 桶、Cloudflare REST v4、Oracle Always Free 4C24G、GCP Service Account/OAuth2）。
- **安全可回滚配置清理**：支持一键删除失效本地 Profile（自动在 `~/.config/cloudguard/.rollback/` 生成 `0600` 备份，绝不触碰云端资源）。

### 2. 14 家 AI 大模型余额与 Coding Plan 同屏摸底（含 OpenAI 真余额 Chrome 提取扩展）
同时用着好几把 OpenAI、Gemini、Claude、DeepSeek、OpenRouter、Mistral、Kimi、智谱、MiniMax、硅基流动、阶跃星辰、百炼/魔搭或自建 One-API / New-API / Sub2API 中转站 Key：
- **配套开源 Chrome 扩展 [`CloudGuard-Chrome-Helper`](./chrome-extension/CloudGuard-Chrome-Helper)**：免开 F12 自动提取 `platform.openai.com` 的 `sess-…` 与账号下全部组织 `org-…`（仅驻留浏览器 RAM `chrome.storage.session`），一键唤醒云哨直查 OpenAI `/v1/dashboard/billing/credit_grants` **精确到 4 位小数的实时剩余美元余额与赠金到期倒计时**（并支持与 `sk-admin-…` 双 Key 并存防会话过期）。
- **全面覆盖 Coding Plan 周期余量**：原生支持 **GLM Coding Plan (5h/7d)**、**Kimi Code 周/月额度**、**MiniMax Token Plan**、**火山方舟 Ark Coding Plan**、**Mistral Studio/Vibe 实时预算**与 **Vercel AI Gateway Credits**。

### 3. 本机 AI 编程工具与云 CLI 防串号 / 防顶号
电脑上同时登了多个 Google 账号、GitHub 账号与多套云环境时，最怕切错环境或后台串号：
- **本机登录位置分布矩阵**：一眼看清当前 **`Antigravity`、`agy CLI`、`Gemini CLI`、`Colab`、`gcloud`、`GitHub CLI (gh)`、`Claude Code`、`Codex CLI`、`aws`、`aliyun`、`tccli`** 分别登了谁、有几个账号在线；
- 点一下胶囊即可安全切换默认 CLI Profile，还能**一键将全云端主机 IP 同步到 `~/.ssh/config`**。

### 4. 截图分享零泄密（`⇧⌘H` 一键全局隐私打码）
- 按下 **`⇧⌘H`**（或点窗口小眼睛图标），全界面所有的**邮箱、公网 IP、项目/结算/账号 ID、个人域名与本地目录秒变脱敏掩码**，再按一下瞬间恢复；同时内置零配置**「演示模式」**。

---

## 🌐 内置支持的 48 家厂商与平台（按需勾选上侧栏，不用不打扰）

| 分类 | 内置支持列表 |
| :--- | :--- |
| **公有云（9 家 · 免装 CLI 双模）** | **Google Cloud (GCP + Colab)**、**AWS (EC2 + Lightsail 19 区 + Route 53 + Bedrock)**、**阿里云 (ECS + 轻量 + 万网 + Alidns + OSS + ESA)**、**腾讯云 (轻量 + CVM + 免 coscli 列 COS + DNSPod + EdgeOne)**、**Oracle Cloud (Always Free 4C24G 配额与闲置回收预警)**、**火山引擎 (ECS + 方舟 Ark Coding Plan)**、Microsoft Azure、华为云 |
| **多 Key AI 额度与 Coding Plan（14 家）** | **OpenAI（Chrome 扩展 `credit_grants` 真余额 + Admin 账单 + New-API/Sub2API/One-API）**、**Google Gemini（Paid/Free 层核验）**、**Anthropic Claude**、**DeepSeek**、**OpenRouter（含 `:free` 日配额）**、**Mistral (Studio & Vibe 预算)**、**Moonshot (Kimi & Kimi Code)**、**智谱 BigModel / Z.ai (余额 + GLM Coding Plan)**、**MiniMax 海螺 AI (Token Plan)**、**硅基流动 (SiliconFlow)**、**阶跃星辰 (StepFun)**、**阿里百炼 (Qwen) / 魔搭 (ModelScope 魔粒)**、**xAI (Grok)**、**Groq** |
| **海外高性价比 VPS（9 家）** | **Hetzner Cloud**、**搬瓦工 BandwagonHost (KiwiVM 流量条)**、**DigitalOcean**、**Vultr**、**Linode (Akamai)**、**OVHcloud (EU/CA/US)**、**Netcup**、**Scaleway**、**SolusVM v1/v2 通用面板**（RackNerd / DMIT / GreenCloud 等） |
| **边缘、Serverless 与数据库（7 家）** | **Cloudflare (REST v4 / CLI 双模)**、**Vercel（含 AI Gateway Credits）**、Fly.io、Railway、Render、Supabase、Neon Postgres、Upstash Redis |
| **域名注册商（9 家 + 14 源比价）** | **Spaceship（支持单域名受控续费）**、**Porkbun（含免密全后缀实时底价）**、**Netim（国别后缀 + 受控续费）**、NameSilo、Namecheap、Dynadot、GoDaddy、Name.com、Gandi |
| **第三方无限扩展** | 拖拽安装任意社区或自研 **`.cgplugin`** 插件包（详见 [`examples/`](./examples/) 与 [`PLUGINS.md`](./PLUGINS.md)） |

---

## 📥 下载与安装指南

### 1. macOS 桌面客户端（`.dmg`）
1. 前往 [**Releases 页面 ↗**](https://github.com/raylenzed/cloudguard-releases/releases/latest) 下载最新 `CloudGuard-7.9.6-macOS-arm64.dmg`（支持 macOS 14.0 Sonoma 及以上 Apple Silicon 机型）。
2. 双击挂载 `.dmg`，将 **`CloudGuard.app`** 拖入 `Applications`（应用程序）文件夹。
3. *(提示)* 若首次打开时 macOS Gatekeeper 提示尚未公证，可在 **「系统设置 → 隐私与安全性」** 底部点击 **「仍要打开」**，或在终端执行一次：
   ```bash
   xattr -cr /Applications/CloudGuard.app
   ```

### 2. Chrome 扩展：CloudGuard · 云哨助手（提取 OpenAI `sess-…` 与组织 ID）
- **方式 A（已安装桌面端）**：打开 `CloudGuard.app → OpenAI API`，点击顶部绿色 **「Chrome 提取插件」** 按钮，会自动在 Finder 定位内置扩展目录并复制 `chrome://extensions`。
- **方式 B（独立下载）**：下载 Releases 中的 **`CloudGuard-Chrome-Helper-v1.0.0.zip`**（或克隆本仓库 [`chrome-extension/CloudGuard-Chrome-Helper`](./chrome-extension/CloudGuard-Chrome-Helper)）解压，在 Chrome 打开 `chrome://extensions` 开启右上角 **「开发者模式」**，将文件夹拖入即可。
- 详细图文说明见：[https://cloudguard.openrowan.com/guide.html#chrome-extension](https://cloudguard.openrowan.com/guide.html#chrome-extension)

---

## 💬 社区需求与反馈
- [✨ **提交新厂商 / 新功能需求**](https://github.com/raylenzed/cloudguard-releases/issues/new?template=feature_request.yml)
- [🐛 **反馈 Bug 或体验问题**](https://github.com/raylenzed/cloudguard-releases/issues/new?template=bug_report.yml)
- [🧩 **投稿分享你的 `.cgplugin` 插件**](https://github.com/raylenzed/cloudguard-releases/issues/new?template=plugin_submission.yml)
