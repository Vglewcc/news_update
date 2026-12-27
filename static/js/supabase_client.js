/* Zero-dependency Supabase Auth + Postgres Cloud Sync Client (RLS-protected) for GitHub Pages */
const SupabaseCloud = (() => {
  const CFG_KEY = "nh_supabase_cfg";
  const SESS_KEY = "nh_supabase_sess";
  const DEFAULT_CFG = {
    url: "https://iflajdutzlzdwdzbhwbz.supabase.co",
    anonKey: "sb_publishable_f6nPwUDAGIOxXZBI-yKs2A_ynxDPcEX",
  };

  function getConfig() {
    try {
      const saved = JSON.parse(localStorage.getItem(CFG_KEY) || "null");
      if (saved && saved.url && saved.anonKey) return saved;
    } catch (_) {}
    return DEFAULT_CFG;
  }

  function setConfig(url, anonKey) {
    const cleanUrl = String(url || "").trim().replace(/\/rest\/v1\/?$/i, "").replace(/\/+$/, "");
    const cleanKey = String(anonKey || "").trim();
    if (!cleanUrl || !cleanKey) {
      localStorage.removeItem(CFG_KEY);
      localStorage.removeItem(SESS_KEY);
      return DEFAULT_CFG;
    }
    const cfg = { url: cleanUrl, anonKey: cleanKey };
    localStorage.setItem(CFG_KEY, JSON.stringify(cfg));
    return cfg;
  }

  function getSession() {
    try {
      return JSON.parse(localStorage.getItem(SESS_KEY) || "null");
    } catch (_) {
      return null;
    }
  }

  function setSession(sess) {
    if (!sess) localStorage.removeItem(SESS_KEY);
    else localStorage.setItem(SESS_KEY, JSON.stringify(sess));
  }

  async function _authFetch(path, body) {
    const cfg = getConfig();
    if (!cfg) throw new Error("Chưa cấu hình Supabase URL & Anon Key.");
    const resp = await fetch(`${cfg.url}/auth/v1/${path}`, {
      method: "POST",
      headers: {
        apikey: cfg.anonKey,
        "Content-Type": "application/json",
      },
      body: JSON.stringify(body),
    });
    const data = await resp.json().catch(() => ({}));
    if (!resp.ok) throw new Error(data.error_description || data.msg || data.message || `HTTP ${resp.status}`);
    return data;
  }

  async function signUp(email, password) {
    const data = await _authFetch("signup", { email, password });
    if (data.access_token && data.user) {
      setSession({ access_token: data.access_token, user: data.user });
    }
    return data;
  }

  async function signIn(email, password) {
    const data = await _authFetch("token?grant_type=password", { email, password });
    if (data.access_token && data.user) {
      setSession({ access_token: data.access_token, user: data.user });
    }
    return data;
  }

  async function signOut() {
    const cfg = getConfig();
    const sess = getSession();
    if (cfg && sess && sess.access_token) {
      await fetch(`${cfg.url}/auth/v1/logout`, {
        method: "POST",
        headers: { apikey: cfg.anonKey, Authorization: `Bearer ${sess.access_token}` },
      }).catch(() => {});
    }
    setSession(null);
  }

  async function pullCloudState() {
    const cfg = getConfig();
    const sess = getSession();
    if (!cfg || !sess || !sess.access_token || !sess.user) return null;
    const resp = await fetch(
      `${cfg.url}/rest/v1/user_cloud_state?user_id=eq.${encodeURIComponent(sess.user.id)}&select=*`,
      {
        headers: {
          apikey: cfg.anonKey,
          Authorization: `Bearer ${sess.access_token}`,
        },
      }
    );
    if (!resp.ok) return null;
    const rows = await resp.json();
    return rows && rows[0] ? rows[0] : null;
  }

  async function pushCloudState(payload) {
    const cfg = getConfig();
    const sess = getSession();
    if (!cfg || !sess || !sess.access_token || !sess.user) return false;
    const resp = await fetch(`${cfg.url}/rest/v1/user_cloud_state`, {
      method: "POST",
      headers: {
        apikey: cfg.anonKey,
        Authorization: `Bearer ${sess.access_token}`,
        "Content-Type": "application/json",
        Prefer: "resolution=merge-duplicates",
      },
      body: JSON.stringify({
        user_id: sess.user.id,
        study_profile: payload.studyProfile || {},
        study_courses: payload.studyCourses || [],
        drl_history: payload.drlHistory || [],
        saved_urls: payload.savedUrls || [],
        custom_sources: payload.customSources || [],
        updated_at: new Date().toISOString(),
      }),
    });
    return resp.ok;
  }

  return { getConfig, setConfig, getSession, signUp, signIn, signOut, pullCloudState, pushCloudState };
})();
