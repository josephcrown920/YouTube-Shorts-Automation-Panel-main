import { useQuery, useMutation } from "@tanstack/react-query";
import { queryClient, apiRequest } from "@/lib/queryClient";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from "@/components/ui/dialog";
import { useToast } from "@/hooks/use-toast";
import { useState, useEffect } from "react";
import { useLocation } from "wouter";
import { Settings, Clock, Calendar, Repeat, Play, Upload, FolderOpen, Sparkles, RefreshCw, Share2, Copy, CheckCircle2, Users, AlertTriangle, Trash2, XCircle } from "lucide-react";

interface SchedulerSettings {
  postsPerDay: number;
  postTimeHour: number;
  intervalMinutes: number;
  cooldownDays: number;
  isEnabled: boolean;
}

interface VaultVideo {
  filename: string;
  size: number;
  addedAt: string;
}

interface ReferralData {
  referralCode: string;
  referralLink: string;
  totalReferrals: number;
  convertedReferrals: number;
}

function ReferralSection() {
  const { toast } = useToast();
  const [copied, setCopied] = useState(false);

  const { data: referralData, isLoading } = useQuery<ReferralData>({
    queryKey: ["/api/referral/my-code"],
  });

  const copyLink = () => {
    if (!referralData?.referralLink) return;
    navigator.clipboard.writeText(referralData.referralLink);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
    toast({ title: "Referral link copied!", description: "Share it with fellow creators." });
  };

  if (isLoading) {
    return (
      <Card className="bg-[#1a1a1a] border-[#333]">
        <CardContent className="pt-6 text-center">
          <div className="animate-spin w-6 h-6 border-2 border-red-500 border-t-transparent rounded-full mx-auto" />
        </CardContent>
      </Card>
    );
  }

  return (
    <Card className="bg-[#1a1a1a] border-[#333]">
      <CardHeader>
        <CardTitle className="text-white flex items-center gap-2">
          <Share2 className="w-5 h-5 text-red-500" />
          Refer a Creator
        </CardTitle>
        <CardDescription>Share your referral link to invite other creators to the platform.</CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="grid grid-cols-2 gap-3">
          <div className="bg-[#0f0f0f] rounded-lg p-3 text-center">
            <p className="text-2xl font-bold text-white" data-testid="text-total-referrals">{referralData?.totalReferrals || 0}</p>
            <p className="text-xs text-gray-500 flex items-center justify-center gap-1 mt-1">
              <Users className="w-3 h-3" />
              Total Referred
            </p>
          </div>
          <div className="bg-[#0f0f0f] rounded-lg p-3 text-center">
            <p className="text-2xl font-bold text-white" data-testid="text-converted-referrals">{referralData?.convertedReferrals || 0}</p>
            <p className="text-xs text-gray-500 flex items-center justify-center gap-1 mt-1">
              <CheckCircle2 className="w-3 h-3" />
              Converted
            </p>
          </div>
        </div>

        <div className="space-y-2">
          <Label className="text-gray-300 text-xs">Your Referral Link</Label>
          <div className="flex items-center gap-2">
            <code className="flex-1 text-xs bg-[#0f0f0f] border border-[#333] px-3 py-2 rounded-md truncate text-gray-300" data-testid="text-referral-link-settings">
              {referralData?.referralLink || "Loading..."}
            </code>
            <Button
              size="icon"
              variant="outline"
              className="border-[#333] hover:bg-[#333] shrink-0"
              onClick={copyLink}
              data-testid="button-copy-referral"
            >
              {copied ? <CheckCircle2 className="w-4 h-4 text-green-500" /> : <Copy className="w-4 h-4 text-gray-300" />}
            </Button>
          </div>
          <p className="text-xs text-gray-500">
            Share this link with other creators. When they sign up and subscribe, your referral is counted.
          </p>
        </div>
      </CardContent>
    </Card>
  );
}

interface SubStatus {
  subscriptionStatus: string;
  subscriptionActivatedAt: string | null;
}

