import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Youtube, Zap, BarChart3, Upload, Star } from "lucide-react";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";

export default function LandingPage() {
  return (
    <div className="min-h-screen w-full bg-background text-foreground flex flex-col">
      <nav className="fixed top-0 left-0 right-0 z-50 backdrop-blur-md bg-background/80 border-b border-border">
        <div className="max-w-5xl mx-auto px-6 h-14 flex items-center justify-between gap-4">
          <div className="flex items-center gap-2">
            <div className="bg-primary p-1.5 rounded-md">
              <Youtube className="w-4 h-4 text-primary-foreground" />
            </div>
            <span className="font-bold tracking-tight text-sm" data-testid="text-brand">YouTube Shorts Automation for Creators</span>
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
              <span>30-min free trial</span>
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

          <div className="mt-16">
            <h2 className="text-center text-xl font-bold mb-2">What Creators Are Saying</h2>
            <p className="text-center text-muted-foreground text-sm mb-8">Join hundreds of creators automating their growth</p>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              {[
                {
                  name: "Marcus J.",
                  initials: "MJ",
                  role: "Gaming Creator",
                  stars: 5,
                  text: "I went from posting once a week to 3 shorts a day. My channel grew from 200 to 15K subscribers in two months. The AI captions are fire.",
                },
                {
                  name: "Aisha K.",
                  initials: "AK",
                  role: "Lifestyle Vlogger",
                  stars: 5,
                  text: "This tool literally runs my Shorts channel while I sleep. I just drop videos in the vault, and everything else is handled. Absolute game changer.",
                },
                {
                  name: "David R.",
                  initials: "DR",
                  role: "Finance Educator",
                  stars: 5,
                  text: "The AI-generated titles and descriptions are surprisingly good. My click-through rate jumped 40% after switching to this platform.",
                },
              ].map((t, i) => (
                <Card key={i} className="hover-elevate" data-testid={`card-testimonial-${i}`}>
                  <CardContent className="pt-6 space-y-3">
                    <div className="flex gap-0.5">
                      {Array.from({ length: t.stars }).map((_, s) => (
                        <Star key={s} className="w-3.5 h-3.5 fill-primary text-primary" />
                      ))}
                    </div>
                    <p className="text-sm text-muted-foreground leading-relaxed">"{t.text}"</p>
                    <div className="flex items-center gap-3 pt-1">
                      <Avatar className="w-8 h-8">
                        <AvatarFallback className="text-xs font-bold">{t.initials}</AvatarFallback>
                      </Avatar>
                      <div>
                        <p className="text-sm font-medium" data-testid={`text-testimonial-name-${i}`}>{t.name}</p>
                        <p className="text-xs text-muted-foreground">{t.role}</p>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          </div>

          <div className="mt-16 text-center pb-8">
            <h2 className="text-xl font-bold mb-2">Ready to Automate Your Growth?</h2>
            <p className="text-muted-foreground text-sm mb-6">Start your free 30-minute trial. No credit card required.</p>
            <a href="/api/login">
              <Button size="lg" data-testid="button-cta-bottom">Start Free Trial</Button>
            </a>
          </div>
        </div>
      </main>

      <footer className="py-6 text-center text-xs text-muted-foreground border-t border-border">
        <div className="flex items-center justify-center gap-4 flex-wrap">
          <span>YouTube Shorts Automation for Creators</span>
          <span className="text-muted-foreground/20 text-[9px]">by NBA Josh</span>
          <a href="/privacy" className="hover:underline" data-testid="link-privacy-footer">Privacy Policy</a>
          <a href="/terms" className="hover:underline" data-testid="link-terms-footer">Terms of Service</a>
          <a href="/contact" className="hover:underline" data-testid="link-contact-footer">Contact Us</a>
        </div>
      </footer>
    </div>
  );
}
