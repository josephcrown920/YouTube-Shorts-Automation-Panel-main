import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { useToast } from "@/hooks/use-toast";
import {
  DollarSign,
  TrendingUp,
  Music,
  Shield,
  ShoppingBag,
  Loader2,
  ExternalLink,
  Rocket,
  ArrowRight,
  Wallet,
  Upload,
  Lock,
  Globe,
  Sparkles,
  Mail,
} from "lucide-react";
import { useState } from "react";
import { useMutation } from "@tanstack/react-query";
import { apiRequest } from "@/lib/queryClient";

const AFFILIATE_CATEGORIES = [
  {
    id: "getting-started",
    title: "Start Here",
    subtitle: "Your first 3 steps to earning",
    icon: Rocket,
    color: "text-primary",
    bgColor: "bg-primary/10",
    programs: [
      {
        name: "MetaMask",
        description: "Get your crypto wallet — the gateway to Web3",
        commission: "Free tool",
        audienceFit: "Every artist needs a wallet to collect payments & mint NFTs",
        url: "https://metamask.io/download/",
        step: 1,
      },
      {
        name: "Bybit",
        description: "Buy & trade crypto with low fees",
        commission: "Up to 30% per trade forever",
        audienceFit: "Start trading and earn passive commissions on referrals",
        url: "https://www.bybit.com/en/promo/global/affiliate-program",
        step: 2,
      },
      {
        name: "DistroKid",
        description: "Upload your music to Spotify, Apple Music & more",
        commission: "$20–$30 per signup",
        audienceFit: "The fastest way for artists to get their music everywhere",
        url: "https://distrokid.com/vip/signup",
        step: 3,
      },
    ],
  },
  {
    id: "top-earner",
    title: "Top Earner",
    subtitle: "Highest recurring commissions",
    icon: TrendingUp,
    color: "text-green-500",
    bgColor: "bg-green-500/10",
    programs: [
      {
        name: "Bybit Referral",
        description: "Earn a % of every trade your referrals make — forever",
        commission: "Up to 30% per trade",
        audienceFit: "Crypto-curious creators who want passive income",
        url: "https://www.bybit.com/en/promo/global/affiliate-program",
      },
      {
        name: "Binance Referral",
        description: "World's largest exchange with lifetime commissions",
        commission: "Up to 50% per trade",
        audienceFit: "Audiences interested in crypto & finance",
        url: "https://www.binance.com/en/activity/affiliate",
      },
    ],
  },
  {
    id: "creators",
    title: "Creator Tools",
    subtitle: "Essential tools for content creators",
    icon: Music,
    color: "text-purple-500",
    bgColor: "bg-purple-500/10",
    programs: [
      {
        name: "DistroKid",
        description: "Distribute music to 150+ streaming platforms",
        commission: "$20–$30 per signup",
        audienceFit: "Musicians & artists who want their music everywhere",
        url: "https://distrokid.com/vip/signup",
      },
      {
        name: "Epidemic Sound",
        description: "Royalty-free music library for content creators",
        commission: "$30–$50 per signup",
        audienceFit: "YouTubers & video creators who need licensed music",
        url: "https://www.epidemicsound.com/referral/",
      },
      {
        name: "Artlist",
        description: "Premium music & SFX for video production",
        commission: "$30–$50 per signup",
        audienceFit: "Professional creators who need high-quality audio",
        url: "https://artlist.io/",
      },
    ],
  },
  {
    id: "digital-products",
    title: "Digital Products",
    subtitle: "Sell your own products — keep 100%",
    icon: Sparkles,
    color: "text-amber-500",
    bgColor: "bg-amber-500/10",
    programs: [
      {
        name: "Gumroad",
        description: "Sell NFT Starter Packs, Artist Growth Guides & more",
        commission: "100% margin on your products",
        audienceFit: "Creators ready to package their knowledge into digital products",
        url: "https://gumroad.com/",
      },
    ],
  },
  {
    id: "crypto-security",
    title: "Crypto Security",
    subtitle: "Protect your assets",
    icon: Shield,
    color: "text-blue-500",
    bgColor: "bg-blue-500/10",
    programs: [
      {
        name: "Ledger",
        description: "Hardware wallet — the safest way to store crypto",
        commission: "10% commission per sale",
        audienceFit: "Anyone holding crypto who wants maximum security",
        url: "https://www.ledger.com/affiliate-program",
      },
    ],
  },
  {
    id: "privacy-vpn",
    title: "Privacy & VPN",
    subtitle: "Online privacy tools",
    icon: Lock,
    color: "text-teal-500",
    bgColor: "bg-teal-500/10",
    programs: [
      {
        name: "NordVPN",
        description: "Top-rated VPN for online privacy & security",
        commission: "$40–$100 per sale",
        audienceFit: "Privacy-focused creators & international audiences",
        url: "https://nordvpn.com/affiliates/",
      },
      {
        name: "Surfshark",
        description: "Affordable VPN with unlimited devices",
        commission: "$40–$100 per sale",
        audienceFit: "Budget-conscious creators who want full protection",
        url: "https://surfshark.com/affiliate",
      },
    ],
  },
  {
    id: "ecommerce",
    title: "E-commerce",
    subtitle: "Build your online store",
    icon: ShoppingBag,
    color: "text-orange-500",
    bgColor: "bg-orange-500/10",
    programs: [
      {
        name: "Shopify",
        description: "Launch an online store for merch, themes & digital products",
        commission: "Up to $150 per referral",
        audienceFit: "Creators ready to sell merch or build an e-commerce brand",
        url: "https://www.shopify.com/affiliates",
      },
    ],
  },
];

