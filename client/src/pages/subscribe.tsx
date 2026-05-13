import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Youtube, Check, Loader2, Clock, Timer, Wallet, Copy, CheckCircle2, Landmark, MapPin, CreditCard, ShieldCheck, Zap, AlertCircle } from "lucide-react";
import { useState, useEffect } from "react";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { startTrial, useSubscription } from "@/hooks/use-subscription";
import { useAuth } from "@/hooks/use-auth";
import { useToast } from "@/hooks/use-toast";
import { useQuery } from "@tanstack/react-query";
import { apiRequest } from "@/lib/queryClient";

interface GeoPricing {
  countryCode: string;
  region: string;
  currency: string;
  amount: number;
  symbol: string;
  display: string;
  cryptoAmount: string;
  storiesAmount: number;
  storiesDisplay: string;
}

interface PaymentConfig {
  flutterwaveEnabled: boolean;
  paystackEnabled: boolean;
}

function TrialCountdown({ endsAt }: { endsAt: string }) {
  const [remaining, setRemaining] = useState(0);

  useEffect(() => {
    const update = () => {
      const ms = new Date(endsAt).getTime() - Date.now();
      setRemaining(Math.max(0, ms));
    };
    update();
    const interval = setInterval(update, 1000);
    return () => clearInterval(interval);
  }, [endsAt]);

  if (remaining <= 0) {
    return (
      <div className="bg-destructive/10 border border-destructive/30 rounded-xl p-5 text-center animate-fade-in-scale" data-testid="trial-expired-banner">
        <Clock className="w-7 h-7 text-destructive mx-auto mb-2" />
        <p className="font-bold text-destructive">Trial Expired</p>
        <p className="text-muted-foreground text-xs mt-1">Subscribe to continue using the platform.</p>
      </div>
    );
  }

  const minutes = Math.floor(remaining / 60000);
  const seconds = Math.floor((remaining % 60000) / 1000);

  return (
    <div className="bg-primary/10 border border-primary/30 rounded-xl p-5 text-center animate-fade-in-scale" data-testid="trial-countdown">
      <div className="w-20 h-20 mx-auto mb-3 rounded-full border-2 border-primary/40 ring-glow flex items-center justify-center bg-background">
        <div>
          <div className="text-2xl font-mono font-black text-primary tabular-stat" data-testid="text-countdown">
            {String(minutes).padStart(2, "0")}:{String(seconds).padStart(2, "0")}
          </div>
        </div>
      </div>
      <p className="font-semibold text-sm">Free Trial Active</p>
      <p className="text-muted-foreground text-xs mt-1">Time remaining to explore the full platform</p>
    </div>
  );
}

function FlutterwavePayButton({ pricing }: { pricing: GeoPricing | undefined }) {
  const [loading, setLoading] = useState(false);
  const { toast } = useToast();

  const handlePay = async () => {
    setLoading(true);
    try {
      const res = await apiRequest("POST", "/api/subscription/pay-with-flutterwave");
      const data = await res.json();
      if (data.url) {
        window.location.href = data.url;
      } else {
        toast({ title: "Could not start payment", description: data.message, variant: "destructive" });
      }
    } catch (err: any) {
      toast({ title: "Payment error", description: err.message, variant: "destructive" });
    } finally {
      setLoading(false);
    }
  };

  return (
    <Card className="card-lift gradient-border-primary">
      <CardHeader className="text-center pb-2">
        <CardTitle className="text-base flex items-center justify-center gap-2">
          <CreditCard className="w-4 h-4 text-primary" />
          Pay with Flutterwave
        </CardTitle>
        <p className="text-muted-foreground text-xs mt-1">Cards, mobile money, bank transfer & more</p>
      </CardHeader>
      <CardContent>
        <Button
          className="w-full btn-live font-semibold"
          size="lg"
          onClick={handlePay}
          disabled={loading}
          data-testid="button-pay-flutterwave"
        >
          {loading ? <Loader2 className="w-4 h-4 animate-spin mr-2" /> : <CreditCard className="w-4 h-4 mr-2" />}
          {loading ? "Redirecting…" : `Pay ${pricing?.display || "$5"}/month`}
        </Button>
        <p className="text-center text-muted-foreground text-[10px] mt-3 flex items-center justify-center gap-1">
          <ShieldCheck className="w-3 h-3" />
          Secure checkout via Flutterwave
        </p>
      </CardContent>
    </Card>
  );
}

