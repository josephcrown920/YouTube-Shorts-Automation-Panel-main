import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Youtube, Check, Loader2, Clock, Timer, Wallet, Copy, CheckCircle2, Landmark, MapPin, CreditCard } from "lucide-react";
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
      <div className="bg-destructive/10 border border-destructive/30 rounded-md p-4 text-center" data-testid="trial-expired-banner">
        <Clock className="w-6 h-6 text-destructive mx-auto mb-2" />
        <p className="font-bold text-destructive text-sm">Trial Expired</p>
        <p className="text-muted-foreground text-xs mt-1">Subscribe to continue using the platform.</p>
      </div>
    );
  }

  const minutes = Math.floor(remaining / 60000);
  const seconds = Math.floor((remaining % 60000) / 1000);

  return (
    <div className="bg-primary/10 border border-primary/30 rounded-md p-4 text-center" data-testid="trial-countdown">
      <Timer className="w-6 h-6 text-primary mx-auto mb-2" />
      <p className="font-bold text-sm">Free Trial Active</p>
      <div className="text-3xl font-mono font-black text-primary mt-2" data-testid="text-countdown">
        {String(minutes).padStart(2, "0")}:{String(seconds).padStart(2, "0")}
      </div>
      <p className="text-muted-foreground text-xs mt-2">Time remaining to test the app</p>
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
    } catch {
      toast({ title: "Something went wrong", variant: "destructive" });
    } finally {
      setLoading(false);
    }
  };

  return (
    <Card>
      <CardHeader className="text-center pb-2">
        <CardTitle className="text-lg flex items-center justify-center gap-2">
          <CreditCard className="w-5 h-5" />
          Pay with Flutterwave
        </CardTitle>
        <p className="text-muted-foreground text-xs mt-1">
          Cards, mobile money, bank transfer & more
        </p>
      </CardHeader>
      <CardContent>
        <Button
          className="w-full btn-live"
          size="lg"
          onClick={handlePay}
          disabled={loading}
          data-testid="button-pay-flutterwave"
        >
          {loading ? (
            <Loader2 className="w-4 h-4 animate-spin mr-2" />
          ) : (
            <CreditCard className="w-4 h-4 mr-2" />
          )}
          {loading ? "Redirecting..." : `Pay ${pricing?.display || "$5"}/month`}
        </Button>
        <p className="text-center text-muted-foreground text-[10px] mt-3">
          Secure payment via Flutterwave. Supports cards, mobile money, USSD, and bank transfers.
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
    } catch {
      toast({ title: "Something went wrong", variant: "destructive" });
    } finally {
      setLoading(false);
    }
  };

  return (
    <Card>
      <CardHeader className="text-center pb-2">
        <CardTitle className="text-lg flex items-center justify-center gap-2">
          <CreditCard className="w-5 h-5" />
          Pay with Paystack
        </CardTitle>
        <p className="text-muted-foreground text-xs mt-1">
          Cards, bank transfer, USSD & mobile money
        </p>
      </CardHeader>
      <CardContent>
        <Button
          className="w-full"
          size="lg"
          variant="outline"
          onClick={handlePay}
          disabled={loading}
          data-testid="button-pay-paystack"
        >
          {loading ? (
            <Loader2 className="w-4 h-4 animate-spin mr-2" />
          ) : (
            <CreditCard className="w-4 h-4 mr-2" />
          )}
          {loading ? "Redirecting..." : `Pay ${pricing?.display || "$5"}/month`}
        </Button>
        <p className="text-center text-muted-foreground text-[10px] mt-3">
          Secure payment via Paystack. Popular in Nigeria, Ghana, Kenya & South Africa.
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
      });
      if (res.ok) {
        setSubmitted(true);
        toast({ title: "Payment submitted!", description: "We'll verify and activate your account shortly." });
      } else {
        toast({ title: "Failed to submit", variant: "destructive" });
      }
    } catch {
      toast({ title: "Something went wrong", variant: "destructive" });
    } finally {
      setSubmitting(false);
    }
  };

  if (submitted) {
    return (
      <Card>
        <CardContent className="pt-6 text-center">
          <CheckCircle2 className="w-10 h-10 text-green-500 mx-auto mb-3" />
          <h3 className="font-bold text-lg mb-1">Payment Submitted</h3>
          <p className="text-muted-foreground text-sm">
            Your crypto payment is being verified. Your account will be activated once confirmed.
          </p>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card>
      <CardHeader className="text-center pb-2">
        <CardTitle className="text-lg flex items-center justify-center gap-2">
          <Wallet className="w-5 h-5" />
          Pay with Crypto
        </CardTitle>
        <p className="text-muted-foreground text-xs mt-1">Send {pricing?.cryptoAmount || "$5"} in USDC or USDT to the address below</p>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="space-y-2">
          <Label className="text-xs text-muted-foreground">USDC / USDT Wallet Address (ERC-20)</Label>
          <div className="flex items-center gap-2">
            <code className="flex-1 text-xs bg-muted p-2.5 rounded-md break-all select-all" data-testid="text-crypto-address">
              {CRYPTO_WALLET}
            </code>
            <Button
              size="icon"
              variant="outline"
              onClick={copyAddress}
              data-testid="button-copy-address"
            >
              {copied ? <CheckCircle2 className="w-4 h-4 text-green-500" /> : <Copy className="w-4 h-4" />}
            </Button>
          </div>
        </div>

        <div className="space-y-2">
          <Label htmlFor="txHash" className="text-xs text-muted-foreground">Transaction Hash (after sending)</Label>
          <Input
            id="txHash"
            placeholder="0x..."
            value={txHash}
            onChange={(e) => setTxHash(e.target.value)}
            data-testid="input-tx-hash"
          />
        </div>

        <Button
          className="w-full"
          onClick={submitPayment}
          disabled={submitting || !txHash.trim()}
          data-testid="button-submit-crypto"
        >
          {submitting ? (
            <Loader2 className="w-4 h-4 animate-spin mr-2" />
          ) : (
            <Wallet className="w-4 h-4 mr-2" />
          )}
          {submitting ? "Submitting..." : "Submit Payment"}
        </Button>

        <p className="text-center text-muted-foreground text-[10px]">
          Send exactly {pricing?.cryptoAmount || "$5"} in USDC or USDT on Ethereum (ERC-20) network. Your subscription will be activated after verification.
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
      });
      if (res.ok) {
        setSubmitted(true);
        toast({ title: "Transfer submitted!", description: "We'll verify and activate your account shortly." });
      } else {
        toast({ title: "Failed to submit", variant: "destructive" });
      }
    } catch {
      toast({ title: "Something went wrong", variant: "destructive" });
    } finally {
      setSubmitting(false);
    }
  };

  if (submitted) {
    return (
      <Card>
        <CardContent className="pt-6 text-center">
          <CheckCircle2 className="w-10 h-10 text-green-500 mx-auto mb-3" />
          <h3 className="font-bold text-lg mb-1">Transfer Submitted</h3>
          <p className="text-muted-foreground text-sm">
            Your bank transfer is being verified. Your account will be activated once confirmed.
          </p>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card>
      <CardHeader className="text-center pb-2">
        <CardTitle className="text-lg flex items-center justify-center gap-2">
          <Landmark className="w-5 h-5" />
          Bank Transfer (Nigeria)
        </CardTitle>
        <p className="text-muted-foreground text-xs mt-1">Send NGN equivalent of {pricing?.display || "$5"} to the account below</p>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="space-y-3">
          <div className="flex items-center justify-between gap-2 text-sm">
            <span className="text-muted-foreground">Bank:</span>
            <span className="font-medium" data-testid="text-bank-name">United Bank for Africa (UBA)</span>
          </div>
          <div className="flex items-center justify-between gap-2 text-sm">
            <span className="text-muted-foreground">Account Number:</span>
            <span className="font-medium font-mono" data-testid="text-account-number">2138950202</span>
          </div>
          <div className="flex items-center justify-between gap-2 text-sm">
            <span className="text-muted-foreground">Account Name:</span>
            <span className="font-medium" data-testid="text-account-name">Sunday Joseph Lucky</span>
          </div>
        </div>

        <div className="space-y-2">
          <Label htmlFor="senderName" className="text-xs text-muted-foreground">Your name (as it appears on the transfer)</Label>
          <Input
            id="senderName"
            placeholder="Enter your full name"
            value={senderName}
            onChange={(e) => setSenderName(e.target.value)}
            data-testid="input-sender-name"
          />
        </div>

        <Button
          className="w-full"
          onClick={submitTransfer}
          disabled={submitting || !senderName.trim()}
          data-testid="button-submit-bank-transfer"
        >
          {submitting ? (
            <Loader2 className="w-4 h-4 animate-spin mr-2" />
          ) : (
            <Landmark className="w-4 h-4 mr-2" />
          )}
          {submitting ? "Submitting..." : "I've Sent the Transfer"}
        </Button>

        <p className="text-center text-muted-foreground text-[10px]">
          Your subscription will be activated after we verify the transfer.
        </p>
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

export default function SubscribePage() {
  const [trialLoading, setTrialLoading] = useState(false);
  const { user } = useAuth();
  const { trialActive, trialEndsAt, trialExpired, trialStartedAt } = useSubscription();
  const { toast } = useToast();
  const { data: pricing } = useQuery<GeoPricing>({ queryKey: ["/api/geo-pricing"] });

  const handleStartTrial = async () => {
    setTrialLoading(true);
    try {
      await startTrial();
      toast({ title: "Trial started!", description: "You have 30 minutes to try the app." });
    } catch (error: any) {
      toast({ title: "Could not start trial", description: error.message, variant: "destructive" });
    } finally {
      setTrialLoading(false);
    }
  };

  const hasUsedTrial = trialStartedAt !== null;

  const features = [
    "Unlimited YouTube Shorts uploads",
    "AI-powered SEO captions from video content",
    "Trend-aware title & description generation",
    "Auto-scheduling & cooldown management",
    "YouTube analytics dashboard",
    "Video vault with smart rotation",
  ];

  return (
    <div className="min-h-screen w-full bg-background text-foreground flex flex-col items-center justify-center p-6">
      <div className="max-w-md w-full space-y-6">
        <div className="text-center">
          <div className="flex items-center justify-center gap-2 mb-4">
            <div className="bg-primary p-2 rounded-md">
              <Youtube className="w-6 h-6 text-primary-foreground" />
            </div>
          </div>
          <h1 className="text-2xl font-bold mb-2">
            Welcome, {user?.firstName || "there"}!
          </h1>
          <p className="text-muted-foreground text-sm">
            {hasUsedTrial
              ? "Subscribe to unlock YouTube Shorts Automation for Creators."
              : "Try YouTube Shorts Automation for Creators free for 30 minutes!"}
          </p>
        </div>

        {trialActive && trialEndsAt && (
          <TrialCountdown endsAt={trialEndsAt} />
        )}

        {trialExpired && (
          <div className="bg-destructive/10 border border-destructive/30 rounded-md p-4 text-center" data-testid="trial-expired-banner">
            <Clock className="w-6 h-6 text-destructive mx-auto mb-2" />
            <p className="font-bold text-destructive text-sm">Your Free Trial Has Ended</p>
            <p className="text-muted-foreground text-xs mt-1">Subscribe below to keep using all features.</p>
          </div>
        )}

        {!hasUsedTrial && !trialActive && (
          <Card className="border-primary/30">
            <CardContent className="pt-6 text-center">
              <Timer className="w-10 h-10 text-primary mx-auto mb-3" />
              <h3 className="font-bold text-lg mb-1">Free 30-Minute Trial</h3>
              <p className="text-muted-foreground text-sm mb-4">
                Test everything - upload a video, see AI captions, and explore the full dashboard. No credit card needed.
              </p>
              <Button
                className="w-full"
                size="lg"
                onClick={handleStartTrial}
                disabled={trialLoading}
                data-testid="button-start-trial"
              >
                {trialLoading ? (
                  <Loader2 className="w-4 h-4 animate-spin mr-2" />
                ) : (
                  <Timer className="w-4 h-4 mr-2" />
                )}
                {trialLoading ? "Starting..." : "Start Free Trial"}
              </Button>
            </CardContent>
          </Card>
        )}

        <Card>
          <CardHeader className="text-center pb-2">
            <CardTitle className="text-lg">YouTube Shorts Automation - Monthly</CardTitle>
            <div className="flex items-baseline justify-center gap-1 mt-2">
              <span className="text-4xl font-bold">{pricing?.display || "$5"}</span>
              <span className="text-muted-foreground text-sm">/month</span>
            </div>
            {pricing && pricing.region !== "default" && pricing.region !== "north_america" && (
              <div className="flex items-center justify-center gap-1 mt-1">
                <MapPin className="w-3 h-3 text-muted-foreground" />
                <span className="text-xs text-muted-foreground">{REGION_LABELS[pricing.region] || pricing.region} pricing</span>
              </div>
            )}
          </CardHeader>
          <CardContent>
            <ul className="space-y-3 mb-4">
              {features.map((feature, i) => (
                <li key={i} className="flex items-start gap-2 text-sm">
                  <Check className="w-4 h-4 text-primary mt-0.5 shrink-0" />
                  <span>{feature}</span>
                </li>
              ))}
            </ul>
            <p className="text-center text-muted-foreground text-xs">
              Choose a payment method below to subscribe
            </p>
          </CardContent>
        </Card>

        <FlutterwavePayButton pricing={pricing} />

        <PaystackPayButton pricing={pricing} />

        <CryptoPaymentCard pricing={pricing} />

        <BankTransferCard pricing={pricing} />

        <div className="text-center space-y-1">
          <div className="flex items-center justify-center gap-3">
            <a href="/privacy" className="text-xs text-muted-foreground hover:underline">
              Privacy Policy
            </a>
            <a href="/terms" className="text-xs text-muted-foreground hover:underline">
              Terms of Service
            </a>
          </div>
          <a href="/api/logout" className="text-xs text-muted-foreground hover:underline block">
            Sign out
          </a>
        </div>
      </div>
    </div>
  );
}
