# CloudGuard 第三方插件开发、打包与分发指南 (Plugin SDK v1.0)

CloudGuard 采用**双层声明式插件架构**，让 macOS 原生客户端（100% Pure AppKit）、跨平台命令行（`cloudguard`）与服务端自托管只读面板（`cloudguard serve`）共享同一套插件协议与安全沙箱：

- **内置核心插件（48 家官方集成）**：涵盖公有云（GCP / AWS / 阿里云 / 腾讯云 / Azure / 华为云 / 火山引擎 / OCI / OVH / Scaleway）、海外 VPS（Hetzner / DO / Vultr / Linode / 搬瓦工 / Netcup / SolusVM）、Serverless（Cloudflare / Vercel / Railway / Render / Fly.io / Supabase / Neon / Upstash）、域名商（Spaceship / Porkbun / Namecheap / Namesilo / GoDaddy / Dynadot / Name.com / Gandi / Netim）及 14 家多 Key AI 额度与 Coding Plan 监控（OpenAI / Gemini / Anthropic / xAI / Groq / Mistral / DeepSeek / OpenRouter / 硅基流动 / Kimi / 智谱 BigModel / MiniMax 海螺 / 阶跃星辰 / 阿里百炼与魔搭），并配套官方开源 Chrome 扩展 `CloudGuard-Chrome-Helper` 免 F12 提取 OpenAI 实时余额会话。
- **零编译第三方插件包（`.cgplugin` / `.zip`）**：无需改动或重新编译主程序源码，任何开发者都可以用 **Python / Node.js / Bash / Go / Rust** 编写插件并打包成 `.cgplugin` 分享给他人一键导入安装。

---

## 1. 用户如何安装与管理第三方插件？

在 macOS 客户端打开 **「插件与厂商中心」（`⇧⌘P`）**：

1. **拖拽安装**：直接把 `.cgplugin`、`.zip` 插件压缩包（或含 `plugin.json` 的文件夹）拖进窗口；
2. **本地或 URL 导入**：点击右上角 **「导入插件包 ⌄」** → 选择本地 `.cgplugin` / `.zip`，或粘贴 GitHub Releases 的 `https://...` 下载地址；
3. **权限与沙箱审查弹窗**：安装前客户端会校验 SHA-256、文件清单、可执行入口、目标服务域名及所需密钥字段，用户点击 **「信任并安装」** 后才会落盘至 `~/.config/cloudguard/plugins/<id>/`；
4. **生命周期管理**：在任意外部插件卡片点击 **「管理 ⌄」** 即可随时 **启用 / 停用**、**在 Finder 查看源码**、**打包导出 `.cgplugin`** 或 **一键卸载（可选同步清理已存凭证）**。

命令行同样支持完整管理：

```bash
# 预检插件包元数据与 SHA-256（不安装）
cloudguard plugins inspect ./proxmox_lab-0.1.0.cgplugin

# 从本地包、文件夹或 GitHub Release HTTPS 链接安装 / 升级
cloudguard plugins install ./proxmox_lab-0.1.0.cgplugin --force
cloudguard plugins install https://github.com/example/cg-proxmox/releases/latest/download/proxmox_lab-0.1.0.cgplugin

# 停用 / 启用 / 卸载外部插件
cloudguard plugins disable proxmox_lab
cloudguard plugins enable proxmox_lab
cloudguard plugins remove proxmox_lab
```

---

## 2. 三分钟开发并打包你的第一个插件

### 第一步：一键生成标准插件脚手架

在客户端点击 **「新建自定义插件」**，或在终端执行：

```bash
cloudguard plugins init proxmox_lab --name "Proxmox VE 集群"
```

系统会自动生成标准插件目录结构：

```text
~/.config/cloudguard/plugins/proxmox_lab/
├── plugin.json   # 0600 声明式清单（厂商信息、密钥表单定义、能力与访问域名）
├── icon.svg      # 0600 厂商矢量图标（也可放 icon.png，客户端侧栏与卡片自动渲染！）
├── run.py        # 0700 可执行入口（从 STDIN 读请求 JSON，向 STDOUT 输出资产 JSON）
└── README.md     # 插件配置说明
```

### 第二步：本地测试运行

1. 在 CloudGuard 客户端找到刚生成的插件卡片，点击 **「配置密钥」** 填入测试 Token（加密保存在 `0600` `~/.config/cloudguard/providers.json`，支持 Touch ID 解锁查看）；
2. 在终端运行单厂商扫描验证 JSON 输出：

```bash
cloudguard scan --provider proxmox_lab --json
```

### 第三步：一键打包为 `.cgplugin` 分享给他人

在客户端插件卡片点 **「管理 ⌄ → 打包导出 .cgplugin 分发包…」**，或执行：

```bash
cloudguard plugins pack proxmox_lab --out ./proxmox_lab-0.1.0.cgplugin
# 输出示例：Packed plugin archive: ./proxmox_lab-0.1.0.cgplugin (sha256: 8f3d2a...)
```

把生成的 `.cgplugin` 挂到你的 GitHub Releases 或发给朋友，对方拖入 CloudGuard 即可使用！

---

## 3. `plugin.json` 完整字段规范

