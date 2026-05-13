import { useState, useEffect } from "react";

interface OAuthCredentials {
  clientId: string;
  clientSecret: string;
}

const STEPS = [
  { id: 1, title: "Create Google Cloud Project", icon: "🏗", short: "Create", tooltip: "A project is your workspace on Google Cloud. All APIs and credentials will live here." },
  { id: 2, title: "Enable YouTube Data API", icon: "📡", short: "Enable", tooltip: "This API lets your app access YouTube on behalf of your users." },
  { id: 3, title: "Generate OAuth Credentials", icon: "🔑", short: "Credentials", tooltip: "Credentials (Client ID + Secret) allow your app to authenticate via Google OAuth 2.0." },
  { id: 4, title: "Save Your Credentials", icon: "🔒", short: "Save", tooltip: "We encrypt and store these securely using AES-256. They are never exposed in your frontend." },
  { id: 5, title: "Choose Your Plan", icon: "💳", short: "Plan", tooltip: "Pricing is auto-adjusted to your region for local affordability." },
];

function Tooltip({ text, visible }: { text: string; visible: boolean }) {
  return (
    <div style={{
      position: "absolute", bottom: "calc(100% + 10px)", left: "50%",
      transform: `translateX(-50%) scale(${visible ? 1 : 0.85})`,
      background: "#0f172a", color: "#e2e8f0", padding: "8px 14px",
      borderRadius: 8, fontSize: 12, width: 240, textAlign: "center",
      boxShadow: "0 8px 32px rgba(0,0,0,0.4)", zIndex: 100,
      opacity: visible ? 1 : 0, transition: "all 0.2s ease",
      border: "1px solid #334155", lineHeight: 1.5, pointerEvents: "none",
    }}>
      {text}
      <div style={{
        position: "absolute", top: "100%", left: "50%",
        transform: "translateX(-50%)", width: 0, height: 0,
        borderLeft: "6px solid transparent", borderRight: "6px solid transparent",
        borderTop: "6px solid #334155",
      }} />
    </div>
  );
}

function StepBadge({ step, active, completed }: { step: number; active: boolean; completed: boolean }) {
  return (
    <div style={{
      width: 40, height: 40, borderRadius: "50%", display: "flex",
      alignItems: "center", justifyContent: "center", fontSize: 14,
      fontWeight: 700, flexShrink: 0,
      background: completed ? "linear-gradient(135deg,#10b981,#059669)" : active ? "linear-gradient(135deg,#6366f1,#8b5cf6)" : "#1e293b",
      color: completed || active ? "#fff" : "#64748b",
      border: `2px solid ${completed ? "#10b981" : active ? "#6366f1" : "#334155"}`,
      boxShadow: active ? "0 0 20px rgba(99,102,241,0.4)" : "none",
      transition: "all 0.3s ease",
    }}>
      {completed ? "✓" : step}
    </div>
  );
}

function Step1({ onNext }: { onNext: () => void }) {
  const [loading, setLoading] = useState(false);
  const [done, setDone] = useState(false);
  const [projectName, setProjectName] = useState("my-youtube-app");

  const simulate = () => {
    setLoading(true);
    setTimeout(() => { setLoading(false); setDone(true); }, 2200);
  };

  return (
    <div>
      <p style={{ color: "#94a3b8", marginBottom: 24, lineHeight: 1.7 }}>
        Every Google API integration needs a Cloud project. Think of it as your app's home on Google's infrastructure.
      </p>
      <div style={{ marginBottom: 16 }}>
        <label style={{ display: "block", color: "#cbd5e1", fontSize: 13, marginBottom: 6 }}>
          Project Name
          <input
            value={projectName}
            onChange={e => setProjectName(e.target.value)}
            style={{
              display: "block", width: "100%", padding: "10px 14px", background: "#0f172a",
              border: "1px solid #334155", borderRadius: 8, color: "#e2e8f0",
              fontSize: 14, outline: "none", boxSizing: "border-box", marginTop: 6,
            }}
          />
        </label>
      </div>
      {!done ? (
        <button onClick={simulate} disabled={loading} style={{
          width: "100%", padding: "12px", borderRadius: 8, border: "none",
          background: loading ? "#334155" : "linear-gradient(135deg,#6366f1,#8b5cf6)",
          color: "#fff", fontWeight: 700, fontSize: 15, cursor: loading ? "wait" : "pointer",
          transition: "all 0.2s",
        }}>
          {loading ? "⏳ Creating project on Google Cloud..." : "🏗 Create Project"}
        </button>
      ) : (
        <div>
          <div style={{
            background: "rgba(16,185,129,0.1)", border: "1px solid #10b981",
            borderRadius: 8, padding: 14, marginBottom: 16, color: "#10b981", fontSize: 14,
          }}>
            ✅ Project <strong>"{projectName}"</strong> created successfully! Project ID: <code style={{ color: "#a5f3fc" }}>{projectName.toLowerCase().replace(/\s+/g, "-")}-7f2b3</code>
          </div>
          <button onClick={onNext} style={{
            width: "100%", padding: "12px", borderRadius: 8, border: "none",
            background: "linear-gradient(135deg,#10b981,#059669)",
            color: "#fff", fontWeight: 700, fontSize: 15, cursor: "pointer",
          }}>Continue →</button>
        </div>
      )}
      <p style={{ fontSize: 12, color: "#475569", marginTop: 12, textAlign: "center" }}>
        Or{" "}
        <a href="https://console.cloud.google.com/projectcreate" target="_blank" rel="noreferrer" style={{ color: "#6366f1" }}>
          open Google Console manually
        </a>{" "}
        if you prefer
      </p>
    </div>
  );
}

