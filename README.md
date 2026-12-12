# CloudGuard · 云哨

> **专为独立开发者、AI 重度玩家与多云运维打造的 macOS 原生「多云资产、域名到期、多 Key AI 额度与本机 CLI 切号」只读哨台。**

[![Latest Release](https://img.shields.io/badge/macOS_14+-v7.7.0_Pure_AppKit-2563EB?style=flat-square)](https://github.com/raylenzed/cloudguard-releases/releases)
[![Built-in Providers](https://img.shields.io/badge/内置厂商与插件-44+_&_开放_.cgplugin-059669?style=flat-square)](./PLUGINS.md)
[![Zero Telemetry](https://img.shields.io/badge/隐私架构-零自有后端_·_默认只读-0F172A?style=flat-square)](https://cloudguard.openrowan.com/privacy.html)

- 📦 **下载安装包（`.dmg`）**：[**前往 GitHub Releases 下载最新版 ↗**](https://github.com/raylenzed/cloudguard-releases/releases)
- 🌐 **产品官网**：[https://cloudguard.openrowan.com](https://cloudguard.openrowan.com)
- 📖 **零门槛 API 配置教程**：[https://cloudguard.openrowan.com/guide.html](https://cloudguard.openrowan.com/guide.html)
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
- **一屏看清 44+ 家厂商**的实例运行状态、**轻量/VPS 月流量包已用进度条与重置日**、**预付费服务器与域名/SSL 证书到期倒计时**、账户现金余额以及闲置计费的弹性公网 IP / 孤儿云盘。
- **五大云「免装 CLI 纯原生直连 + 本地 CLI」双模（v7.7 全新升级）**：
  - 本机装了 `gcloud` / `aws` / `aliyun` / `tccli` / `cf`？**开箱自动免密复用**；
  - 不想装几百 MB 的 Python CLI 或懒得折腾 `coscli` 配置？**直接在密钥库填入只读 AK/SK 或 API Token，内置纯 Go 引擎原生直连签名**（AWS SigV4、阿里云 OpenAPI + OSS、腾讯云 TC3 + 免 `coscli` 直列 COS 桶、Cloudflare REST v4、Oracle Always Free 4C24G、GCP Service Account/OAuth2）。
- 支持把即将到期或余额不足的告警自动推送到 **飞书 / Telegram / Webhook**。

### 2. 多把 AI API Key 额度同屏摸底（支持同厂商挂多把 Key）
同时用着好几把 OpenAI、Gemini、Claude、DeepSeek、OpenRouter、硅基流动或自建 OneAPI / NewAPI 中转站 Key，不用等线上报 `429 / Insufficient Quota` 才发现没钱了：
- **同一家 AI 厂商支持添加任意多把 Key**（如主账号 Admin Key、项目专属 Key、第三方网关 Key）；
- 同屏汇总每把 Key 的**剩余额度、当月消耗进度条、可用模型数与 `429` 限流健康度**。

### 3. 本机 AI 编程工具与云 CLI 防串号 / 防顶号
电脑上同时登了多个 Google 账号、GitHub 账号与多套云环境时，最怕切错环境或后台串号：
- **本机登录位置分布矩阵**：只读解析非敏感元数据，一眼看清当前 **`Antigravity`、`agy CLI`（含各工作目录会话足迹）、`Gemini CLI`、`Colab`、`gcloud`、`GitHub CLI (gh)`、`Claude Code`、`Codex CLI`、`aws`、`aliyun`、`tccli`** 分别登了谁、有几个账号在线；
- 点一下胶囊即可安全切换默认 CLI Profile，还能**一键将全云端主机 IP 同步到 `~/.ssh/config`**，终端直接 `ssh <别名>` 秒连。

### 4. 截图分享零泄密（`⇧⌘H` 一键全局隐私打码）
发推、发群聊、写博客或提 Issue 想晒图，但懒得拿修图软件一个个涂马赛克？
- 按下 **`⇧⌘H`**（或点窗口小眼睛图标），全界面所有的**邮箱、公网 IP、项目/结算/账号 ID、个人域名与本地目录秒变脱敏掩码**（如 `al••••@gmail.com`、`81.70.••.••`、`th••••.cn`），再按一下瞬间恢复；
- 还内置**一键「演示模式」**，零配置也能切换整套匿名虚拟资产体验完整功能。

---

## 🔒 为什么闭源 `.dmg` 依然可以 100% 放心安装？

极客和运维最看重凭证安全，CloudGuard 从架构底层保证**「连开发者自己也不可能碰得到你的任何数据」**：

1. **零自有后端、零账号体系、零遥测上传（欢迎抓包验证）**
   不用注册 CloudGuard 账号，没有任何云端同步服务器。你可以随时打开 **Surge / Little Snitch / Proxyman** 抓包验证——**每一条网络请求 100% 从你的 Mac 直连你所配置的各大云官方 HTTPS API 域名**。
2. **默认全局只读护栏 + Touch ID 本地 `0600` 密钥库**
   日常巡检 100% 只读，杜绝误删机器或改坏线上解析；应急启停服务器、修改跨商 DNS 记录或单域名续费时，**必须经过弹窗二次确认（高危操作需精确输入资源名）**，所有写操作均脱敏记入本机 `~/.local/state/cloudguard/audit.jsonl`。本地 API 密钥严格锁在 POSIX `0600` 权限文件中，回看明文需通过 **macOS Touch ID** 验证。
3. **100% 纯原生 AppKit + 开放 `.cgplugin` 沙箱插件协议**
   零 Electron、零 WebView 套壳，安装包仅数 MB，Keep-Alive 路由池切页耗时 `< 2ms`；需要接入公司私有云或冷门面板时，只需按公开的 [`PLUGINS.md`](./PLUGINS.md) 写一个几十行的 Python/Node/Shell 脚本打包成 `.cgplugin` 拖入窗口即可，**每个外部插件通过 `STDIN` 严格隔离凭证，绝无法读取其他厂商的密钥**。

---

## 🌐 内置支持的 44 家厂商与平台（按需勾选上侧栏，不用不打扰）

| 分类 | 内置支持列表 |
| :--- | :--- |
| **公有云（免装 CLI 双模）** | **Google Cloud (GCP + Colab)**、**AWS (EC2 + Lightsail 全球 19 区自动发现 + Route 53 + Bedrock)**、**阿里云 (ECS + 轻量 + 万网 + Alidns + OSS + ESA)**、**腾讯云 (轻量 + CVM + 免 coscli 列 COS + DNSPod + EdgeOne)**、**Oracle Cloud (Always Free 4C24G 配额与闲置回收预警)**、Microsoft Azure、华为云、火山引擎 |
| **海外高性价比 VPS** | **Hetzner Cloud**、**搬瓦工 BandwagonHost (KiwiVM 流量条)**、**DigitalOcean**、**Vultr**、**Linode (Akamai)**、**OVHcloud (EU/CA/US)**、**Netcup**、**Scaleway**、**SolusVM v1/v2 通用面板**（通吃 RackNerd / DMIT / CloudCone / GreenCloud 等） |
| **边缘与 Serverless** | **Cloudflare (REST v4 / CLI 双模)**、Vercel、Fly.io、Railway、Render、Supabase、Neon Postgres、Upstash Redis |
| **域名注册商（到期 + 比价 + DNS）** | **Spaceship**、**Porkbun（含免密全后缀实时查价）**、NameSilo、Namecheap、Dynadot、GoDaddy、Name.com、Gandi、Netim |
| **多 Key AI 额度监控** | **OpenAI（官方 Admin & OneAPI/NewAPI 兼容网关）**、**Google Gemini**、**Anthropic Claude**、**DeepSeek**、**OpenRouter**、**硅基流动 (SiliconFlow)**、**Moonshot (Kimi)**、**xAI (Grok)**、**Groq**、**Mistral** |
| **第三方无限扩展** | 拖拽安装任意社区或自研 **`.cgplugin`** 插件包（详见 [`examples/`](./examples/) 与 [`PLUGINS.md`](./PLUGINS.md)） |

---

## 📥 下载与首次打开说明

1. 前往 [**Releases 页面 ↗**](https://github.com/raylenzed/cloudguard-releases/releases) 下载最新 `CloudGuard-<版本>-macOS-arm64.dmg`（支持 macOS 14.0 Sonoma 及以上 Apple Silicon 机型）。
2. 双击挂载 `.dmg`，将 **`CloudGuard.app`** 拖入 `Applications`（应用程序）文件夹。
3. *(提示)* 若首次打开时 macOS 提示尚未经过 Apple 公证，可在 **「系统设置 → 隐私与安全性」** 底部点击 **「仍要打开」**，或在终端执行一次：
   ```bash
   xattr -cr /Applications/CloudGuard.app
   ```

---

## 🗺️ Roadmap（演进路线图 · 欢迎在 Issues 投票提需求！）

CloudGuard 采用**「免费发布安装包 + 开放 `.cgplugin` 插件协议 + 社区需求驱动高频迭代」**模式：

- [x] **v7.6**：100% Pure AppKit Keep-Alive 极速架构、`⇧⌘H` 全局一键隐私打码、44 家内置厂商、`.cgplugin` 第三方插件包管理器
- [x] **v7.7（当前最新）**：AWS / 阿里云 / 腾讯云 / Cloudflare / GCP **全面升级「免装 CLI 纯原生 REST 直连 + 本地 CLI」双模引擎**（腾讯云直连同步支持免 `coscli` 列存储桶）
- [ ] **规划中 · CloudGuard for iOS（非阉割全功能直连版）**：基于 iOS 原生 `CryptoKit` 直签 44 家官方 REST API（脱离 Mac 亦可 100% 独立使用），内置 **Secure Enclave 硬件私钥 SSH 应急终端**、**跨商原生改 DNS**、**iOS 桌面/锁屏 WidgetKit 小组件与灵动岛告警**
- [ ] **规划中 · Linux Server 独立巡检静态二进制 & 社区精选 `.cgplugin` 插件仓库**

👉 有任何想要接入的新云厂商、中转站面板或顺手小功能？直接来提 Issue，高频需求优先安排更新：
- [✨ **提交新厂商 / 新功能需求**](https://github.com/raylenzed/cloudguard-releases/issues/new?template=feature_request.yml)
- [🐛 **反馈 Bug 或体验问题**](https://github.com/raylenzed/cloudguard-releases/issues/new?template=bug_report.yml)
- [🧩 **投稿分享你的 `.cgplugin` 插件**](https://github.com/raylenzed/cloudguard-releases/issues/new?template=plugin_submission.yml)
