import { useQuery, useMutation } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, LineChart, Line } from 'recharts';
import { Eye, TrendingUp, Video, BarChart3, ExternalLink, RefreshCw, Download, Lightbulb, Loader2 } from "lucide-react";
import { apiRequest } from "@/lib/queryClient";
import { useState, useEffect } from "react";
import { Progress } from "@/components/ui/progress";

const GROWTH_LEVERS = [
  {
    id: "hook",
    label: "First 1.5 Seconds",
    impact: 35,
    color: "bg-red-500",
    description: "The most critical window. If viewers swipe in 1.5s, the algorithm kills distribution.",
    problem: "Starting with 'Hey guys' or slow intros.",
    fix: "Start MID-ACTION. No intros. The first frame is the hook."
  },
  {
    id: "retention",
    label: "Loop / Rewatch Rate",
    impact: 28,
    color: "bg-yellow-500",
    description: "Every loop counts as a view. High rewatch rates trigger massive reach.",
    problem: "Clips cutting abruptly with no visual continuation.",
    fix: "End exactly where you started visually for a seamless loop."
  },
  {
    id: "comments",
    label: "Comment Bait",
    impact: 20,
    color: "bg-green-500",
    description: "Channels with active debates get pushed harder by the algorithm.",
    problem: "Zero comments makes the channel look 'dead' to the AI.",
    fix: "End with a debate question: 'Who won?' or 'Is this fire?'"
  },
  {
    id: "series",
    label: "Series Format",
    impact: 12,
    color: "bg-purple-500",
    description: "After 10 episodes YouTube auto-recommends to past viewers, compounding growth.",
    problem: "One-off clips with no numbering or recurring theme.",
    fix: "Number every video. 'Day X', 'Part X', or episode arcs build loyal return viewers."
  },
  {
    id: "thumbnail",
    label: "Thumbnail + Title Match",
    impact: 5,
    color: "bg-blue-500",
    description: "Click-through rate feeds the algorithm before a single second of watch time.",
    problem: "Generic or misleading thumbnails that don't match the title energy.",
    fix: "Use a single shocking facial expression or text overlay that matches the title word-for-word."
  }
];

function AlgorithmLevers() {
  const [widths, setWidths] = useState<Record<string, number>>({});

  useEffect(() => {
    const timer = setTimeout(() => {
      const newWidths: Record<string, number> = {};
      GROWTH_LEVERS.forEach(l => newWidths[l.id] = l.impact);
      setWidths(newWidths);
    }, 500);
    return () => clearTimeout(timer);
  }, []);

  return (
    <Card className="bg-[#1a1a1a] border-[#333]">
      <CardHeader>
        <CardTitle className="text-white flex items-center gap-2">
          <TrendingUp className="w-5 h-5 text-red-500" />
          Viral Algorithm Levers (2026)
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-6">
        {GROWTH_LEVERS.map((lever) => (
          <div key={lever.id} className="space-y-2">
            <div className="flex justify-between text-sm">
              <span className="text-gray-300 font-medium">{lever.label}</span>
              <span className="text-gray-500 font-bold">{lever.impact}% Impact</span>
            </div>
            <div className="h-2 bg-black rounded-full overflow-hidden">
              <div 
                className={`h-full ${lever.color} transition-all duration-1000 ease-out`}
                style={{ width: `${widths[lever.id] || 0}%` }}
              />
            </div>
            <div className="grid grid-cols-2 gap-4 pt-1">
              <div className="text-[10px] text-red-400/80 bg-red-400/5 p-2 rounded border border-red-400/10">
                <span className="font-bold block mb-1">PROBLEM</span>
                {lever.problem}
              </div>
              <div className="text-[10px] text-green-400/80 bg-green-400/5 p-2 rounded border border-green-400/10">
                <span className="font-bold block mb-1">FIX</span>
                {lever.fix}
              </div>
            </div>
          </div>
        ))}
      </CardContent>
    </Card>
  );
}

interface AnalyticsData {
  totalViews: number;
  totalVideos: number;
  averageViews: number;
  viewsByDate: { date: string; views: number }[];
  recentUploads: {
    id: number;
    filename: string;
    youtubeId: string | null;
    title: string | null;
    views: number | null;
    uploadTime: string | null;
  }[];
}

