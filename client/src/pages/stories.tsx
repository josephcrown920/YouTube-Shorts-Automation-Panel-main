import { useQuery, useMutation } from "@tanstack/react-query";
import { queryClient, apiRequest } from "@/lib/queryClient";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { useToast } from "@/hooks/use-toast";
import {
  CheckCircle2,
  Unlink,
  Loader2,
  Wallet,
  Copy,
  Landmark,
  Layers,
} from "lucide-react";
import { SiInstagram, SiTiktok, SiSnapchat, SiFacebook } from "react-icons/si";
import { useState } from "react";

interface PlatformConnectionInfo {
  id: number;
  platform: string;
  platformUsername: string | null;
  connected: boolean | null;
  connectedAt: string | null;
}

interface StoriesStatus {
  hasStoriesAddon: boolean;
  storiesAddonStatus: string;
  isAdmin: boolean;
}

const CRYPTO_WALLET = "0x6e5aac1641aa495d3cd2508f0704bcc70986e47b";

const PLATFORMS = [
  {
    id: "instagram",
    name: "Instagram Stories",
    icon: SiInstagram,
    color: "text-pink-500",
    description: "Share your shorts as Instagram Stories and Reels",
    setupSteps: [
      "Go to Meta for Developers (developers.facebook.com)",
      "Create an app with Instagram Basic Display API",
      "Get your Instagram Access Token",
      "Paste the token below to connect",
    ],
  },
  {
    id: "tiktok",
    name: "TikTok Stories",
    icon: SiTiktok,
    color: "text-foreground",
    description: "Publish directly to your TikTok account",
    setupSteps: [
      "Go to TikTok for Developers (developers.tiktok.com)",
      "Create an app and enable Content Posting API",
      "Generate your access token",
      "Paste the token below to connect",
    ],
  },
  {
    id: "snapchat",
    name: "Snapchat Stories",
    icon: SiSnapchat,
    color: "text-yellow-400",
    description: "Post your content to Snapchat Stories",
    setupSteps: [
      "Go to Snapchat Kit portal (kit.snapchat.com)",
      "Create a Snap Kit app",
      "Get your access token from the developer portal",
      "Paste the token below to connect",
    ],
  },
  {
    id: "facebook",
    name: "Facebook Stories",
    icon: SiFacebook,
    color: "text-blue-500",
    description: "Share to your Facebook page Stories",
    setupSteps: [
      "Go to Meta for Developers (developers.facebook.com)",
      "Create an app with Pages API access",
      "Generate a Page Access Token with publish permissions",
      "Paste the token below to connect",
    ],
  },
];