function PaystackPayButton({ pricing }: { pricing: GeoPricing | undefined }) {
  const [loading, setLoading] = useState(false);
  const { toast } = useToast();

  const handlePay = async () => {
    setLoading(true);
    try {
      const res = await apiRequest("POST", "/api/subscription/pay-with-paystack");
      const data = await res.json();
      if (data.url) {
        window.location.href = data.url;
      } else {
        toast({ title: "Could not start payment", description: data.message, variant: "destructive" });
      }
    } catch (err: any) {
      toast({ title: "Payment error", description: err.message, variant: "destructive" });
    } finally {
      setLoading(false);
    }
  };

  return (
    <Card className="card-lift">
      <CardHeader className="text-center pb-2">
        <CardTitle className="text-base flex items-center justify-center gap-2">
          <CreditCard className="w-4 h-4 text-muted-foreground" />
          Pay with Paystack
        </CardTitle>
        <p className="text-muted-foreground text-xs mt-1">Cards, bank transfer, USSD & mobile money</p>
      </CardHeader>
      <CardContent>
        <Button
          className="w-full font-semibold"
          size="lg"
          variant="outline"
          onClick={handlePay}
          disabled={loading}
          data-testid="button-pay-paystack"
        >
          {loading ? <Loader2 className="w-4 h-4 animate-spin mr-2" /> : <CreditCard className="w-4 h-4 mr-2" />}
          {loading ? "Redirecting…" : `Pay ${pricing?.display || "$5"}/month`}
        </Button>
        <p className="text-center text-muted-foreground text-[10px] mt-3 flex items-center justify-center gap-1">
          <ShieldCheck className="w-3 h-3" />
          Popular in Nigeria, Ghana, Kenya & South Africa
        </p>
      </CardContent>
    </Card>
  );
}

const CRYPTO_WALLET = "0x6e5aac1641aa495d3cd2508f0704bcc70986e47b";

function CryptoPaymentCard({ pricing }: { pricing: GeoPricing | undefined }) {
  const [copied, setCopied] = useState(false);
  const [txHash, setTxHash] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const { toast } = useToast();

  const copyAddress = () => {
    navigator.clipboard.writeText(CRYPTO_WALLET);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const submitPayment = async () => {
    if (!txHash.trim()) {
      toast({ title: "Enter your transaction hash", variant: "destructive" });
      return;
    }
    setSubmitting(true);
    try {
      const res = await fetch("/api/subscription/crypto-payment", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ txHash: txHash.trim() }),
        credentials: "include",
      });
      if (res.ok) {
        setSubmitted(true);
        toast({ title: "Payment submitted!", description: "We'll verify and activate your account shortly." });
      } else {
        const d = await res.json().catch(() => ({}));
        toast({ title: "Failed to submit", description: d.message, variant: "destructive" });
      }
    } catch {
      toast({ title: "Something went wrong", variant: "destructive" });
    } finally {
      setSubmitting(false);
    }
  };

  if (submitted) {
    return (
      <Card className="animate-fade-in-scale">
        <CardContent className="pt-6 text-center">
          <CheckCircle2 className="w-10 h-10 text-green-500 mx-auto mb-3" />
          <h3 className="font-bold text-lg mb-1">Payment Submitted</h3>
          <p className="text-muted-foreground text-sm">Your crypto payment is being verified. Account will activate once confirmed.</p>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card className="card-lift">
      <CardHeader className="text-center pb-2">
        <CardTitle className="text-base flex items-center justify-center gap-2">
          <Wallet className="w-4 h-4 text-muted-foreground" />
          Pay with Crypto
        </CardTitle>
        <p className="text-muted-foreground text-xs mt-1">Send {pricing?.cryptoAmount || "$5"} USDC or USDT (ERC-20)</p>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="space-y-2">
          <Label className="text-xs text-muted-foreground">Wallet Address</Label>
          <div className="flex items-center gap-2">
            <code className="flex-1 text-[10px] bg-muted p-2.5 rounded-md break-all select-all" data-testid="text-crypto-address">
              {CRYPTO_WALLET}
            </code>
            <Button size="icon" variant="outline" onClick={copyAddress} data-testid="button-copy-address">
              {copied ? <CheckCircle2 className="w-4 h-4 text-green-500" /> : <Copy className="w-4 h-4" />}
            </Button>
          </div>
        </div>
        <div className="space-y-2">
          <Label htmlFor="txHash" className="text-xs text-muted-foreground">Transaction Hash (after sending)</Label>
          <Input id="txHash" placeholder="0x…" value={txHash} onChange={(e) => setTxHash(e.target.value)} data-testid="input-tx-hash" />
        </div>
        <Button className="w-full" onClick={submitPayment} disabled={submitting || !txHash.trim()} data-testid="button-submit-crypto">
          {submitting ? <Loader2 className="w-4 h-4 animate-spin mr-2" /> : <Wallet className="w-4 h-4 mr-2" />}
          {submitting ? "Submitting…" : "Submit Payment"}
        </Button>
        <p className="text-center text-muted-foreground text-[10px]">
          Ethereum (ERC-20) network only. Activated after on-chain verification.
        </p>
      </CardContent>
    </Card>
  );
}

