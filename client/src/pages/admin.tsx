import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { apiRequest } from "@/lib/queryClient";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Users, DollarSign, Crown, UserCheck, Loader2, Layers, CheckCircle2, Send, Clock, RefreshCw, Trash2, Copy, Plus, Zap, Settings2, ChevronDown, ChevronUp, Globe, Share2, TrendingUp, Pencil, Webhook } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { useState } from "react";

interface AdminUser {
  id: string;
  email: string | null;
  firstName: string | null;
  lastName: string | null;
  profileImageUrl: string | null;
  subscriptionStatus: string | null;
  storiesAddon: boolean | null;
  storiesAddonStatus: string | null;
  isAdmin: boolean;
  hasAccess: boolean;
  createdAt: string | null;
}

interface AdminData {
  users: AdminUser[];
  stats: {
    totalUsers: number;
    activeSubscribers: number;
    monthlyRevenue: number;
    adminCount: number;
  };
}

interface OAuthInfo {
  homepageUrl: string;
  authorizedJsOrigin: string;
  authorizedRedirectUri: string;
}

interface ReferralStat {
  referrerId: string;
  email: string;
  name: string;
  totalReferrals: number;
  convertedReferrals: number;
}

interface AdminReferralData {
  totalReferrals: number;
  convertedReferrals: number;
  referrerStats: ReferralStat[];
}

interface PitchTarget {
  id: number;
  targetName: string;
  platform: string;
  contactInfo: string;
  contentBeingPitched: string;
  niche: string | null;
  status: string;
  lastContactedDate: string | null;
  nextFollowUpDate: string | null;
  generatedPitchText: string | null;
  notes: string | null;
  createdAt: string | null;
}

interface PitchSchedulerSettings {
  id: number;
  pitchesPerDay: number;
  followUpIntervalDays: number;
}

const STATUS_OPTIONS = ["not_sent", "pitched", "followed_up", "responded", "passed"];
const STATUS_LABELS: Record<string, string> = {
  not_sent: "Not Sent",
  pitched: "Pitched",
  followed_up: "Followed Up",
  responded: "Responded",
  passed: "Passed",
};
const STATUS_COLORS: Record<string, string> = {
  not_sent: "bg-gray-100 text-gray-700 dark:bg-gray-800 dark:text-gray-300",
  pitched: "bg-blue-100 text-blue-700 dark:bg-blue-900 dark:text-blue-300",
  followed_up: "bg-yellow-100 text-yellow-700 dark:bg-yellow-900 dark:text-yellow-300",
  responded: "bg-green-100 text-green-700 dark:bg-green-900 dark:text-green-300",
  passed: "bg-red-100 text-red-700 dark:bg-red-900 dark:text-red-300",
};

function isDueForFollowUp(target: PitchTarget, followUpIntervalDays: number): boolean {
  if (target.status !== "pitched" && target.status !== "followed_up") return false;
  const lastContact = target.lastContactedDate ? new Date(target.lastContactedDate) : null;
  if (!lastContact) return target.status === "pitched";
  const daysSince = Math.floor((Date.now() - lastContact.getTime()) / (1000 * 60 * 60 * 24));
  return daysSince >= followUpIntervalDays;
}

