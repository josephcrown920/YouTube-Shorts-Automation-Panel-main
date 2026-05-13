import { useState } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { queryClient, apiRequest } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { Switch } from "@/components/ui/switch";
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
  Lock,
  Globe,
  Sparkles,
  Plus,
  Trash2,
  Pencil,
  Copy,
  Check,
  MousePointerClick,
  Wand2,
  Link,
  Package,
  ChevronDown,
  ChevronUp,
  X,
} from "lucide-react";

const PLATFORMS = ["Amazon", "DistroKid", "Shopify", "Custom"] as const;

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

interface AffiliateProduct {
  id: number;
  userId: string;
  name: string;
  url: string;
  trackingCode: string;
  platform: string;
  commission: string | null;
  description: string | null;
  isActive: boolean | null;
  createdAt: string | null;
  clickCount: number;
}

interface GeneratedContent {
  hook: string;
  script: string;
  caption: string;
  productId: number;
  productName: string;
}

function StepBadge({ step }: { step: number }) {
  return (
    <div className="flex items-center justify-center w-7 h-7 rounded-full bg-primary text-primary-foreground text-xs font-bold shrink-0">
      {step}
    </div>
  );
}

function CopyButton({ text, label }: { text: string; label?: string }) {
  const [copied, setCopied] = useState(false);
  const handleCopy = () => {
    navigator.clipboard.writeText(text);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };
  return (
    <Button size="sm" variant="outline" onClick={handleCopy} data-testid={`button-copy-${label || "text"}`}>
      {copied ? <Check className="w-3.5 h-3.5 mr-1.5" /> : <Copy className="w-3.5 h-3.5 mr-1.5" />}
      {copied ? "Copied!" : "Copy"}
    </Button>
  );
}

