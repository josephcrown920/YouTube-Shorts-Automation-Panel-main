import { useState } from "react";
import { useMutation } from "@tanstack/react-query";
import { apiRequest } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  TrendingUp, Users, Zap, Loader2, Search, Copy, Check,
  Target, Globe, MessageSquare, Clock, Flame, DollarSign, CheckCircle2, Circle,
} from "lucide-react";

const GEO_PRICING = [
  { region: "Africa",        price: "$2/mo",  flag: "🌍" },
  { region: "Asia",          price: "$3/mo",  flag: "🌏" },
  { region: "South America", price: "$3/mo",  flag: "🌎" },
  { region: "Europe",        price: "$5/mo",  flag: "🇪🇺" },
  { region: "North America", price: "$5/mo",  flag: "🇺🇸" },
  { region: "Oceania",       price: "$5/mo",  flag: "🌊" },
];

const SETUP_STEPS = [
  { id: "channel",   label: "Create your YouTube channel",                  detail: "Use a consistent name that matches your niche." },
  { id: "branding",  label: "Fill in Channel Branding settings",            detail: "Name, niche, tone, keywords — AI uses this for every title." },
  { id: "oauth",     label: "Connect YouTube OAuth on the YouTube page",    detail: "Required for automated uploads to your channel." },
  { id: "upload",    label: "Drop your first video in Raw_Videos/",         detail: "Or use the Upload button on the Automation page." },
  { id: "autostart", label: "Start the Automation Engine",                  detail: "It trims to 60s, adds an AI title, and uploads automatically." },
  { id: "stories",   label: "Optionally add the Stories add-on (+$1/mo)",   detail: "Publish to Instagram, TikTok, Snapchat, and Facebook Stories." },
];

function SetupGuide() {
  const [checked, setChecked] = useState<Set<string>>(new Set());
  const toggle = (id: string) =>
    setChecked(prev => {
      const next = new Set(prev);
      next.has(id) ? next.delete(id) : next.add(id);
      return next;
    });

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2 text-base">
          <DollarSign className="w-5 h-5 text-primary" />
          Setup Guide &amp; Pricing
        </CardTitle>
        <p className="text-sm text-muted-foreground">
          Follow these steps to go from zero to automated uploads. Pricing is based on your region.
        </p>
      </CardHeader>
      <CardContent className="space-y-5">
        {/* Geo pricing table */}
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground mb-2">Subscription Pricing by Region</p>
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
            {GEO_PRICING.map((g) => (
              <div key={g.region} className="flex items-center justify-between bg-muted/40 rounded-lg px-3 py-2" data-testid={`pricing-${g.region.toLowerCase().replace(/\s+/g, '-')}`}>
                <span className="text-sm">{g.flag} {g.region}</span>
                <Badge variant="secondary" className="text-xs font-bold">{g.price}</Badge>
              </div>
            ))}
          </div>
          <p className="text-xs text-muted-foreground mt-2">
            Pay via <span className="font-medium">USDC / USDT</span> or <span className="font-medium">Nigerian bank transfer</span> (UBA 2138950202). Stories add-on is a flat <span className="font-medium">+$1/mo</span> worldwide.
          </p>
        </div>

        {/* Setup checklist */}
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground mb-2">Quick-Start Checklist</p>
          <div className="space-y-2">
            {SETUP_STEPS.map((step) => {
              const done = checked.has(step.id);
              return (
                <button
                  key={step.id}
                  onClick={() => toggle(step.id)}
                  className={`w-full flex items-start gap-3 p-3 rounded-lg border text-left transition-colors ${done ? "border-primary/40 bg-primary/5" : "border-border hover:bg-muted/40"}`}
                  data-testid={`setup-step-${step.id}`}
                >
                  {done
                    ? <CheckCircle2 className="w-4 h-4 text-primary mt-0.5 shrink-0" />
                    : <Circle className="w-4 h-4 text-muted-foreground mt-0.5 shrink-0" />}
                  <div>
                    <p className={`text-sm font-medium ${done ? "line-through text-muted-foreground" : ""}`}>{step.label}</p>
                    <p className="text-xs text-muted-foreground mt-0.5">{step.detail}</p>
                  </div>
                </button>
              );
            })}
          </div>
          {checked.size === SETUP_STEPS.length && (
            <div className="mt-3 p-3 bg-primary/10 rounded-lg text-center">
              <p className="text-sm font-semibold text-primary">You&apos;re fully set up! 🎉</p>
              <p className="text-xs text-muted-foreground mt-0.5">Your automation is running. Keep uploading to the queue.</p>
            </div>
          )}
        </div>
      </CardContent>
    </Card>
  );
}