function StoriesPaywall() {
  const [cryptoCopied, setCryptoCopied] = useState(false);
  const [txHash, setTxHash] = useState("");
  const [senderName, setSenderName] = useState("");
  const [cryptoSubmitting, setCryptoSubmitting] = useState(false);
  const [bankSubmitting, setBankSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const { toast } = useToast();

  const copyAddress = () => {
    navigator.clipboard.writeText(CRYPTO_WALLET);
    setCryptoCopied(true);
    setTimeout(() => setCryptoCopied(false), 2000);
  };

  const submitCrypto = async () => {
    if (!txHash.trim()) {
      toast({ title: "Enter your transaction hash", variant: "destructive" });
      return;
    }
    setCryptoSubmitting(true);
    try {
      const res = await fetch("/api/stories/crypto-payment", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ txHash: txHash.trim() }),
      });
      if (res.ok) {
        setSubmitted(true);
        queryClient.invalidateQueries({ queryKey: ["/api/stories/status"] });
        toast({ title: "Payment submitted!", description: "Your Stories add-on will be activated after verification." });
      }
    } catch {
      toast({ title: "Something went wrong", variant: "destructive" });
    } finally {
      setCryptoSubmitting(false);
    }
  };

  const submitBank = async () => {
    if (!senderName.trim()) {
      toast({ title: "Enter the name you sent from", variant: "destructive" });
      return;
    }
    setBankSubmitting(true);
    try {
      const res = await fetch("/api/stories/bank-transfer", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ senderName: senderName.trim() }),
      });
      if (res.ok) {
        setSubmitted(true);
        queryClient.invalidateQueries({ queryKey: ["/api/stories/status"] });
        toast({ title: "Transfer submitted!", description: "Your Stories add-on will be activated after verification." });
      }
    } catch {
      toast({ title: "Something went wrong", variant: "destructive" });
    } finally {
      setBankSubmitting(false);
    }
  };

  if (submitted) {
    return (
      <div className="p-6 max-w-2xl mx-auto">
        <Card>
          <CardContent className="pt-6 text-center">
            <CheckCircle2 className="w-12 h-12 text-green-500 mx-auto mb-4" />
            <h3 className="font-bold text-xl mb-2">Payment Submitted</h3>
            <p className="text-muted-foreground text-sm">
              Your Stories add-on payment is being verified. It will be activated once confirmed.
            </p>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="p-6 max-w-2xl mx-auto space-y-6">
      <div className="text-center">
        <div className="inline-flex items-center justify-center w-14 h-14 rounded-md bg-primary/10 mb-4">
          <Layers className="w-7 h-7 text-primary" />
        </div>
        <h1 className="text-2xl font-bold" data-testid="text-stories-title">Stories Hub</h1>
        <p className="text-muted-foreground mt-1">Multi-platform story publishing add-on</p>
      </div>

      <Card>
        <CardHeader className="text-center pb-2">
          <CardTitle className="text-lg">Stories Multi-Platform Add-on</CardTitle>
          <div className="flex items-baseline justify-center gap-1 mt-2">
            <span className="text-4xl font-bold">+$1</span>
            <span className="text-muted-foreground text-sm">/month</span>
          </div>
          <CardDescription className="mt-2">
            Expand your reach beyond YouTube. Publish your shorts as stories across 4 platforms.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-2 gap-3 mb-6">
            {PLATFORMS.map((p) => (
              <div key={p.id} className="flex items-center gap-2 p-3 rounded-md bg-secondary/30">
                <p.icon className={`w-5 h-5 ${p.color}`} />
                <span className="text-sm font-medium">{p.name}</span>
              </div>
            ))}
          </div>
          <ul className="space-y-2 text-sm text-muted-foreground mb-4">
            <li className="flex items-start gap-2">
              <CheckCircle2 className="w-4 h-4 text-primary mt-0.5 shrink-0" />
              Auto-publish shorts to Instagram, TikTok, Snapchat & Facebook
            </li>
            <li className="flex items-start gap-2">
              <CheckCircle2 className="w-4 h-4 text-primary mt-0.5 shrink-0" />
              AI-optimized captions for each platform
            </li>
            <li className="flex items-start gap-2">
              <CheckCircle2 className="w-4 h-4 text-primary mt-0.5 shrink-0" />
              One-click multi-platform distribution
            </li>
          </ul>
        </CardContent>
      </Card>

      <Card>
        <CardHeader className="text-center pb-2">
          <CardTitle className="text-lg flex items-center justify-center gap-2">
            <Wallet className="w-5 h-5" />
            Pay with Crypto
          </CardTitle>
          <CardDescription>Send $1 in USDC or USDT (ERC-20)</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="space-y-2">
            <Label className="text-xs text-muted-foreground">USDC / USDT Wallet Address (ERC-20)</Label>
            <div className="flex items-center gap-2">
              <code className="flex-1 text-xs bg-muted p-2.5 rounded-md break-all select-all" data-testid="text-stories-crypto-address">
                {CRYPTO_WALLET}
              </code>
              <Button size="icon" variant="outline" onClick={copyAddress} data-testid="button-copy-stories-address">
                {cryptoCopied ? <CheckCircle2 className="w-4 h-4 text-green-500" /> : <Copy className="w-4 h-4" />}
              </Button>
            </div>
          </div>
          <div className="space-y-2">
            <Label htmlFor="storiesTxHash" className="text-xs text-muted-foreground">Transaction Hash (after sending)</Label>
            <Input
              id="storiesTxHash"
              placeholder="0x..."
              value={txHash}
              onChange={(e) => setTxHash(e.target.value)}
              data-testid="input-stories-tx-hash"
            />
          </div>
          <Button className="w-full" onClick={submitCrypto} disabled={cryptoSubmitting || !txHash.trim()} data-testid="button-submit-stories-crypto">
            {cryptoSubmitting ? <Loader2 className="w-4 h-4 animate-spin mr-2" /> : <Wallet className="w-4 h-4 mr-2" />}
            {cryptoSubmitting ? "Submitting..." : "Submit Crypto Payment"}
          </Button>
        </CardContent>
      </Card>

      <Card>
        <CardHeader className="text-center pb-2">
          <CardTitle className="text-lg flex items-center justify-center gap-2">
            <Landmark className="w-5 h-5" />
            Bank Transfer (Nigeria)
          </CardTitle>
          <CardDescription>Send NGN equivalent of $1</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="space-y-3">
            <div className="flex items-center justify-between gap-2 text-sm">
              <span className="text-muted-foreground">Bank:</span>
              <span className="font-medium">United Bank for Africa (UBA)</span>
            </div>
            <div className="flex items-center justify-between gap-2 text-sm">
              <span className="text-muted-foreground">Account Number:</span>
              <span className="font-medium font-mono">2138950202</span>
            </div>
            <div className="flex items-center justify-between gap-2 text-sm">
              <span className="text-muted-foreground">Account Name:</span>
              <span className="font-medium">Sunday Joseph Lucky</span>
            </div>
          </div>
          <div className="space-y-2">
            <Label htmlFor="storiesSenderName" className="text-xs text-muted-foreground">Your name (as it appears on the transfer)</Label>
            <Input
              id="storiesSenderName"
              placeholder="Enter your full name"
              value={senderName}
              onChange={(e) => setSenderName(e.target.value)}
              data-testid="input-stories-sender-name"
            />
          </div>
          <Button className="w-full" onClick={submitBank} disabled={bankSubmitting || !senderName.trim()} data-testid="button-submit-stories-bank">
            {bankSubmitting ? <Loader2 className="w-4 h-4 animate-spin mr-2" /> : <Landmark className="w-4 h-4 mr-2" />}
            {bankSubmitting ? "Submitting..." : "I've Sent the Transfer"}
          </Button>
        </CardContent>
      </Card>
    </div>
  );
}

