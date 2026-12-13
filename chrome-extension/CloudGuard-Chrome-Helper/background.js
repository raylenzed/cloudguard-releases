// CloudGuard · 云哨助手 (Manifest V3 Service Worker)
// 仅在浏览器内存中 (chrome.storage.session) 暂存捕获到的 OpenAI Session Key 与组织列表，
// 绝不落盘、绝不上传任何第三方服务器；关闭 Chrome 后自动销毁。

const SESS_RE = /^Bearer\s+(sess-[A-Za-z0-9_-]{16,})$/i;
const ORG_RE = /^(org-[A-Za-z0-9_-]{8,})$/i;
const PROJ_RE = /^(proj_[A-Za-z0-9_-]{8,})$/i;

let inflightOrgDiscoveryForToken = "";

async function getSessionState() {
  const data = await chrome.storage.session.get(["sessionKey", "activeOrgId", "activeProjectId", "capturedAt", "orgs"]);
  return {
    sessionKey: data.sessionKey || "",
    activeOrgId: data.activeOrgId || "",
    activeProjectId: data.activeProjectId || "",
    capturedAt: data.capturedAt || 0,
    orgs: Array.isArray(data.orgs) ? data.orgs : []
  };
}

function updateBadge(captured) {
  if (captured) {
    chrome.action.setBadgeText({ text: "OK" });
    chrome.action.setBadgeBackgroundColor({ color: "#188A3A" });
  } else {
    chrome.action.setBadgeText({ text: "" });
  }
}

async function discoverOrganizations(sessionKey, fallbackOrgId) {
  if (!sessionKey || inflightOrgDiscoveryForToken === sessionKey) {
    return;
  }
  inflightOrgDiscoveryForToken = sessionKey;
  try {
    const resp = await fetch("https://api.openai.com/v1/organizations", {
      method: "GET",
      headers: {
        "Authorization": `Bearer ${sessionKey}`,
        "Accept": "application/json"
      }
    });
    if (!resp.ok) {
      return;
    }
    const body = await resp.json();
    if (!body || !Array.isArray(body.data)) {
      return;
    }
    const orgs = body.data
      .filter((item) => item && typeof item.id === "string" && item.id.startsWith("org-"))
      .map((item) => ({
        id: item.id,
        title: item.title || item.name || item.id,
        name: item.name || "",
        isDefault: Boolean(item.is_default)
      }));
    if (orgs.length === 0) {
      return;
    }
    const current = await getSessionState();
    let activeOrgId = current.activeOrgId || fallbackOrgId || "";
    if (!activeOrgId || !orgs.some((o) => o.id === activeOrgId)) {
      const def = orgs.find((o) => o.isDefault) || orgs[0];
      activeOrgId = def.id;
    }
    await chrome.storage.session.set({ orgs, activeOrgId });
  } catch (_) {
    // Ignore transient network errors; captured header orgId still works.
  } finally {
    if (inflightOrgDiscoveryForToken === sessionKey) {
      inflightOrgDiscoveryForToken = "";
    }
  }
}

chrome.webRequest.onBeforeSendHeaders.addListener(
  (details) => {
    const headers = details.requestHeaders || [];
    let sessionKey = "";
    let orgId = "";
    let projectId = "";

    for (const h of headers) {
      if (!h || !h.name || !h.value) continue;
      const name = h.name.toLowerCase();
      if (name === "authorization") {
        const m = h.value.trim().match(SESS_RE);
        if (m) sessionKey = m[1];
      } else if (name === "openai-organization") {
        const m = h.value.trim().match(ORG_RE);
        if (m) orgId = m[1];
      } else if (name === "openai-project") {
        const m = h.value.trim().match(PROJ_RE);
        if (m) projectId = m[1];
      }
    }

    if (!sessionKey) {
      return;
    }

    (async () => {
      const prev = await getSessionState();
      const tokenChanged = prev.sessionKey !== sessionKey;
      const nextOrgId = orgId || prev.activeOrgId || "";
      const nextProjId = projectId || prev.activeProjectId || "";
      let nextOrgs = prev.orgs;

      if (nextOrgId && !nextOrgs.some((o) => o.id === nextOrgId)) {
        nextOrgs = [
          ...nextOrgs,
          { id: nextOrgId, title: nextOrgId, name: "", isDefault: nextOrgs.length === 0 }
        ];
      }

      await chrome.storage.session.set({
        sessionKey,
        activeOrgId: nextOrgId,
        activeProjectId: nextProjId,
        capturedAt: Date.now(),
        orgs: nextOrgs
      });
      updateBadge(true);

      if (tokenChanged || nextOrgs.length === 0 || nextOrgs.every((o) => o.title === o.id)) {
        await discoverOrganizations(sessionKey, nextOrgId);
      }
    })();
  },
  { urls: ["https://api.openai.com/*"] },
  ["requestHeaders"]
);

