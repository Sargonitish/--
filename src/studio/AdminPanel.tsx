"use client";

import { useCallback, useEffect, useState } from "react";
import {
  ArrowLeft,
  Check,
  Download,
  Eye,
  EyeOff,
  KeyRound,
  LogOut,
  Plus,
  Save,
  ShieldCheck,
  Trash2,
} from "lucide-react";
import type { SiteContent } from "../lib/site-defaults";

type TabId =
  | "profile"
  | "hero"
  | "about"
  | "services"
  | "process"
  | "experience"
  | "certs"
  | "skills"
  | "cloak"
  | "security";

const TABS: { id: TabId; label: string }[] = [
  { id: "profile", label: "Profile & Links" },
  { id: "hero", label: "Hero & Terminal" },
  { id: "about", label: "About & Stats" },
  { id: "services", label: "Services" },
  { id: "process", label: "Process" },
  { id: "experience", label: "Experience & Edu" },
  { id: "certs", label: "Certifications" },
  { id: "skills", label: "Skills & FAQ" },
  { id: "cloak", label: "Cloak & Footer" },
  { id: "security", label: "Security (DB Login)" },
];

const boxStyle: React.CSSProperties = {
  background: "#ffffff",
  border: "3px solid #0d0d0d",
  boxShadow: "6px 6px 0px #0d0d0d",
  borderRadius: "10px",
  padding: "20px",
};

const inputStyle: React.CSSProperties = {
  width: "100%",
  padding: "10px 12px",
  border: "2.5px solid #0d0d0d",
  borderRadius: "6px",
  background: "#fffdf7",
  color: "#0d0d0d",
  fontSize: "14px",
};

const labelStyle: React.CSSProperties = {
  display: "block",
  fontSize: "12px",
  fontWeight: 800,
  textTransform: "uppercase",
  letterSpacing: "0.04em",
  marginBottom: "6px",
  color: "#0d0d0d",
};

function Field({
  label,
  value,
  onChange,
  multiline = false,
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
  multiline?: boolean;
}) {
  return (
    <div style={{ marginBottom: "14px" }}>
      <label style={labelStyle}>{label}</label>
      {multiline ? (
        <textarea
          rows={3}
          style={{ ...inputStyle, resize: "vertical" }}
          value={value}
          onChange={(e) => onChange(e.target.value)}
        />
      ) : (
        <input
          type="text"
          style={inputStyle}
          value={value}
          onChange={(e) => onChange(e.target.value)}
        />
      )}
    </div>
  );
}

