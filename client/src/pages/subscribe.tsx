import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Youtube, Zap, BarChart3, Upload, Check, Loader2 } from "lucide-react";
import { useState } from "react";
import { createCheckout } from "@/hooks/use-subscription";
import { useAuth } from "@/hooks/use-auth";

export default function SubscribePage() {
  const [loading, setLoading] = useState(false);
  const { user } = useAuth();

  const handleSubscribe = async () => {
    setLoading(true);
    try {
      const url = await createCheckout();
      if (url) window.location.href = url;
    } catch (error) {
      console.error("Checkout error:", error);
    } finally {
      setLoading(false);
    }
  };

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
      <div className="max-w-md w-full">
        <div className="text-center mb-8">
          <div className="flex items-center justify-center gap-2 mb-4">
            <div className="bg-primary p-2 rounded-md">
              <Youtube className="w-6 h-6 text-primary-foreground" />
            </div>
          </div>
          <h1 className="text-2xl font-bold mb-2">
            Welcome, {user?.firstName || "there"}!
          </h1>
          <p className="text-muted-foreground text-sm">
            Subscribe to unlock NBA Josh's YouTube Shorts Automation Pro.
          </p>
        </div>

        <Card className="mb-6">
          <CardHeader className="text-center pb-2">
            <CardTitle className="text-lg">NBA Josh's Shorts Pro - Monthly</CardTitle>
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