function AddTargetDialog({ onAdded }: { onAdded: () => void }) {
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState({
    targetName: "",
    platform: "",
    contactInfo: "",
    contentBeingPitched: "",
    niche: "",
    notes: "",
  });
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const createMutation = useMutation({
    mutationFn: async (data: typeof form) => {
      const res = await apiRequest("POST", "/api/admin/pitching/targets", data);
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/admin/pitching/targets"] });
      toast({ title: "Pitch target added" });
      setForm({ targetName: "", platform: "", contactInfo: "", contentBeingPitched: "", niche: "", notes: "" });
      setOpen(false);
      onAdded();
    },
    onError: () => {
      toast({ title: "Failed to add target", variant: "destructive" });
    },
  });

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button size="sm" data-testid="button-add-pitch-target">
          <Plus className="w-4 h-4 mr-1" /> Add Target
        </Button>
      </DialogTrigger>
      <DialogContent className="max-w-lg">
        <DialogHeader>
          <DialogTitle>Add Pitch Target</DialogTitle>
        </DialogHeader>
        <div className="space-y-3">
          <div>
            <Label>Creator / Curator Name</Label>
            <Input
              data-testid="input-target-name"
              value={form.targetName}
              onChange={e => setForm(f => ({ ...f, targetName: e.target.value }))}
              placeholder="e.g. LoFi Girl, ChillHop Music"
            />
          </div>
          <div>
            <Label>Platform</Label>
            <Input
              data-testid="input-target-platform"
              value={form.platform}
              onChange={e => setForm(f => ({ ...f, platform: e.target.value }))}
              placeholder="e.g. YouTube, Spotify, Instagram"
            />
          </div>
          <div>
            <Label>Contact Info (URL or email)</Label>
            <Input
              data-testid="input-target-contact"
              value={form.contactInfo}
              onChange={e => setForm(f => ({ ...f, contactInfo: e.target.value }))}
              placeholder="e.g. https://youtube.com/... or hello@example.com"
            />
          </div>
          <div>
            <Label>Content Being Pitched</Label>
            <Textarea
              data-testid="input-target-content"
              value={form.contentBeingPitched}
              onChange={e => setForm(f => ({ ...f, contentBeingPitched: e.target.value }))}
              placeholder="Describe the song/video you're pitching, its genre, mood, BPM, etc."
              rows={3}
            />
          </div>
          <div>
            <Label>Creator Niche (optional)</Label>
            <Input
              data-testid="input-target-niche"
              value={form.niche}
              onChange={e => setForm(f => ({ ...f, niche: e.target.value }))}
              placeholder="e.g. lo-fi beats, motivational vlogs"
            />
          </div>
          <div>
            <Label>Notes (optional)</Label>
            <Input
              data-testid="input-target-notes"
              value={form.notes}
              onChange={e => setForm(f => ({ ...f, notes: e.target.value }))}
              placeholder="Any notes about this contact"
            />
          </div>
          <Button
            className="w-full"
            onClick={() => createMutation.mutate(form)}
            disabled={createMutation.isPending || !form.targetName || !form.platform || !form.contactInfo || !form.contentBeingPitched}
            data-testid="button-submit-pitch-target"
          >
            {createMutation.isPending ? <Loader2 className="w-4 h-4 animate-spin mr-2" /> : null}
            Add Target
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}