chrome.runtime.onInstalled.addListener(async () => {
  const st = await getSessionState();
  updateBadge(Boolean(st.sessionKey));
});

chrome.runtime.onStartup.addListener(async () => {
  const st = await getSessionState();
  updateBadge(Boolean(st.sessionKey));
});

chrome.runtime.onMessage.addListener((msg, _sender, sendResponse) => {
  if (!msg || typeof msg.type !== "string") {
    return false;
  }

  if (msg.type === "get_state") {
    getSessionState().then(sendResponse);
    return true;
  }

  if (msg.type === "select_org") {
    chrome.storage.session.set({ activeOrgId: msg.orgId || "" }).then(() => {
      getSessionState().then(sendResponse);
    });
    return true;
  }

  if (msg.type === "clear_state") {
    chrome.storage.session.clear().then(() => {
      updateBadge(false);
      sendResponse({ ok: true });
    });
    return true;
  }

  if (msg.type === "probe_balance") {
    (async () => {
      const st = await getSessionState();
      const sessionKey = st.sessionKey;
      const orgId = msg.orgId || st.activeOrgId || "";
      if (!sessionKey) {
        sendResponse({ ok: false, error: "尚未捕获到 sess-… 会话令牌" });
        return;
      }
      const headers = {
        "Authorization": `Bearer ${sessionKey}`,
        "Accept": "application/json"
      };
      if (orgId) {
        headers["OpenAI-Organization"] = orgId;
      }

      try {
        const now = new Date();
        const yyyy = now.getUTCFullYear();
        const mm = String(now.getUTCMonth() + 1).padStart(2, "0");
        const startDate = `${yyyy}-${mm}-01`;
        const tomorrow = new Date(now.getTime() + 86400 * 1000);
        const endDate = `${tomorrow.getUTCFullYear()}-${String(tomorrow.getUTCMonth() + 1).padStart(2, "0")}-${String(tomorrow.getUTCDate()).padStart(2, "0")}`;

        const [grantsResp, usageResp] = await Promise.all([
          fetch("https://api.openai.com/v1/dashboard/billing/credit_grants", { headers }),
          fetch(`https://api.openai.com/v1/dashboard/billing/usage?start_date=${startDate}&end_date=${endDate}`, { headers }).catch(() => null)
        ]);

        if (!grantsResp.ok) {
          const errText = await grantsResp.text();
          sendResponse({
            ok: false,
            status: grantsResp.status,
            error: `HTTP ${grantsResp.status}: ${errText.slice(0, 140)}`
          });
          return;
        }

        const grants = await grantsResp.json();
        let monthSpend = null;
        if (usageResp && usageResp.ok) {
          const usage = await usageResp.json();
          if (usage && typeof usage.total_usage === "number") {
            monthSpend = usage.total_usage / 100.0;
          }
        }

        const nowSec = Date.now() / 1000;
        let nearestExpiresAt = null;
        let expiringAmount = 0;
        if (grants && grants.grants && Array.isArray(grants.grants.data)) {
          for (const g of grants.grants.data) {
            const rem = (Number(g.grant_amount) || 0) - (Number(g.used_amount) || 0);
            const exp = Number(g.expires_at) || 0;
            if (rem > 0.005 && exp > nowSec) {
              if (nearestExpiresAt === null || exp < nearestExpiresAt) {
                nearestExpiresAt = exp;
                expiringAmount = rem;
              } else if (exp === nearestExpiresAt) {
                expiringAmount += rem;
              }
            }
          }
        }

        sendResponse({
          ok: true,
          totalAvailable: Number(grants.total_available) || 0,
          totalGranted: Number(grants.total_granted) || 0,
          totalUsed: Number(grants.total_used) || 0,
          monthSpend,
          nearestExpiresAt,
          expiringAmount
        });
      } catch (err) {
        sendResponse({ ok: false, error: String(err && err.message ? err.message : err) });
      }
    })();
    return true;
  }

  return false;
});
