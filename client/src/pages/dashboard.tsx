import { useQuery } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';
import { Eye, Heart, MessageCircle, ExternalLink, Upload, Zap } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useLocation } from "wouter";

interface Short {
  filename: string;
  youtube_id: string;
  title: string;
  views: number;
  likes: number;
  comments: number;
  upload_time: string;
}

function StatCardSkeleton() {
  return (
    <Card className="bg-gray-900 border-gray-800">
      <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
        <Skeleton className="h-4 w-24 bg-gray-800" />
        <Skeleton className="h-4 w-4 rounded-full bg-gray-800" />
      </CardHeader>
      <CardContent>
        <Skeleton className="h-8 w-32 bg-gray-800" />
      </CardContent>
    </Card>
  );
}

export default function Dashboard() {
  const [, navigate] = useLocation();
  const { data: shorts, isLoading } = useQuery<Short[]>({
    queryKey: ["/api/shorts"],
  });

  const isEmpty = !isLoading && (!shorts || shorts.length === 0);
  const totalViews = shorts?.reduce((acc, s) => acc + s.views, 0) || 0;
  const totalLikes = shorts?.reduce((acc, s) => acc + s.likes, 0) || 0;
  const totalComments = shorts?.reduce((acc, s) => acc + s.comments, 0) || 0;

  return (
    <div className="min-h-screen bg-gray-950 text-white p-6">
      <div className="max-w-7xl mx-auto space-y-8">
        <div>
          <h1 className="text-3xl font-bold">Dashboard</h1>
          <p className="text-gray-400">Real-time performance of your YouTube Shorts</p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {isLoading ? (
            <>
              <StatCardSkeleton />
              <StatCardSkeleton />
              <StatCardSkeleton />
            </>
          ) : (
            <>
              <Card className="bg-gray-900 border-gray-800" data-testid="card-total-views">
                <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                  <CardTitle className="text-sm font-medium">Total Views</CardTitle>
                  <Eye className="h-4 w-4 text-blue-500" />
                </CardHeader>
                <CardContent>
                  <div className="text-2xl font-bold" data-testid="text-total-views">{totalViews.toLocaleString()}</div>
                </CardContent>
              </Card>
              <Card className="bg-gray-900 border-gray-800" data-testid="card-total-likes">
                <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                  <CardTitle className="text-sm font-medium">Total Likes</CardTitle>
                  <Heart className="h-4 w-4 text-red-500" />
                </CardHeader>
                <CardContent>
                  <div className="text-2xl font-bold" data-testid="text-total-likes">{totalLikes.toLocaleString()}</div>
                </CardContent>
              </Card>
              <Card className="bg-gray-900 border-gray-800" data-testid="card-total-comments">
                <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                  <CardTitle className="text-sm font-medium">Comments</CardTitle>
                  <MessageCircle className="h-4 w-4 text-green-500" />
                </CardHeader>
                <CardContent>
                  <div className="text-2xl font-bold" data-testid="text-total-comments">{totalComments.toLocaleString()}</div>
                </CardContent>
              </Card>
            </>
          )}
        </div>

        {isEmpty ? (
          <Card className="bg-gray-900 border-gray-800 border-dashed">
            <CardContent className="py-16 flex flex-col items-center text-center gap-4">
              <div className="w-16 h-16 rounded-full bg-gray-800 flex items-center justify-center">
                <Upload className="w-8 h-8 text-gray-500" />
              </div>
              <div>
                <h3 className="text-lg font-semibold text-white mb-1">No Shorts uploaded yet</h3>
                <p className="text-sm text-gray-400 max-w-sm">
                  Upload your first video to the queue or Video Vault and your stats will appear here automatically.
                </p>
              </div>
              <div className="flex gap-3 flex-wrap justify-center">
                <Button
                  onClick={() => navigate("/")}
                  className="bg-red-600 hover:bg-red-700"
                  data-testid="button-upload-first-short"
                >
                  <Upload className="w-4 h-4 mr-2" />
                  Upload Your First Short
                </Button>
                <Button
                  variant="outline"
                  onClick={() => navigate("/automation")}
                  className="border-gray-700 text-gray-300 hover:bg-gray-800"
                  data-testid="button-go-automation"
                >
                  <Zap className="w-4 h-4 mr-2" />
                  View Automation
                </Button>
              </div>
            </CardContent>
          </Card>
        ) : (
          <>
            <Card className="bg-gray-900 border-gray-800">
              <CardHeader>
                <CardTitle>Views per Video</CardTitle>
              </CardHeader>
              <CardContent className="h-[300px]">
                {isLoading ? (
                  <Skeleton className="w-full h-full bg-gray-800 rounded-md" />
                ) : (
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={shorts}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#374151" />
                      <XAxis dataKey="title" hide />
                      <YAxis stroke="#9CA3AF" />
                      <Tooltip
                        contentStyle={{ backgroundColor: '#111827', border: '#374151' }}
                        itemStyle={{ color: '#F3F4F6' }}
                      />
                      <Bar dataKey="views" fill="#3B82F6" />
                    </BarChart>
                  </ResponsiveContainer>
                )}
              </CardContent>
            </Card>

            <Card className="bg-gray-900 border-gray-800">
              <CardHeader>
                <CardTitle>Video List</CardTitle>
              </CardHeader>
              <CardContent>
                <Table>
                  <TableHeader>
                    <TableRow className="border-gray-800 hover:bg-transparent">
                      <TableHead className="text-gray-400">Video</TableHead>
                      <TableHead className="text-gray-400 text-right">Views</TableHead>
                      <TableHead className="text-gray-400 text-right">Likes</TableHead>
                      <TableHead className="text-gray-400 text-right">Actions</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {isLoading
                      ? Array.from({ length: 4 }).map((_, i) => (
                          <TableRow key={i} className="border-gray-800">
                            <TableCell><Skeleton className="h-4 w-48 bg-gray-800" /></TableCell>
                            <TableCell className="text-right"><Skeleton className="h-4 w-12 bg-gray-800 ml-auto" /></TableCell>
                            <TableCell className="text-right"><Skeleton className="h-4 w-12 bg-gray-800 ml-auto" /></TableCell>
                            <TableCell className="text-right"><Skeleton className="h-4 w-8 bg-gray-800 ml-auto" /></TableCell>
                          </TableRow>
                        ))
                      : shorts?.map((short) => (
                          <TableRow key={short.youtube_id} className="border-gray-800" data-testid={`row-short-${short.youtube_id}`}>
                            <TableCell className="font-medium max-w-[300px] truncate">{short.title}</TableCell>
                            <TableCell className="text-right">{short.views.toLocaleString()}</TableCell>
                            <TableCell className="text-right">{short.likes.toLocaleString()}</TableCell>
                            <TableCell className="text-right">
                              <Button variant="ghost" size="sm" asChild>
                                <a href={`https://youtube.com/shorts/${short.youtube_id}`} target="_blank" rel="noreferrer" data-testid={`link-short-${short.youtube_id}`}>
                                  <ExternalLink className="h-4 w-4" />
                                </a>
                              </Button>
                            </TableCell>
                          </TableRow>
                        ))
                    }
                  </TableBody>
                </Table>
              </CardContent>
            </Card>
          </>
        )}
      </div>
    </div>
  );
}