function BankTransferCard({ pricing }: { pricing: GeoPricing | undefined }) {
  const [senderName, setSenderName] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const { toast } = useToast();

  const submitTransfer = async () => {
    if (!senderName.trim()) {
      toast({ title: "Enter the name you sent from", variant: "destructive" });
      return;
    }
    setSubmitting(true);
    try {
      const res = await fetch("/api/subscription/bank-transfer", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ senderName: senderName.trim() }),
        credentials: "include",
      });
      if (res.ok) {
        setSubmitted(true);
        toast({ title: "Transfer submitted!", description: "We'll verify and activate your account shortly." });
      } else {
        const d = await res.json().catch(() => ({}));
        toast({ title: "Failed to submit", description: d.message, variant: "destructive" });
      }
    } catch {
      toast({ title: "Something went wrong", variant: "destructive" });
    } finally {
      setSubmitting(false);
    }
  };

  if (submitted) {
    return (
      <Card className="animate-fade-in-scale">
        <CardContent className="pt-6 text-center">
          <CheckCircle2 className="w-10 h-10 text-green-500 mx-auto mb-3" />
          <h3 className="font-bold text-lg mb-1">Transfer Submitted</h3>
          <p className="text-muted-foreground text-sm">Your bank transfer is being verified. Account activates once confirmed.</p>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card className="card-lift">
      <CardHeader className="text-center pb-2">
        <CardTitle className="text-base flex items-center justify-center gap-2">
          <Landmark className="w-4 h-4 text-muted-foreground" />
          Bank Transfer — Nigeria
        </CardTitle>
        <p className="text-muted-foreground text-xs mt-1">Send NGN equivalent of {pricing?.display || "$5"} to the account below</p>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="bg-muted/60 rounded-lg p-4 space-y-2.5 text-sm">
          {[
            { label: "Bank", val: "United Bank for Africa (UBA)", testId: "text-bank-name" },
            { label: "Account No.", val: "2138950202", testId: "text-account-number", mono: true },
            { label: "Account Name", val: "Sunday Joseph Lucky", testId: "text-account-name" },
          ].map((row) => (
            <div key={row.label} className="flex items-center justify-between gap-2">
              <span className="text-muted-foreground text-xs">{row.label}</span>
              <span className={`font-medium text-xs ${row.mono ? "font-mono tabular-stat" : ""}`} data-testid={row.testId}>{row.val}</span>
            </div>
          ))}
        </div>
        <div className="space-y-2">
          <Label htmlFor="senderName" className="text-xs text-muted-foreground">Your name (as it appears on the transfer)</Label>
          <Input id="senderName" placeholder="Enter your full name" value={senderName} onChange={(e) => setSenderName(e.target.value)} data-testid="input-sender-name" />
        </div>
        <Button className="w-full" onClick={submitTransfer} disabled={submitting || !senderName.trim()} data-testid="button-submit-bank-transfer">
          {submitting ? <Loader2 className="w-4 h-4 animate-spin mr-2" /> : <Landmark className="w-4 h-4 mr-2" />}
          {submitting ? "Submitting…" : "I've Sent the Transfer"}
        </Button>
        <p className="text-center text-muted-foreground text-[10px]">Your subscription activates after we verify the transfer.</p>
      </CardContent>
    </Card>
  );
}