function StepBadge({ step }: { step: number }) {
  return (
    <div className="flex items-center justify-center w-7 h-7 rounded-full bg-primary text-primary-foreground text-xs font-bold shrink-0">
      {step}
    </div>
  );
}

export default function AffiliatePage() {
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const { toast } = useToast();

  const emailMutation = useMutation({
    mutationFn: async () => {
      const res = await apiRequest("POST", "/api/affiliate/email-capture", {
        name: name.trim(),
        email: email.trim(),
      });
      return res.json();
    },
    onSuccess: () => {
      setName("");
      setEmail("");
      toast({ title: "You're in!", description: "Check your inbox for the Creator Growth Guide." });
    },
    onError: () => {
      toast({ title: "Something went wrong", description: "Please try again.", variant: "destructive" });
    },
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || !email.trim()) {
      toast({ title: "Please fill in both fields", variant: "destructive" });
      return;
    }
    emailMutation.mutate();
  };

  return (
    <div className="min-h-screen w-full bg-background text-foreground p-4 md:p-6 font-sans">
      <div className="max-w-3xl mx-auto space-y-8">
        <div className="text-center pt-4 pb-2">
          <div className="inline-flex items-center justify-center w-14 h-14 rounded-md bg-primary/10 mb-4">
            <DollarSign className="w-7 h-7 text-primary" />
          </div>
          <h1 className="text-3xl md:text-4xl font-black tracking-tight mb-2" data-testid="text-affiliate-title">
            Creator <span className="text-primary">Monetization</span> Hub
          </h1>
          <p className="text-muted-foreground text-base max-w-lg mx-auto" data-testid="text-affiliate-subtitle">
            Your toolkit for earning as an artist and creator. Curated programs, real commissions — no fluff.
          </p>
        </div>

        <Card className="border-primary/30 bg-primary/5">
          <CardContent className="pt-6">
            <form onSubmit={handleSubmit} className="space-y-4" data-testid="form-email-capture">
              <div className="flex items-center gap-2 mb-2">
                <Mail className="w-5 h-5 text-primary" />
                <h3 className="font-bold text-lg">Get the Free Creator Growth Guide</h3>
              </div>
              <p className="text-muted-foreground text-sm">
                Step-by-step playbook: how to set up your wallet, upload music, and start earning with affiliate programs.
              </p>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="space-y-1">
                  <Label htmlFor="capture-name" className="text-xs text-muted-foreground">Your name</Label>
                  <Input
                    id="capture-name"
                    placeholder="Your name"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    data-testid="input-capture-name"
                  />
                </div>
                <div className="space-y-1">
                  <Label htmlFor="capture-email" className="text-xs text-muted-foreground">Email address</Label>
                  <Input
                    id="capture-email"
                    type="email"
                    placeholder="you@email.com"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    data-testid="input-capture-email"
                  />
                </div>
              </div>
              <Button
                type="submit"
                className="w-full font-bold"
                disabled={emailMutation.isPending}
                data-testid="button-submit-email-capture"
              >
                {emailMutation.isPending ? (
                  <Loader2 className="w-4 h-4 animate-spin mr-2" />
                ) : (
                  <Rocket className="w-4 h-4 mr-2" />
                )}
                {emailMutation.isPending ? "Sending..." : "Get the Free Creator Growth Guide"}
              </Button>
            </form>
          </CardContent>
        </Card>

        {AFFILIATE_CATEGORIES.map((category) => (
          <div key={category.id} data-testid={`section-${category.id}`}>
            <div className="flex items-center gap-3 mb-4">
              <div className={`p-2 rounded-md ${category.bgColor}`}>
                <category.icon className={`w-5 h-5 ${category.color}`} />
              </div>
              <div>
                <h2 className="text-lg font-bold">{category.title}</h2>
                <p className="text-xs text-muted-foreground">{category.subtitle}</p>
              </div>
            </div>

            <div className="space-y-3">
              {category.programs.map((program) => (
                <Card key={program.name + category.id} data-testid={`card-program-${program.name.toLowerCase().replace(/\s+/g, "-")}`}>
                  <CardContent className="pt-5 pb-4">
                    <div className="flex items-start gap-3">
                      {"step" in program && program.step ? (
                        <StepBadge step={program.step} />
                      ) : null}
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center justify-between gap-2 flex-wrap mb-1">
                          <h3 className="font-bold text-base" data-testid={`text-program-name-${program.name.toLowerCase().replace(/\s+/g, "-")}`}>
                            {program.name}
                          </h3>
                          <Badge variant="secondary" className="text-xs shrink-0" data-testid={`badge-commission-${program.name.toLowerCase().replace(/\s+/g, "-")}`}>
                            {program.commission}
                          </Badge>
                        </div>
                        <p className="text-sm text-muted-foreground mb-2">{program.description}</p>
                        <p className="text-xs text-muted-foreground/80 italic mb-3">{program.audienceFit}</p>
                        <a href={program.url} target="_blank" rel="noopener noreferrer">
                          <Button size="sm" variant="outline" data-testid={`button-join-${program.name.toLowerCase().replace(/\s+/g, "-")}`}>
                            <ExternalLink className="w-3.5 h-3.5 mr-1.5" />
                            Join Program
                            <ArrowRight className="w-3.5 h-3.5 ml-1" />
                          </Button>
                        </a>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          </div>
        ))}

        <Card className="border-dashed">
          <CardContent className="pt-6 text-center">
            <Globe className="w-8 h-8 text-muted-foreground mx-auto mb-3" />
            <p className="text-sm text-muted-foreground">
              More programs coming soon. Focus on the <strong>Start Here</strong> steps first — they have the highest conversion and earning potential.
            </p>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