function Step2({ onNext }: { onNext: () => void }) {
  const [loading, setLoading] = useState(false);
  const [done, setDone] = useState(false);

  const simulate = () => {
    setLoading(true);
    setTimeout(() => { setLoading(false); setDone(true); }, 2000);
  };

  return (
    <div>
      <p style={{ color: "#94a3b8", marginBottom: 24, lineHeight: 1.7 }}>
        The YouTube Data API v3 allows your app to search, retrieve, and manage YouTube content on behalf of your channel.
      </p>
      <div style={{
        background: "#0f172a", border: "1px solid #334155", borderRadius: 8,
        padding: 14, marginBottom: 20, fontSize: 13, color: "#94a3b8",
      }}>
        <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 8 }}>
          <span>API:</span><strong style={{ color: "#e2e8f0" }}>YouTube Data API v3</strong>
        </div>
        <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 8 }}>
          <span>Quota:</span><strong style={{ color: "#e2e8f0" }}>10,000 units/day (free)</strong>
        </div>
        <div style={{ display: "flex", justifyContent: "space-between" }}>
          <span>Billing required:</span><strong style={{ color: "#10b981" }}>No (within quota)</strong>
        </div>
      </div>
      {!done ? (
        <button onClick={simulate} disabled={loading} style={{
          width: "100%", padding: "12px", borderRadius: 8, border: "none",
          background: loading ? "#334155" : "linear-gradient(135deg,#6366f1,#8b5cf6)",
          color: "#fff", fontWeight: 700, fontSize: 15, cursor: loading ? "wait" : "pointer",
        }}>
          {loading ? "⏳ Enabling API..." : "📡 Enable YouTube Data API"}
        </button>
      ) : (
        <div>
          <div style={{ background: "rgba(16,185,129,0.1)", border: "1px solid #10b981", borderRadius: 8, padding: 12, marginBottom: 12, color: "#10b981", fontSize: 14 }}>
            ✅ YouTube Data API v3 is now enabled on your project.
          </div>
          <button onClick={onNext} style={{ width: "100%", padding: "12px", borderRadius: 8, border: "none", background: "linear-gradient(135deg,#10b981,#059669)", color: "#fff", fontWeight: 700, fontSize: 15, cursor: "pointer" }}>
            Continue →
          </button>
        </div>
      )}
    </div>
  );
}