```json
{
  "id": "proxmox_lab",
  "aliases": ["pve"],
  "name": "Proxmox VE 集群",
  "name_en": "Proxmox VE Cluster",
  "short_name": "PVE",
  "badge": "PV",
  "category": "vps",
  "auth_mode": "credentials",
  "accent_hex": "#E57000",
  "console_url": "https://pve.example.com:8006",
  "api_token_url": "https://pve.example.com:8006",
  "default_base_url": "https://pve.example.com:8006/api2/json",
  "allowed_hosts": ["pve.example.com"],
  "version": "0.1.0",
  "author": "your-github-id",
  "homepage_url": "https://github.com/your-id/cloudguard-plugin-pve",
  "description": "监控 Proxmox VE 虚拟机状态、节点资源与存储余量",
  "auth_header_summary": "Authorization: PVEAPIToken=<user@pam!tokenid>=<secret>",
  "minimal_scopes": ["PVEAuditor (只读审计角色)"],
  "steps": [
    "在 Proxmox VE 后台 Datacenter → Permissions → API Tokens 创建只读 Token（勾选 Privilege Separation）。",
    "在 CloudGuard 密钥库填入 API 地址与只读 Token 保存。"
  ],
  "capabilities": ["scan", "vm_power"],
  "executable": "./run.py",
  "fields": [
    {
      "id": "base_url",
      "label": "PVE API 地址",
      "placeholder": "https://pve.local:8006/api2/json",
      "kind": "text",
      "required": true
    },
    {
      "id": "api_token",
      "label": "只读 API Token",
      "placeholder": "root@pam!guard=xxxxxxxx-xxxx-...",
      "kind": "secret",
      "required": true,
      "is_secret": true
    }
  ]
}
```

### 核心字段枚举说明
- `id`：`2–32` 位小写字母、数字、`-` 或 `_`（**不可与 44 个内置厂商 ID 重名**）。
- `category`：`"cloud"`（公有云）| `"vps"`（VPS/服务器）| `"serverless"`（边缘/数据库）| `"registrar"`（域名商）| `"ai"`（AI 额度监控）。
- `fields[].kind`：
  - `"text"`：单行普通文本（如 Endpoint、AppID、Account ID）
  - `"secret"`：Touch ID 保护的密码框（自动带明文眼睛切换，UI 列表自动脱敏）
  - `"picker"`：下拉单选（配合 `"options": ["us-east", "ap-sg"]`）
  - `"file_path"`：本地证书/私钥路径选择器
  - `"csv_list"`：逗号分隔的多区域列表
  - `"toggle"`：布尔开关
- `capabilities`：
  - `"scan"`：资产与账单只读盘点（必选）
  - `"ai_balance"`：AI 额度与多 Key 余额聚合卡片
  - `"vm_power"`：受控开机 / 关机 / 重启（仅在用户弹窗确认后触发）
  - `"dns_list"` / `"dns_write"`：DNS 解析记录查询与受控修改

---

## 4. STDIN / STDOUT 通信协议（支持多账号/多 Key）

CloudGuard 每次扫描时启动一次插件可执行文件，将当前插件名下的所有 Profile 通过 **标准输入 `STDIN`** 一次性传入（支持用户在同一个插件下添加多个账号或多个 API Key）：

### 输入（`STDIN` JSON：`ExternalPluginRequest`）

```json
{
  "schema_version": "1.0",
  "action": "scan",
  "plugin_id": "my_ai_gateway",
  "profiles": [
    {
      "name": "主力生产 Key",
      "active": true,
      "base_url": "https://api.mygateway.ai/v1",
      "api_key": "sk-xxxx1"
    },
    {
      "name": "备用研发 Key",
      "active": false,
      "base_url": "https://api.mygateway.ai/v1",
      "api_key": "sk-xxxx2"
    }
  ],
  "regions": [],
  "allow_write": false,
  "dry_run": false
}
```

### 输出（`STDOUT` JSON：`ProviderReport`）

脚本以退出码 `0` 向 `STDOUT` 输出如下 JSON（可按插件类型自由填充 `billing`、`vms`、`domains`、`dns_zones`、`buckets`、`databases`、`ai` 中的任意子集）：

```json
{
  "provider": "my_ai_gateway",
  "installed": true,
  "cli_version": "0.1.0",
  "accounts": [
    {
      "provider": "my_ai_gateway",
      "account": "主力生产 Key",
      "account_id": "sk-x...xxx1",
      "valid": true,
      "default_region": "global",
      "billing": [
        {
          "id": "credit",
          "name": "可用额度",
          "currency": "USD",
          "balance": 42.80,
          "month_spend": 7.20
        }
      ],
      "vms": [],
      "domains": [],
      "notes": ["本月额度充足"]
    }
  ]
}
```

---

## 5. 安全沙箱机制（6 条强制保护）

1. **凭证严格按插件 ID 隔离**：第三方插件 `foo` **只能收到 `providers.json` 中 `foo` 节点下的凭证**，绝不可能读取到你配置的 AWS、GCP、阿里云、OpenAI 等其他任何厂商的密钥。
2. **零 `argv` / 零环境变量密钥暴露**：所有密钥仅经管道 `STDIN` 传入子进程内存，本机其他进程通过 `ps aux` 无法窥探任何 Token。
3. **内置厂商防冒充保护**：安装包若声明 `aws`、`gcp`、`aliyun`、`openai` 等内置厂商 ID，安装器直接拒绝。
4. **Zip Slip 与软链接逃逸拦截**：安装包禁止包含 `..` 相对路径穿越、绝对路径或符号链接（Symlink），解压体积上限受控。
5. **严格的 UNIX 文件权限**：安装器自动将插件目录设为 `0700`、`plugin.json` 设为 `0600`、可执行入口设为 `0700`；一旦发现脚本变为 `group/world-writable`（如 `0777`），引擎立即拦截拒绝执行。
6. **默认只读门禁**：除非用户在 UI 二次确认弹窗点击执行写操作（临时注入 `CLOUDGUARD_ALLOW_WRITE=1` 并记入本地脱敏审计日志 `audit.jsonl`），否则 `allow_write` 恒为 `false`。
