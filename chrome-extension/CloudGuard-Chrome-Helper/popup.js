const BILLING_URL = "https://platform.openai.com/settings/organization/billing/overview";

let currentState = {
  sessionKey: "",
  activeOrgId: "",
  activeProjectId: "",
  capturedAt: 0,
  orgs: []
};
let isRevealed = false;
let toastTimer = null;

const statusPill = document.getElementById("statusPill");
const emptyView = document.getElementById("emptyView");
const capturedView = document.getElementById("capturedView");
const orgStrip = document.getElementById("orgStrip");
const balanceValue = document.getElementById("balanceValue");
const balanceMeta = document.getElementById("balanceMeta");
const expiryBadge = document.getElementById("expiryBadge");
const sessPreview = document.getElementById("sessPreview");
const orgPreview = document.getElementById("orgPreview");
const projRow = document.getElementById("projRow");
const projPreview = document.getElementById("projPreview");
const toggleRevealBtn = document.getElementById("toggleRevealBtn");
const toastEl = document.getElementById("toast");

function maskToken(tok) {
  if (!tok || tok.length <= 12) return "—";
  return `${tok.slice(0, 9)}••••••${tok.slice(-4)}`;
}

function showToast(text) {
  toastEl.textContent = text;
  toastEl.classList.remove("hidden");
  if (toastTimer) clearTimeout(toastTimer);
  toastTimer = setTimeout(() => {
    toastEl.classList.add("hidden");
  }, 2400);
}

function activeOrgTitle() {
  const found = (currentState.orgs || []).find((o) => o.id === currentState.activeOrgId);
  return found && found.title && found.title !== found.id ? found.title : "";
}

function buildClipboardBundle() {
  const lines = [`Authorization: Bearer ${currentState.sessionKey}`];
  if (currentState.activeOrgId) {
    lines.push(`OpenAI-Organization: ${currentState.activeOrgId}`);
  }
  if (currentState.activeProjectId) {
    lines.push(`OpenAI-Project: ${currentState.activeProjectId}`);
  }
  return lines.join("\n");
}

function renderState() {
  const hasSess = Boolean(currentState.sessionKey);
  if (!hasSess) {
    statusPill.textContent = "待捕获";
    statusPill.className = "pill pill-idle";
    emptyView.classList.remove("hidden");
    capturedView.classList.add("hidden");
    return;
  }

  const orgCount = (currentState.orgs || []).length;
  statusPill.textContent = orgCount > 1 ? `已就绪 · ${orgCount} 组织` : "已捕获会话";
  statusPill.className = "pill pill-ok";
  emptyView.classList.add("hidden");
  capturedView.classList.remove("hidden");

  sessPreview.textContent = isRevealed ? currentState.sessionKey : maskToken(currentState.sessionKey);
  toggleRevealBtn.textContent = isRevealed ? "隐藏" : "显示";

  const title = activeOrgTitle();
  orgPreview.textContent = currentState.activeOrgId
    ? (title ? `${currentState.activeOrgId} (${title})` : currentState.activeOrgId)
    : "默认组织（未指定 Header）";

  if (currentState.activeProjectId) {
    projRow.classList.remove("hidden");
    projPreview.textContent = currentState.activeProjectId;
  } else {
    projRow.classList.add("hidden");
  }

  // Render organization switcher strip when >= 2 organizations exist
  orgStrip.innerHTML = "";
  if (orgCount > 1) {
    orgStrip.classList.remove("hidden");
    for (const org of currentState.orgs) {
      const btn = document.createElement("button");
      btn.className = `org-chip${org.id === currentState.activeOrgId ? " active" : ""}`;
      btn.textContent = org.title && org.title !== org.id ? `${org.title}` : org.id;
      btn.title = org.id;
      btn.addEventListener("click", async () => {
        currentState = await chrome.runtime.sendMessage({ type: "select_org", orgId: org.id });
        renderState();
        probeBalance();
      });
      orgStrip.appendChild(btn);
    }
  } else {
    orgStrip.classList.add("hidden");
  }
}