function useCopy() {
  const [copied, setCopied] = useState<string | null>(null);
  const copy = (text: string, key: string) => {
    navigator.clipboard.writeText(text).then(() => {
      setCopied(key);
      setTimeout(() => setCopied(null), 2000);
    });
  };
  return { copied, copy };
}

function CopyButton({ text, label, size = "sm" }: { text: string; label: string; size?: "sm" | "default" }) {
  const { copied, copy } = useCopy();
  return (
    <Button
      variant="ghost"
      size={size}
      className="h-7 gap-1 text-xs"
      onClick={() => copy(text, label)}
      data-testid={`button-copy-${label}`}
    >
      {copied === label ? <Check className="w-3 h-3 text-green-500" /> : <Copy className="w-3 h-3" />}
      {copied === label ? "Copied" : "Copy"}
    </Button>
  );
}

interface AudienceResult {
  demographics?: { ageRange: string; gender: string; location: string };
  interests?: string[];
  platforms?: { name: string; strategy: string }[];
  communities?: string[];
  searchTerms?: string[];
}

function AudienceFinder() {
  const { toast } = useToast();
  const [topic, setTopic] = useState("");
  const [result, setResult] = useState<AudienceResult | null>(null);

  const mutation = useMutation({
    mutationFn: async () => {
      const res = await apiRequest("POST", "/api/growth/audience-finder", { topic });
      return res.json();
    },
    onSuccess: (data) => {
      setResult(data);
    },
    onError: () => {
      toast({ title: "Error", description: "Failed to analyze audience. Try again.", variant: "destructive" });
    },
  });

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2 text-base">
          <Users className="w-5 h-5 text-primary" />
          Audience Finder
        </CardTitle>
        <p className="text-sm text-muted-foreground">
          Discover exactly who watches your content and where to find more of them.
        </p>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="flex gap-2">
          <div className="flex-1 space-y-1">
            <Label htmlFor="audience-topic">Video topic or title</Label>
            <Input
              id="audience-topic"
              placeholder="e.g. NBA highlights, rap freestyle, cooking tips"
              value={topic}
              onChange={(e) => setTopic(e.target.value)}
              onKeyDown={(e) => e.key === "Enter" && topic.trim() && mutation.mutate()}
              data-testid="input-audience-topic"
            />
          </div>
          <div className="flex items-end">
            <Button
              onClick={() => mutation.mutate()}
              disabled={mutation.isPending || !topic.trim()}
              data-testid="button-find-audience"
            >
              {mutation.isPending ? <Loader2 className="w-4 h-4 animate-spin" /> : <Search className="w-4 h-4" />}
              <span className="ml-2 hidden sm:inline">Analyze</span>
            </Button>
          </div>
        </div>

        {mutation.isPending && (
          <div className="py-8 text-center text-muted-foreground">
            <Loader2 className="w-8 h-8 animate-spin mx-auto mb-2 text-primary" />
            <p className="text-sm">Researching your audience...</p>
          </div>
        )}

        {result && !mutation.isPending && (
          <div className="space-y-4 pt-2">
            {result.demographics && (
              <div className="grid grid-cols-3 gap-3">
                <div className="bg-muted/40 rounded-lg p-3 text-center">
                  <p className="text-xs text-muted-foreground mb-1">Age Range</p>
                  <p className="font-semibold text-sm" data-testid="text-demo-age">{result.demographics.ageRange}</p>
                </div>
                <div className="bg-muted/40 rounded-lg p-3 text-center">
                  <p className="text-xs text-muted-foreground mb-1">Gender Split</p>
                  <p className="font-semibold text-sm" data-testid="text-demo-gender">{result.demographics.gender}</p>
                </div>
                <div className="bg-muted/40 rounded-lg p-3 text-center">
                  <p className="text-xs text-muted-foreground mb-1">Top Regions</p>
                  <p className="font-semibold text-sm" data-testid="text-demo-location">{result.demographics.location}</p>
                </div>
              </div>
            )}

            {result.interests && result.interests.length > 0 && (
              <div>
                <div className="flex items-center justify-between mb-2">
                  <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">Key Interests</p>
                  <CopyButton text={result.interests.join(", ")} label="interests" />
                </div>
                <div className="flex flex-wrap gap-2">
                  {result.interests.map((interest, i) => (
                    <Badge key={i} variant="secondary" data-testid={`badge-interest-${i}`}>{interest}</Badge>
                  ))}
                </div>
              </div>
            )}

            {result.platforms && result.platforms.length > 0 && (
              <div>
                <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground mb-2">Platform Strategy</p>
                <div className="space-y-2">
                  {result.platforms.map((p, i) => (
                    <div key={i} className="flex items-start gap-3 p-3 rounded-lg border border-border" data-testid={`platform-strategy-${i}`}>
                      <Globe className="w-4 h-4 text-primary mt-0.5 shrink-0" />
                      <div>
                        <p className="text-sm font-medium">{p.name}</p>
                        <p className="text-xs text-muted-foreground">{p.strategy}</p>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {result.searchTerms && result.searchTerms.length > 0 && (
              <div>
                <div className="flex items-center justify-between mb-2">
                  <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">High-Volume Search Terms</p>
                  <CopyButton text={result.searchTerms.join(", ")} label="search-terms" />
                </div>
                <div className="flex flex-wrap gap-2">
                  {result.searchTerms.map((term, i) => (
                    <div key={i} className="flex items-center gap-1 bg-primary/10 text-primary text-xs px-3 py-1.5 rounded-full font-medium" data-testid={`search-term-${i}`}>
                      <Search className="w-3 h-3" />
                      {term}
                    </div>
                  ))}
                </div>
              </div>
            )}

            {result.communities && result.communities.length > 0 && (
              <div>
                <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground mb-2">Communities to Tap</p>
                <div className="space-y-1">
                  {result.communities.map((c, i) => (
                    <div key={i} className="flex items-center gap-2 text-sm" data-testid={`community-${i}`}>
                      <MessageSquare className="w-3.5 h-3.5 text-muted-foreground shrink-0" />
                      {c}
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}
      </CardContent>
    </Card>
  );
}

interface PlatformCaption {
  platform: string;
  caption: string;
  hashtags: { mega: string[]; niche: string[]; micro: string[] };
  bestTime: string;
  cta: string;
}

interface EngagementResult {
  platforms?: PlatformCaption[];
}

const PLATFORM_TABS = ["YouTube Shorts", "TikTok", "Instagram Reels", "Facebook"];

function EngagementToolkit() {
  const { toast } = useToast();
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [result, setResult] = useState<EngagementResult | null>(null);

  const mutation = useMutation({
    mutationFn: async () => {
      const res = await apiRequest("POST", "/api/growth/engagement-toolkit", { title, description });
      return res.json();
    },
    onSuccess: (data) => {
      setResult(data);
    },
    onError: () => {
      toast({ title: "Error", description: "Failed to generate captions. Try again.", variant: "destructive" });
    },
  });

  const buildHashtagString = (hashtags: PlatformCaption["hashtags"]) =>
    [...(hashtags.mega || []), ...(hashtags.niche || []), ...(hashtags.micro || [])].join(" ");

  const getTabValue = (platform: string) =>
    platform.toLowerCase().replace(/\s+/g, "-");

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2 text-base">
          <Zap className="w-5 h-5 text-primary" />
          Engagement Toolkit
        </CardTitle>
        <p className="text-sm text-muted-foreground">
          Generate platform-optimized captions and hashtag strategies for each network.
        </p>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="space-y-3">
          <div className="space-y-1">
            <Label htmlFor="eng-title">Video title</Label>
            <Input
              id="eng-title"
              placeholder="e.g. LeBron's INSANE dunk nobody saw coming"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              data-testid="input-engagement-title"
            />
          </div>
          <div className="space-y-1">
            <Label htmlFor="eng-desc">Description (optional)</Label>
            <Textarea
              id="eng-desc"
              placeholder="Brief description of the content..."
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              rows={2}
              data-testid="input-engagement-desc"
            />
          </div>
          <Button
            onClick={() => mutation.mutate()}
            disabled={mutation.isPending || !title.trim()}
            className="w-full"
            data-testid="button-generate-captions"
          >
            {mutation.isPending ? (
              <><Loader2 className="w-4 h-4 animate-spin mr-2" />Generating...</>
            ) : (
              <><Zap className="w-4 h-4 mr-2" />Generate Captions & Hashtags</>
            )}
          </Button>
        </div>

        {mutation.isPending && (
          <div className="py-6 text-center text-muted-foreground">
            <Loader2 className="w-8 h-8 animate-spin mx-auto mb-2 text-primary" />
            <p className="text-sm">Crafting platform-specific content...</p>
          </div>
        )}

        {result?.platforms && result.platforms.length > 0 && !mutation.isPending && (
          <Tabs defaultValue={getTabValue(result.platforms[0]?.platform ?? PLATFORM_TABS[0])} data-testid="tabs-engagement">
            <TabsList className="w-full grid grid-cols-4">
              {result.platforms.map((p) => (
                <TabsTrigger
                  key={p.platform}
                  value={getTabValue(p.platform)}
                  className="text-xs"
                  data-testid={`tab-${getTabValue(p.platform)}`}
                >
                  {p.platform === "YouTube Shorts" ? "YT Shorts" :
                   p.platform === "Instagram Reels" ? "Reels" :
                   p.platform}
                </TabsTrigger>
              ))}
            </TabsList>

            {result.platforms.map((p, i) => (
              <TabsContent key={p.platform} value={getTabValue(p.platform)} className="space-y-3 mt-3" data-testid={`tab-content-${getTabValue(p.platform)}`}>
                <div className="flex items-center gap-2 text-xs text-muted-foreground">
                  <Clock className="w-3 h-3" />
                  Best time to post: <span className="font-medium text-foreground">{p.bestTime}</span>
                </div>

                <div>
                  <div className="flex items-center justify-between mb-1">
                    <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">Caption</p>
                    <CopyButton text={p.caption} label={`caption-${i}`} />
                  </div>
                  <p className="text-sm bg-muted/40 rounded-lg p-3 leading-relaxed" data-testid={`text-caption-${i}`}>{p.caption}</p>
                </div>

                <div>
                  <div className="flex items-center justify-between mb-1">
                    <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">Hashtags</p>
                    <CopyButton text={buildHashtagString(p.hashtags)} label={`hashtags-${i}`} />
                  </div>
                  <div className="flex flex-wrap gap-1">
                    {p.hashtags.mega?.map((h, j) => (
                      <span key={j} className="text-xs bg-primary/15 text-primary px-2 py-0.5 rounded-full">{h}</span>
                    ))}
                    {p.hashtags.niche?.map((h, j) => (
                      <span key={j} className="text-xs bg-secondary px-2 py-0.5 rounded-full">{h}</span>
                    ))}
                    {p.hashtags.micro?.map((h, j) => (
                      <span key={j} className="text-xs bg-muted px-2 py-0.5 rounded-full text-muted-foreground">{h}</span>
                    ))}
                  </div>
                </div>

                <div className="flex items-start gap-2 p-2 bg-primary/5 rounded-lg">
                  <Target className="w-3.5 h-3.5 text-primary mt-0.5 shrink-0" />
                  <p className="text-xs"><span className="font-medium">CTA: </span>{p.cta}</p>
                </div>
              </TabsContent>
            ))}
          </Tabs>
        )}
      </CardContent>
    </Card>
  );
}

interface GrowthAction {
  title: string;
  detail: string;
  impact: "high" | "medium";
  timeframe: string;
}

interface CoachResult {
  actions?: GrowthAction[];
}

function GrowthCoach() {
  const { toast } = useToast();
  const [result, setResult] = useState<CoachResult | null>(null);

  const mutation = useMutation({
    mutationFn: async () => {
      const res = await apiRequest("POST", "/api/growth/coach", {});
      return res.json();
    },
    onSuccess: (data) => {
      setResult(data);
    },
    onError: () => {
      toast({ title: "Error", description: "Failed to generate growth plan. Try again.", variant: "destructive" });
    },
  });

  const buildFullPlan = (actions: GrowthAction[]) =>
    actions.map((a, i) =>
      `${i + 1}. ${a.title} (${a.impact} impact, ${a.timeframe})\n   ${a.detail}`
    ).join("\n\n");

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2 text-base">
          <Flame className="w-5 h-5 text-primary" />
          Growth Coach
        </CardTitle>
        <p className="text-sm text-muted-foreground">
          Get a personalized, prioritized action plan based on your channel branding and niche.
        </p>
      </CardHeader>
      <CardContent className="space-y-4">
        <Button
          onClick={() => mutation.mutate()}
          disabled={mutation.isPending}
          className="w-full"
          data-testid="button-get-growth-plan"
        >
          {mutation.isPending ? (
            <><Loader2 className="w-4 h-4 animate-spin mr-2" />Building your plan...</>
          ) : (
            <><Flame className="w-4 h-4 mr-2" />{result ? "Refresh Growth Plan" : "Get My Growth Plan"}</>
          )}
        </Button>

        {mutation.isPending && (
          <div className="py-6 text-center text-muted-foreground">
            <Loader2 className="w-8 h-8 animate-spin mx-auto mb-2 text-primary" />
            <p className="text-sm">Analyzing your channel and building a custom plan...</p>
          </div>
        )}

        {result?.actions && result.actions.length > 0 && !mutation.isPending && (
          <div className="space-y-3">
            <div className="flex justify-end">
              <CopyButton text={buildFullPlan(result.actions)} label="full-plan" />
            </div>
            {result.actions.map((action, i) => (
              <div
                key={i}
                className="flex gap-3 p-3 rounded-lg border border-border"
                data-testid={`growth-action-${i}`}
              >
                <div className={`w-6 h-6 rounded-full flex items-center justify-center shrink-0 text-xs font-bold mt-0.5 ${
                  action.impact === "high"
                    ? "bg-primary text-primary-foreground"
                    : "bg-secondary text-secondary-foreground"
                }`}>
                  {i + 1}
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-start justify-between gap-2 mb-1">
                    <div className="flex items-center gap-2 flex-wrap">
                      <p className="font-medium text-sm">{action.title}</p>
                      <Badge
                        variant={action.impact === "high" ? "default" : "secondary"}
                        className="text-[10px] h-4 px-1.5"
                      >
                        {action.impact} impact
                      </Badge>
                      <div className="flex items-center gap-1 text-xs text-muted-foreground">
                        <Clock className="w-3 h-3" />
                        {action.timeframe}
                      </div>
                    </div>
                    <CopyButton text={`${action.title}\n${action.detail}`} label={`action-${i}`} />
                  </div>
                  <p className="text-xs text-muted-foreground">{action.detail}</p>
                </div>
              </div>
            ))}
          </div>
        )}

        {!result && !mutation.isPending && (
          <div className="py-8 text-center text-muted-foreground">
            <TrendingUp className="w-12 h-12 mx-auto mb-3 opacity-20" />
            <p className="text-sm">Click the button to get a personalized growth plan based on your Channel Branding settings.</p>
          </div>
        )}
      </CardContent>
    </Card>
  );
}

export default function GrowthPage() {
  return (
    <div className="p-6 max-w-3xl mx-auto space-y-6">
      <div>
        <h1 className="text-2xl font-bold flex items-center gap-2" data-testid="text-growth-title">
          <TrendingUp className="w-6 h-6" />
          Growth Hub
        </h1>
        <p className="text-muted-foreground text-sm mt-1">
          AI-powered tools to find your audience, craft platform-specific content, and accelerate your channel growth.
        </p>
      </div>

      <SetupGuide />
      <AudienceFinder />
      <EngagementToolkit />
      <GrowthCoach />
    </div>
  );
}