function PlatformCard({
  platform,
  connection,
}: {
  platform: typeof PLATFORMS[0];
  connection?: PlatformConnectionInfo;
}) {
  const { toast } = useToast();
  const [accessToken, setAccessToken] = useState("");
  const [username, setUsername] = useState("");
  const [showSetup, setShowSetup] = useState(false);

  const connectMutation = useMutation({
    mutationFn: async () => {
      const res = await apiRequest("POST", "/api/platforms/connect", {
        platform: platform.id,
        accessToken: accessToken.trim(),
        platformUsername: username.trim() || undefined,
      });
      return res.json();
    },
    onSuccess: () => {
      setAccessToken("");
      setUsername("");
      setShowSetup(false);
      queryClient.invalidateQueries({ queryKey: ["/api/platforms"] });
      toast({ title: `${platform.name} connected!` });
    },
    onError: () => {
      toast({ title: "Connection failed", variant: "destructive" });
    },
  });

  const disconnectMutation = useMutation({
    mutationFn: async () => {
      const res = await apiRequest("POST", "/api/platforms/disconnect", { platform: platform.id });
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/platforms"] });
      toast({ title: `${platform.name} disconnected` });
    },
  });

  const isConnected = connection?.connected === true;

  return (
    <Card data-testid={`card-platform-${platform.id}`}>
      <CardHeader className="flex flex-row items-center justify-between gap-4 space-y-0 pb-3">
        <div className="flex items-center gap-3">
          <platform.icon className={`w-6 h-6 ${platform.color}`} />
          <div>
            <CardTitle className="text-base">{platform.name}</CardTitle>
            <CardDescription className="text-xs">{platform.description}</CardDescription>
          </div>
        </div>
        <Badge variant={isConnected ? "default" : "secondary"} data-testid={`badge-status-${platform.id}`}>
          {isConnected ? "Connected" : "Not Connected"}
        </Badge>
      </CardHeader>
      <CardContent className="space-y-3">
        {isConnected && connection?.platformUsername && (
          <div className="flex items-center gap-2 text-sm text-muted-foreground">
            <span>Account:</span>
            <span className="font-medium text-foreground">{connection.platformUsername}</span>
          </div>
        )}
        {isConnected && connection?.connectedAt && (
          <div className="flex items-center gap-2 text-sm text-muted-foreground">
            <span>Connected:</span>
            <span>{new Date(connection.connectedAt).toLocaleDateString()}</span>
          </div>
        )}

        <div className="flex gap-2 flex-wrap">
          {isConnected ? (
            <>
              <Button variant="outline" size="sm" onClick={() => setShowSetup(!showSetup)} data-testid={`button-reconnect-${platform.id}`}>
                Reconnect
              </Button>
              <Button
                variant="outline"
                size="sm"
                onClick={() => disconnectMutation.mutate()}
                disabled={disconnectMutation.isPending}
                data-testid={`button-disconnect-${platform.id}`}
              >
                <Unlink className="w-3 h-3 mr-1" />
                Disconnect
              </Button>
            </>
          ) : (
            <Button size="sm" onClick={() => setShowSetup(!showSetup)} data-testid={`button-connect-${platform.id}`}>
              Connect
            </Button>
          )}
        </div>

        {showSetup && (
          <div className="mt-3 space-y-3 p-3 rounded-md bg-secondary/30">
            <div>
              <p className="text-xs font-medium mb-2">Setup Steps:</p>
              <ol className="list-decimal list-inside space-y-1 text-xs text-muted-foreground">
                {platform.setupSteps.map((step, i) => (
                  <li key={i}>{step}</li>
                ))}
              </ol>
            </div>
            <div className="space-y-2">
              <Label className="text-xs">Username (optional)</Label>
              <Input
                placeholder={`@your_${platform.id}_username`}
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                data-testid={`input-username-${platform.id}`}
              />
            </div>
            <div className="space-y-2">
              <Label className="text-xs">Access Token</Label>
              <Input
                type="password"
                placeholder="Paste your access token here..."
                value={accessToken}
                onChange={(e) => setAccessToken(e.target.value)}
                data-testid={`input-token-${platform.id}`}
              />
            </div>
            <div className="flex gap-2">
              <Button
                size="sm"
                onClick={() => connectMutation.mutate()}
                disabled={!accessToken.trim() || connectMutation.isPending}
                data-testid={`button-save-${platform.id}`}
              >
                {connectMutation.isPending ? (
                  <Loader2 className="w-3 h-3 animate-spin mr-1" />
                ) : (
                  <CheckCircle2 className="w-3 h-3 mr-1" />
                )}
                Save Connection
              </Button>
              <Button variant="outline" size="sm" onClick={() => setShowSetup(false)}>
                Cancel
              </Button>
            </div>
          </div>
        )}
      </CardContent>
    </Card>
  );
}

