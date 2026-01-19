import { useQuery, useMutation } from "@tanstack/react-query";
import { queryClient, apiRequest } from "@/lib/queryClient";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { useToast } from "@/hooks/use-toast";
import { Youtube, CheckCircle2, XCircle, RefreshCw, Shield, Key, ExternalLink } from "lucide-react";

interface YouTubeStatus {
  connected: boolean;
  hasClientSecrets: boolean;
  channelInfo: {
    connected: boolean;
    expiresAt: string | null;
  } | null;
}

export default function YouTubeConnectPage() {
  const { toast } = useToast();

  const { data: status, isLoading, refetch } = useQuery<YouTubeStatus>({
    queryKey: ["/api/youtube/status"],
    refetchInterval: 10000
  });

  const connectMutation = useMutation({
    mutationFn: async () => {
      return apiRequest("POST", "/api/youtube/connect");
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/youtube/status"] });
      toast({ 
        title: "Connection initiated", 
        description: "Check the server console for the OAuth URL to complete authentication." 
      });
    },
    onError: () => {
      toast({ 
        title: "Connection failed", 
        description: "Could not start OAuth flow. Check server logs.", 
        variant: "destructive" 
      });
    }
  });

  if (isLoading) {
    return (
      <div className="flex items-center justify-center h-full">
        <div className="animate-spin w-8 h-8 border-2 border-red-500 border-t-transparent rounded-full" />
      </div>
    );
  }

  const isConnected = status?.connected;

  return (
    <div className="p-6 max-w-3xl mx-auto space-y-6">
      <div className="flex items-center gap-3 mb-6">
        <Youtube className="w-8 h-8 text-red-500" />
        <div>
          <h1 className="text-2xl font-bold text-white">YouTube Connect</h1>
          <p className="text-gray-400">Connect your YouTube channel for automated uploads</p>
        </div>
      </div>

      <Card className="bg-[#1a1a1a] border-[#333]">
        <CardHeader>
          <CardTitle className="text-white flex items-center gap-3">
            {isConnected ? (
              <CheckCircle2 className="w-6 h-6 text-green-500" />
            ) : (
              <XCircle className="w-6 h-6 text-red-500" />
            )}
            Connection Status
          </CardTitle>
          <CardDescription>
            {isConnected 
              ? "Your YouTube account is connected and ready for uploads" 
              : "Connect your YouTube account to enable automated video uploads"
            }
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid gap-3">
            <div className="flex items-center justify-between p-3 bg-[#0f0f0f] rounded-lg">
              <div className="flex items-center gap-2">
                <Key className="w-4 h-4 text-gray-400" />
                <span className="text-gray-300">OAuth Credentials</span>
              </div>
              <span className={`text-sm font-medium ${isConnected ? 'text-green-500' : 'text-yellow-500'}`}>
                {isConnected ? 'Valid' : 'Not Connected'}
              </span>
            </div>
            
            <div className="flex items-center justify-between p-3 bg-[#0f0f0f] rounded-lg">
              <div className="flex items-center gap-2">
                <Shield className="w-4 h-4 text-gray-400" />
                <span className="text-gray-300">Client Secrets</span>
              </div>
              <span className={`text-sm font-medium ${status?.hasClientSecrets ? 'text-green-500' : 'text-red-500'}`}>
                {status?.hasClientSecrets ? 'Configured' : 'Missing'}
              </span>
            </div>

            {status?.channelInfo?.expiresAt && (
              <div className="flex items-center justify-between p-3 bg-[#0f0f0f] rounded-lg">
                <div className="flex items-center gap-2">
                  <RefreshCw className="w-4 h-4 text-gray-400" />
                  <span className="text-gray-300">Token Expires</span>
                </div>
                <span className="text-sm text-gray-400">
                  {new Date(status.channelInfo.expiresAt).toLocaleString()}
                </span>
              </div>
            )}
          </div>

          <div className="pt-4 flex gap-3">
            <Button 
              onClick={() => refetch()}
              variant="outline"
              className="border-[#333] text-white hover:bg-[#333]"
              data-testid="button-refresh-status"
            >
              <RefreshCw className="w-4 h-4 mr-2" />
              Refresh Status
            </Button>
            
            {!isConnected && status?.hasClientSecrets && (
              <Button 
                onClick={() => connectMutation.mutate()}
                disabled={connectMutation.isPending}
                className="bg-red-600 hover:bg-red-700"
                data-testid="button-connect-youtube"
              >
                <Youtube className="w-4 h-4 mr-2" />
                {connectMutation.isPending ? "Connecting..." : "Connect YouTube"}
              </Button>
            )}
          </div>
        </CardContent>
      </Card>

      {!status?.hasClientSecrets && (
        <Card className="bg-yellow-900/20 border-yellow-800">
          <CardHeader>
            <CardTitle className="text-yellow-500 text-lg">Setup Required</CardTitle>
          </CardHeader>
          <CardContent className="text-gray-300 space-y-3">
            <p>To connect YouTube, you need to set up Google Cloud credentials:</p>
            <ol className="list-decimal list-inside space-y-2 text-sm text-gray-400">
              <li>Go to the Google Cloud Console</li>
              <li>Create a new project or select an existing one</li>
              <li>Enable the YouTube Data API v3</li>
              <li>Create OAuth 2.0 credentials (Desktop App)</li>
              <li>Download the credentials JSON file</li>
              <li>Save it as <code className="text-red-400">automation/client_secrets.json</code></li>
            </ol>
            <Button variant="outline" className="mt-4 border-yellow-800 text-yellow-500" asChild>
              <a href="https://console.cloud.google.com/apis/credentials" target="_blank" rel="noopener noreferrer">
                <ExternalLink className="w-4 h-4 mr-2" />
                Open Google Cloud Console
              </a>
            </Button>
          </CardContent>
        </Card>
      )}

      {isConnected && (
        <Card className="bg-green-900/20 border-green-800">
          <CardHeader>
            <CardTitle className="text-green-500 text-lg flex items-center gap-2">
              <CheckCircle2 className="w-5 h-5" />
              Ready to Upload
            </CardTitle>
          </CardHeader>
          <CardContent className="text-gray-300">
            <p>Your YouTube account is connected. The automation engine can now upload videos directly to your channel.</p>
            <ul className="mt-4 space-y-2 text-sm text-gray-400">
              <li className="flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 text-green-500" />
                OAuth tokens are valid and stored securely
              </li>
              <li className="flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 text-green-500" />
                YouTube Data API v3 access enabled
              </li>
              <li className="flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 text-green-500" />
                Automatic token refresh configured
              </li>
            </ul>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
