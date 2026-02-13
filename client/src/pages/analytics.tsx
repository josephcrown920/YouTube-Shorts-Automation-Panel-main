import { useQuery } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, LineChart, Line } from 'recharts';
import { Eye, TrendingUp, Video, BarChart3, ExternalLink, RefreshCw, Download } from "lucide-react";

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
    </div>
  );
}