function AccountManagement() {
  const { toast } = useToast();
  const [, navigate] = useLocation();
  const [cancelOpen, setCancelOpen] = useState(false);
  const [deleteOpen, setDeleteOpen] = useState(false);

  const { data: sub } = useQuery<SubStatus>({ queryKey: ["/api/subscription/status"] });

  const cancelMutation = useMutation({
    mutationFn: () => apiRequest("POST", "/api/subscription/cancel"),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/subscription/status"] });
      setCancelOpen(false);
      toast({ title: "Subscription cancelled", description: "Your access has ended." });
    },
    onError: (e: any) => toast({ title: "Error", description: e.message || "Failed to cancel.", variant: "destructive" }),
  });

  const deleteMutation = useMutation({
    mutationFn: () => apiRequest("DELETE", "/api/account"),
    onSuccess: () => {
      setDeleteOpen(false);
      toast({ title: "Account deleted", description: "Your account and data have been removed." });
      setTimeout(() => { window.location.href = "/"; }, 1500);
    },
    onError: (e: any) => toast({ title: "Error", description: e.message || "Failed to delete account.", variant: "destructive" }),
  });

  const isActive = sub?.subscriptionStatus === "active";

  return (
    <>
      <Card className="bg-[#1a1a1a] border-red-900/40">
        <CardHeader>
          <CardTitle className="text-white flex items-center gap-2">
            <AlertTriangle className="w-5 h-5 text-red-500" />
            Account Management
          </CardTitle>
          <CardDescription>Manage your subscription and account data.</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          {isActive && (
            <div className="flex items-center justify-between p-3 bg-[#0f0f0f] rounded-lg border border-[#333]">
              <div>
                <p className="text-sm font-medium text-white">Cancel Subscription</p>
                <p className="text-xs text-gray-500 mt-0.5">Ends your access immediately. No refunds on manual payments.</p>
              </div>
              <Button
                variant="outline"
                size="sm"
                className="border-red-800 text-red-400 hover:bg-red-900/20 shrink-0"
                onClick={() => setCancelOpen(true)}
                data-testid="button-cancel-subscription"
              >
                <XCircle className="w-4 h-4 mr-1" />
                Cancel
              </Button>
            </div>
          )}

          <div className="flex items-center justify-between p-3 bg-[#0f0f0f] rounded-lg border border-red-900/30">
            <div>
              <p className="text-sm font-medium text-white">Delete Account</p>
              <p className="text-xs text-gray-500 mt-0.5">Permanently deletes your account and all associated data. This cannot be undone.</p>
            </div>
            <Button
              variant="destructive"
              size="sm"
              className="shrink-0"
              onClick={() => setDeleteOpen(true)}
              data-testid="button-delete-account"
            >
              <Trash2 className="w-4 h-4 mr-1" />
              Delete
            </Button>
          </div>
        </CardContent>
      </Card>

      <Dialog open={cancelOpen} onOpenChange={setCancelOpen}>
        <DialogContent className="bg-[#1a1a1a] border-[#333] text-white">
          <DialogHeader>
            <DialogTitle>Cancel Subscription?</DialogTitle>
            <DialogDescription className="text-gray-400">
              Your access will end immediately. Manual payments (crypto/bank) are non-refundable.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter className="gap-2">
            <Button variant="outline" className="border-[#333] text-white" onClick={() => setCancelOpen(false)}>
              Keep Subscription
            </Button>
            <Button
              variant="destructive"
              disabled={cancelMutation.isPending}
              onClick={() => cancelMutation.mutate()}
              data-testid="button-confirm-cancel"
            >
              {cancelMutation.isPending ? "Cancelling…" : "Yes, Cancel"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={deleteOpen} onOpenChange={setDeleteOpen}>
        <DialogContent className="bg-[#1a1a1a] border-[#333] text-white">
          <DialogHeader>
            <DialogTitle>Delete Account Permanently?</DialogTitle>
            <DialogDescription className="text-gray-400">
              This will permanently delete your account, branding settings, platform connections, and referral history. This <strong className="text-white">cannot be undone</strong>.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter className="gap-2">
            <Button variant="outline" className="border-[#333] text-white" onClick={() => setDeleteOpen(false)}>
              Keep My Account
            </Button>
            <Button
              variant="destructive"
              disabled={deleteMutation.isPending}
              onClick={() => deleteMutation.mutate()}
              data-testid="button-confirm-delete"
            >
              {deleteMutation.isPending ? "Deleting…" : "Delete My Account"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}

export default function SettingsPage() {
  const { toast } = useToast();
  const [settings, setSettings] = useState<SchedulerSettings>({
    postsPerDay: 6,
    postTimeHour: 12,
    intervalMinutes: 20,
    cooldownDays: 30,
    isEnabled: false
  });

  const { data: savedSettings, isLoading } = useQuery<SchedulerSettings>({
    queryKey: ["/api/scheduler/settings"]
  });

  const { data: vaultVideos } = useQuery<VaultVideo[]>({
    queryKey: ["/api/vault"]
  });

  useEffect(() => {
    if (savedSettings) {
      setSettings(savedSettings);
    }
  }, [savedSettings]);

  const saveMutation = useMutation({
    mutationFn: async (newSettings: SchedulerSettings) => {
      return apiRequest("POST", "/api/scheduler/settings", newSettings);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/scheduler/settings"] });
      toast({ title: "Settings saved", description: "Your scheduler settings have been updated." });
    },
    onError: () => {
      toast({ title: "Error", description: "Failed to save settings.", variant: "destructive" });
    }
  });

  const runNowMutation = useMutation({
    mutationFn: async () => {
      return apiRequest("POST", "/api/scheduler/run");
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/vault"] });
      queryClient.invalidateQueries({ queryKey: ["/api/queue"] });
      toast({ title: "Scheduler running", description: "Videos are being queued for upload." });
    }
  });

  const [aiPreview, setAiPreview] = useState<{ title: string; description: string } | null>(null);
  const [previewFilename, setPreviewFilename] = useState("my_video.mp4");

  const previewMutation = useMutation({
    mutationFn: async (filename: string) => {
      const res = await apiRequest("POST", "/api/ai/preview", { filename });
      return res.json();
    },
    onSuccess: (data) => {
      setAiPreview({ title: data.title, description: data.description });
      toast({ title: "AI Preview Generated", description: "Check out the AI-generated title and description below!" });
    },
    onError: () => {
      toast({ title: "Error", description: "Failed to generate preview.", variant: "destructive" });
    }
  });

  const formatFileSize = (bytes: number) => {
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
    return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
  };

  if (isLoading) {
    return (
      <div className="flex items-center justify-center h-full">
        <div className="animate-spin w-8 h-8 border-2 border-red-500 border-t-transparent rounded-full" />
      </div>
    );
  }

  return (
    <div className="p-6 max-w-4xl mx-auto space-y-6">
      <div className="flex items-center gap-3 mb-6">
        <Settings className="w-8 h-8 text-red-500" />
        <div>
          <h1 className="text-2xl font-bold text-white">Scheduler Settings</h1>
          <p className="text-gray-400">Configure automatic daily posting from your Video Vault</p>
        </div>
      </div>

      <div className="grid gap-6 md:grid-cols-2">
        <Card className="bg-[#1a1a1a] border-[#333]">
          <CardHeader>
            <CardTitle className="text-white flex items-center gap-2">
              <Clock className="w-5 h-5 text-red-500" />
              Posting Schedule
            </CardTitle>
            <CardDescription>Configure how many videos to post daily</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="flex items-center justify-between">
              <Label htmlFor="enabled" className="text-gray-300">Enable Scheduler</Label>
              <Switch
                id="enabled"
                checked={settings.isEnabled}
                onCheckedChange={(checked) => setSettings({ ...settings, isEnabled: checked })}
                data-testid="switch-scheduler-enabled"
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="postsPerDay" className="text-gray-300">Posts Per Day</Label>
              <Input
                id="postsPerDay"
                type="number"
                min={1}
                max={50}
                value={settings.postsPerDay}
                onChange={(e) => setSettings({ ...settings, postsPerDay: Math.min(50, parseInt(e.target.value) || 1) })}
                className="bg-[#0f0f0f] border-[#333] text-white"
                data-testid="input-posts-per-day"
              />
              <p className="text-xs text-gray-500">Set how many Shorts to post each day</p>
            </div>

            <div className="space-y-2">
              <Label htmlFor="postTimeHour" className="text-gray-300">Start Time (Hour)</Label>
              <Input
                id="postTimeHour"
                type="number"
                min={0}
                max={23}
                value={settings.postTimeHour}
                onChange={(e) => setSettings({ ...settings, postTimeHour: parseInt(e.target.value) || 12 })}
                className="bg-[#0f0f0f] border-[#333] text-white"
                data-testid="input-post-time"
              />
              <p className="text-xs text-gray-500">24-hour format - when first post goes out</p>
            </div>

            <div className="space-y-2">
              <Label htmlFor="intervalMinutes" className="text-gray-300">Interval Between Posts</Label>
              <select
                id="intervalMinutes"
                value={settings.intervalMinutes}
                onChange={(e) => setSettings({ ...settings, intervalMinutes: parseInt(e.target.value) })}
                className="w-full h-10 px-3 bg-[#0f0f0f] border border-[#333] text-white rounded-md"
                data-testid="select-interval"
              >
                <option value={20}>20 minutes</option>
                <option value={30}>30 minutes</option>
                <option value={60}>1 hour</option>
                <option value={120}>2 hours</option>
                <option value={180}>3 hours</option>
              </select>
              <p className="text-xs text-gray-500">Time gap between each post</p>
            </div>
          </CardContent>
        </Card>

        <Card className="bg-[#1a1a1a] border-[#333]">
          <CardHeader>
            <CardTitle className="text-white flex items-center gap-2">
              <Repeat className="w-5 h-5 text-red-500" />
              Cooldown Settings
            </CardTitle>
            <CardDescription>Prevent reposting the same video too soon</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="cooldownDays" className="text-gray-300">Cooldown Period (Days)</Label>
              <Input
                id="cooldownDays"
                type="number"
                min={1}
                max={365}
                value={settings.cooldownDays}
                onChange={(e) => setSettings({ ...settings, cooldownDays: parseInt(e.target.value) || 30 })}
                className="bg-[#0f0f0f] border-[#333] text-white"
                data-testid="input-cooldown-days"
              />
              <p className="text-xs text-gray-500">Videos won't be reposted until this many days have passed</p>
            </div>

            <div className="pt-4 space-y-3">
              <Button 
                onClick={() => saveMutation.mutate(settings)}
                disabled={saveMutation.isPending}
                className="w-full bg-red-600 hover:bg-red-700"
                data-testid="button-save-settings"
              >
                {saveMutation.isPending ? "Saving..." : "Save Settings"}
              </Button>
              
              <Button 
                onClick={() => runNowMutation.mutate()}
                disabled={runNowMutation.isPending}
                variant="outline"
                className="w-full border-[#333] text-white hover:bg-[#333]"
                data-testid="button-run-scheduler"
              >
                <Play className="w-4 h-4 mr-2" />
                {runNowMutation.isPending ? "Running..." : "Run Scheduler Now"}
              </Button>
            </div>
          </CardContent>
        </Card>
      </div>

      <Card className="bg-[#1a1a1a] border-[#333]">
        <CardHeader>
          <CardTitle className="text-white flex items-center gap-2">
            <FolderOpen className="w-5 h-5 text-red-500" />
            Video Vault
          </CardTitle>
          <CardDescription>
            Upload all your videos here. The scheduler will automatically pick and post them daily.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="mb-4 p-4 bg-[#0f0f0f] rounded-lg border border-dashed border-[#333]">
            <div className="text-center text-gray-400">
              <Upload className="w-8 h-8 mx-auto mb-2 opacity-50" />
              <p className="text-sm">Upload videos to <code className="text-red-400">Video_Vault/</code> folder</p>
              <p className="text-xs mt-1">Or use the iOS Shortcut with endpoint: <code className="text-red-400">/api/vault/upload</code></p>
            </div>
          </div>

          {vaultVideos && vaultVideos.length > 0 ? (
            <div className="space-y-2">
              <div className="flex items-center justify-between text-sm text-gray-400 px-2">
                <span>Filename</span>
                <span>Size</span>
              </div>
              {vaultVideos.map((video, i) => (
                <div 
                  key={i} 
                  className="flex items-center justify-between p-3 bg-[#0f0f0f] rounded-lg"
                  data-testid={`vault-video-${i}`}
                >
                  <span className="text-gray-300 text-sm truncate max-w-[300px]">{video.filename}</span>
                  <span className="text-gray-500 text-sm">{formatFileSize(video.size)}</span>
                </div>
              ))}
              <p className="text-center text-sm text-gray-500 pt-2">
                {vaultVideos.length} video{vaultVideos.length !== 1 ? 's' : ''} in vault
              </p>
            </div>
          ) : (
            <p className="text-center text-gray-500 py-4">No videos in vault yet</p>
          )}
        </CardContent>
      </Card>

      <Card className="bg-[#1a1a1a] border-[#333]">
        <CardHeader>
          <CardTitle className="text-white flex items-center gap-2">
            <Sparkles className="w-5 h-5 text-red-500" />
            AI Caption Preview
          </CardTitle>
          <CardDescription>Test how AI generates titles and descriptions for your videos</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="flex gap-2">
            <Input
              value={previewFilename}
              onChange={(e) => setPreviewFilename(e.target.value)}
              placeholder="Enter a video filename..."
              className="bg-[#0f0f0f] border-[#333] text-white flex-1"
              data-testid="input-preview-filename"
            />
            <Button 
              onClick={() => previewMutation.mutate(previewFilename)}
              disabled={previewMutation.isPending}
              className="bg-red-600 hover:bg-red-700"
              data-testid="button-generate-preview"
            >
              {previewMutation.isPending ? (
                <RefreshCw className="w-4 h-4 animate-spin" />
              ) : (
                <Sparkles className="w-4 h-4" />
              )}
              <span className="ml-2">{previewMutation.isPending ? "Generating..." : "Generate"}</span>
            </Button>
          </div>

          {aiPreview && (
            <div className="space-y-3 p-4 bg-[#0f0f0f] rounded-lg border border-[#333]">
              <div>
                <p className="text-xs text-gray-500 uppercase tracking-wider mb-1">AI Generated Title</p>
                <p className="text-white font-bold text-lg">{aiPreview.title}</p>
              </div>
              <div>
                <p className="text-xs text-gray-500 uppercase tracking-wider mb-1">AI Generated Description</p>
                <p className="text-gray-300 text-sm">{aiPreview.description}</p>
              </div>
            </div>
          )}

          {!aiPreview && (
            <div className="text-center py-6 text-gray-500">
              <Sparkles className="w-8 h-8 mx-auto mb-2 opacity-30" />
              <p className="text-sm">Enter a filename and click Generate to preview AI captions</p>
            </div>
          )}
        </CardContent>
      </Card>

      <Card className="bg-[#1a1a1a] border-[#333]">
        <CardHeader>
          <CardTitle className="text-white flex items-center gap-2">
            <Calendar className="w-5 h-5 text-red-500" />
            How It Works
          </CardTitle>
        </CardHeader>
        <CardContent className="text-gray-400 space-y-2 text-sm">
          <p>1. <strong className="text-white">Upload videos</strong> to the Video Vault folder (all at once)</p>
          <p>2. <strong className="text-white">Enable the scheduler</strong> and set how many posts per day</p>
          <p>3. <strong className="text-white">Click "Run Scheduler Now"</strong> or wait for the scheduled time</p>
          <p>4. <strong className="text-white">Videos are queued</strong> to Raw_Videos for processing</p>
          <p>5. <strong className="text-white">Start the automation engine</strong> to process and upload</p>
          <p>6. <strong className="text-white">30-day cooldown</strong> prevents the same video from reposting</p>
        </CardContent>
      </Card>

      <ReferralSection />
      <AccountManagement />
    </div>
  );
}