async function probeBalance() {
  if (!currentState.sessionKey) return;
  balanceValue.textContent = "查询中…";
  balanceMeta.textContent = "正在直查官方 credit_grants …";
  expiryBadge.classList.add("hidden");

  const res = await chrome.runtime.sendMessage({
    type: "probe_balance",
    orgId: currentState.activeOrgId
  });

  if (!res || !res.ok) {
    balanceValue.textContent = "会话可能已过期";
    balanceMeta.textContent = (res && res.error) ? res.error : "请刷新 OpenAI 账单页重新捕获";
    return;
  }

  balanceValue.textContent = `$${res.totalAvailable.toFixed(4)}`;
  const parts = [
    `总授信 $${res.totalGranted.toFixed(2)}`,
    `已用 $${res.totalUsed.toFixed(4)}`
  ];
  if (typeof res.monthSpend === "number") {
    parts.push(`本月 $${res.monthSpend.toFixed(4)}`);
  }
  balanceMeta.textContent = parts.join(" · ");

  if (res.nearestExpiresAt) {
    const expDate = new Date(res.nearestExpiresAt * 1000).toISOString().slice(0, 10);
    const daysLeft = Math.max(0, Math.floor((res.nearestExpiresAt * 1000 - Date.now()) / 86400000));
    expiryBadge.textContent = `剩 ${daysLeft} 天到期 (${expDate})`;
    expiryBadge.classList.remove("hidden");
  }
}

async function refreshStateAndProbe() {
  currentState = await chrome.runtime.sendMessage({ type: "get_state" });
  renderState();
  if (currentState.sessionKey) {
    probeBalance();
  }
}

document.getElementById("openBillingBtn").addEventListener("click", async () => {
  const tabs = await chrome.tabs.query({ active: true, currentWindow: true });
  const active = tabs[0];
  if (active && active.url && active.url.startsWith("https://platform.openai.com/")) {
    await chrome.tabs.reload(active.id);
    showToast("正在刷新当前 OpenAI 页面捕获会话…");
  } else {
    await chrome.tabs.create({ url: BILLING_URL });
  }
});

toggleRevealBtn.addEventListener("click", () => {
  isRevealed = !isRevealed;
  renderState();
});

document.getElementById("copySessBtn").addEventListener("click", async () => {
  if (!currentState.sessionKey) return;
  await navigator.clipboard.writeText(currentState.sessionKey);
  showToast("已复制 Session Key (sess-…)");
});

document.getElementById("copyOrgBtn").addEventListener("click", async () => {
  if (!currentState.activeOrgId) {
    showToast("当前账号使用默认组织，无需单独填 org-…");
    return;
  }
  await navigator.clipboard.writeText(currentState.activeOrgId);
  showToast(`已复制 ${currentState.activeOrgId}`);
});

document.getElementById("copyBundleBtn").addEventListener("click", async () => {
  if (!currentState.sessionKey) return;
  await navigator.clipboard.writeText(buildClipboardBundle());
  showToast("已复制 sess-… + org-…（可直接粘贴到 Mac / iOS 云哨）");
});

document.getElementById("syncAppBtn").addEventListener("click", async () => {
  if (!currentState.sessionKey) return;
  await navigator.clipboard.writeText(buildClipboardBundle());
  const params = new URLSearchParams();
  if (currentState.activeOrgId) params.set("org", currentState.activeOrgId);
  const title = activeOrgTitle();
  if (title) params.set("title", title);
  if (currentState.activeProjectId) params.set("proj", currentState.activeProjectId);

  // URL 本身绝不携带任何密钥（sess-… 仅走本机系统剪贴板）
  const deepLink = `cloudguard://import-openai-clipboard?${params.toString()}`;
  const link = document.createElement("a");
  link.href = deepLink;
  document.body.appendChild(link);
  link.click();
  link.remove();
  showToast("已唤醒 CloudGuard · 云哨自动导入并扫描！");
});

document.getElementById("refreshBtn").addEventListener("click", () => {
  probeBalance();
});

document.getElementById("clearBtn").addEventListener("click", async () => {
  await chrome.runtime.sendMessage({ type: "clear_state" });
  isRevealed = false;
  await refreshStateAndProbe();
  showToast("已清空浏览器内存中的会话缓存");
});

chrome.storage.onChanged.addListener((changes, areaName) => {
  if (areaName === "session" && (changes.sessionKey || changes.orgs || changes.activeOrgId)) {
    refreshStateAndProbe();
  }
});

refreshStateAndProbe();
