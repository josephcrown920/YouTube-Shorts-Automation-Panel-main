import { useQuery, useMutation } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Zap, Play, Square, CheckCircle2, AlertCircle, Clock, Search, Filter, RefreshCw, Upload, Eye } from "lucide-react";
import { Short } from "@shared/schema";
import { Input } from "@/components/ui/input";
import { queryClient, apiRequest } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";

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
      <div className="min-h-screen bg-[#0f0f0f] p-8 flex items-center justify-center">
        <div className="flex flex-col items-center gap-4">
          <Zap className="w-12 h-12 text-red-600 animate-pulse" />
          <p className="text-gray-400 font-mono text-sm uppercase tracking-widest">Initialising Automation Engine...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#0f0f0f] text-white p-6 md:p-8">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-8">
        <div>
          <h1 className="text-3xl font-black uppercase tracking-tighter mb-1" data-testid="text-page-title">Automation Queue</h1>
          <p className="text-gray-500 text-sm">NBA JOSH | OTM RECORDS AUTOMATION CENTRE</p>
        </div>
        <div className="flex items-center gap-3 flex-wrap">
          <div className="relative group">
            <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-gray-500" />
            <Input 
              placeholder="Search Queue..." 
              className="bg-[#1a1a1a] border-gray-800 pl-10 h-10 w-64 focus-visible:ring-red-600"
              data-testid="input-search"
            />
          </div>
          <Button 
            variant="outline" 
            className="border-gray-800 bg-[#1a1a1a] hover:bg-gray-800 gap-2"
            data-testid="button-filter"
          >
            <Filter className="w-4 h-4" />
            Filter
          </Button>
          <Button 
            className="bg-gray-700 hover:bg-gray-600 font-bold uppercase tracking-widest px-4 gap-2"
            onClick={() => syncData.mutate()}
            disabled={syncData.isPending}
            data-testid="button-sync"
          >
            <RefreshCw className={`w-4 h-4 ${syncData.isPending ? "animate-spin" : ""}`} />
            Sync
          </Button>
          {isRunning ? (
            <Button 
              className="bg-red-600 hover:bg-red-700 font-bold uppercase tracking-widest px-6 gap-2"
              onClick={() => stopAutomation.mutate()}
              disabled={stopAutomation.isPending}
              data-testid="button-stop-automation"
            >
              <Square className="w-4 h-4" />
              Stop Engine
            </Button>
          ) : (
            <Button 
              className="bg-green-600 hover:bg-green-700 font-bold uppercase tracking-widest px-6 gap-2"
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

      {/* Stats Bar */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
        {[
          { label: "Pending Queue", value: stats?.pending?.toString() || queue?.length?.toString() || "0", icon: Upload, color: "text-yellow-500" },
          { label: "Uploaded", value: stats?.uploaded?.toString() || shorts?.filter(s => s.status === "uploaded").length.toString() || "0", icon: CheckCircle2, color: "text-green-500" },
          { label: "Failed", value: stats?.failed?.toString() || "0", icon: AlertCircle, color: "text-red-500" },
          { label: "Total Views", value: stats?.totalViews?.toLocaleString() || shorts?.reduce((sum, s) => sum + (s.views || 0), 0).toLocaleString() || "0", icon: Eye, color: "text-blue-500" },
        ].map((stat, i) => (
          <Card key={i} className="bg-[#1a1a1a] border-gray-800 shadow-xl" data-testid={`card-stat-${stat.label.toLowerCase().replace(/\s+/g, '-')}`}>
            <CardContent className="pt-6">
              <div className="flex items-center justify-between mb-2">
                <span className="text-gray-500 text-xs font-bold uppercase tracking-widest">{stat.label}</span>
                <stat.icon className={`w-4 h-4 ${stat.color}`} />
              </div>
              <div className="text-2xl font-black text-white">{stat.value}</div>
            </CardContent>
          </Card>
        ))}
      </div>

      {/* Automation Status Banner */}
      {automationStatus && (
        <Card className={`mb-6 border ${isRunning ? "bg-green-900/20 border-green-800" : "bg-[#1a1a1a] border-gray-800"}`}>
          <CardContent className="py-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className={`w-3 h-3 rounded-full ${isRunning ? "bg-green-500 animate-pulse" : "bg-gray-500"}`} />
                <span className="font-bold uppercase tracking-widest text-sm">
                  Engine Status: {automationStatus.status.toUpperCase()}
                </span>
                {automationStatus.pid && (
                  <span className="text-gray-500 text-xs font-mono">PID: {automationStatus.pid}</span>
                )}
              </div>
              <Button 
                variant="ghost" 
                size="sm" 
                onClick={() => refetchStats()}
                className="text-gray-400 hover:text-white"
                data-testid="button-refresh-status"
              >
                <RefreshCw className="w-4 h-4" />
              </Button>
            </div>
            {isRunning && automationStatus.logs.length > 0 && (
              <div className="mt-4 bg-black/50 rounded p-3 max-h-32 overflow-y-auto">
                <pre className="text-xs font-mono text-gray-400">
                  {automationStatus.logs.slice(-10).join("\n")}
                </pre>
              </div>
            )}
          </CardContent>
        </Card>
      )}

      {/* Pending Queue */}
      {queue && queue.length > 0 && (
        <Card className="bg-[#1a1a1a] border-gray-800 shadow-2xl overflow-hidden mb-6">
          <CardHeader className="border-b border-gray-800 px-6 py-4">
            <CardTitle className="text-sm uppercase tracking-widest text-yellow-500 flex items-center gap-2">
              <Upload className="w-4 h-4" />
              Pending Queue ({queue.length} videos)
            </CardTitle>
          </CardHeader>
          <CardContent className="p-0">
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-gray-800 bg-black/20">
                    <th className="px-6 py-4 text-[10px] font-bold uppercase tracking-widest text-gray-500">Filename</th>
                    <th className="px-6 py-4 text-[10px] font-bold uppercase tracking-widest text-gray-500">Size</th>
                    <th className="px-6 py-4 text-[10px] font-bold uppercase tracking-widest text-gray-500">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-800">
                  {queue.map((item, i) => (
                    <tr key={i} className="hover:bg-white/5 transition-colors" data-testid={`row-queue-${i}`}>
                      <td className="px-6 py-4">
                        <span className="text-white font-mono text-sm">{item.filename}</span>
                      </td>
                      <td className="px-6 py-4">
                        <span className="text-gray-400 font-mono text-sm">{formatBytes(item.size)}</span>
                      </td>
                      <td className="px-6 py-4">
                        <div className="inline-flex items-center px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-widest bg-yellow-500/10 text-yellow-500 border border-yellow-500/20">
                          {item.status}
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Uploaded Shorts */}
      <Card className="bg-[#1a1a1a] border-gray-800 shadow-2xl overflow-hidden">
        <CardHeader className="border-b border-gray-800 px-6 py-4">
          <CardTitle className="text-sm uppercase tracking-widest text-gray-400 flex items-center gap-2">
            <Play className="w-4 h-4" />
            Uploaded Shorts
          </CardTitle>
        </CardHeader>
        <CardContent className="p-0">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-gray-800 bg-black/20">
                  <th className="px-6 py-4 text-[10px] font-bold uppercase tracking-widest text-gray-500">Video Content</th>
                  <th className="px-6 py-4 text-[10px] font-bold uppercase tracking-widest text-gray-500">Status</th>
                  <th className="px-6 py-4 text-[10px] font-bold uppercase tracking-widest text-gray-500">Views</th>
                  <th className="px-6 py-4 text-[10px] font-bold uppercase tracking-widest text-gray-500">Platform ID</th>
                  <th className="px-6 py-4 text-[10px] font-bold uppercase tracking-widest text-gray-500">Timeline</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-800">
                {shorts?.map((short) => (
                  <tr key={short.id} className="hover:bg-white/5 transition-colors group" data-testid={`row-short-${short.id}`}>
                    <td className="px-6 py-4">
                      <div className="flex flex-col">
                        <span className="text-white font-bold text-sm mb-0.5">{short.title}</span>
                        <span className="text-gray-500 text-xs font-mono">{short.filename}</span>
                      </div>
                    </td>
                    <td className="px-6 py-4">
                      <div className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-widest ${
                        short.status === "uploaded" 
                          ? "bg-green-500/10 text-green-500 border border-green-500/20" 
                          : short.status === "failed"
                          ? "bg-red-500/10 text-red-500 border border-red-500/20"
                          : "bg-yellow-500/10 text-yellow-500 border border-yellow-500/20"
                      }`}>
                        {short.status}
                      </div>
                    </td>
                    <td className="px-6 py-4">
                      <span className="text-white font-mono text-sm">{short.views?.toLocaleString()}</span>
                    </td>
                    <td className="px-6 py-4">
                      {short.youtubeId ? (
                        <a 
                          href={`https://youtube.com/shorts/${short.youtubeId}`}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="text-red-600 font-mono text-xs hover:underline"
                        >
                          {short.youtubeId}
                        </a>
                      ) : (
                        <span className="text-gray-500 font-mono text-xs">Pending...</span>
                      )}
                    </td>
                    <td className="px-6 py-4">
                      <span className="text-gray-500 text-xs">
                        {short.uploadTime ? new Date(short.uploadTime).toLocaleDateString() : "—"}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          {(!shorts || shorts.length === 0) && (
            <div className="py-20 flex flex-col items-center justify-center text-gray-600">
              <Zap className="w-12 h-12 mb-4 opacity-10" />
              <p className="text-sm font-mono uppercase tracking-[0.2em]">No uploaded shorts yet</p>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Footer System Info */}
      <div className="mt-8 flex items-center justify-between text-[10px] font-bold uppercase tracking-[0.2em] text-gray-600 flex-wrap gap-4">
        <div className="flex items-center gap-4">
          <span>Server Time: {new Date().toLocaleTimeString()}</span>
          <span className="flex items-center gap-1">
            <span className={`w-1.5 h-1.5 rounded-full ${isRunning ? "bg-green-500" : "bg-gray-500"}`}></span>
            {isRunning ? "Engine Running" : "Engine Stopped"}
          </span>
        </div>
        <div>
          2026 OTM RECORDS LTD | AUTOMATION DIVISION
        </div>
      </div>
    </div>
  );
}
