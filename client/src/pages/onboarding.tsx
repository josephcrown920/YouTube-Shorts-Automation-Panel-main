import { useState, useEffect, useRef } from "react";
const PRICING = {
US: { label: "United States", currency: "USD", symbol: "$", starter: 19, pro: 49, enterpris
GB: { label: "United Kingdom", currency: "GBP", symbol: "£", starter: 15, pro: 39, enterpri
IN: { label: "India", currency: "INR", symbol: "₹", starter: 799, pro: 1999, enterprise: 49
BR: { label: "Brazil", currency: "BRL", symbol: "R$", starter: 49, pro: 129, enterprise: 34
DE: { label: "Germany", currency: "EUR", symbol: "€", starter: 17, pro: 45, enterprise: 119
AU: { label: "Australia", currency: "AUD", symbol: "A$", starter: 27, pro: 69, enterprise:
DEFAULT: { label: "Global", currency: "USD", symbol: "$", starter: 19, pro: 49, enterprise:
};
const STEPS = [
{ id: 1, title: "Create Google Cloud Project", icon: " ", tooltip: "A project is your work
{ id: 2, title: "Enable YouTube Data API", icon: " ", tooltip: "This API lets your app acc
{ id: 3, title: "Generate OAuth Credentials", icon: " ", tooltip: "Credentials (Client ID
{ id: 4, title: "Save Your Credentials", icon: " ", tooltip: "We encrypt and store these s
{ id: 5, title: "Choose Your Plan", icon: " ", tooltip: "Pricing is auto-adjusted to your
];
function Tooltip({ text, visible }) {
return (
<div style={{
position: "absolute", bottom: "calc(100% + 10px)", left: "50%",
transform: `translateX(-50%) scale(${visible ? 1 : 0.85})`,
background: "#0f172a", color: "#e2e8f0", padding: "8px 14px",
borderRadius: 8, fontSize: 12, width: 240, textAlign: "center",
boxShadow: "0 8px 32px rgba(0,0,0,0.4)", zIndex: 100,
opacity: visible ? 1 : 0, transition: "all 0.2s ease",
border: "1px solid #334155", lineHeight: 1.5, pointerEvents: "none"
}}>
{text}
<div style={{
position: "absolute", top: "100%", left: "50%",
transform: "translateX(-50%)", width: 0, height: 0,
borderLeft: "6px solid transparent", borderRight: "6px solid transparent",
borderTop: "6px solid #334155"
}} />
</div>
);
}
function StepBadge({ step, active, completed }) {
return (
<div style={{
width: 40, height: 40, borderRadius: "50%", display: "flex",
alignItems: "center", justifyContent: "center", fontSize: 14,
fontWeight: 700, flexShrink: 0,
background: completed ? "linear-gradient(135deg,#10b981,#059669)" : active ? "linear-gr
color: completed || active ? "#fff" : "#64748b",
border: `2px solid ${completed ? "#10b981" : active ? "#6366f1" : "#334155"}`,
boxShadow: active ? "0 0 20px rgba(99,102,241,0.4)" : "none",
transition: "all 0.3s ease"
}}>
{completed ? "✓" : step}
</div>
);
}
function Step1({ onNext }) {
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
Every Google API integration needs a Cloud project. Think of it as your app's home on
</p>
<div style={{ marginBottom: 16 }}>
<label style={{ display: "block", color: "#cbd5e1", fontSize: 13, marginBottom: 6 }}>
<input
value={projectName}
onChange={e => setProjectName(e.target.value)}
style={{
width: "100%", padding: "10px 14px", background: "#0f172a",
border: "1px solid #334155", borderRadius: 8, color: "#e2e8f0",
fontSize: 14, outline: "none", boxSizing: "border-box"
}}
/>
</div>
{!done ? (
<button onClick={simulate} disabled={loading} style={{
width: "100%", padding: "12px", borderRadius: 8, border: "none",
background: loading ? "#334155" : "linear-gradient(135deg,#6366f1,#8b5cf6)",
color: "#fff", fontWeight: 700, fontSize: 15, cursor: loading ? "wait" : "pointer",
transition: "all 0.2s"
}}>
{loading ? " </button>
Creating project on Google Cloud..." : " Create Project"}
) : (
<div>
<div style={{
background: "rgba(16,185,129,0.1)", border: "1px solid #10b981",
borderRadius: 8, padding: 14, marginBottom: 16, color: "#10b981", fontSize: 14
}}>
Project <strong>"{projectName}"</strong> created successfully! Project ID: <co
</div>
<button onClick={onNext} style={{
width: "100%", padding: "12px", borderRadius: 8, border: "none",
background: "linear-gradient(135deg,#10b981,#059669)",
color: "#fff", fontWeight: 700, fontSize: 15, cursor: "pointer"
}}>Continue →</button>
</div>
)}
<p style={{ fontSize: 12, color: "#475569", marginTop: 12, textAlign: "center" }}>
Or{" "}
<a href="https://console.cloud.google.com/projectcreate" target="_blank" rel="norefer
style={{ color: "#6366f1" }}>open Google Console manually</a> if you prefer
</p>
</div>
);
}
function Step2({ onNext }) {
const [loading, setLoading] = useState(false);
const [done, setDone] = useState(false);
const simulate = () => {
setLoading(true);
setTimeout(() => { setLoading(false); setDone(true); }, 2000);
};
return (
<div>
<p style={{ color: "#94a3b8", marginBottom: 24, lineHeight: 1.7 }}>
The YouTube Data API v3 allows your app to search, retrieve, and manage YouTube conte
</p>
<div style={{
background: "#0f172a", border: "1px solid #334155", borderRadius: 8,
padding: 14, marginBottom: 20, fontSize: 13, color: "#94a3b8"
}}>
<div style={{ display: "flex", justifyContent: "space-between", marginBottom: 8 }}>
<span>API:</span><strong style={{ color: "#e2e8f0" }}>YouTube Data API v3</strong>
</div>
<div style={{ display: "flex", justifyContent: "space-between", marginBottom: 8 }}>
<span>Quota:</span><strong style={{ color: "#e2e8f0" }}>10,000 units/day (free)</st
</div>
<div style={{ display: "flex", justifyContent: "space-between" }}>
<span>Billing required:</span><strong style={{ color: "#10b981" }}>No (within quota
</div>
</div>
{!done ? (
<button onClick={simulate} disabled={loading} style={{
width: "100%", padding: "12px", borderRadius: 8, border: "none",
background: loading ? "#334155" : "linear-gradient(135deg,#6366f1,#8b5cf6)",
color: "#fff", fontWeight: 700, fontSize: 15, cursor: loading ? "wait" : "pointer"
}}>
{loading ? " </button>
Enabling API..." : " Enable YouTube Data API"}
) : (
<div>
<div style={{ background: "rgba(16,185,129,0.1)", border: "1px solid #10b981", bord
YouTube Data API v3 is now enabled on your project.
</div>
<button onClick={onNext} style={{ width: "100%", padding: "12px", borderRadius: 8,
Continue →
</button>
</div>
)}
</div>
);
}
function Step3({ onNext, setCreds }) {
const [loading, setLoading] = useState(false);
const [creds, setCredsLocal] = useState(null);
const simulate = () => {
setLoading(true);
setTimeout(() => {
const c = {
clientId: `${Math.random().toString(36).slice(2,12)}.apps.googleusercontent.com`,
clientSecret: `GOCSPX-${Math.random().toString(36).slice(2,18).toUpperCase()}`
};
setCredsLocal(c);
setCreds(c);
setLoading(false);
}, 2500);
};
return (
<div>
<p style={{ color: "#94a3b8", marginBottom: 24, lineHeight: 1.7 }}>
OAuth 2.0 credentials let your app securely authenticate users via their Google accou
</p>
{!creds ? (
<button onClick={simulate} disabled={loading} style={{
width: "100%", padding: "12px", borderRadius: 8, border: "none",
background: loading ? "#334155" : "linear-gradient(135deg,#6366f1,#8b5cf6)",
color: "#fff", fontWeight: 700, fontSize: 15, cursor: loading ? "wait" : "pointer"
}}>
{loading ? " </button>
Generating credentials..." : " Generate OAuth Credentials"}
) : (
<div>
<div style={{ background: "#0f172a", border: "1px solid #334155", borderRadius: 8,
<div style={{ marginBottom: 10 }}>
<div style={{ color: "#64748b", marginBottom: 4 }}>Client ID</div>
<code style={{ color: "#a5f3fc", wordBreak: "break-all" }}>{creds.clientId}</co
</div>
<div>
<div style={{ color: "#64748b", marginBottom: 4 }}>Client Secret</div>
<code style={{ color: "#fbbf24", wordBreak: "break-all" }}>{creds.clientSecret}
</div>
</div>
<div style={{ background: "rgba(251,191,36,0.1)", border: "1px solid #fbbf24", bord
Copy these now — you won't see the secret again. We'll store them encrypted in
</div>
<button onClick={onNext} style={{ width: "100%", padding: "12px", borderRadius: 8,
Continue →
</button>
</div>
)}
</div>
);
}
function Step4({ onNext, creds }) {
const [saving, setSaving] = useState(false);
const [saved, setSaved] = useState(false);
const save = () => {
setSaving(true);
setTimeout(() => { setSaving(false); setSaved(true); }, 1800);
};
return (
<div>
</p>
<p style={{ color: "#94a3b8", marginBottom: 24, lineHeight: 1.7 }}>
Your credentials are encrypted with AES-256 before storage. We use environment variab
<div style={{ background: "#0f172a", border: "1px solid #334155", borderRadius: 8, padd
<div style={{ color: "#6366f1", marginBottom: 6 }}># .env (auto-generated, git-ignore
<div>GOOGLE_CLIENT_ID=<span style={{ color: "#a5f3fc" }}>{creds?.clientId || "...your
<div>GOOGLE_CLIENT_SECRET=<span style={{ color: "#fbbf24" }}>{"*".repeat(24)}</span><
<div>GOOGLE_REDIRECT_URI=<span style={{ color: "#86efac" }}>https://yourapp.com/auth/
</div>
{!saved ? (
<button onClick={save} disabled={saving} style={{
width: "100%", padding: "12px", borderRadius: 8, border: "none",
background: saving ? "#334155" : "linear-gradient(135deg,#6366f1,#8b5cf6)",
color: "#fff", fontWeight: 700, fontSize: 15, cursor: saving ? "wait" : "pointer"
}}>
{saving ? " </button>
Encrypting & saving..." : " Save Credentials Securely"}
) : (
<div>
<div style={{ background: "rgba(16,185,129,0.1)", border: "1px solid #10b981", bord
Credentials saved with AES-256 encryption. Your .env is gitignored automatical
</div>
<button onClick={onNext} style={{ width: "100%", padding: "12px", borderRadius: 8,
Continue to Pricing →
</button>
</div>
)}
</div>
);
}
function Step5({ region, setRegion }) {
const [detecting, setDetecting] = useState(true);
const [selected, setSelected] = useState(null);
useEffect(() => {
setTimeout(() => {
// Simulate geolocation detection
const detected = "US";
setRegion(detected);
setDetecting(false);
}, 1600);
}, []);
const pricing = PRICING[region] || PRICING.DEFAULT;
const plans = [
{ name: "Starter", price: pricing.starter, features: ["5 API calls/sec", "10k quota/day",
{ name: "Pro", price: pricing.pro, features: ["50 API calls/sec", "100k quota/day", "Prio
{ name: "Enterprise", price: pricing.enterprise, features: ["Unlimited", "Custom quota",
];
if (detecting) return (
<div style={{ textAlign: "center", padding: "40px 0" }}>
<div style={{ fontSize: 40, marginBottom: 16 }}> </div>
<p style={{ color: "#94a3b8" }}>Detecting your location for local pricing...</p>
<div style={{ display: "flex", justifyContent: "center", gap: 6, marginTop: 16 }}>
{[0,1,2].map(i => (
<div key={i} style={{
width: 8, height: 8, borderRadius: "50%", background: "#6366f1",
animation: `bounce 1s ${i * 0.2}s infinite`,
}} />
))}
</div>
</div>
<style>{`@keyframes bounce{0%,100%{transform:translateY(0)}50%{transform:translateY(-8p
);
return (
<div>
<div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 8 }}>
<span style={{ fontSize: 18 }}> </span>
<span style={{ color: "#94a3b8", fontSize: 13 }}>Detected region: <strong style={{ co
<select
value={region}
onChange={e => setRegion(e.target.value)}
style={{ marginLeft: "auto", background: "#0f172a", border: "1px solid #334155", co
>
{Object.entries(PRICING).filter(([k]) => k !== "DEFAULT").map(([code, val]) => (
<option key={code} value={code}>{val.label}</option>
))}
</select>
</div>
<div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr", gap: 10, marginTop:
{plans.map((plan, i) => (
<div
key={plan.name}
onClick={() => setSelected(i)}
style={{
border: `2px solid ${selected === i ? "#6366f1" : i === 1 ? "#334155" : "#1e293
borderRadius: 10, padding: 14, cursor: "pointer",
background: selected === i ? "rgba(99,102,241,0.1)" : i === 1 ? "rgba(99,102,24
transition: "all 0.2s", position: "relative"
}}
>
{i === 1 && <div style={{ position: "absolute", top: -10, left: "50%", transform:
<div style={{ fontSize: 14, fontWeight: 700, color: "#e2e8f0", marginBottom: 6 }}
<div style={{ fontSize: 20, fontWeight: 800, color: "#6366f1" }}>{pricing.symbol}
<div style={{ marginTop: 10 }}>
{plan.features.map(f => (
<div key={f} style={{ fontSize: 11, color: "#94a3b8", marginBottom: 4 }}>✓ {f
))}
</div>
</div>
))}
</div>
{selected !== null && (
<button style={{
width: "100%", marginTop: 16, padding: "12px", borderRadius: 8, border: "none",
background: "linear-gradient(135deg,#6366f1,#8b5cf6)",
color: "#fff", fontWeight: 700, fontSize: 15, cursor: "pointer"
}}>
Start with {plans[selected].name} — {pricing.symbol}{plans[selected].price}/{pri
</button>
)}
</div>
);
}
export default function OnboardingFlow() {
const [currentStep, setCurrentStep] = useState(1);
const [completedSteps, setCompletedSteps] = useState([]);
const [tooltipVisible, setTooltipVisible] = useState(null);
const [creds, setCreds] = useState(null);
const [region, setRegion] = useState("US");
const completeAndNext = (step) => {
setCompletedSteps(prev => [...prev, step]);
setCurrentStep(step + 1);
};
const renderStepContent = () => {
switch (currentStep) {
case 1: return <Step1 onNext={() => completeAndNext(1)} />;
case 2: return <Step2 onNext={() => completeAndNext(2)} />;
case 3: return <Step3 onNext={() => completeAndNext(3)} setCreds={setCreds} />;
case 4: return <Step4 onNext={() => completeAndNext(4)} creds={creds} />;
case 5: return <Step5 region={region} setRegion={setRegion} />;
default: return null;
}
};
const allDone = completedSteps.length === 5;
return (
<div style={{
minHeight: "100vh", background: "#020617",
fontFamily: "'DM Sans', system-ui, sans-serif",
display: "flex", alignItems: "flex-start", justifyContent: "center",
padding: "40px 16px"
}}>
<style>{`
@import url('https://fonts.googleapis.com/css2?family=DM+Sans:wght@400;500;700;800&fa
* { box-sizing: border-box; }
::-webkit-scrollbar { width: 4px; } ::-webkit-scrollbar-track { background: #0f172a;
`}</style>
<div style={{ width: "100%", maxWidth: 560 }}>
{/* Header */}
<div style={{ textAlign: "center", marginBottom: 40 }}>
<div style={{ fontSize: 13, letterSpacing: 3, color: "#6366f1", textTransform: "upp
<h1 style={{ fontSize: 32, fontWeight: 800, color: "#f1f5f9", margin: 0, lineHeight
Connect in <span style={{ background: "linear-gradient(135deg,#6366f1,#a78bfa)",
</h1>
<p style={{ color: "#64748b", marginTop: 10, fontSize: 14 }}>No developer experienc
</div>
{/* Step Tracker */}
<div style={{ display: "flex", alignItems: "center", marginBottom: 32 }}>
{STEPS.map((step, idx) => (
<div key={step.id} style={{ display: "flex", alignItems: "center", flex: idx < ST
<div
style={{ position: "relative", display: "flex", flexDirection: "column", alig
onMouseEnter={() => setTooltipVisible(step.id)}
onMouseLeave={() => setTooltipVisible(null)}
>
<Tooltip text={step.tooltip} visible={tooltipVisible === step.id} />
<StepBadge step={step.id} active={currentStep === step.id} completed={complet
<span style={{ fontSize: 10, color: currentStep === step.id ? "#a5b4fc" : com
{step.icon} {step.title.split(" ")[0]}
</span>
</div>
{idx < STEPS.length - 1 && (
<div style={{ flex: 1, height: 2, margin: "0 6px", marginBottom: 24, backgrou
)}
</div>
))}
</div>
{/* Current Step Card */}
<div style={{
background: "#0f172a", border: "1px solid #1e293b",
borderRadius: 16, padding: 28,
boxShadow: "0 24px 64px rgba(0,0,0,0.4), inset 0 1px 0 rgba(255,255,255,0.05)"
}}>
{!allDone ? (
<>
<div style={{ display: "flex", alignItems: "center", gap: 12, marginBottom: 20
<span style={{ fontSize: 24 }}>{STEPS[currentStep - 1]?.icon}</span>
<div>
<div style={{ fontSize: 11, color: "#6366f1", letterSpacing: 2, textTransfo
<h2 style={{ margin: 0, fontSize: 20, fontWeight: 700, color: "#f1f5f9" }}>
</div>
</div>
{renderStepContent()}
</>
) : (
<div style={{ textAlign: "center", padding: "20px 0" }}>
<div style={{ fontSize: 56, marginBottom: 16 }}> </div>
<h2 style={{ color: "#f1f5f9", fontSize: 24, marginBottom: 8 }}>You're all set!
<p style={{ color: "#94a3b8" }}>Google OAuth is configured, credentials are sav
<button style={{
marginTop: 20, padding: "14px 32px", borderRadius: 10, border: "none",
background: "linear-gradient(135deg,#6366f1,#8b5cf6)",
color: "#fff", fontWeight: 700, fontSize: 16, cursor: "pointer"
}}>
Open Dashboard
</button>
</div>
)}
</div>
{/* Support Footer */}
<div style={{ textAlign: "center", marginTop: 24, fontSize: 13, color: "#475569" }}>
Need help? <a href="#" style={{ color: "#6366f1", textDecoration: "none" }}>Chat wi
</div>
</div>
</div>
);
}