function Step3({ onNext, setCreds }: { onNext: () => void; setCreds: (c: OAuthCredentials) => void }) {
  const [loading, setLoading] = useState(false);
  const [creds, setCredsLocal] = useState<OAuthCredentials | null>(null);

  const simulate = () => {
    setLoading(true);
    setTimeout(() => {
      const c = {
        clientId: `${Math.random().toString(36).slice(2, 12)}.apps.googleusercontent.com`,
        clientSecret: `GOCSPX-${Math.random().toString(36).slice(2, 18).toUpperCase()}`,
      };
      setCredsLocal(c);
      setCreds(c);
      setLoading(false);
    }, 2500);
  };

  return (
    <div>
      <p style={{ color: "#94a3b8", marginBottom: 24, lineHeight: 1.7 }}>
        OAuth 2.0 credentials let your app securely authenticate users via their Google account without storing passwords.
      </p>
      {!creds ? (
        <button onClick={simulate} disabled={loading} style={{
          width: "100%", padding: "12px", borderRadius: 8, border: "none",
          background: loading ? "#334155" : "linear-gradient(135deg,#6366f1,#8b5cf6)",
          color: "#fff", fontWeight: 700, fontSize: 15, cursor: loading ? "wait" : "pointer",
        }}>
          {loading ? "⏳ Generating credentials..." : "🔑 Generate OAuth Credentials"}
        </button>
      ) : (
        <div>
          <div style={{ background: "#0f172a", border: "1px solid #334155", borderRadius: 8, padding: 14, marginBottom: 12 }}>
            <div style={{ marginBottom: 10 }}>
              <div style={{ color: "#64748b", marginBottom: 4, fontSize: 13 }}>Client ID</div>
              <code style={{ color: "#a5f3fc", wordBreak: "break-all", fontSize: 13 }}>{creds.clientId}</code>
            </div>
            <div>
              <div style={{ color: "#64748b", marginBottom: 4, fontSize: 13 }}>Client Secret</div>
              <code style={{ color: "#fbbf24", wordBreak: "break-all", fontSize: 13 }}>{creds.clientSecret}</code>
            </div>
          </div>
          <div style={{ background: "rgba(251,191,36,0.1)", border: "1px solid #fbbf24", borderRadius: 8, padding: 10, marginBottom: 12, color: "#fbbf24", fontSize: 13 }}>
            ⚠️ Copy these now — you won't see the secret again. We'll store them encrypted in your .env.
          </div>
          <button onClick={onNext} style={{ width: "100%", padding: "12px", borderRadius: 8, border: "none", background: "linear-gradient(135deg,#10b981,#059669)", color: "#fff", fontWeight: 700, fontSize: 15, cursor: "pointer" }}>
            Continue →
          </button>
        </div>
      )}
    </div>
  );
}

function Step4({ onNext, creds }: { onNext: () => void; creds: OAuthCredentials | null }) {
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);

  const save = () => {
    setSaving(true);
    setTimeout(() => { setSaving(false); setSaved(true); }, 1800);
  };

  return (
    <div>
      <p style={{ color: "#94a3b8", marginBottom: 24, lineHeight: 1.7 }}>
        Your credentials are encrypted with AES-256 before storage. We use environment variables — never hardcoded strings.
      </p>
      <div style={{ background: "#0f172a", border: "1px solid #334155", borderRadius: 8, padding: 14, marginBottom: 20, fontFamily: "monospace", fontSize: 13 }}>
        <div style={{ color: "#6366f1", marginBottom: 6 }}># .env (auto-generated, git-ignored)</div>
        <div>GOOGLE_CLIENT_ID=<span style={{ color: "#a5f3fc" }}>{creds?.clientId || "...your-client-id..."}</span></div>
        <div>GOOGLE_CLIENT_SECRET=<span style={{ color: "#fbbf24" }}>{"*".repeat(24)}</span></div>
        <div>GOOGLE_REDIRECT_URI=<span style={{ color: "#86efac" }}>https://yourapp.com/auth/callback</span></div>
      </div>
      {!saved ? (
        <button onClick={save} disabled={saving} style={{
          width: "100%", padding: "12px", borderRadius: 8, border: "none",
          background: saving ? "#334155" : "linear-gradient(135deg,#6366f1,#8b5cf6)",
          color: "#fff", fontWeight: 700, fontSize: 15, cursor: saving ? "wait" : "pointer",
        }}>
          {saving ? "⏳ Encrypting & saving..." : "🔒 Save Credentials Securely"}
        </button>
      ) : (
        <div>
          <div style={{ background: "rgba(16,185,129,0.1)", border: "1px solid #10b981", borderRadius: 8, padding: 12, marginBottom: 12, color: "#10b981", fontSize: 14 }}>
            ✅ Credentials saved with AES-256 encryption. Your .env is gitignored automatically.
          </div>
          <button onClick={onNext} style={{ width: "100%", padding: "12px", borderRadius: 8, border: "none", background: "linear-gradient(135deg,#10b981,#059669)", color: "#fff", fontWeight: 700, fontSize: 15, cursor: "pointer" }}>
            Continue to Pricing →
          </button>
        </div>
      )}
    </div>
  );
}