interface Tip {
  title: string;
  detail: string;
}

function SuggestionsCard() {
  const [tips, setTips] = useState<Tip[]>([]);
  const [loaded, setLoaded] = useState(false);

  const mutation = useMutation({
    mutationFn: async () => {
      const res = await apiRequest("POST", "/api/analytics/suggestions");
      return res.json();
    },
    onSuccess: (data) => {
      setTips(data.tips || []);
      setLoaded(true);
    },
  });

  return (
    <Card className="bg-[#1a1a1a] border-[#333]">
      <CardHeader className="flex flex-row items-center justify-between gap-4">
        <CardTitle className="text-white flex items-center gap-2">
          <Lightbulb className="w-5 h-5 text-yellow-500" />
          Content Improvement Tips
        </CardTitle>
        <Button
          variant="outline"
          size="sm"
          className="border-[#333] text-white"
          onClick={() => mutation.mutate()}
          disabled={mutation.isPending}
          data-testid="button-get-suggestions"
        >
          {mutation.isPending ? (
            <Loader2 className="w-4 h-4 animate-spin mr-2" />
          ) : (
            <Lightbulb className="w-4 h-4 mr-2" />
          )}
          {mutation.isPending ? "Analyzing..." : loaded ? "Refresh Tips" : "Get AI Tips"}
        </Button>
      </CardHeader>
      <CardContent>
        {tips.length > 0 ? (
          <div className="space-y-3">
            {tips.map((tip, i) => (
              <div key={i} className="flex gap-3 p-3 bg-[#0f0f0f] rounded-lg" data-testid={`tip-${i}`}>
                <div className="bg-yellow-500/10 text-yellow-500 font-bold text-xs w-6 h-6 rounded-full flex items-center justify-center shrink-0 mt-0.5">
                  {i + 1}
                </div>
                <div>
                  <p className="text-white font-medium text-sm">{tip.title}</p>
                  <p className="text-gray-400 text-xs mt-0.5">{tip.detail}</p>
                </div>
              </div>
            ))}
          </div>
        ) : (
          <div className="py-8 text-center text-gray-500">
            <Lightbulb className="w-10 h-10 mx-auto mb-3 opacity-20" />
            <p className="text-sm">Click "Get AI Tips" to receive personalized content improvement suggestions based on your analytics data.</p>
          </div>
        )}
      </CardContent>
    </Card>
  );
}

