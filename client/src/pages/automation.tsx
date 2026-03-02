import { useQuery, useMutation } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Zap, Play, Square, CheckCircle2, AlertCircle, Search, Filter, RefreshCw, Upload, Eye } from "lucide-react";
import { Short } from "@shared/schema";
import { Input } from "@/components/ui/input";
import { queryClient, apiRequest } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import { useState } from "react";
import { VideoDropZone } from "@/components/video-drop-zone";

interface QueueItem {
  filename: string;
  size: number;
  createdAt: string;
  status: string;
}

interface Stats {
  pending: number;
  uploaded: number;
  failed: number;
  totalViews: number;
  automationStatus: "stopped" | "running" | "error";
}

interface AutomationStatus {
  status: "stopped" | "running" | "error";
  logs: string[];
  pid: number | null;
}

export default function AutomationPage() {
  const { toast } = useToast();
  const [showUpload, setShowUpload] = useState(false);

  const { data: shorts, isLoading } = useQuery<Short[]>({
    queryKey: ["/api/shorts"],
  });

  const { data: queue } = useQuery<QueueItem[]>({
    queryKey: ["/api/queue"],
    refetchInterval: 5000,
  });

  const { data: stats, refetch: refetchStats } = useQuery<Stats>({
    queryKey: ["/api/stats"],
    refetchInterval: 5000,
  });

  const { data: automationStatus } = useQuery<AutomationStatus>({
    queryKey: ["/api/automation/status"],
    refetchInterval: 2000,
  });

  const startAutomation = useMutation({
    mutationFn: async () => {
      const res = await apiRequest("POST", "/api/automation/start");
      return res.json();
    },
    onSuccess: () => {
      toast({ title: "Automation Started", description: "The automation engine is now running." });
      queryClient.invalidateQueries({ queryKey: ["/api/automation/status"] });
      queryClient.invalidateQueries({ queryKey: ["/api/stats"] });
    },
    onError: () => {
      toast({ title: "Error", description: "Failed to start automation.", variant: "destructive" });
    }
  });

  const stopAutomation = useMutation({
    mutationFn: async () => {
      const res = await apiRequest("POST", "/api/automation/stop");
      return res.json();
    },
    onSuccess: () => {
      toast({ title: "Automation Stopped", description: "The automation engine has been stopped." });
      queryClient.invalidateQueries({ queryKey: ["/api/automation/status"] });
      queryClient.invalidateQueries({ queryKey: ["/api/stats"] });
    },
    onError: () => {
      toast({ title: "Error", description: "Failed to stop automation.", variant: "destructive" });
    }
  });

  const syncData = useMutation({
    mutationFn: async () => {
      const res = await apiRequest("POST", "/api/sync");
      return res.json() as Promise<{ synced: number; message: string }>;
    },
    onSuccess: (data) => {
      toast({ title: "Sync Complete", description: data.message || `Synced ${data.synced} shorts from CSV.` });
      queryClient.invalidateQueries({ queryKey: ["/api/shorts"] });
      queryClient.invalidateQueries({ queryKey: ["/api/stats"] });
    },
    onError: () => {
      toast({ title: "Error", description: "Failed to sync data.", variant: "destructive" });
    }
  });

  const formatBytes = (bytes: number) => {
    if (bytes === 0) return "0 B";
    const k = 1024;
    const sizes = ["B", "KB", "MB", "GB"];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(1)) + " " + sizes[i];
  };

  const isRunning = automationStatus?.status === "running";

  if (isLoading) {
    return (
      <div className="min-h-screen bg-background p-8 flex items-center justify-center">
        <div className="flex flex-col items-center gap-4">
          <Zap className="w-12 h-12 text-primary animate-pulse" />
          <p className="text-muted-foreground font-mono text-sm uppercase tracking-widest">Initialising Automation Engine...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background text-foreground p-6 md:p-8">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-8">
        <div>
          <h1 className="text-3xl font-black uppercase tracking-tighter mb-1" data-testid="text-page-title">Automation Queue</h1>
          <p className="text-muted-foreground text-sm">YouTube Shorts Automation for Creators</p>
        </div>
        <div className="flex items-center gap-3 flex-wrap">
          <Button
            variant="outline"
            className="gap-2"
            onClick={() => setShowUpload(!showUpload)}
            data-testid="button-toggle-upload"
          >
            <Upload className="w-4 h-4" />
            {showUpload ? "Hide Upload" : "Add Videos"}
          </Button>
          <div className="relative group">
            <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
            <Input
              placeholder="Search Queue..."
              className="pl-10 h-10 w-64"
              data-testid="input-search"
            />
          </div>
          <Button
            variant="secondary"
            className="font-bold uppercase tracking-widest px-4 gap-2"
            onClick={() => syncData.mutate()}
            disabled={syncData.isPending}
            data-testid="button-sync"
          >
            <RefreshCw className={`w-4 h-4 ${syncData.isPending ? "animate-spin" : ""}`} />
            Sync
          </Button>
          {isRunning ? (
            <Button
              variant="destructive"
              className="font-bold uppercase tracking-widest px-6 gap-2"
              onClick={() => stopAutomation.mutate()}
              disabled={stopAutomation.isPending}
              data-testid="button-stop-automation"
            >
              <Square className="w-4 h-4" />
              Stop Engine
            </Button>
          ) : (
            <Button
              className="bg-green-600 font-bold uppercase tracking-widest px-6 gap-2"
              onClick={() => startAutomation.mutate()}
              disabled={startAutomation.isPending}
              data-testid="button-start-automation"
            >
              <Play className="w-4 h-4" />
              Start Engine
            </Button>
          )}
        </div>
      </div>

      {showUpload && (
        <Card className="mb-6">
          <CardContent className="pt-6">
            <VideoDropZone
              destination="queue"
              onUploadComplete={() => {
                queryClient.invalidateQueries({ queryKey: ["/api/queue"] });
                queryClient.invalidateQueries({ queryKey: ["/api/stats"] });
              }}
            />
          </CardContent>
        </Card>
      )}

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
        {[
          { label: "Pending Queue", value: stats?.pending?.toString() || queue?.length?.toString() || "0", icon: Upload, color: "text-primary" },
          { label: "Uploaded", value: stats?.uploaded?.toString() || shorts?.filter(s => s.status === "uploaded").length.toString() || "0", icon: CheckCircle2, color: "text-green-600" },
          { label: "Failed", value: stats?.failed?.toString() || "0", icon: AlertCircle, color: "text-destructive" },
          { label: "Total Views", value: stats?.totalViews?.toLocaleString() || shorts?.reduce((sum, s) => sum + (s.views || 0), 0).toLocaleString() || "0", icon: Eye, color: "text-blue-600" },
        ].map((stat, i) => (
          <Card key={i} data-testid={`card-stat-${stat.label.toLowerCase().replace(/\s+/g, '-')}`}>
            <CardContent className="pt-6">
              <div className="flex items-center justify-between mb-2">
                <span className="text-muted-foreground text-xs font-bold uppercase tracking-widest">{stat.label}</span>
                <stat.icon className={`w-4 h-4 ${stat.color}`} />
              </div>
              <div className="text-2xl font-black">{stat.value}</div>
            </CardContent>
          </Card>
        ))}
      </div>

      {automationStatus && (
        <Card className={`mb-6 ${isRunning ? "border-green-600/30 bg-green-50 dark:bg-green-950/20" : ""}`}>
          <CardContent className="py-4">
            <div className="flex items-center justify-between flex-wrap gap-2">
              <div className="flex items-center gap-3">
                <div className={`w-3 h-3 rounded-full ${isRunning ? "bg-green-600 animate-pulse" : "bg-muted-foreground"}`} />
                <span className="font-bold uppercase tracking-widest text-sm">
                  Engine Status: {automationStatus.status.toUpperCase()}
                </span>
                {automationStatus.pid != null && (
                  <span className="text-muted-foreground text-xs font-mono">PID: {automationStatus.pid}</span>
                )}
              </div>
              <Button
                variant="ghost"
                size="icon"
                onClick={() => refetchStats()}
                data-testid="button-refresh-status"
              >
                <RefreshCw className="w-4 h-4" />
              </Button>
            </div>
            {isRunning && automationStatus.logs.length > 0 && (
              <div className="mt-4 bg-muted rounded-md p-3 max-h-32 overflow-y-auto">
                <pre className="text-xs font-mono text-muted-foreground">
                  {automationStatus.logs.slice(-10).join("\n")}
                </pre>
              </div>
            )}
          </CardContent>
        </Card>
      )}

      {queue && queue.length > 0 && (
        <Card className="overflow-hidden mb-6">
          <CardHeader className="border-b border-border px-6 py-4">
            <CardTitle className="text-sm uppercase tracking-widest text-primary flex items-center gap-2">
              <Upload className="w-4 h-4" />
              Pending Queue ({queue.length} videos)
            </CardTitle>
          </CardHeader>
          <CardContent className="p-0">
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-border bg-muted/50">
                    <th className="px-6 py-4 text-[10px] font-bold uppercase tracking-widest text-muted-foreground">Filename</th>
                    <th className="px-6 py-4 text-[10px] font-bold uppercase tracking-widest text-muted-foreground">Size</th>
                    <th className="px-6 py-4 text-[10px] font-bold uppercase tracking-widest text-muted-foreground">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {queue.map((item, i) => (
                    <tr key={i} className="hover-elevate" data-testid={`row-queue-${i}`}>
                      <td className="px-6 py-4">
                        <span className="font-mono text-sm">{item.filename}</span>
                      </td>
                      <td className="px-6 py-4">
                        <span className="text-muted-foreground font-mono text-sm">{formatBytes(item.size)}</span>
                      </td>
                      <td className="px-6 py-4">
                        <Badge variant="secondary">{item.status}</Badge>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </CardContent>
        </Card>
      )}

      <Card className="overflow-hidden">
        <CardHeader className="border-b border-border px-6 py-4">
          <CardTitle className="text-sm uppercase tracking-widest text-muted-foreground flex items-center gap-2">
            <Play className="w-4 h-4" />
            Uploaded Shorts
          </CardTitle>
        </CardHeader>
        <CardContent className="p-0">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-border bg-muted/50">
                  <th className="px-6 py-4 text-[10px] font-bold uppercase tracking-widest text-muted-foreground">Video Content</th>
                  <th className="px-6 py-4 text-[10px] font-bold uppercase tracking-widest text-muted-foreground">Status</th>
                  <th className="px-6 py-4 text-[10px] font-bold uppercase tracking-widest text-muted-foreground">Views</th>
                  <th className="px-6 py-4 text-[10px] font-bold uppercase tracking-widest text-muted-foreground">Platform ID</th>
                  <th className="px-6 py-4 text-[10px] font-bold uppercase tracking-widest text-muted-foreground">Timeline</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {shorts?.map((short) => (
                  <tr key={short.id} className="hover-elevate group" data-testid={`row-short-${short.id}`}>
                    <td className="px-6 py-4">
                      <div className="flex flex-col">
                        <span className="font-bold text-sm mb-0.5">{short.title}</span>
                        <span className="text-muted-foreground text-xs font-mono">{short.filename}</span>
                      </div>
                    </td>
                    <td className="px-6 py-4">
                      <Badge variant={
                        short.status === "uploaded" ? "default" :
                        short.status === "failed" ? "destructive" : "secondary"
                      }>
                        {short.status}
                      </Badge>
                    </td>
                    <td className="px-6 py-4">
                      <span className="font-mono text-sm">{short.views?.toLocaleString()}</span>
                    </td>
                    <td className="px-6 py-4">
                      {short.youtubeId ? (
                        <a
                          href={`https://youtube.com/shorts/${short.youtubeId}`}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="text-primary font-mono text-xs hover:underline"
                        >
                          {short.youtubeId}
                        </a>
                      ) : (
                        <span className="text-muted-foreground font-mono text-xs">Pending...</span>
                      )}
                    </td>
                    <td className="px-6 py-4">
                      <span className="text-muted-foreground text-xs">
                        {short.uploadTime ? new Date(short.uploadTime).toLocaleDateString() : "\u2014"}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          {(!shorts || shorts.length === 0) && (
            <div className="py-20 flex flex-col items-center justify-center text-muted-foreground">
              <Zap className="w-12 h-12 mb-4 opacity-10" />
              <p className="text-sm font-mono uppercase tracking-[0.2em]">No uploaded shorts yet</p>
            </div>
          )}
        </CardContent>
      </Card>

      <div className="mt-8 flex items-center justify-between text-[10px] font-bold uppercase tracking-[0.2em] text-muted-foreground flex-wrap gap-4">
        <div className="flex items-center gap-4">
          <span>Server Time: {new Date().toLocaleTimeString()}</span>
          <span className="flex items-center gap-1">
            <span className={`w-1.5 h-1.5 rounded-full ${isRunning ? "bg-green-600" : "bg-muted-foreground"}`}></span>
            {isRunning ? "Engine Running" : "Engine Stopped"}
          </span>
        </div>
        <div>
          2026 NBA JOSH | YOUTUBE SHORTS AUTOMATION PRO
        </div>
      </div>
    </div>
  );
}