export default function AdminPanel() {
  const [checking, setChecking] = useState(true);
  const [configured, setConfigured] = useState(true);
  const [authenticated, setAuthenticated] = useState(false);
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [code, setCode] = useState("");
  const [authError, setAuthError] = useState("");
  const [verifying, setVerifying] = useState(false);

  const [content, setContent] = useState<SiteContent | null>(null);
  const [storage, setStorage] = useState<string>("file");
  const [tab, setTab] = useState<TabId>("profile");
  const [saving, setSaving] = useState(false);
  const [statusMsg, setStatusMsg] = useState("");
  const [newAdminUser, setNewAdminUser] = useState("");
  const [newAdminPass, setNewAdminPass] = useState("");
  const [savingCreds, setSavingCreds] = useState(false);

  const loadContent = useCallback(async () => {
    const res = await fetch("/api/admin/content", { cache: "no-store" });
    if (res.ok) {
      const data = (await res.json()) as { content: SiteContent; storage: string };
      setContent(data.content);
      setStorage(data.storage);
    }
  }, []);

  useEffect(() => {
    (async () => {
      try {
        const res = await fetch("/api/admin/auth", { cache: "no-store" });
        const data = (await res.json()) as { configured: boolean; authenticated: boolean };
        setConfigured(data.configured);
        setAuthenticated(data.authenticated);
        if (data.authenticated) {
          await loadContent();
        }
      } finally {
        setChecking(false);
      }
    })();
  }, [loadContent]);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError("");
    setVerifying(true);
    try {
      const res = await fetch("/api/admin/auth", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ username, password, code }),
      });
      const data = (await res.json()) as { authenticated?: boolean; error?: string };
      if (!res.ok || !data.authenticated) {
        setAuthError(data.error || "Invalid credentials or code");
        return;
      }
      setAuthenticated(true);
      setUsername("");
      setPassword("");
      setCode("");
      await loadContent();
    } catch {
      setAuthError("Network error while verifying code.");
    } finally {
      setVerifying(false);
    }
  };

  const handleLogout = async () => {
    await fetch("/api/admin/auth", { method: "DELETE" });
    setAuthenticated(false);
    setContent(null);
  };

  const handleSave = async () => {
    if (!content) return;
    setSaving(true);
    setStatusMsg("");
    try {
      const res = await fetch("/api/admin/content", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ content }),
      });
      const data = (await res.json()) as { success?: boolean; storage?: string; error?: string };
      if (!res.ok || !data.success) {
        setStatusMsg(`Error: ${data.error || "Failed to save"}`);
        return;
      }
      setStorage(data.storage || storage);
      setStatusMsg(
        data.storage === "supabase"
          ? "Saved live to Supabase DB! Refresh your site to see changes immediately."
          : "Saved to local data/site-content.json!"
      );
    } catch {
      setStatusMsg("Error: Network failure while saving.");
    } finally {
      setSaving(false);
    }
  };

  const handleExportJson = () => {
    if (!content) return;
    const blob = new Blob([JSON.stringify(content, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "site-content.json";
    a.click();
    URL.revokeObjectURL(url);
  };

  if (checking) {
    return (
      <div className="admin-root" style={{ minHeight: "100vh", display: "grid", placeItems: "center", background: "#f5f4ef" }}>
        <p style={{ fontWeight: 700 }}>Checking Super Admin session...</p>
      </div>
    );
  }

  if (!authenticated) {
    const canSubmit = username.trim().length > 0 && password.length > 0 && code.length === 6;
    return (
      <div
        className="admin-root"
        style={{
          minHeight: "100vh",
          background: "#f5f4ef",
          display: "grid",
          placeItems: "center",
          padding: "24px",
        }}
      >
        <div style={{ ...boxStyle, maxWidth: "440px", width: "100%", background: "#ffffff" }}>
          <div style={{ display: "flex", alignItems: "center", gap: "10px", marginBottom: "16px" }}>
            <span
              style={{
                display: "inline-grid",
                placeItems: "center",
                width: "40px",
                height: "40px",
                background: "#ffea00",
                border: "2.5px solid #0d0d0d",
                borderRadius: "8px",
              }}
            >
              <ShieldCheck size={20} />
            </span>
            <div>
              <h1 style={{ fontSize: "22px", fontWeight: 900, lineHeight: 1.1 }}>SUPER ADMIN</h1>
              <p style={{ fontSize: "12px", opacity: 0.75 }}>
                Username, Password &amp; Google Authenticator TOTP
              </p>
            </div>
          </div>

          {!configured ? (
            <div
              style={{
                padding: "14px",
                background: "#fff4b8",
                border: "2.5px solid #0d0d0d",
                borderRadius: "8px",
                fontSize: "13px",
                lineHeight: 1.5,
              }}
            >
              <strong>Setup Required:</strong> Set <code>ADMIN_USERNAME</code>, <code>ADMIN_PASSWORD</code>,{" "}
              <code>ADMIN_TOTP_SECRET</code>, and <code>ADMIN_SESSION_SECRET</code> in <code>.env.local</code> (and
              Vercel Environment Variables).
            </div>
          ) : (
            <form onSubmit={handleLogin}>
              <div style={{ marginBottom: "12px" }}>
                <label style={labelStyle} htmlFor="admin-username">
                  Username
                </label>
                <input
                  id="admin-username"
                  type="text"
                  autoComplete="username"
                  placeholder="Enter admin username"
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  style={inputStyle}
                />
              </div>

              <div style={{ marginBottom: "12px" }}>
                <label style={labelStyle} htmlFor="admin-password">
                  Password
                </label>
                <div style={{ position: "relative" }}>
                  <input
                    id="admin-password"
                    type={showPassword ? "text" : "password"}
                    autoComplete="current-password"
                    placeholder="Enter admin password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    style={{ ...inputStyle, paddingRight: "42px" }}
                  />
                  <button
                    type="button"
                    aria-label={showPassword ? "Hide password" : "Show password"}
                    onClick={() => setShowPassword((s) => !s)}
                    style={{
                      position: "absolute",
                      right: "10px",
                      top: "50%",
                      transform: "translateY(-50%)",
                      display: "grid",
                      placeItems: "center",
                      color: "#0d0d0d",
                    }}
                  >
                    {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                  </button>
                </div>
              </div>

              <label style={labelStyle} htmlFor="totp-input">
                6-Digit Google Authenticator Code
              </label>
              <input
                id="totp-input"
                type="text"
                inputMode="numeric"
                autoComplete="one-time-code"
                maxLength={6}
                placeholder="000000"
                value={code}
                onChange={(e) => setCode(e.target.value.replace(/\D/g, ""))}
                style={{
                  ...inputStyle,
                  fontSize: "26px",
                  letterSpacing: "0.28em",
                  textAlign: "center",
                  fontWeight: 800,
                  marginBottom: "14px",
                }}
              />
              {authError && (
                <p
                  style={{
                    color: "#b91c1c",
                    background: "#fee2e2",
                    border: "2px solid #0d0d0d",
                    borderRadius: "6px",
                    padding: "8px 10px",
                    fontSize: "13px",
                    fontWeight: 700,
                    marginBottom: "14px",
                  }}
                >
                  {authError}
                </p>
              )}
              <button
                type="submit"
                disabled={verifying || !canSubmit}
                style={{
                  width: "100%",
                  padding: "12px 16px",
                  background: canSubmit ? "#00e676" : "#e5e5e5",
                  color: "#0d0d0d",
                  border: "3px solid #0d0d0d",
                  boxShadow: "4px 4px 0px #0d0d0d",
                  borderRadius: "8px",
                  fontWeight: 900,
                  fontSize: "15px",
                  textAlign: "center",
                  display: "flex",
                  justifyContent: "center",
                  alignItems: "center",
                  gap: "8px",
                  cursor: canSubmit ? "pointer" : "not-allowed",
                }}
              >
                <KeyRound size={17} /> {verifying ? "VERIFYING..." : "UNLOCK SUPER ADMIN"}
              </button>
            </form>
          )}
        </div>
      </div>
    );
  }

  if (!content) {
    return (
      <div className="admin-root" style={{ minHeight: "100vh", display: "grid", placeItems: "center", background: "#f5f4ef" }}>
        <p style={{ fontWeight: 700 }}>Loading website content...</p>
      </div>
    );
  }

  return (
    <div className="admin-root" style={{ minHeight: "100vh", background: "#f5f4ef", padding: "24px clamp(14px, 3vw, 40px) 80px" }}>
      <div style={{ maxWidth: "1180px", margin: "0 auto" }}>
        {/* Top Admin Bar */}
        <header
          style={{
            ...boxStyle,
            background: "#ffea00",
            display: "flex",
            flexWrap: "wrap",
            alignItems: "center",
            justifyContent: "space-between",
            gap: "12px",
            marginBottom: "20px",
          }}
        >
          <div>
            <h1 style={{ fontSize: "clamp(20px, 3vw, 28px)", fontWeight: 900, lineHeight: 1.05 }}>
              PORTFOLIO SUPER ADMIN
            </h1>
            <p style={{ fontSize: "12px", fontFamily: "var(--f-mono, monospace)", marginTop: "4px" }}>
              Storage: <strong>{storage === "supabase" ? "Supabase DB (Live)" : "Local JSON File"}</strong>
            </p>
          </div>

          <div style={{ display: "flex", flexWrap: "wrap", gap: "10px", alignItems: "center" }}>
            <a
              href="/"
              style={{
                padding: "9px 14px",
                background: "#ffffff",
                border: "2.5px solid #0d0d0d",
                boxShadow: "3px 3px 0px #0d0d0d",
                borderRadius: "6px",
                fontWeight: 800,
                fontSize: "13px",
                display: "inline-flex",
                alignItems: "center",
                gap: "6px",
              }}
            >
              <ArrowLeft size={15} /> View Site
            </a>
            <button
              type="button"
              onClick={handleExportJson}
              style={{
                padding: "9px 14px",
                background: "#00e5ff",
                border: "2.5px solid #0d0d0d",
                boxShadow: "3px 3px 0px #0d0d0d",
                borderRadius: "6px",
                fontWeight: 800,
                fontSize: "13px",
                display: "inline-flex",
                alignItems: "center",
                gap: "6px",
              }}
            >
              <Download size={15} /> Export JSON
            </button>
            <button
              type="button"
              onClick={handleSave}
              disabled={saving}
              style={{
                padding: "9px 18px",
                background: "#00e676",
                border: "2.5px solid #0d0d0d",
                boxShadow: "3px 3px 0px #0d0d0d",
                borderRadius: "6px",
                fontWeight: 900,
                fontSize: "13px",
                display: "inline-flex",
                alignItems: "center",
                gap: "6px",
              }}
            >
              <Save size={15} /> {saving ? "SAVING..." : "SAVE ALL CHANGES"}
            </button>
            <button
              type="button"
              onClick={handleLogout}
              style={{
                padding: "9px 14px",
                background: "#ff3399",
                color: "#ffffff",
                border: "2.5px solid #0d0d0d",
                boxShadow: "3px 3px 0px #0d0d0d",
                borderRadius: "6px",
                fontWeight: 800,
                fontSize: "13px",
                display: "inline-flex",
                alignItems: "center",
                gap: "6px",
              }}
            >
              <LogOut size={15} /> Logout
            </button>
          </div>
        </header>

        {statusMsg && (
          <div
            style={{
              ...boxStyle,
              background: statusMsg.startsWith("Error") ? "#fee2e2" : "#dcfce7",
              padding: "12px 16px",
              marginBottom: "18px",
              display: "flex",
              alignItems: "center",
              gap: "8px",
              fontWeight: 700,
              fontSize: "14px",
            }}
          >
            <Check size={16} /> {statusMsg}
          </div>
        )}

        {/* Section Tabs */}
        <nav
          aria-label="Admin sections"
          style={{ display: "flex", flexWrap: "wrap", gap: "8px", marginBottom: "20px" }}
        >
          {TABS.map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setTab(t.id)}
              style={{
                padding: "8px 14px",
                border: "2.5px solid #0d0d0d",
                boxShadow: tab === t.id ? "4px 4px 0px #0d0d0d" : "2px 2px 0px #0d0d0d",
                borderRadius: "6px",
                background: tab === t.id ? "#0d0d0d" : "#ffffff",
                color: tab === t.id ? "#ffea00" : "#0d0d0d",
                fontWeight: 800,
                fontSize: "13px",
              }}
            >
              {t.label}
            </button>
          ))}
        </nav>

        {/* Tab Body */}
        <div style={boxStyle}>
          {tab === "profile" && (
            <div>
              <h2 style={{ fontSize: "20px", fontWeight: 900, marginBottom: "16px" }}>Profile, Contact &amp; Links</h2>
              <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(260px, 1fr))", gap: "14px" }}>
                <Field label="Full Name" value={content.me.name} onChange={(v) => setContent({ ...content, me: { ...content.me, name: v } })} />
                <Field label="Navbar Logo Text" value={content.me.logoText} onChange={(v) => setContent({ ...content, me: { ...content.me, logoText: v } })} />
                <Field label="Handle" value={content.me.handle} onChange={(v) => setContent({ ...content, me: { ...content.me, handle: v } })} />
                <Field label="Email" value={content.me.email} onChange={(v) => setContent({ ...content, me: { ...content.me, email: v, call: `mailto:${v}` } })} />
                <Field label="Location" value={content.me.location} onChange={(v) => setContent({ ...content, me: { ...content.me, location: v } })} />
                <Field label="Resume PDF Path / URL" value={content.me.resume} onChange={(v) => setContent({ ...content, me: { ...content.me, resume: v } })} />
                <Field label="Portrait Image Path / URL" value={content.me.portraitUrl} onChange={(v) => setContent({ ...content, me: { ...content.me, portraitUrl: v } })} />
              </div>

              <h3 style={{ fontSize: "15px", fontWeight: 900, margin: "16px 0 10px" }}>Social Links</h3>
              {content.me.socials.map((s, idx) => (
                <div key={idx} style={{ display: "grid", gridTemplateColumns: "1fr 2fr auto", gap: "10px", alignItems: "end", marginBottom: "10px" }}>
                  <Field
                    label="Label"
                    value={s.label}
                    onChange={(v) => {
                      const next = [...content.me.socials];
                      next[idx] = { ...s, label: v };
                      setContent({ ...content, me: { ...content.me, socials: next } });
                    }}
                  />
                  <Field
                    label="URL"
                    value={s.href}
                    onChange={(v) => {
                      const next = [...content.me.socials];
                      next[idx] = { ...s, href: v };
                      setContent({ ...content, me: { ...content.me, socials: next } });
                    }}
                  />
                  <button
                    type="button"
                    aria-label="Remove social"
                    onClick={() => {
                      const next = content.me.socials.filter((_, i) => i !== idx);
                      setContent({ ...content, me: { ...content.me, socials: next } });
                    }}
                    style={{ marginBottom: "14px", padding: "10px", background: "#fee2e2", border: "2px solid #0d0d0d", borderRadius: "6px" }}
                  >
                    <Trash2 size={16} />
                  </button>
                </div>
              ))}
              <button
                type="button"
                onClick={() =>
                  setContent({
                    ...content,
                    me: { ...content.me, socials: [...content.me.socials, { label: "Website", href: "https://" }] },
                  })
                }
                style={{ padding: "8px 12px", background: "#ffea00", border: "2px solid #0d0d0d", borderRadius: "6px", fontWeight: 800, display: "inline-flex", gap: "6px", alignItems: "center" }}
              >
                <Plus size={15} /> Add Social Link
              </button>
            </div>
          )}

          {tab === "hero" && (
            <div>
              <h2 style={{ fontSize: "20px", fontWeight: 900, marginBottom: "16px" }}>Hero &amp; Terminal HUD</h2>
              <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(260px, 1fr))", gap: "14px" }}>
                <Field label="Headline Line 1" value={content.hero.headlineLine1} onChange={(v) => setContent({ ...content, hero: { ...content.hero, headlineLine1: v } })} />
                <Field label="Headline Line 2" value={content.hero.headlineLine2} onChange={(v) => setContent({ ...content, hero: { ...content.hero, headlineLine2: v } })} />
                <Field label="Left Sticker Card" value={content.hero.cardLeft} onChange={(v) => setContent({ ...content, hero: { ...content.hero, cardLeft: v } })} />
                <Field label="Right Sticker Card" value={content.hero.cardRight} onChange={(v) => setContent({ ...content, hero: { ...content.hero, cardRight: v } })} />
              </div>

              <h3 style={{ fontSize: "15px", fontWeight: 900, margin: "12px 0 10px" }}>4 Floating Hero Pills</h3>
              <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))", gap: "12px" }}>
                {content.hero.pills.map((p, idx) => (
                  <Field
                    key={idx}
                    label={`Pill ${idx + 1}`}
                    value={p}
                    onChange={(v) => {
                      const next = [...content.hero.pills] as [string, string, string, string];
                      next[idx] = v;
                      setContent({ ...content, hero: { ...content.hero, pills: next } });
                    }}
                  />
                ))}
              </div>

              <h3 style={{ fontSize: "15px", fontWeight: 900, margin: "12px 0 10px" }}>Terminal HUD</h3>
              <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(260px, 1fr))", gap: "14px" }}>
                <Field label="Terminal Title" value={content.hero.terminalTitle} onChange={(v) => setContent({ ...content, hero: { ...content.hero, terminalTitle: v } })} />
                <Field label="Terminal Badge" value={content.hero.terminalBadge} onChange={(v) => setContent({ ...content, hero: { ...content.hero, terminalBadge: v } })} />
                <Field label="whoami Name" value={content.hero.terminalWhoamiName} onChange={(v) => setContent({ ...content, hero: { ...content.hero, terminalWhoamiName: v } })} />
                <Field label="whoami Role" value={content.hero.terminalWhoamiRole} onChange={(v) => setContent({ ...content, hero: { ...content.hero, terminalWhoamiRole: v } })} />
              </div>
              <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))", gap: "12px" }}>
                {content.hero.terminalFocusItems.map((item, idx) => (
                  <Field
                    key={idx}
                    label={`Focus Item ${idx + 1}`}
                    value={item}
                    onChange={(v) => {
                      const next = [...content.hero.terminalFocusItems] as [string, string, string];
                      next[idx] = v;
                      setContent({ ...content, hero: { ...content.hero, terminalFocusItems: next } });
                    }}
                  />
                ))}
              </div>
            </div>
          )}

          {tab === "about" && (
            <div>
              <h2 style={{ fontSize: "20px", fontWeight: 900, marginBottom: "16px" }}>Ribbon, About &amp; Stats</h2>
              <Field label="Scrolling Ribbon Text" value={content.ribbonText} onChange={(v) => setContent({ ...content, ribbonText: v })} />
              <Field label="About Eyebrow" value={content.about.eyebrow} onChange={(v) => setContent({ ...content, about: { ...content.about, eyebrow: v } })} />
              <Field label="About Main Statement" multiline value={content.about.statement} onChange={(v) => setContent({ ...content, about: { ...content.about, statement: v } })} />
              <Field label="About Subtext" multiline value={content.about.subtext} onChange={(v) => setContent({ ...content, about: { ...content.about, subtext: v } })} />

              <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(200px, 1fr))", gap: "12px" }}>
                {content.about.pills.map((p, idx) => (
                  <Field
                    key={idx}
                    label={`About Pill ${idx + 1}`}
                    value={p}
                    onChange={(v) => {
                      const next = [...content.about.pills] as [string, string, string];
                      next[idx] = v;
                      setContent({ ...content, about: { ...content.about, pills: next } });
                    }}
                  />
                ))}
              </div>

              <h3 style={{ fontSize: "15px", fontWeight: 900, margin: "14px 0 10px" }}>Stats Counters</h3>
              {content.stats.map((st, idx) => (
                <div key={idx} style={{ display: "grid", gridTemplateColumns: "90px 80px 1fr 1fr auto", gap: "10px", alignItems: "end", marginBottom: "10px" }}>
                  <Field
                    label="Value"
                    value={String(st.value)}
                    onChange={(v) => {
                      const next = [...content.stats];
                      next[idx] = { ...st, value: Number(v) || 0 };
                      setContent({ ...content, stats: next });
                    }}
                  />
                  <Field
                    label="Suffix"
                    value={st.suffix}
                    onChange={(v) => {
                      const next = [...content.stats];
                      next[idx] = { ...st, suffix: v };
                      setContent({ ...content, stats: next });
                    }}
                  />
                  <Field
                    label="Label"
                    value={st.label}
                    onChange={(v) => {
                      const next = [...content.stats];
                      next[idx] = { ...st, label: v };
                      setContent({ ...content, stats: next });
                    }}
                  />
                  <Field
                    label="Note"
                    value={st.note}
                    onChange={(v) => {
                      const next = [...content.stats];
                      next[idx] = { ...st, note: v };
                      setContent({ ...content, stats: next });
                    }}
                  />
                  <button
                    type="button"
                    onClick={() => setContent({ ...content, stats: content.stats.filter((_, i) => i !== idx) })}
                    style={{ marginBottom: "14px", padding: "10px", background: "#fee2e2", border: "2px solid #0d0d0d", borderRadius: "6px" }}
                  >
                    <Trash2 size={16} />
                  </button>
                </div>
              ))}
              <button
                type="button"
                onClick={() =>
                  setContent({
                    ...content,
                    stats: [...content.stats, { value: 1, suffix: "+", label: "New Metric", note: "Description" }],
                  })
                }
                style={{ padding: "8px 12px", background: "#ffea00", border: "2px solid #0d0d0d", borderRadius: "6px", fontWeight: 800, display: "inline-flex", gap: "6px", alignItems: "center" }}
              >
                <Plus size={15} /> Add Stat
              </button>
            </div>
          )}

          {tab === "services" && (
            <div>
              <h2 style={{ fontSize: "20px", fontWeight: 900, marginBottom: "16px" }}>Services</h2>
              {content.services.map((srv, idx) => (
                <div key={idx} style={{ border: "2px solid #0d0d0d", borderRadius: "8px", padding: "14px", marginBottom: "14px", background: "#fffdf7" }}>
                  <div style={{ display: "grid", gridTemplateColumns: "80px 1fr 1fr 1fr auto", gap: "10px", alignItems: "end" }}>
                    <Field label="#" value={srv.n} onChange={(v) => { const next = [...content.services]; next[idx] = { ...srv, n: v }; setContent({ ...content, services: next }); }} />
                    <Field label="Title" value={srv.title} onChange={(v) => { const next = [...content.services]; next[idx] = { ...srv, title: v }; setContent({ ...content, services: next }); }} />
                    <Field label="Arc Word 1" value={srv.words[0]} onChange={(v) => { const next = [...content.services]; next[idx] = { ...srv, words: [v, srv.words[1]] }; setContent({ ...content, services: next }); }} />
                    <Field label="Arc Word 2" value={srv.words[1]} onChange={(v) => { const next = [...content.services]; next[idx] = { ...srv, words: [srv.words[0], v] }; setContent({ ...content, services: next }); }} />
                    <button type="button" onClick={() => setContent({ ...content, services: content.services.filter((_, i) => i !== idx) })} style={{ marginBottom: "14px", padding: "10px", background: "#fee2e2", border: "2px solid #0d0d0d", borderRadius: "6px" }}>
                      <Trash2 size={16} />
                    </button>
                  </div>
                  <Field label="Description" multiline value={srv.body} onChange={(v) => { const next = [...content.services]; next[idx] = { ...srv, body: v }; setContent({ ...content, services: next }); }} />
                  <Field label="Tags (comma-separated)" value={srv.tags.join(", ")} onChange={(v) => { const next = [...content.services]; next[idx] = { ...srv, tags: v.split(",").map((x) => x.trim()).filter(Boolean) }; setContent({ ...content, services: next }); }} />
                </div>
              ))}
            </div>
          )}

          {tab === "process" && (
            <div>
              <h2 style={{ fontSize: "20px", fontWeight: 900, marginBottom: "16px" }}>4-Step Process</h2>
              {content.process.map((step, idx) => (
                <div key={idx} style={{ border: "2px solid #0d0d0d", borderRadius: "8px", padding: "14px", marginBottom: "12px", background: "#fffdf7" }}>
                  <div style={{ display: "grid", gridTemplateColumns: "90px 1fr", gap: "10px" }}>
                    <Field label="Step #" value={step.n} onChange={(v) => { const next = [...content.process]; next[idx] = { ...step, n: v }; setContent({ ...content, process: next }); }} />
                    <Field label="Title" value={step.title} onChange={(v) => { const next = [...content.process]; next[idx] = { ...step, title: v }; setContent({ ...content, process: next }); }} />
                  </div>
                  <Field label="Body" multiline value={step.body} onChange={(v) => { const next = [...content.process]; next[idx] = { ...step, body: v }; setContent({ ...content, process: next }); }} />
                </div>
              ))}
            </div>
          )}

          {tab === "experience" && (
            <div>
              <h2 style={{ fontSize: "20px", fontWeight: 900, marginBottom: "16px" }}>Experience &amp; Education</h2>
              {content.experience.map((grp, gIdx) => (
                <div key={grp.id} style={{ border: "2.5px solid #0d0d0d", borderRadius: "8px", padding: "14px", marginBottom: "18px", background: "#fffdf7" }}>
                  <Field
                    label={`Category Label (${grp.id})`}
                    value={grp.label}
                    onChange={(v) => {
                      const next = [...content.experience];
                      next[gIdx] = { ...grp, label: v };
                      setContent({ ...content, experience: next });
                    }}
                  />
                  {grp.roles.map((r, rIdx) => (
                    <div key={rIdx} style={{ borderTop: "1.5px dashed #0d0d0d", paddingTop: "12px", marginTop: "12px" }}>
                      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(180px, 1fr))", gap: "10px" }}>
                        <Field label="Title" value={r.title} onChange={(v) => { const next = [...content.experience]; const roles = [...grp.roles]; roles[rIdx] = { ...r, title: v }; next[gIdx] = { ...grp, roles }; setContent({ ...content, experience: next }); }} />
                        <Field label="Organization" value={r.org} onChange={(v) => { const next = [...content.experience]; const roles = [...grp.roles]; roles[rIdx] = { ...r, org: v }; next[gIdx] = { ...grp, roles }; setContent({ ...content, experience: next }); }} />
                        <Field label="When" value={r.when} onChange={(v) => { const next = [...content.experience]; const roles = [...grp.roles]; roles[rIdx] = { ...r, when: v }; next[gIdx] = { ...grp, roles }; setContent({ ...content, experience: next }); }} />
                        <Field label="Where" value={r.where} onChange={(v) => { const next = [...content.experience]; const roles = [...grp.roles]; roles[rIdx] = { ...r, where: v }; next[gIdx] = { ...grp, roles }; setContent({ ...content, experience: next }); }} />
                        <Field label="Logo filename" value={r.logo} onChange={(v) => { const next = [...content.experience]; const roles = [...grp.roles]; roles[rIdx] = { ...r, logo: v }; next[gIdx] = { ...grp, roles }; setContent({ ...content, experience: next }); }} />
                      </div>
                      <Field label="Description" multiline value={r.body} onChange={(v) => { const next = [...content.experience]; const roles = [...grp.roles]; roles[rIdx] = { ...r, body: v }; next[gIdx] = { ...grp, roles }; setContent({ ...content, experience: next }); }} />
                      <button
                        type="button"
                        onClick={() => {
                          const next = [...content.experience];
                          next[gIdx] = { ...grp, roles: grp.roles.filter((_, i) => i !== rIdx) };
                          setContent({ ...content, experience: next });
                        }}
                        style={{ padding: "6px 10px", background: "#fee2e2", border: "2px solid #0d0d0d", borderRadius: "6px", fontWeight: 700, fontSize: "12px", display: "inline-flex", alignItems: "center", gap: "6px" }}
                      >
                        <Trash2 size={14} /> Remove Entry
                      </button>
                    </div>
                  ))}
                  <button
                    type="button"
                    onClick={() => {
                      const next = [...content.experience];
                      next[gIdx] = {
                        ...grp,
                        roles: [...grp.roles, { title: "New Role", org: "Organization", when: "2026", where: "Chennai", logo: "tagore.svg", body: "Details..." }],
                      };
                      setContent({ ...content, experience: next });
                    }}
                    style={{ marginTop: "12px", padding: "8px 12px", background: "#ffea00", border: "2px solid #0d0d0d", borderRadius: "6px", fontWeight: 800, display: "inline-flex", gap: "6px", alignItems: "center" }}
                  >
                    <Plus size={15} /> Add Entry to {grp.label}
                  </button>
                </div>
              ))}

              <h3 style={{ fontSize: "17px", fontWeight: 900, margin: "18px 0 10px" }}>Education</h3>
              {content.education.map((edu, idx) => (
                <div key={idx} style={{ border: "2px solid #0d0d0d", borderRadius: "8px", padding: "12px", marginBottom: "10px", background: "#fffdf7" }}>
                  <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(200px, 1fr))", gap: "10px" }}>
                    <Field label="School / College" value={edu.school} onChange={(v) => { const next = [...content.education]; next[idx] = { ...edu, school: v }; setContent({ ...content, education: next }); }} />
                    <Field label="Degree / Track" value={edu.deg} onChange={(v) => { const next = [...content.education]; next[idx] = { ...edu, deg: v }; setContent({ ...content, education: next }); }} />
                    <Field label="Years" value={edu.when} onChange={(v) => { const next = [...content.education]; next[idx] = { ...edu, when: v }; setContent({ ...content, education: next }); }} />
                    <Field label="Logo filename" value={edu.logo} onChange={(v) => { const next = [...content.education]; next[idx] = { ...edu, logo: v }; setContent({ ...content, education: next }); }} />
                  </div>
                </div>
              ))}
            </div>
          )}

          {tab === "certs" && (
            <div>
              <h2 style={{ fontSize: "20px", fontWeight: 900, marginBottom: "16px" }}>Certifications Stack</h2>
              {content.certs.map((c, idx) => (
                <div key={idx} style={{ border: "2px solid #0d0d0d", borderRadius: "8px", padding: "12px", marginBottom: "10px", background: "#fffdf7" }}>
                  <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(180px, 1fr))", gap: "10px", alignItems: "end" }}>
                    <Field label="Title" value={c.title} onChange={(v) => { const next = [...content.certs]; next[idx] = { ...c, title: v }; setContent({ ...content, certs: next }); }} />
                    <Field label="Organization" value={c.org} onChange={(v) => { const next = [...content.certs]; next[idx] = { ...c, org: v }; setContent({ ...content, certs: next }); }} />
                    <Field label="Date" value={c.when} onChange={(v) => { const next = [...content.certs]; next[idx] = { ...c, when: v }; setContent({ ...content, certs: next }); }} />
                    <Field label="Logo filename" value={c.logo} onChange={(v) => { const next = [...content.certs]; next[idx] = { ...c, logo: v }; setContent({ ...content, certs: next }); }} />
                    <button type="button" onClick={() => setContent({ ...content, certs: content.certs.filter((_, i) => i !== idx) })} style={{ marginBottom: "14px", padding: "10px", background: "#fee2e2", border: "2px solid #0d0d0d", borderRadius: "6px" }}>
                      <Trash2 size={16} />
                    </button>
                  </div>
                </div>
              ))}
              <button
                type="button"
                onClick={() =>
                  setContent({
                    ...content,
                    certs: [...content.certs, { title: "New Certification", org: "Issuer", when: "2026", logo: "iitm.webp", tone: "w" }],
                  })
                }
                style={{ padding: "8px 12px", background: "#ffea00", border: "2px solid #0d0d0d", borderRadius: "6px", fontWeight: 800, display: "inline-flex", gap: "6px", alignItems: "center" }}
              >
                <Plus size={15} /> Add Certification
              </button>
            </div>
          )}

          {tab === "skills" && (
            <div>
              <h2 style={{ fontSize: "20px", fontWeight: 900, marginBottom: "16px" }}>Skills &amp; FAQ</h2>
              <Field
                label="Marquee Skills (comma-separated)"
                multiline
                value={content.skills.join(", ")}
                onChange={(v) => setContent({ ...content, skills: v.split(",").map((x) => x.trim()).filter(Boolean) })}
              />

              <h3 style={{ fontSize: "15px", fontWeight: 900, margin: "16px 0 10px" }}>Skill Bars</h3>
              {content.skillBars.map((sb, idx) => (
                <div key={idx} style={{ display: "grid", gridTemplateColumns: "2fr 100px 1fr auto", gap: "10px", alignItems: "end", marginBottom: "8px" }}>
                  <Field label="Skill Label" value={sb.label} onChange={(v) => { const next = [...content.skillBars]; next[idx] = { ...sb, label: v }; setContent({ ...content, skillBars: next }); }} />
                  <Field label="Percent" value={String(sb.percent)} onChange={(v) => { const next = [...content.skillBars]; next[idx] = { ...sb, percent: Math.min(100, Math.max(0, Number(v) || 0)) }; setContent({ ...content, skillBars: next }); }} />
                  <Field label="Color Token/Hex" value={sb.color} onChange={(v) => { const next = [...content.skillBars]; next[idx] = { ...sb, color: v }; setContent({ ...content, skillBars: next }); }} />
                  <button type="button" onClick={() => setContent({ ...content, skillBars: content.skillBars.filter((_, i) => i !== idx) })} style={{ marginBottom: "14px", padding: "10px", background: "#fee2e2", border: "2px solid #0d0d0d", borderRadius: "6px" }}>
                    <Trash2 size={16} />
                  </button>
                </div>
              ))}

              <h3 style={{ fontSize: "15px", fontWeight: 900, margin: "18px 0 10px" }}>FAQ Items</h3>
              {content.faq.map((item, idx) => (
                <div key={idx} style={{ border: "2px solid #0d0d0d", borderRadius: "8px", padding: "12px", marginBottom: "10px", background: "#fffdf7" }}>
                  <Field label="Question" value={item.q} onChange={(v) => { const next = [...content.faq]; next[idx] = { ...item, q: v }; setContent({ ...content, faq: next }); }} />
                  <Field label="Answer" multiline value={item.a} onChange={(v) => { const next = [...content.faq]; next[idx] = { ...item, a: v }; setContent({ ...content, faq: next }); }} />
                  <button type="button" onClick={() => setContent({ ...content, faq: content.faq.filter((_, i) => i !== idx) })} style={{ padding: "6px 10px", background: "#fee2e2", border: "2px solid #0d0d0d", borderRadius: "6px", fontWeight: 700, fontSize: "12px", display: "inline-flex", alignItems: "center", gap: "6px" }}>
                    <Trash2 size={14} /> Remove FAQ
                  </button>
                </div>
              ))}
              <button
                type="button"
                onClick={() => setContent({ ...content, faq: [...content.faq, { q: "New Question?", a: "Answer..." }] })}
                style={{ padding: "8px 12px", background: "#ffea00", border: "2px solid #0d0d0d", borderRadius: "6px", fontWeight: 800, display: "inline-flex", gap: "6px", alignItems: "center" }}
              >
                <Plus size={15} /> Add FAQ
              </button>
            </div>
          )}

          {tab === "cloak" && (
            <div>
              <h2 style={{ fontSize: "20px", fontWeight: 900, marginBottom: "16px" }}>Particle Cloak &amp; Footer</h2>
              <Field label="Particle Cloak Headline" value={content.cloak.title} onChange={(v) => setContent({ ...content, cloak: { ...content.cloak, title: v } })} />
              <Field label="Particle Cloak Mono Caption" value={content.cloak.caption} onChange={(v) => setContent({ ...content, cloak: { ...content.cloak, caption: v } })} />
              <hr style={{ border: 0, borderTop: "2px solid #0d0d0d", margin: "18px 0" }} />
              <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(260px, 1fr))", gap: "14px" }}>
                <Field label="Footer Eyebrow" value={content.footer.eyebrow} onChange={(v) => setContent({ ...content, footer: { ...content.footer, eyebrow: v } })} />
                <Field label="Footer Main Title" value={content.footer.title} onChange={(v) => setContent({ ...content, footer: { ...content.footer, title: v } })} />
                <Field label="Portfolio Link URL" value={content.footer.portfolioUrl} onChange={(v) => setContent({ ...content, footer: { ...content.footer, portfolioUrl: v } })} />
                <Field label="Visitor Badge Text" value={content.footer.visitorBadge} onChange={(v) => setContent({ ...content, footer: { ...content.footer, visitorBadge: v } })} />
                <Field label="Made By Heading" value={content.footer.madeByHeading} onChange={(v) => setContent({ ...content, footer: { ...content.footer, madeByHeading: v } })} />
                <Field label="Made By Subtext" value={content.footer.madeBySub} onChange={(v) => setContent({ ...content, footer: { ...content.footer, madeBySub: v } })} />
                <Field label="Copyright Name" value={content.footer.copyright} onChange={(v) => setContent({ ...content, footer: { ...content.footer, copyright: v } })} />
                <Field label="Oversized Footer Wordmark" value={content.footer.bigWord} onChange={(v) => setContent({ ...content, footer: { ...content.footer, bigWord: v } })} />
              </div>
            </div>
          )}

          {tab === "security" && (
            <div>
              <h2 style={{ fontSize: "20px", fontWeight: 900, marginBottom: "8px" }}>
                Admin Credentials (Hashed in Supabase DB)
              </h2>
              <p style={{ fontSize: "13px", opacity: 0.78, marginBottom: "16px" }}>
                Passwords are salted &amp; hashed with <code>scrypt</code> before storing in{" "}
                <code>public.admin_users</code>. Your 6-digit Google Authenticator TOTP code is still required to log in.
              </p>
              <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(240px, 1fr))", gap: "14px", maxWidth: "680px" }}>
                <Field label="New Admin Username (min 3 chars)" value={newAdminUser} onChange={setNewAdminUser} />
                <div style={{ marginBottom: "14px" }}>
                  <label style={labelStyle}>New Admin Password (min 8 chars)</label>
                  <input
                    type="password"
                    style={inputStyle}
                    placeholder="Enter strong password"
                    value={newAdminPass}
                    onChange={(e) => setNewAdminPass(e.target.value)}
                  />
                </div>
              </div>
              <button
                type="button"
                disabled={savingCreds}
                onClick={async () => {
                  setSavingCreds(true);
                  setStatusMsg("");
                  try {
                    const res = await fetch("/api/admin/credentials", {
                      method: "PUT",
                      headers: { "Content-Type": "application/json" },
                      body: JSON.stringify({ username: newAdminUser, password: newAdminPass }),
                    });
                    const data = (await res.json()) as { success?: boolean; username?: string; error?: string };
                    if (!res.ok || !data.success) {
                      setStatusMsg(`Error: ${data.error || "Failed to update credentials"}`);
                    } else {
                      setStatusMsg(`Updated & hashed login credentials in Supabase DB for "${data.username}"!`);
                      setNewAdminPass("");
                    }
                  } catch {
                    setStatusMsg("Error: Network failure updating credentials.");
                  } finally {
                    setSavingCreds(false);
                  }
                }}
                style={{
                  padding: "10px 18px",
                  background: "#00e676",
                  border: "2.5px solid #0d0d0d",
                  boxShadow: "3px 3px 0px #0d0d0d",
                  borderRadius: "6px",
                  fontWeight: 900,
                  fontSize: "13px",
                  display: "inline-flex",
                  alignItems: "center",
                  gap: "6px",
                }}
              >
                <ShieldCheck size={16} /> {savingCreds ? "HASHING & SAVING..." : "SAVE HASHED CREDENTIALS TO DB"}
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