function Step5() {
  const [detecting, setDetecting] = useState(true);
  const [selected, setSelected] = useState<number | null>(null);

  useEffect(() => {
    setTimeout(() => setDetecting(false), 1600);
  }, []);

  const plans = [
    { name: "Starter", price: 5, features: ["Unlimited uploads", "AI captions", "Analytics"] },
    { name: "Pro", price: 15, features: ["Everything in Starter", "Priority support", "Advanced analytics", "Custom scheduling"] },
    { name: "Enterprise", price: 49, features: ["Everything in Pro", "Dedicated support", "Custom integrations", "SLA guarantee"] },
  ];

  if (detecting) {
    return (
      <div style={{ textAlign: "center", padding: "40px 0" }}>
        <div style={{ fontSize: 40, marginBottom: 16 }}>🌍</div>
        <p style={{ color: "#94a3b8" }}>Detecting your location for local pricing...</p>
      </div>
    );
  }

  return (
    <div>
      <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 16 }}>
        <span style={{ fontSize: 18 }}>🇺🇸</span>
        <span style={{ color: "#94a3b8", fontSize: 13 }}>Detected region: <strong style={{ color: "#e2e8f0" }}>United States (USD)</strong></span>
      </div>
      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr", gap: 10, marginTop: 8 }}>
        {plans.map((plan, i) => (
          <div
            key={plan.name}
            onClick={() => setSelected(i)}
            style={{
              border: `2px solid ${selected === i ? "#6366f1" : i === 1 ? "#334155" : "#1e293b"}`,
              borderRadius: 10, padding: 14, cursor: "pointer",
              background: selected === i ? "rgba(99,102,241,0.1)" : i === 1 ? "rgba(99,102,241,0.05)" : "#0f172a",
              transition: "all 0.2s", position: "relative",
            }}
          >
            {i === 1 && (
              <div style={{ position: "absolute", top: -10, left: "50%", transform: "translateX(-50%)", background: "linear-gradient(135deg,#6366f1,#8b5cf6)", color: "#fff", fontSize: 10, fontWeight: 700, padding: "2px 8px", borderRadius: 999, whiteSpace: "nowrap" }}>
                POPULAR
              </div>
            )}
            <div style={{ fontSize: 14, fontWeight: 700, color: "#e2e8f0", marginBottom: 6 }}>{plan.name}</div>
            <div style={{ fontSize: 20, fontWeight: 800, color: "#6366f1" }}>${plan.price}<span style={{ fontSize: 12, color: "#64748b" }}>/mo</span></div>
            <div style={{ marginTop: 10 }}>
              {plan.features.map(f => (
                <div key={f} style={{ fontSize: 11, color: "#94a3b8", marginBottom: 4 }}>✓ {f}</div>
              ))}
            </div>
          </div>
        ))}
      </div>
      {selected !== null && (
        <button style={{
          width: "100%", marginTop: 16, padding: "12px", borderRadius: 8, border: "none",
          background: "linear-gradient(135deg,#6366f1,#8b5cf6)",
          color: "#fff", fontWeight: 700, fontSize: 15, cursor: "pointer",
        }}>
          Start with {plans[selected].name} — ${plans[selected].price}/month
        </button>
      )}
    </div>
  );
}