export default function AnalyticsPage() {
  const { data: analytics, isLoading, refetch } = useQuery<AnalyticsData>({
    queryKey: ["/api/youtube/analytics"],
    refetchInterval: 30000
  });

  if (isLoading) {
    return (
      <div className="flex items-center justify-center h-full">
        <div className="animate-spin w-8 h-8 border-2 border-red-500 border-t-transparent rounded-full" />
      </div>
    );
  }

  const stats = [
    { 
      label: "Total Views", 
      value: analytics?.totalViews?.toLocaleString() || "0", 
      icon: Eye, 
      color: "text-blue-500",
      bgColor: "bg-blue-500/10"
    },
    { 
      label: "Videos Uploaded", 
      value: analytics?.totalVideos?.toString() || "0", 
      icon: Video, 
      color: "text-green-500",
      bgColor: "bg-green-500/10"
    },
    { 
      label: "Avg Views/Video", 
      value: analytics?.averageViews?.toLocaleString() || "0", 
      icon: TrendingUp, 
      color: "text-yellow-500",
      bgColor: "bg-yellow-500/10"
    },
  ];

  return (
    <div className="p-6 max-w-6xl mx-auto space-y-6">
      <div className="flex items-center justify-between mb-6">
        <div className="flex items-center gap-3">
          <BarChart3 className="w-8 h-8 text-red-500" />
          <div>
            <h1 className="text-2xl font-bold text-white">Analytics</h1>
            <p className="text-gray-400">Track your YouTube Shorts performance</p>
          </div>
        </div>
        <Button 
          onClick={() => refetch()}
          variant="outline"
          className="border-[#333] text-white hover:bg-[#333]"
          data-testid="button-refresh-analytics"
        >
          <RefreshCw className="w-4 h-4 mr-2" />
          Refresh
        </Button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {stats.map((stat, i) => (
          <Card key={i} className="bg-[#1a1a1a] border-[#333]" data-testid={`card-stat-${stat.label.toLowerCase().replace(/\s+/g, '-')}`}>
            <CardContent className="pt-6">
              <div className="flex items-center justify-between mb-2">
                <span className="text-gray-400 text-sm">{stat.label}</span>
                <div className={`p-2 rounded-lg ${stat.bgColor}`}>
                  <stat.icon className={`w-4 h-4 ${stat.color}`} />
                </div>
              </div>
              <div className="text-3xl font-bold text-white">{stat.value}</div>
            </CardContent>
          </Card>
        ))}
      </div>

      {analytics?.viewsByDate && analytics.viewsByDate.length > 0 && (
        <Card className="bg-[#1a1a1a] border-[#333]">
          <CardHeader>
            <CardTitle className="text-white flex items-center gap-2">
              <TrendingUp className="w-5 h-5 text-red-500" />
              Views Over Time
            </CardTitle>
          </CardHeader>
          <CardContent className="h-[300px]">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={analytics.viewsByDate}>
                <CartesianGrid strokeDasharray="3 3" stroke="#333" />
                <XAxis dataKey="date" stroke="#666" fontSize={12} />
                <YAxis stroke="#666" fontSize={12} />
                <Tooltip 
                  contentStyle={{ backgroundColor: '#1a1a1a', border: '1px solid #333', borderRadius: '8px' }}
                  itemStyle={{ color: '#fff' }}
                  labelStyle={{ color: '#999' }}
                />
                <Line 
                  type="monotone" 
                  dataKey="views" 
                  stroke="#ef4444" 
                  strokeWidth={2}
                  dot={{ fill: '#ef4444', strokeWidth: 2 }}
                />
              </LineChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>
      )}

      <Card className="bg-[#1a1a1a] border-[#333]">
        <CardHeader className="flex flex-row items-center justify-between gap-4">
          <CardTitle className="text-white flex items-center gap-2">
            <Video className="w-5 h-5 text-red-500" />
            Recent Uploads
          </CardTitle>
          {analytics?.recentUploads && analytics.recentUploads.length > 0 && (
            <Button
              variant="outline"
              size="sm"
              className="border-[#333] text-white"
              data-testid="button-export-csv"
              onClick={() => {
                const rows = analytics.recentUploads.map(v => [
                  v.title || v.filename,
                  v.youtubeId || "",
                  String(v.views || 0),
                  v.uploadTime ? new Date(v.uploadTime).toLocaleDateString() : "",
                ]);
                const header = "Title,YouTube ID,Views,Upload Date";
                const csv = [header, ...rows.map(r => r.map(c => `"${c.replace(/"/g, '""')}"`).join(","))].join("\n");
                const blob = new Blob([csv], { type: "text/csv" });
                const url = URL.createObjectURL(blob);
                const a = document.createElement("a");
                a.href = url;
                a.download = "shorts_performance.csv";
                a.click();
                URL.revokeObjectURL(url);
              }}
            >
              <Download className="w-4 h-4 mr-2" />
              Export CSV
            </Button>
          )}
        </CardHeader>
        <CardContent>
          {analytics?.recentUploads && analytics.recentUploads.length > 0 ? (
            <div className="space-y-3">
              {analytics.recentUploads.map((video, i) => (
                <div 
                  key={video.id || i} 
                  className="flex items-center justify-between p-4 bg-[#0f0f0f] rounded-lg"
                  data-testid={`video-row-${i}`}
                >
                  <div className="flex-1 min-w-0">
                    <p className="text-white font-medium truncate">
                      {video.title || video.filename}
                    </p>
                    <p className="text-gray-500 text-sm">
                      {video.uploadTime ? new Date(video.uploadTime).toLocaleDateString() : 'Processing...'}
                    </p>
                  </div>
                  <div className="flex items-center gap-4">
                    <div className="text-right">
                      <p className="text-white font-bold">{(video.views || 0).toLocaleString()}</p>
                      <p className="text-gray-500 text-xs">views</p>
                    </div>
                    {video.youtubeId && (
                      <Button variant="ghost" size="icon" asChild className="text-gray-400 hover:text-white">
                        <a 
                          href={`https://youtube.com/shorts/${video.youtubeId}`} 
                          target="_blank" 
                          rel="noopener noreferrer"
                        >
                          <ExternalLink className="w-4 h-4" />
                        </a>
                      </Button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="py-12 text-center text-gray-500">
              <Video className="w-12 h-12 mx-auto mb-4 opacity-30" />
              <p>No videos uploaded yet</p>
              <p className="text-sm mt-1">Start the automation engine to upload videos</p>
            </div>
          )}
        </CardContent>
      </Card>

      <SuggestionsCard />

      <AlgorithmLevers />

      {(!analytics?.totalVideos || analytics.totalVideos === 0) && (
        <Card className="bg-[#1a1a1a] border-[#333]">
          <CardContent className="py-8 text-center">
            <BarChart3 className="w-16 h-16 mx-auto mb-4 text-gray-600" />
            <h3 className="text-xl font-bold text-white mb-2">No Analytics Data Yet</h3>
            <p className="text-gray-400 max-w-md mx-auto">
              Upload some videos using the automation engine to start tracking performance. 
              Analytics will update automatically as videos are processed.
            </p>
          </CardContent>
        </Card>
      )}
    {/* Growth System Section */}
    <div className="mt-8">
      <h2 className="text-xl font-bold text-white mb-4">📈 Growth System</h2>
      <div className="grid grid-cols-1 gap-4">
        <Card className="bg-[#1a1a1a] border-[#333]">
          <CardContent className="p-6">
            <h3 className="text-lg font-bold text-white mb-2">🎣 First 1.5 Seconds (35% of views)</h3>
            <p className="text-gray-400 text-sm mb-3">Start mid-action. No intros. No "hey guys". The first frame IS the hook.</p>
            <div className="bg-red-900/20 border border-red-500/30 rounded-lg p-3">
              <p className="text-red-400 text-xs">❌ Your AI was posting: "Check out this short!" → 47 views</p>
              <p className="text-green-400 text-xs mt-1">✅ Fix: Start mid-rap, mid-sentence, mid-action</p>
            </div>
          </CardContent>
        </Card>
        <Card className="bg-[#1a1a1a] border-[#333]">
          <CardContent className="p-6">
            <h3 className="text-lg font-bold text-white mb-2">🔁 Loop Engineering (28% of views)</h3>
            <p className="text-gray-400 text-sm mb-3">YouTube counts every loop as a view. End where you started visually.</p>
            <div className="bg-yellow-900/20 border border-yellow-500/30 rounded-lg p-3">
              <p className="text-yellow-400 text-xs">Target: AVD over 100% = algorithm pushes to 10x more people</p>
            </div>
          </CardContent>
        </Card>
        <Card className="bg-[#1a1a1a] border-[#333]">
          <CardContent className="p-6">
            <h3 className="text-lg font-bold text-white mb-2">💬 Comment Bait (20% of views)</h3>
            <p className="text-gray-400 text-sm mb-3">End every video with a debate question. Creates tribal engagement.</p>
            <div className="bg-green-900/20 border border-green-500/30 rounded-lg p-3">
              <p className="text-green-400 text-xs">✅ Try: "Comment who wins — me or NBA Josh? 👇"</p>
            </div>
          </CardContent>
        </Card>
        <Card className="bg-[#1a1a1a] border-[#333]">
          <CardContent className="p-6">
            <h3 className="text-lg font-bold text-white mb-2">📺 Series Format (12% of views)</h3>
            <p className="text-gray-400 text-sm mb-3">"Day X until NBA Josh responds" IS a series. Number every video.</p>
            <div className="bg-purple-900/20 border border-purple-500/30 rounded-lg p-3">
              <p className="text-purple-400 text-xs">After 10 episodes YouTube auto-recommends to past viewers</p>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
</div>
  );
}