function EditTargetDialog({ target, onUpdated }: { target: PitchTarget; onUpdated: () => void }) {
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState({
    targetName: target.targetName,
    platform: target.platform,
    contactInfo: target.contactInfo,
    contentBeingPitched: target.contentBeingPitched,
    niche: target.niche || "",
    notes: target.notes || "",
  });
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const updateMutation = useMutation({
    mutationFn: async (data: typeof form) => {
      const res = await apiRequest("PATCH", `/api/admin/pitching/targets/${target.id}`, data);
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/admin/pitching/targets"] });
      toast({ title: "Target updated" });
      setOpen(false);
      onUpdated();
    },
    onError: () => {
      toast({ title: "Failed to update target", variant: "destructive" });
    },
  });

  return (
    <Dialog open={open} onOpenChange={(o) => {
      setOpen(o);
      if (o) setForm({
        targetName: target.targetName,
        platform: target.platform,
        contactInfo: target.contactInfo,
        contentBeingPitched: target.contentBeingPitched,
        niche: target.niche || "",
        notes: target.notes || "",
      });
    }}>
      <DialogTrigger asChild>
        <Button size="sm" variant="outline" data-testid={`button-edit-pitch-${target.id}`}>
          <Pencil className="w-3 h-3" />
        </Button>
      </DialogTrigger>
      <DialogContent className="max-w-lg">
        <DialogHeader>
          <DialogTitle>Edit Pitch Target</DialogTitle>
        </DialogHeader>
        <div className="space-y-3">
          <div>
            <Label>Creator / Curator Name</Label>
            <Input value={form.targetName} onChange={e => setForm(f => ({ ...f, targetName: e.target.value }))} data-testid="input-edit-target-name" />
          </div>
          <div>
            <Label>Platform</Label>
            <Input value={form.platform} onChange={e => setForm(f => ({ ...f, platform: e.target.value }))} data-testid="input-edit-target-platform" />
          </div>
          <div>
            <Label>Contact Info (URL or email)</Label>
            <Input value={form.contactInfo} onChange={e => setForm(f => ({ ...f, contactInfo: e.target.value }))} data-testid="input-edit-target-contact" />
          </div>
          <div>
            <Label>Content Being Pitched</Label>
            <Textarea value={form.contentBeingPitched} onChange={e => setForm(f => ({ ...f, contentBeingPitched: e.target.value }))} rows={3} data-testid="input-edit-target-content" />
          </div>
          <div>
            <Label>Creator Niche (optional)</Label>
            <Input value={form.niche} onChange={e => setForm(f => ({ ...f, niche: e.target.value }))} data-testid="input-edit-target-niche" />
          </div>
          <div>
            <Label>Notes (optional)</Label>
            <Input value={form.notes} onChange={e => setForm(f => ({ ...f, notes: e.target.value }))} data-testid="input-edit-target-notes" />
          </div>
          <Button
            className="w-full"
            onClick={() => updateMutation.mutate(form)}
            disabled={updateMutation.isPending || !form.targetName || !form.platform || !form.contactInfo || !form.contentBeingPitched}
            data-testid="button-submit-edit-target"
          >
            {updateMutation.isPending ? <Loader2 className="w-4 h-4 animate-spin mr-2" /> : null}
            Save Changes
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}

interface PitchHistoryEntry {
  id: number;
  pitchTargetId: number;
  action: string;
  note: string | null;
  createdAt: string | null;
}

function PitchTargetRow({ target, followUpIntervalDays }: { target: PitchTarget; followUpIntervalDays: number }) {
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [expanded, setExpanded] = useState(false);

  const { data: history = [] } = useQuery<PitchHistoryEntry[]>({
    queryKey: ["/api/admin/pitching/history", target.id],
    enabled: expanded,
  });

  const updateMutation = useMutation({
    mutationFn: async (updates: Partial<PitchTarget>) => {
      const res = await apiRequest("PATCH", `/api/admin/pitching/targets/${target.id}`, updates);
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/admin/pitching/targets"] });
      queryClient.invalidateQueries({ queryKey: ["/api/admin/pitching/history", target.id] });
      queryClient.invalidateQueries({ queryKey: ["/api/admin/pitching/scheduler"] });
    },
    onError: () => {
      toast({ title: "Failed to update", variant: "destructive" });
    },
  });

  const deleteMutation = useMutation({
    mutationFn: async () => {
      const res = await apiRequest("DELETE", `/api/admin/pitching/targets/${target.id}`);
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/admin/pitching/targets"] });
      toast({ title: "Target deleted" });
    },
    onError: () => {
      toast({ title: "Failed to delete", variant: "destructive" });
    },
  });

  const generateMutation = useMutation({
    mutationFn: async () => {
      const res = await apiRequest("POST", `/api/admin/pitching/targets/${target.id}/generate-pitch`, {});
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/admin/pitching/targets"] });
      queryClient.invalidateQueries({ queryKey: ["/api/admin/pitching/history", target.id] });
      toast({ title: "Pitch generated!" });
      setExpanded(true);
    },
    onError: () => {
      toast({ title: "Failed to generate pitch", variant: "destructive" });
    },
  });

  const dueForFollowUp = isDueForFollowUp(target, followUpIntervalDays);

  const markStatus = (status: string) => {
    const updates: Partial<PitchTarget> = { status };
    if (status === "pitched" || status === "followed_up") {
      updates.lastContactedDate = new Date().toISOString();
    }
    updateMutation.mutate(updates);
  };

  const copyPitch = () => {
    if (target.generatedPitchText) {
      navigator.clipboard.writeText(target.generatedPitchText);
      toast({ title: "Pitch copied to clipboard" });
    }
  };

  return (
    <div
      className={`rounded-lg border p-4 space-y-3 ${dueForFollowUp ? "border-yellow-400 dark:border-yellow-600 bg-yellow-50/50 dark:bg-yellow-900/10" : "border-border bg-secondary/20"}`}
      data-testid={`card-pitch-target-${target.id}`}
    >
      <div className="flex items-start justify-between gap-3">
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2 flex-wrap">
            <p className="font-medium text-sm" data-testid={`text-target-name-${target.id}`}>{target.targetName}</p>
            <Badge variant="outline" className="text-xs">{target.platform}</Badge>
            <span className={`text-xs px-2 py-0.5 rounded-full font-medium ${STATUS_COLORS[target.status]}`} data-testid={`status-pitch-${target.id}`}>
              {STATUS_LABELS[target.status] || target.status}
            </span>
            {dueForFollowUp && (
              <span className="text-xs px-2 py-0.5 rounded-full bg-yellow-200 text-yellow-800 dark:bg-yellow-800 dark:text-yellow-200 font-medium">
                Follow-up due
              </span>
            )}
          </div>
          <p className="text-xs text-muted-foreground mt-1 truncate">{target.contactInfo}</p>
          {target.lastContactedDate && (
            <p className="text-xs text-muted-foreground">
              Last contacted: {new Date(target.lastContactedDate).toLocaleDateString()}
            </p>
          )}
        </div>
        <div className="flex items-center gap-1.5 flex-shrink-0">
          <Button
            size="sm"
            variant="outline"
            onClick={() => setExpanded(!expanded)}
            data-testid={`button-expand-${target.id}`}
          >
            {expanded ? <ChevronUp className="w-3 h-3" /> : <ChevronDown className="w-3 h-3" />}
          </Button>
          <EditTargetDialog target={target} onUpdated={() => {}} />
          <Button
            size="sm"
            variant="outline"
            onClick={() => generateMutation.mutate()}
            disabled={generateMutation.isPending}
            data-testid={`button-generate-pitch-${target.id}`}
          >
            {generateMutation.isPending ? <Loader2 className="w-3 h-3 animate-spin" /> : <Zap className="w-3 h-3" />}
            <span className="ml-1 hidden sm:inline">Generate</span>
          </Button>
          <Button
            size="sm"
            variant="ghost"
            className="text-destructive hover:text-destructive"
            onClick={() => deleteMutation.mutate()}
            disabled={deleteMutation.isPending}
            data-testid={`button-delete-pitch-${target.id}`}
          >
            <Trash2 className="w-3 h-3" />
          </Button>
        </div>
      </div>

      {expanded && (
        <div className="space-y-3 border-t pt-3">
          <div>
            <p className="text-xs text-muted-foreground font-medium mb-1">Content Being Pitched</p>
            <p className="text-sm">{target.contentBeingPitched}</p>
          </div>
          {target.niche && (
            <div>
              <p className="text-xs text-muted-foreground font-medium mb-1">Creator Niche</p>
              <p className="text-sm">{target.niche}</p>
            </div>
          )}
          {target.notes && (
            <div>
              <p className="text-xs text-muted-foreground font-medium mb-1">Notes</p>
              <p className="text-sm">{target.notes}</p>
            </div>
          )}

          {target.generatedPitchText && (
            <div>
              <div className="flex items-center justify-between mb-1">
                <p className="text-xs text-muted-foreground font-medium">Generated Pitch</p>
                <Button size="sm" variant="ghost" onClick={copyPitch} data-testid={`button-copy-pitch-${target.id}`}>
                  <Copy className="w-3 h-3 mr-1" /> Copy
                </Button>
              </div>
              <div className="bg-muted rounded p-3 text-sm whitespace-pre-wrap" data-testid={`text-generated-pitch-${target.id}`}>
                {target.generatedPitchText}
              </div>
            </div>
          )}

          <div>
            <p className="text-xs text-muted-foreground font-medium mb-2">Update Status</p>
            <div className="flex flex-wrap gap-2">
              {STATUS_OPTIONS.map(s => (
                <button
                  key={s}
                  onClick={() => markStatus(s)}
                  disabled={updateMutation.isPending || target.status === s}
                  className={`text-xs px-3 py-1 rounded-full border transition-colors ${target.status === s ? "opacity-50 cursor-default" : "hover:bg-secondary cursor-pointer"} ${STATUS_COLORS[s]}`}
                  data-testid={`button-status-${s}-${target.id}`}
                >
                  {STATUS_LABELS[s]}
                </button>
              ))}
            </div>
          </div>

          {history.length > 0 && (
            <div>
              <p className="text-xs text-muted-foreground font-medium mb-2">Pitch History</p>
              <div className="space-y-1.5 max-h-40 overflow-y-auto">
                {history.map(entry => (
                  <div key={entry.id} className="flex items-start gap-2 text-xs" data-testid={`pitch-history-${entry.id}`}>
                    <span className="text-muted-foreground whitespace-nowrap">
                      {entry.createdAt ? new Date(entry.createdAt).toLocaleString() : "N/A"}
                    </span>
                    <span>{entry.action}</span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

interface SchedulerData extends PitchSchedulerSettings {
  todayPitchCount: number;
}

function PitchingTab() {
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [schedulerOpen, setSchedulerOpen] = useState(false);
  const [schedulerForm, setSchedulerForm] = useState({ pitchesPerDay: 5, followUpIntervalDays: 7 });

  const { data: targets = [], isLoading: targetsLoading } = useQuery<PitchTarget[]>({
    queryKey: ["/api/admin/pitching/targets"],
  });

  const { data: schedulerSettings } = useQuery<SchedulerData>({
    queryKey: ["/api/admin/pitching/scheduler"],
  });

  const updateSchedulerMutation = useMutation({
    mutationFn: async (data: { pitchesPerDay: number; followUpIntervalDays: number }) => {
      const res = await apiRequest("POST", "/api/admin/pitching/scheduler", data);
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/admin/pitching/scheduler"] });
      toast({ title: "Scheduler settings saved" });
      setSchedulerOpen(false);
    },
    onError: () => {
      toast({ title: "Failed to save settings", variant: "destructive" });
    },
  });

  const autoAdvanceMutation = useMutation({
    mutationFn: async () => {
      const res = await apiRequest("POST", "/api/admin/pitching/auto-advance", {});
      return res.json();
    },
    onSuccess: (data: { advanced: number }) => {
      queryClient.invalidateQueries({ queryKey: ["/api/admin/pitching/targets"] });
      queryClient.invalidateQueries({ queryKey: ["/api/admin/pitching/scheduler"] });
      toast({ title: data.advanced > 0 ? `${data.advanced} target(s) auto-advanced` : "No targets needed follow-up advancement" });
    },
    onError: () => {
      toast({ title: "Failed to auto-advance", variant: "destructive" });
    },
  });

  const pitchesPerDay = schedulerSettings?.pitchesPerDay ?? 5;
  const followUpIntervalDays = schedulerSettings?.followUpIntervalDays ?? 7;
  const todayPitchCount = schedulerSettings?.todayPitchCount ?? 0;
  const dailyLimitReached = todayPitchCount >= pitchesPerDay;

  const dueForFollowUp = targets.filter(t => isDueForFollowUp(t, followUpIntervalDays));
  const responded = targets.filter(t => t.status === "responded");
  const passed = targets.filter(t => t.status === "passed");

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
        <Card>
          <CardContent className="pt-4">
            <p className="text-2xl font-bold" data-testid="text-total-targets">{targets.length}</p>
            <p className="text-xs text-muted-foreground">Total Targets</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-4">
            <p className="text-2xl font-bold text-yellow-600" data-testid="text-due-followup">{dueForFollowUp.length}</p>
            <p className="text-xs text-muted-foreground">Due Follow-up</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-4">
            <p className="text-2xl font-bold text-green-600" data-testid="text-responded">{responded.length}</p>
            <p className="text-xs text-muted-foreground">Responded</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-4">
            <p className="text-2xl font-bold text-muted-foreground" data-testid="text-passed">{passed.length}</p>
            <p className="text-xs text-muted-foreground">Passed</p>
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <CardTitle className="text-base flex items-center gap-2">
              <Settings2 className="w-4 h-4" />
              Autopilot Scheduler
            </CardTitle>
            <Button
              size="sm"
              variant="outline"
              onClick={() => {
                setSchedulerForm({ pitchesPerDay, followUpIntervalDays });
                setSchedulerOpen(!schedulerOpen);
              }}
              data-testid="button-scheduler-settings"
            >
              <Settings2 className="w-3 h-3 mr-1" /> Configure
            </Button>
          </div>
        </CardHeader>
        <CardContent>
          <div className="flex items-center gap-6 text-sm flex-wrap">
            <div className="flex items-center gap-2">
              <Send className="w-4 h-4 text-muted-foreground" />
              <span><strong data-testid="text-today-count">{todayPitchCount}</strong>/<strong data-testid="text-pitches-per-day">{pitchesPerDay}</strong> pitches today</span>
              {dailyLimitReached && (
                <span className="text-xs px-2 py-0.5 rounded-full bg-red-100 text-red-700 dark:bg-red-900 dark:text-red-300 font-medium">Limit reached</span>
              )}
            </div>
            <div className="flex items-center gap-2">
              <Clock className="w-4 h-4 text-muted-foreground" />
              <span>Follow-up after <strong data-testid="text-followup-interval">{followUpIntervalDays}</strong> days</span>
            </div>
            {dueForFollowUp.length > 0 && (
              <div className="flex items-center gap-2 text-yellow-600">
                <RefreshCw className="w-4 h-4" />
                <span><strong>{dueForFollowUp.length}</strong> target{dueForFollowUp.length !== 1 ? "s" : ""} need follow-up</span>
              </div>
            )}
          </div>
          <div className="flex items-center gap-2 mt-3">
            <Button
              size="sm"
              variant="outline"
              onClick={() => autoAdvanceMutation.mutate()}
              disabled={autoAdvanceMutation.isPending || dueForFollowUp.length === 0}
              data-testid="button-auto-advance"
            >
              {autoAdvanceMutation.isPending ? <Loader2 className="w-3 h-3 animate-spin mr-1" /> : <RefreshCw className="w-3 h-3 mr-1" />}
              Auto-Advance Follow-ups
            </Button>
          </div>
          {schedulerOpen && (
            <div className="mt-4 pt-4 border-t space-y-3">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <Label>Pitches per Day</Label>
                  <Input
                    type="number"
                    min={1}
                    max={50}
                    value={schedulerForm.pitchesPerDay}
                    onChange={e => setSchedulerForm(f => ({ ...f, pitchesPerDay: parseInt(e.target.value) || 5 }))}
                    data-testid="input-pitches-per-day"
                  />
                </div>
                <div>
                  <Label>Follow-up After (days)</Label>
                  <Input
                    type="number"
                    min={1}
                    max={90}
                    value={schedulerForm.followUpIntervalDays}
                    onChange={e => setSchedulerForm(f => ({ ...f, followUpIntervalDays: parseInt(e.target.value) || 7 }))}
                    data-testid="input-followup-interval"
                  />
                </div>
              </div>
              <Button
                size="sm"
                onClick={() => updateSchedulerMutation.mutate(schedulerForm)}
                disabled={updateSchedulerMutation.isPending}
                data-testid="button-save-scheduler"
              >
                {updateSchedulerMutation.isPending ? <Loader2 className="w-3 h-3 animate-spin mr-2" /> : null}
                Save Settings
              </Button>
            </div>
          )}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <CardTitle className="text-base">Pitch Targets</CardTitle>
            <AddTargetDialog onAdded={() => {}} />
          </div>
        </CardHeader>
        <CardContent>
          {targetsLoading ? (
            <div className="flex justify-center py-8">
              <Loader2 className="w-6 h-6 animate-spin text-primary" />
            </div>
          ) : targets.length === 0 ? (
            <p className="text-sm text-muted-foreground text-center py-8">
              No pitch targets yet. Add your first target to get started.
            </p>
          ) : (
            <div className="space-y-3">
              {targets.map(target => (
                <PitchTargetRow key={target.id} target={target} followUpIntervalDays={followUpIntervalDays} />
              ))}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}

export default function AdminPage() {
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [activeTab, setActiveTab] = useState<"users" | "pitching">("users");

  const { data, isLoading } = useQuery<AdminData>({
    queryKey: ["/api/admin/users"],
    retry: false,
  });

  const { data: oauthInfo } = useQuery<OAuthInfo>({
    queryKey: ["/api/config/oauth-info"],
    retry: false,
  });

  const { data: referralData } = useQuery<AdminReferralData>({
    queryKey: ["/api/admin/referrals"],
    retry: false,
  });


  function copyToClipboard(value: string, label: string) {
    navigator.clipboard.writeText(value).then(() => {
      toast({ title: `Copied ${label}` });
    });
  }

  const activateUserMutation = useMutation({
    mutationFn: async (userId: string) => {
      const res = await apiRequest("POST", "/api/admin/activate-user", { userId });
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/admin/users"] });
      toast({ title: "User subscription activated" });
    },
  });

  const activateStoriesMutation = useMutation({
    mutationFn: async (userId: string) => {
      const res = await apiRequest("POST", "/api/admin/activate-stories", { userId });
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/admin/users"] });
      toast({ title: "Stories add-on activated" });
    },
  });

  if (isLoading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <Loader2 className="w-8 h-8 animate-spin text-primary" />
      </div>
    );
  }

  const stats = data?.stats;
  const usersList = data?.users || [];

  return (
    <div className="min-h-screen w-full p-6">
      <div className="max-w-5xl mx-auto">
        <div className="flex items-center gap-3 mb-8">
          <Crown className="w-6 h-6 text-primary" />
          <h1 className="text-2xl font-bold" data-testid="text-admin-title">Admin Dashboard</h1>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
          <Card>
            <CardContent className="pt-6">
              <div className="flex items-center gap-3">
                <Users className="w-8 h-8 text-muted-foreground" />
                <div>
                  <p className="text-2xl font-bold" data-testid="text-total-users">{stats?.totalUsers || 0}</p>
                  <p className="text-xs text-muted-foreground">Total Users</p>
                </div>
              </div>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="pt-6">
              <div className="flex items-center gap-3">
                <UserCheck className="w-8 h-8 text-muted-foreground" />
                <div>
                  <p className="text-2xl font-bold" data-testid="text-active-subs">{stats?.activeSubscribers || 0}</p>
                  <p className="text-xs text-muted-foreground">Active Subscribers</p>
                </div>
              </div>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="pt-6">
              <div className="flex items-center gap-3">
                <DollarSign className="w-8 h-8 text-muted-foreground" />
                <div>
                  <p className="text-2xl font-bold" data-testid="text-revenue">${stats?.monthlyRevenue || 0}</p>
                  <p className="text-xs text-muted-foreground">Monthly Revenue</p>
                </div>
              </div>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="pt-6">
              <div className="flex items-center gap-3">
                <Crown className="w-8 h-8 text-muted-foreground" />
                <div>
                  <p className="text-2xl font-bold" data-testid="text-admin-count">{stats?.adminCount || 0}</p>
                  <p className="text-xs text-muted-foreground">Admins</p>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>

        <div className="flex gap-1 mb-6 border-b">
          <button
            className={`px-4 py-2 text-sm font-medium border-b-2 transition-colors ${activeTab === "users" ? "border-primary text-primary" : "border-transparent text-muted-foreground hover:text-foreground"}`}
            onClick={() => setActiveTab("users")}
            data-testid="tab-users"
          >
            <Users className="w-4 h-4 inline mr-1.5" />
            Users
          </button>
          <button
            className={`px-4 py-2 text-sm font-medium border-b-2 transition-colors ${activeTab === "pitching" ? "border-primary text-primary" : "border-transparent text-muted-foreground hover:text-foreground"}`}
            onClick={() => setActiveTab("pitching")}
            data-testid="tab-pitching"
          >
            <Send className="w-4 h-4 inline mr-1.5" />
            Pitching
          </button>
        </div>

        {activeTab === "users" && (
          <div className="space-y-6">
            <Card>
              <CardHeader>
                <div className="flex items-center gap-2">
                  <Globe className="w-4 h-4 text-muted-foreground" />
                  <CardTitle className="text-base">Google Cloud Console OAuth URLs</CardTitle>
                </div>
              </CardHeader>
              <CardContent>
                <p className="text-xs text-muted-foreground mb-4">
                  Copy these URLs into your Google Cloud Console OAuth 2.0 client settings to enable Google login on your custom domain.
                </p>
                <div className="space-y-3">
                  {[
                    { label: "Homepage URL", key: "homepageUrl" as keyof OAuthInfo },
                    { label: "Authorized JavaScript Origin", key: "authorizedJsOrigin" as keyof OAuthInfo },
                    { label: "Authorized Redirect URI", key: "authorizedRedirectUri" as keyof OAuthInfo },
                  ].map(({ label, key }) => (
                    <div key={key} className="flex items-center gap-2 p-2 rounded-md bg-secondary/30">
                      <div className="flex-1 min-w-0">
                        <p className="text-xs text-muted-foreground mb-0.5">{label}</p>
                        <p className="text-sm font-mono truncate" data-testid={`text-oauth-${key}`}>
                          {oauthInfo ? oauthInfo[key] : "Loading..."}
                        </p>
                      </div>
                      <Button
                        size="icon"
                        variant="ghost"
                        className="shrink-0"
                        disabled={!oauthInfo}
                        onClick={() => oauthInfo && copyToClipboard(oauthInfo[key], label)}
                        data-testid={`button-copy-${key}`}
                      >
                        <Copy className="w-3.5 h-3.5" />
                      </Button>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <div className="flex items-center gap-2">
                  <Webhook className="w-4 h-4 text-muted-foreground" />
                  <CardTitle className="text-base">Payment Webhook URLs</CardTitle>
                </div>
              </CardHeader>
              <CardContent>
                <p className="text-xs text-muted-foreground mb-4">
                  Register these URLs in your Flutterwave and Paystack dashboards so payment confirmations are delivered automatically. Without this, you'll only receive manual crypto/bank alerts via Telegram.
                </p>
                <div className="space-y-3">
                  {[
                    {
                      label: "Flutterwave Webhook URL",
                      sublabel: "Settings → Webhooks → Add URL",
                      url: oauthInfo ? `${oauthInfo.homepageUrl}/api/payment/flutterwave/webhook` : "Loading...",
                    },
                    {
                      label: "Paystack Webhook URL",
                      sublabel: "Settings → API Keys & Webhooks",
                      url: oauthInfo ? `${oauthInfo.homepageUrl}/api/payment/paystack/webhook` : "Loading...",
                    },
                  ].map(({ label, sublabel, url }) => (
                    <div key={label} className="flex items-center gap-2 p-2 rounded-md bg-secondary/30">
                      <div className="flex-1 min-w-0">
                        <p className="text-xs font-medium mb-0.5">{label}</p>
                        <p className="text-xs text-muted-foreground mb-1">{sublabel}</p>
                        <p className="text-sm font-mono truncate" data-testid={`text-webhook-${label.toLowerCase().replace(/\s+/g, "-")}`}>{url}</p>
                      </div>
                      <Button
                        size="icon"
                        variant="ghost"
                        className="shrink-0"
                        disabled={!oauthInfo}
                        onClick={() => oauthInfo && copyToClipboard(url, label)}
                        data-testid={`button-copy-webhook-${label.toLowerCase().replace(/\s+/g, "-")}`}
                      >
                        <Copy className="w-3.5 h-3.5" />
                      </Button>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>

            {referralData && (referralData.totalReferrals > 0 || referralData.referrerStats.length > 0) && (
              <Card>
                <CardHeader>
                  <CardTitle className="text-base flex items-center gap-2">
                    <Share2 className="w-4 h-4" />
                    Referral Program
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="grid grid-cols-2 gap-4 mb-4">
                    <div className="bg-secondary/30 rounded-md p-3 text-center">
                      <p className="text-2xl font-bold" data-testid="text-total-referrals-admin">{referralData.totalReferrals}</p>
                      <p className="text-xs text-muted-foreground">Total Referrals</p>
                    </div>
                    <div className="bg-secondary/30 rounded-md p-3 text-center">
                      <p className="text-2xl font-bold" data-testid="text-converted-referrals-admin">{referralData.convertedReferrals}</p>
                      <p className="text-xs text-muted-foreground">Converted to Paid</p>
                    </div>
                  </div>
                  {referralData.referrerStats.length > 0 && (
                    <div className="space-y-2">
                      <p className="text-xs text-muted-foreground font-medium uppercase tracking-wider mb-2">Top Referrers</p>
                      {referralData.referrerStats.slice(0, 5).map((stat) => (
                        <div key={stat.referrerId} className="flex items-center justify-between p-2 rounded-md bg-secondary/20" data-testid={`row-referrer-${stat.referrerId}`}>
                          <div>
                            <p className="text-sm font-medium">{stat.name || "Unknown"}</p>
                            <p className="text-xs text-muted-foreground">{stat.email}</p>
                          </div>
                          <div className="text-right">
                            <p className="text-sm font-bold">{stat.totalReferrals}</p>
                            <p className="text-xs text-muted-foreground">{stat.convertedReferrals} converted</p>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </CardContent>
              </Card>
            )}

            <Card>
              <CardHeader>
                <CardTitle className="text-base">All Users</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-3">
                  {usersList.map((user) => (
                    <div key={user.id} className="flex items-center gap-3 p-3 rounded-md bg-secondary/30" data-testid={`row-user-${user.id}`}>
                      <Avatar className="w-9 h-9">
                        <AvatarImage src={user.profileImageUrl ?? undefined} />
                        <AvatarFallback className="text-xs">
                          {user.firstName?.[0] || user.email?.[0]?.toUpperCase() || "U"}
                        </AvatarFallback>
                      </Avatar>
                      <div className="flex-1 min-w-0">
                        <p className="text-sm font-medium truncate">
                          {[user.firstName, user.lastName].filter(Boolean).join(" ") || "Unknown"}
                        </p>
                        <p className="text-xs text-muted-foreground truncate">{user.email || "No email"}</p>
                      </div>
                      <div className="flex items-center gap-2 flex-wrap justify-end">
                        {user.isAdmin && (
                          <Badge variant="default">Admin</Badge>
                        )}
                        {!user.isAdmin && user.hasAccess && (
                          <Badge variant="secondary">Subscribed</Badge>
                        )}
                        {!user.isAdmin && !user.hasAccess && user.subscriptionStatus === "pending_crypto" && (
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() => activateUserMutation.mutate(user.id)}
                            disabled={activateUserMutation.isPending}
                            data-testid={`button-activate-user-${user.id}`}
                          >
                            <CheckCircle2 className="w-3 h-3 mr-1" />
                            Activate
                          </Button>
                        )}
                        {!user.isAdmin && !user.hasAccess && user.subscriptionStatus !== "pending_crypto" && (
                          <Badge variant="outline">Free</Badge>
                        )}
                        {user.storiesAddon ? (
                          <Badge variant="secondary" className="gap-1">
                            <Layers className="w-3 h-3" />
                            Stories
                          </Badge>
                        ) : user.storiesAddonStatus === "pending_crypto" ? (
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() => activateStoriesMutation.mutate(user.id)}
                            disabled={activateStoriesMutation.isPending}
                            data-testid={`button-activate-stories-${user.id}`}
                          >
                            <Layers className="w-3 h-3 mr-1" />
                            Activate Stories
                          </Button>
                        ) : null}
                      </div>
                    </div>
                  ))}
                  {usersList.length === 0 && (
                    <p className="text-sm text-muted-foreground text-center py-4">No users yet</p>
                  )}
                </div>
              </CardContent>
            </Card>
          </div>
        )}

        {activeTab === "users" && (
          <Card className="mt-6">
            <CardHeader>
              <div className="flex items-center gap-2">
                <Globe className="w-4 h-4 text-muted-foreground" />
                <CardTitle className="text-base">Google Cloud Console OAuth URLs</CardTitle>
              </div>
            </CardHeader>
            <CardContent>
              <p className="text-xs text-muted-foreground mb-4">
                Copy these URLs into your Google Cloud Console OAuth 2.0 client settings to enable Google login on your custom domain.
              </p>
              <div className="space-y-3">
                {[
                  { label: "Homepage URL", key: "homepageUrl" as keyof OAuthInfo },
                  { label: "Authorized JavaScript Origin", key: "authorizedJsOrigin" as keyof OAuthInfo },
                  { label: "Authorized Redirect URI", key: "authorizedRedirectUri" as keyof OAuthInfo },
                ].map(({ label, key }) => (
                  <div key={key} className="flex items-center gap-2 p-2 rounded-md bg-secondary/30">
                    <div className="flex-1 min-w-0">
                      <p className="text-xs text-muted-foreground mb-0.5">{label}</p>
                      <p className="text-sm font-mono truncate" data-testid={`text-oauth-${key}`}>
                        {oauthInfo ? oauthInfo[key] : "Loading..."}
                      </p>
                    </div>
                    <Button
                      size="icon"
                      variant="ghost"
                      className="shrink-0"
                      disabled={!oauthInfo}
                      onClick={() => oauthInfo && copyToClipboard(oauthInfo[key], label)}
                      data-testid={`button-copy-${key}`}
                    >
                      <Copy className="w-3.5 h-3.5" />
                    </Button>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        )}

        {activeTab === "pitching" && <PitchingTab />}
      </div>
    </div>
  );
}