function ProductForm({
  initial,
  onSave,
  onCancel,
  isSaving,
}: {
  initial?: Partial<AffiliateProduct>;
  onSave: (data: { name: string; url: string; platform: string; commission: string; description: string }) => void;
  onCancel: () => void;
  isSaving: boolean;
}) {
  const [name, setName] = useState(initial?.name || "");
  const [url, setUrl] = useState(initial?.url || "");
  const [platform, setPlatform] = useState(initial?.platform || "Custom");
  const [commission, setCommission] = useState(initial?.commission || "");
  const [description, setDescription] = useState(initial?.description || "");
  const [urlError, setUrlError] = useState("");

  const validateUrl = (value: string) => {
    if (!value.trim()) { setUrlError(""); return; }
    try {
      const u = new URL(value.trim());
      if (!["http:", "https:"].includes(u.protocol)) throw new Error();
      setUrlError("");
    } catch {
      setUrlError("Please enter a valid URL starting with http:// or https://");
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || !url.trim() || urlError) return;
    onSave({ name: name.trim(), url: url.trim(), platform, commission: commission.trim(), description: description.trim() });
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-3">
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <div className="space-y-1">
          <Label className="text-xs text-muted-foreground">Product Name *</Label>
          <Input
            placeholder="e.g. DistroKid Referral"
            value={name}
            onChange={(e) => setName(e.target.value)}
            data-testid="input-product-name"
            required
          />
        </div>
        <div className="space-y-1">
          <Label className="text-xs text-muted-foreground">Platform</Label>
          <Select value={platform} onValueChange={setPlatform}>
            <SelectTrigger data-testid="select-platform">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {PLATFORMS.map((p) => (
                <SelectItem key={p} value={p}>{p}</SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      </div>
      <div className="space-y-1">
        <Label className="text-xs text-muted-foreground">Affiliate URL *</Label>
        <Input
          placeholder="https://your-affiliate-link.com"
          value={url}
          onChange={(e) => { setUrl(e.target.value); validateUrl(e.target.value); }}
          onBlur={(e) => validateUrl(e.target.value)}
          data-testid="input-product-url"
          required
        />
        {urlError && <p className="text-xs text-destructive">{urlError}</p>}
      </div>
      <div className="space-y-1">
        <Label className="text-xs text-muted-foreground">Commission Details</Label>
        <Input
          placeholder="e.g. $20 per signup"
          value={commission}
          onChange={(e) => setCommission(e.target.value)}
          data-testid="input-product-commission"
        />
      </div>
      <div className="space-y-1">
        <Label className="text-xs text-muted-foreground">Description</Label>
        <Textarea
          placeholder="Brief description of the product and why it's valuable..."
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          rows={2}
          data-testid="input-product-description"
        />
      </div>
      <div className="flex gap-2">
        <Button type="submit" disabled={isSaving || !name.trim() || !url.trim()} data-testid="button-save-product">
          {isSaving ? <Loader2 className="w-4 h-4 animate-spin mr-2" /> : null}
          {initial?.id ? "Save Changes" : "Add Product"}
        </Button>
        <Button type="button" variant="outline" onClick={onCancel} data-testid="button-cancel-product">
          Cancel
        </Button>
      </div>
    </form>
  );
}

function MyProductsTab() {
  const { toast } = useToast();
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [expandedLinks, setExpandedLinks] = useState<Set<number>>(new Set());

  const { data: products = [], isLoading } = useQuery<AffiliateProduct[]>({
    queryKey: ["/api/affiliate/products"],
  });

  const createMutation = useMutation({
    mutationFn: async (data: object) => {
      const res = await apiRequest("POST", "/api/affiliate/products", data);
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/affiliate/products"] });
      setShowForm(false);
      toast({ title: "Product added" });
    },
    onError: () => toast({ title: "Failed to add product", variant: "destructive" }),
  });

  const updateMutation = useMutation({
    mutationFn: async ({ id, data }: { id: number; data: object }) => {
      const res = await apiRequest("PATCH", `/api/affiliate/products/${id}`, data);
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/affiliate/products"] });
      setEditingId(null);
      toast({ title: "Product updated" });
    },
    onError: () => toast({ title: "Failed to update product", variant: "destructive" }),
  });

  const deleteMutation = useMutation({
    mutationFn: async (id: number) => {
      const res = await apiRequest("DELETE", `/api/affiliate/products/${id}`);
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/affiliate/products"] });
      toast({ title: "Product deleted" });
    },
    onError: () => toast({ title: "Failed to delete product", variant: "destructive" }),
  });

  const trackingUrl = (code: string) => `${window.location.origin}/r/${code}`;

  const toggleLink = (id: number) => {
    setExpandedLinks(prev => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  if (isLoading) {
    return (
      <div className="flex items-center justify-center py-16">
        <Loader2 className="w-6 h-6 animate-spin text-muted-foreground" />
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {!showForm && (
        <Button onClick={() => setShowForm(true)} data-testid="button-add-product">
          <Plus className="w-4 h-4 mr-2" />
          Add Affiliate Product
        </Button>
      )}

      {showForm && (
        <Card className="border-primary/30">
          <CardHeader className="pb-3">
            <CardTitle className="text-base">New Affiliate Product</CardTitle>
          </CardHeader>
          <CardContent>
            <ProductForm
              onSave={(data) => createMutation.mutate(data)}
              onCancel={() => setShowForm(false)}
              isSaving={createMutation.isPending}
            />
          </CardContent>
        </Card>
      )}

      {products.length === 0 && !showForm && (
        <div className="text-center py-12 text-muted-foreground">
          <Package className="w-10 h-10 mx-auto mb-3 opacity-40" />
          <p className="text-sm">No products yet. Add your first affiliate product to get started.</p>
        </div>
      )}

      {products.map((product) => (
        <Card key={product.id} data-testid={`card-product-${product.id}`}>
          <CardContent className="pt-5 pb-4">
            {editingId === product.id ? (
              <>
                <p className="text-sm font-semibold mb-3">Edit Product</p>
                <ProductForm
                  initial={product}
                  onSave={(data) => updateMutation.mutate({ id: product.id, data })}
                  onCancel={() => setEditingId(null)}
                  isSaving={updateMutation.isPending}
                />
              </>
            ) : (
              <div className="space-y-3">
                <div className="flex items-start justify-between gap-2">
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <h3 className="font-bold text-base" data-testid={`text-product-name-${product.id}`}>{product.name}</h3>
                      <Badge variant="secondary" className="text-xs">{product.platform}</Badge>
                      {!product.isActive && <Badge variant="outline" className="text-xs text-muted-foreground">Inactive</Badge>}
                    </div>
                    {product.commission && (
                      <p className="text-xs text-muted-foreground mt-0.5">{product.commission}</p>
                    )}
                    {product.description && (
                      <p className="text-sm text-muted-foreground mt-1">{product.description}</p>
                    )}
                  </div>
                  <div className="flex items-center gap-1.5">
                    <div className="flex items-center gap-1 text-xs text-muted-foreground bg-secondary/40 px-2 py-1 rounded" data-testid={`text-clicks-${product.id}`}>
                      <MousePointerClick className="w-3 h-3" />
                      {product.clickCount}
                    </div>
                    <Switch
                      checked={product.isActive !== false}
                      onCheckedChange={(checked) => updateMutation.mutate({ id: product.id, data: { isActive: checked } })}
                      data-testid={`switch-active-${product.id}`}
                    />
                    <Button size="sm" variant="ghost" onClick={() => setEditingId(product.id)} data-testid={`button-edit-product-${product.id}`}>
                      <Pencil className="w-3.5 h-3.5" />
                    </Button>
                    <Button
                      size="sm"
                      variant="ghost"
                      className="text-destructive hover:text-destructive"
                      onClick={() => deleteMutation.mutate(product.id)}
                      disabled={deleteMutation.isPending}
                      data-testid={`button-delete-product-${product.id}`}
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </Button>
                  </div>
                </div>

                <div>
                  <button
                    className="flex items-center gap-1.5 text-xs text-muted-foreground hover:text-foreground transition-colors"
                    onClick={() => toggleLink(product.id)}
                    data-testid={`button-toggle-link-${product.id}`}
                  >
                    <Link className="w-3.5 h-3.5" />
                    Tracking Link
                    {expandedLinks.has(product.id) ? <ChevronUp className="w-3 h-3" /> : <ChevronDown className="w-3 h-3" />}
                  </button>
                  {expandedLinks.has(product.id) && (
                    <div className="mt-2 flex items-center gap-2 bg-secondary/30 rounded px-3 py-2">
                      <code className="text-xs truncate flex-1" data-testid={`text-tracking-url-${product.id}`}>
                        {trackingUrl(product.trackingCode)}
                      </code>
                      <CopyButton text={trackingUrl(product.trackingCode)} label={`link-${product.id}`} />
                    </div>
                  )}
                </div>
              </div>
            )}
          </CardContent>
        </Card>
      ))}
    </div>
  );
}

function DailyCampaignsTab() {
  const { toast } = useToast();
  const [generatedContent, setGeneratedContent] = useState<Record<number, GeneratedContent>>({});
  const [generating, setGenerating] = useState<Set<number>>(new Set());

  const { data: products = [], isLoading } = useQuery<AffiliateProduct[]>({
    queryKey: ["/api/affiliate/products"],
  });

  const activeProducts = products.filter((p) => p.isActive !== false);

  const generateContent = async (productId: number) => {
    setGenerating(prev => new Set(prev).add(productId));
    try {
      const res = await apiRequest("POST", "/api/affiliate/generate-content", { productId });
      const data = await res.json();
      if (!res.ok) throw new Error(data.message || "Failed");
      setGeneratedContent(prev => ({ ...prev, [productId]: data }));
    } catch {
      toast({ title: "Failed to generate content", description: "Please try again.", variant: "destructive" });
    } finally {
      setGenerating(prev => {
        const next = new Set(prev);
        next.delete(productId);
        return next;
      });
    }
  };

  const clearContent = (productId: number) => {
    setGeneratedContent(prev => {
      const next = { ...prev };
      delete next[productId];
      return next;
    });
  };

  if (isLoading) {
    return (
      <div className="flex items-center justify-center py-16">
        <Loader2 className="w-6 h-6 animate-spin text-muted-foreground" />
      </div>
    );
  }

  if (activeProducts.length === 0) {
    return (
      <div className="text-center py-12 text-muted-foreground">
        <Wand2 className="w-10 h-10 mx-auto mb-3 opacity-40" />
        <p className="text-sm">No active products yet. Add some in the My Products tab first.</p>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <p className="text-sm text-muted-foreground">
        Generate AI-powered promotional content for each of your active affiliate products. Each click produces a hook, YouTube Shorts script, and social caption.
      </p>

      {activeProducts.map((product) => {
        const content = generatedContent[product.id];
        const isGenerating = generating.has(product.id);

        return (
          <Card key={product.id} data-testid={`card-campaign-${product.id}`}>
            <CardContent className="pt-5 pb-4 space-y-3">
              <div className="flex items-center justify-between gap-2">
                <div>
                  <h3 className="font-semibold text-base">{product.name}</h3>
                  <p className="text-xs text-muted-foreground">{product.platform}{product.commission ? ` · ${product.commission}` : ""}</p>
                </div>
                <div className="flex items-center gap-2">
                  {content && (
                    <Button size="sm" variant="ghost" onClick={() => clearContent(product.id)} data-testid={`button-clear-content-${product.id}`}>
                      <X className="w-3.5 h-3.5" />
                    </Button>
                  )}
                  <Button
                    size="sm"
                    onClick={() => generateContent(product.id)}
                    disabled={isGenerating}
                    data-testid={`button-generate-content-${product.id}`}
                  >
                    {isGenerating ? (
                      <Loader2 className="w-3.5 h-3.5 animate-spin mr-1.5" />
                    ) : (
                      <Wand2 className="w-3.5 h-3.5 mr-1.5" />
                    )}
                    {isGenerating ? "Generating..." : content ? "Regenerate" : "AI Generate"}
                  </Button>
                </div>
              </div>

              {content && (
                <div className="space-y-3 pt-1">
                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between">
                      <Label className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">Hook</Label>
                      <CopyButton text={content.hook} label={`hook-${product.id}`} />
                    </div>
                    <div className="bg-secondary/30 rounded p-3 text-sm" data-testid={`text-hook-${product.id}`}>
                      {content.hook}
                    </div>
                  </div>

                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between">
                      <Label className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">YouTube Shorts Script</Label>
                      <CopyButton text={content.script} label={`script-${product.id}`} />
                    </div>
                    <div className="bg-secondary/30 rounded p-3 text-sm whitespace-pre-wrap" data-testid={`text-script-${product.id}`}>
                      {content.script}
                    </div>
                  </div>

                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between">
                      <Label className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">Social Caption</Label>
                      <CopyButton text={content.caption} label={`caption-${product.id}`} />
                    </div>
                    <div className="bg-secondary/30 rounded p-3 text-sm whitespace-pre-wrap" data-testid={`text-caption-${product.id}`}>
                      {content.caption}
                    </div>
                  </div>
                </div>
              )}
            </CardContent>
          </Card>
        );
      })}
    </div>
  );
}

function DiscoverTab() {
  return (
    <div className="space-y-8">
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
                        <Badge variant="secondary" className="text-xs shrink-0">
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
            More programs coming soon. Focus on the <strong>Start Here</strong> steps first.
          </p>
        </CardContent>
      </Card>
    </div>
  );
}

export default function AffiliatePage() {
  const { data: adminCheck, isLoading: adminLoading } = useQuery<{ isAdmin: boolean }>({
    queryKey: ["/api/admin/check"],
    retry: false,
  });

  if (adminLoading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <Loader2 className="w-8 h-8 animate-spin text-muted-foreground" />
      </div>
    );
  }

  if (!adminCheck?.isAdmin) {
    return (
      <div className="flex flex-col items-center justify-center min-h-screen gap-4 text-center p-6">
        <div className="p-4 rounded-full bg-muted">
          <Lock className="w-8 h-8 text-muted-foreground" />
        </div>
        <h2 className="text-xl font-bold" data-testid="text-access-denied">Admin Access Required</h2>
        <p className="text-muted-foreground text-sm max-w-xs">
          This section is restricted to administrators only.
        </p>
      </div>
    );
  }

  return (
    <div className="min-h-screen w-full bg-background text-foreground p-4 md:p-6 font-sans">
      <div className="max-w-3xl mx-auto space-y-6">
        <div className="pt-4 pb-2">
          <div className="inline-flex items-center justify-center w-12 h-12 rounded-md bg-primary/10 mb-3">
            <DollarSign className="w-6 h-6 text-primary" />
          </div>
          <h1 className="text-2xl md:text-3xl font-black tracking-tight mb-1" data-testid="text-affiliate-title">
            Affiliate <span className="text-primary">Marketing</span> Tool
          </h1>
          <p className="text-muted-foreground text-sm max-w-lg" data-testid="text-affiliate-subtitle">
            Manage your affiliate products, generate AI promo content daily, and track link clicks.
          </p>
        </div>

        <Tabs defaultValue="products">
          <TabsList className="w-full" data-testid="tabs-affiliate">
            <TabsTrigger value="products" className="flex-1" data-testid="tab-my-products">My Products</TabsTrigger>
            <TabsTrigger value="campaigns" className="flex-1" data-testid="tab-daily-campaigns">Daily Campaigns</TabsTrigger>
            <TabsTrigger value="discover" className="flex-1" data-testid="tab-discover">Discover</TabsTrigger>
          </TabsList>

          <TabsContent value="products" className="mt-6">
            <MyProductsTab />
          </TabsContent>

          <TabsContent value="campaigns" className="mt-6">
            <DailyCampaignsTab />
          </TabsContent>

          <TabsContent value="discover" className="mt-6">
            <DiscoverTab />
          </TabsContent>
        </Tabs>
      </div>
    </div>
  );
}