export default function StoriesPage() {
  const { data: storiesStatus, isLoading: statusLoading } = useQuery<StoriesStatus>({
    queryKey: ["/api/stories/status"],
  });

  const { data: connections, isLoading: connectionsLoading } = useQuery<PlatformConnectionInfo[]>({
    queryKey: ["/api/platforms"],
    enabled: storiesStatus?.hasStoriesAddon === true,
  });

  if (statusLoading) {
    return (
      <div className="flex items-center justify-center h-full">
        <Loader2 className="w-8 h-8 animate-spin text-primary" />
      </div>
    );
  }

  if (!storiesStatus?.hasStoriesAddon) {
    if (storiesStatus?.storiesAddonStatus === "pending_crypto") {
      return (
        <div className="p-6 max-w-2xl mx-auto">
          <div className="text-center mb-6">
            <div className="inline-flex items-center justify-center w-14 h-14 rounded-md bg-primary/10 mb-4">
              <Layers className="w-7 h-7 text-primary" />
            </div>
            <h1 className="text-2xl font-bold" data-testid="text-stories-title">Stories Hub</h1>
          </div>
          <Card>
            <CardContent className="pt-6 text-center">
              <Loader2 className="w-10 h-10 text-primary mx-auto mb-3 animate-spin" />
              <h3 className="font-bold text-lg mb-1">Payment Under Review</h3>
              <p className="text-muted-foreground text-sm">
                Your Stories add-on payment is being verified. You'll get access once it's confirmed.
              </p>
            </CardContent>
          </Card>
        </div>
      );
    }
    return <StoriesPaywall />;
  }

  const getConnection = (platformId: string) =>
    connections?.find((c) => c.platform === platformId);

  const connectedCount = connections?.filter((c) => c.connected).length || 0;

  return (
    <div className="p-6 max-w-3xl mx-auto space-y-6">
      <div className="flex items-center gap-3 mb-2">
        <div className="inline-flex items-center justify-center w-10 h-10 rounded-md bg-primary/10">
          <Layers className="w-5 h-5 text-primary" />
        </div>
        <div>
          <h1 className="text-2xl font-bold" data-testid="text-stories-title">Stories Hub</h1>
          <p className="text-muted-foreground text-sm">
            Manage your multi-platform story publishing connections
          </p>
        </div>
      </div>

      <Card>
        <CardContent className="py-4">
          <div className="flex items-center justify-between gap-4 flex-wrap">
            <div className="flex items-center gap-3">
              <Badge variant="default" data-testid="badge-addon-active">Add-on Active</Badge>
              <span className="text-sm text-muted-foreground">
                {connectedCount} of {PLATFORMS.length} platforms connected
              </span>
            </div>
            <div className="flex items-center gap-1">
              {PLATFORMS.map((p) => {
                const conn = getConnection(p.id);
                return conn?.connected ? (
                  <p.icon key={p.id} className={`w-4 h-4 ${p.color}`} />
                ) : (
                  <p.icon key={p.id} className="w-4 h-4 text-muted-foreground/30" />
                );
              })}
            </div>
          </div>
        </CardContent>
      </Card>

      {connectionsLoading ? (
        <div className="flex items-center justify-center py-12">
          <Loader2 className="w-6 h-6 animate-spin text-primary" />
        </div>
      ) : (
        <div className="space-y-4">
          {PLATFORMS.map((platform) => (
            <PlatformCard
              key={platform.id}
              platform={platform}
              connection={getConnection(platform.id)}
            />
          ))}
        </div>
      )}
    </div>
  );
}