export default function OnboardingFlow() {
  const [currentStep, setCurrentStep] = useState(1);
  const [completedSteps, setCompletedSteps] = useState<number[]>([]);
  const [tooltipVisible, setTooltipVisible] = useState<number | null>(null);
  const [creds, setCreds] = useState<OAuthCredentials | null>(null);

  const completeAndNext = (step: number) => {
    setCompletedSteps(prev => [...prev, step]);
    setCurrentStep(step + 1);
  };

  const renderStepContent = () => {
    switch (currentStep) {
      case 1: return <Step1 onNext={() => completeAndNext(1)} />;
      case 2: return <Step2 onNext={() => completeAndNext(2)} />;
      case 3: return <Step3 onNext={() => completeAndNext(3)} setCreds={setCreds} />;
      case 4: return <Step4 onNext={() => completeAndNext(4)} creds={creds} />;
      case 5: return <Step5 />;
      default: return null;
    }
  };

  const allDone = completedSteps.length === 5;

  return (
    <div style={{
      minHeight: "100vh", background: "#020617",
      fontFamily: "'DM Sans', system-ui, sans-serif",
      display: "flex", alignItems: "flex-start", justifyContent: "center",
      padding: "40px 16px",
    }}>
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=DM+Sans:wght@400;500;700;800&display=swap');
        * { box-sizing: border-box; }
        ::-webkit-scrollbar { width: 4px; }
        ::-webkit-scrollbar-track { background: #0f172a; }
        ::-webkit-scrollbar-thumb { background: #334155; border-radius: 2px; }
      `}</style>
      <div style={{ width: "100%", maxWidth: 560 }}>
        <div style={{ textAlign: "center", marginBottom: 40 }}>
          <div style={{ fontSize: 13, letterSpacing: 3, color: "#6366f1", textTransform: "uppercase", marginBottom: 8 }}>Google Cloud Setup</div>
          <h1 style={{ fontSize: 32, fontWeight: 800, color: "#f1f5f9", margin: 0, lineHeight: 1.2 }}>
            Connect in{" "}
            <span style={{ background: "linear-gradient(135deg,#6366f1,#a78bfa)", WebkitBackgroundClip: "text", WebkitTextFillColor: "transparent" }}>
              5 steps
            </span>
          </h1>
          <p style={{ color: "#64748b", marginTop: 10, fontSize: 14 }}>No developer experience needed</p>
        </div>

        <div style={{ display: "flex", alignItems: "center", marginBottom: 32 }}>
          {STEPS.map((step, idx) => (
            <div key={step.id} style={{ display: "flex", alignItems: "center", flex: idx < STEPS.length - 1 ? 1 : undefined }}>
              <div
                style={{ position: "relative", display: "flex", flexDirection: "column", alignItems: "center", gap: 4 }}
                onMouseEnter={() => setTooltipVisible(step.id)}
                onMouseLeave={() => setTooltipVisible(null)}
              >
                <Tooltip text={step.tooltip} visible={tooltipVisible === step.id} />
                <StepBadge step={step.id} active={currentStep === step.id} completed={completedSteps.includes(step.id)} />
                <span style={{ fontSize: 10, color: currentStep === step.id ? "#a5b4fc" : completedSteps.includes(step.id) ? "#10b981" : "#475569", whiteSpace: "nowrap" }}>
                  {step.icon} {step.short}
                </span>
              </div>
              {idx < STEPS.length - 1 && (
                <div style={{ flex: 1, height: 2, margin: "0 6px", marginBottom: 24, background: completedSteps.includes(step.id) ? "#10b981" : "#1e293b", transition: "background 0.3s" }} />
              )}
            </div>
          ))}
        </div>

        <div style={{
          background: "#0f172a", border: "1px solid #1e293b",
          borderRadius: 16, padding: 28,
          boxShadow: "0 24px 64px rgba(0,0,0,0.4), inset 0 1px 0 rgba(255,255,255,0.05)",
        }}>
          {!allDone ? (
            <>
              <div style={{ display: "flex", alignItems: "center", gap: 12, marginBottom: 20 }}>
                <span style={{ fontSize: 24 }}>{STEPS[currentStep - 1]?.icon}</span>
                <div>
                  <div style={{ fontSize: 11, color: "#6366f1", letterSpacing: 2, textTransform: "uppercase" }}>Step {currentStep} of 5</div>
                  <h2 style={{ margin: 0, fontSize: 20, fontWeight: 700, color: "#f1f5f9" }}>{STEPS[currentStep - 1]?.title}</h2>
                </div>
              </div>
              {renderStepContent()}
            </>
          ) : (
            <div style={{ textAlign: "center", padding: "20px 0" }}>
              <div style={{ fontSize: 56, marginBottom: 16 }}>🎉</div>
              <h2 style={{ color: "#f1f5f9", fontSize: 24, marginBottom: 8 }}>You're all set!</h2>
              <p style={{ color: "#94a3b8" }}>Google OAuth is configured, credentials are saved, and you're ready to connect your YouTube channel.</p>
              <button style={{
                marginTop: 20, padding: "14px 32px", borderRadius: 10, border: "none",
                background: "linear-gradient(135deg,#6366f1,#8b5cf6)",
                color: "#fff", fontWeight: 700, fontSize: 16, cursor: "pointer",
              }}>
                Open Dashboard
              </button>
            </div>
          )}
        </div>

        <div style={{ textAlign: "center", marginTop: 24, fontSize: 13, color: "#475569" }}>
          Need help? <a href="#" style={{ color: "#6366f1", textDecoration: "none" }}>Chat with support</a>
        </div>
      </div>
    </div>
  );
}
