import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Youtube, Zap, BarChart3, Upload } from "lucide-react";

export default function LandingPage() {
  return (
    <div className="min-h-screen w-full bg-background text-foreground flex flex-col">
      <nav className="fixed top-0 left-0 right-0 z-50 backdrop-blur-md bg-background/80 border-b border-border">
        <div className="max-w-5xl mx-auto px-6 h-14 flex items-center justify-between gap-4">
          <div className="flex items-center gap-2">
            <div className="bg-primary p-1.5 rounded-md">
              <Youtube className="w-4 h-4 text-primary-foreground" />
            </div>
            <span className="font-bold tracking-tight text-sm" data-testid="text-brand">NBA Josh's YouTube Shorts Automation Pro</span>
          </div>
          <a href="/api/login">
            <Button data-testid="button-login-nav">Sign In</Button>
          </a>
        </div>
      </nav>

      <main className="flex-1 flex flex-col items-center justify-center px-6 pt-14">
        <div className="max-w-3xl mx-auto w-full py-16 md:py-24">
          <div className="text-center mb-12">
            <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-md bg-secondary text-muted-foreground text-xs font-medium mb-6">
              <Zap className="w-3 h-3" />
              Automated YouTube Shorts Engine
            </div>
            <h1 className="font-serif text-4xl md:text-5xl font-bold tracking-tight mb-4 leading-tight">
              YouTube Shorts
              <br />
              <span className="text-primary">Automation</span>
            </h1>
            <p className="text-muted-foreground text-base md:text-lg max-w-lg mx-auto mb-8">
              Professional-grade automation for viral content growth.
              AI-powered captions, scheduled uploads, and real-time analytics.
            </p>
            <div className="flex flex-col sm:flex-row items-center justify-center gap-3">
              <a href="/api/login">
                <Button size="lg" data-testid="button-get-started">
                  Get Started
                </Button>
              </a>
            </div>
            <div className="flex items-center justify-center gap-4 mt-4 text-xs text-muted-foreground">
              <span>Free to use</span>
              <span className="w-1 h-1 rounded-full bg-muted-foreground/40" />
              <span>Google sign-in</span>
              <span className="w-1 h-1 rounded-full bg-muted-foreground/40" />
              <span>YouTube connected</span>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <Card className="hover-elevate">
              <CardContent className="pt-6">
                <Upload className="w-8 h-8 text-primary mb-3" />
                <h3 className="font-semibold text-sm mb-1">Auto Ingestion</h3>
                <p className="text-muted-foreground text-xs">
                  Drop videos into your vault and they're automatically queued for processing and upload.
                </p>
              </CardContent>
            </Card>
            <Card className="hover-elevate">
              <CardContent className="pt-6">
                <Zap className="w-8 h-8 text-primary mb-3" />
                <h3 className="font-semibold text-sm mb-1">AI Captions</h3>
                <p className="text-muted-foreground text-xs">
                  GPT-powered titles and descriptions optimized for the YouTube algorithm.
                </p>
              </CardContent>
            </Card>
            <Card className="hover-elevate">
              <CardContent className="pt-6">
                <BarChart3 className="w-8 h-8 text-primary mb-3" />
                <h3 className="font-semibold text-sm mb-1">Analytics</h3>
                <p className="text-muted-foreground text-xs">
                  Track views, uploads, and performance metrics across all your shorts.
                </p>
              </CardContent>
            </Card>
          </div>
        </div>
      </main>

      <footer className="py-6 text-center text-xs text-muted-foreground border-t border-border">
        NBA JOSH | YouTube Shorts Automation Pro
      </footer>
    </div>
  );
}
