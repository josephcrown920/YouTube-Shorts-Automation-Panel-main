import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Youtube, Zap, Check, Loader2, Clock, Timer } from "lucide-react";
import { useState, useEffect } from "react";
import { createCheckout, startTrial, useSubscription } from "@/hooks/use-subscription";
import { useAuth } from "@/hooks/use-auth";
import { useToast } from "@/hooks/use-toast";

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

export default function SubscribePage() {
  const [loading, setLoading] = useState(false);
  const [trialLoading, setTrialLoading] = useState(false);
  const { user } = useAuth();
  const { trialActive, trialEndsAt, trialExpired, trialStartedAt } = useSubscription();
  const { toast } = useToast();

  const handleSubscribe = async () => {
    setLoading(true);
    try {
      const url = await createCheckout();
      if (url) window.location.href = url;
    } catch (error) {
      console.error("Checkout error:", error);
      toast({ title: "Could not start checkout", variant: "destructive" });
    } finally {
      setLoading(false);
    }
  };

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
              ? "Subscribe to unlock NBA's YouTube Shorts Automation."
              : "Try NBA's YouTube Shorts Automation free for 30 minutes!"}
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
            <CardTitle className="text-lg">NBA's YouTube Shorts Automation - Monthly</CardTitle>
            <div className="flex items-baseline justify-center gap-1 mt-2">
              <span className="text-4xl font-bold">$5</span>
              <span className="text-muted-foreground text-sm">/month</span>
            </div>
          </CardHeader>
          <CardContent>
            <ul className="space-y-3 mb-6">
              {features.map((feature, i) => (
                <li key={i} className="flex items-start gap-2 text-sm">
                  <Check className="w-4 h-4 text-primary mt-0.5 shrink-0" />
                  <span>{feature}</span>
                </li>
              ))}
            </ul>
            <Button
              className="w-full"
              size="lg"
              onClick={handleSubscribe}
              disabled={loading}
              data-testid="button-subscribe"
            >
              {loading ? (
                <Loader2 className="w-4 h-4 animate-spin mr-2" />
              ) : (
                <Zap className="w-4 h-4 mr-2" />
              )}
              {loading ? "Loading..." : "Subscribe Now"}
            </Button>
          </CardContent>
        </Card>

        <div className="text-center">
          <a href="/api/logout" className="text-xs text-muted-foreground hover:underline">
            Sign out
          </a>
        </div>
      </div>
    </div>
  );
}