const REGION_LABELS: Record<string, string> = {
  africa: "Africa",
  asia: "Asia",
  south_america: "Latin America",
  europe: "Europe",
  north_america: "North America",
  oceania: "Oceania",
  default: "Standard",
};

const features = [
  "Unlimited YouTube Shorts uploads",
  "AI-powered SEO captions from video content",
  "Trend-aware title & description generation",
  "Auto-scheduling & cooldown management",
  "YouTube analytics dashboard",
  "Video vault with smart rotation",
];

export default function SubscribePage() {
  const [trialLoading, setTrialLoading] = useState(false);
  const { user } = useAuth();
  const { trialActive, trialEndsAt, trialExpired, trialStartedAt } = useSubscription();
  const { toast } = useToast();
  const { data: pricing } = useQuery<GeoPricing>({ queryKey: ["/api/geo-pricing"] });
  const { data: payConfig } = useQuery<PaymentConfig>({ queryKey: ["/api/payment/config"] });

  const handleStartTrial = async () => {
    setTrialLoading(true);
    try {
      await startTrial();
      toast({ title: "Trial started!", description: "You have 30 minutes to explore everything." });
    } catch (error: any) {
      toast({ title: "Could not start trial", description: error.message, variant: "destructive" });
    } finally {
      setTrialLoading(false);
    }
  };

  const hasUsedTrial = trialStartedAt !== null;
  const bothUnconfigured = payConfig && !payConfig.flutterwaveEnabled && !payConfig.paystackEnabled;

  return (
    <div className="min-h-screen w-full bg-background text-foreground flex flex-col items-center justify-center p-6 relative overflow-hidden">

      {/* Ambient orbs — purely decorative, don't affect layout */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -top-32 -right-32 w-96 h-96 rounded-full orb-drift"
        style={{ background: "radial-gradient(circle, rgba(220,38,38,0.08) 0%, transparent 70%)" }}
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -bottom-24 -left-24 w-80 h-80 rounded-full"
        style={{
          background: "radial-gradient(circle, rgba(220,38,38,0.05) 0%, transparent 70%)",
          animation: "orb-drift 13s ease-in-out infinite reverse",
        }}
      />

      <div className="max-w-md w-full space-y-5 relative z-10">

        {/* Header */}
        <div className="text-center animate-float-up stagger-1">
          <div className="flex items-center justify-center gap-2 mb-4">
            <div className="bg-primary p-2.5 rounded-xl shadow-lg">
              <Youtube className="w-6 h-6 text-primary-foreground" />
            </div>
          </div>
          <h1 className="text-2xl font-bold mb-2">
            Welcome{user?.firstName ? `, ${user.firstName}` : ""}!
          </h1>
          <p className="text-muted-foreground text-sm">
            {hasUsedTrial
              ? "Subscribe to unlock YouTube Shorts Automation for Creators."
              : "Try YouTube Shorts Automation for Creators free for 30 minutes!"}
          </p>
        </div>

        {/* Trial countdown */}
        {trialActive && trialEndsAt && (
          <div className="animate-float-up stagger-2">
            <TrialCountdown endsAt={trialEndsAt} />
          </div>
        )}

        {/* Trial expired */}
        {trialExpired && (
          <div className="bg-destructive/10 border border-destructive/30 rounded-xl p-4 text-center animate-fade-in-scale" data-testid="trial-expired-banner">
            <Clock className="w-6 h-6 text-destructive mx-auto mb-2" />
            <p className="font-bold text-destructive text-sm">Your Free Trial Has Ended</p>
            <p className="text-muted-foreground text-xs mt-1">Subscribe below to keep all features.</p>
          </div>
        )}

        {/* Start trial CTA */}
        {!hasUsedTrial && !trialActive && (
          <Card className="border-primary/30 animate-float-up stagger-2">
            <CardContent className="pt-6 text-center">
              <div className="w-14 h-14 mx-auto mb-3 rounded-full bg-primary/10 ring-glow flex items-center justify-center">
                <Timer className="w-7 h-7 text-primary" />
              </div>
              <h3 className="font-bold text-lg mb-1">Free 30-Minute Trial</h3>
              <p className="text-muted-foreground text-sm mb-4">
                Test everything — upload a video, see AI captions, explore the full dashboard. No card needed.
              </p>
              <Button className="w-full" size="lg" onClick={handleStartTrial} disabled={trialLoading} data-testid="button-start-trial">
                {trialLoading ? <Loader2 className="w-4 h-4 animate-spin mr-2" /> : <Zap className="w-4 h-4 mr-2" />}
                {trialLoading ? "Starting…" : "Start Free Trial"}
              </Button>
            </CardContent>
          </Card>
        )}

        {/* Pricing card */}
        <Card className="animate-float-up stagger-3">
          <CardHeader className="text-center pb-2">
            <CardTitle className="text-base">YouTube Shorts Automation — Monthly</CardTitle>
            <div className="flex items-baseline justify-center gap-1 mt-3">
              <span className="text-5xl font-black tabular-stat" data-testid="text-subscription-price">
                {pricing?.display || "$5"}
              </span>
              <span className="text-muted-foreground text-sm">/month</span>
            </div>
            {pricing && (
              <div className="flex items-center justify-center gap-1 mt-2">
                <MapPin className="w-3 h-3 text-muted-foreground" />
                <span className="text-xs text-muted-foreground" data-testid="text-region-label">
                  Pricing for {REGION_LABELS[pricing.region] || "your region"}
                </span>
              </div>
            )}
          </CardHeader>
          <CardContent>
            <ul className="space-y-2.5 mb-4">
              {features.map((feature, i) => (
                <li key={i} className={`flex items-start gap-2.5 text-sm animate-float-up stagger-${Math.min(i + 1, 6)}`}>
                  <Check className="w-4 h-4 text-primary mt-0.5 shrink-0" />
                  <span>{feature}</span>
                </li>
              ))}
            </ul>
            <p className="text-center text-muted-foreground text-xs border-t border-border pt-3">
              Choose a payment method below
            </p>
          </CardContent>
        </Card>

        {/* Payment provider warning if neither is configured */}
        {bothUnconfigured && (
          <div className="flex items-start gap-2.5 bg-amber-500/10 border border-amber-500/30 rounded-lg p-3 text-sm animate-fade-in-scale">
            <AlertCircle className="w-4 h-4 text-amber-500 shrink-0 mt-0.5" />
            <p className="text-amber-700 dark:text-amber-400 text-xs">
              Card payment gateways are not yet configured. Use Crypto or Bank Transfer below, or contact support.
            </p>
          </div>
        )}

        {/* Payment methods */}
        <div className="space-y-4">
          {(payConfig?.flutterwaveEnabled ?? true) && (
            <div className="animate-float-up stagger-4">
              <FlutterwavePayButton pricing={pricing} />
            </div>
          )}
          {(payConfig?.paystackEnabled ?? true) && (
            <div className="animate-float-up stagger-5">
              <PaystackPayButton pricing={pricing} />
            </div>
          )}
          <div className="animate-float-up stagger-5">
            <CryptoPaymentCard pricing={pricing} />
          </div>
          <div className="animate-float-up stagger-6">
            <BankTransferCard pricing={pricing} />
          </div>
        </div>

        {/* Footer links */}
        <div className="text-center space-y-1 animate-float-up stagger-6">
          <div className="flex items-center justify-center gap-4">
            <a href="/privacy" className="text-xs text-muted-foreground hover:text-foreground transition-colors">Privacy Policy</a>
            <a href="/terms" className="text-xs text-muted-foreground hover:text-foreground transition-colors">Terms of Service</a>
          </div>
          <a href="/api/logout" className="text-xs text-muted-foreground hover:text-foreground transition-colors block">Sign out</a>
        </div>

      </div>
    </div>
  );
}
