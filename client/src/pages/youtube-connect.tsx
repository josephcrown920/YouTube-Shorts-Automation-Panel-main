import { useQuery, useMutation } from "@tanstack/react-query";
import { queryClient, apiRequest } from "@/lib/queryClient";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useToast } from "@/hooks/use-toast";
import { Youtube, CheckCircle2, XCircle, RefreshCw, Shield, Key, ExternalLink, Unlink, Loader2 } from "lucide-react";
import { useState } from "react";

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
  const [authCode, setAuthCode] = useState("");
  const [authUrl, setAuthUrl] = useState("");
  const [showCodeInput, setShowCodeInput] = useState(false);

  const { data: status, isLoading, refetch } = useQuery<YouTubeStatus>({
    queryKey: ["/api/youtube/status"],
    refetchInterval: 10000
  });

  const connectMutation = useMutation({
    mutationFn: async () => {
      const res = await apiRequest("POST", "/api/youtube/connect");
      return res.json();
    },
    onSuccess: (data: any) => {
      if (data.authUrl) {
        setAuthUrl(data.authUrl);
        setShowCodeInput(true);
        window.open(data.authUrl, "_blank");
        toast({
          title: "Sign in to Google",
          description: "A new tab opened for you to sign in. Copy the authorization code and paste it below."
        });
      }
    },
    onError: () => {
      toast({
        title: "Connection failed",
        description: "Could not start the connection. Make sure your Google credentials are set up.",
        variant: "destructive"
      });
    }
  });

  const callbackMutation = useMutation({
    mutationFn: async (code: string) => {
      const res = await apiRequest("POST", "/api/youtube/callback", { code });
      return res.json();
    },
    onSuccess: () => {
      setShowCodeInput(false);
      setAuthCode("");
      setAuthUrl("");
      queryClient.invalidateQueries({ queryKey: ["/api/youtube/status"] });
      toast({
        title: "Connected!",
        description: "Your YouTube account is now connected and ready for uploads."
      });
    },
    onError: (error: any) => {
      toast({
        title: "Authorization failed",
        description: error?.message || "The code may be expired. Try connecting again.",
        variant: "destructive"
      });
    }
  });

  const disconnectMutation = useMutation({
    mutationFn: async () => {
      const res = await apiRequest("POST", "/api/youtube/disconnect");
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/youtube/status"] });
      toast({
        title: "Disconnected",
        description: "Your YouTube account has been disconnected."
      });
    }
  });

  if (isLoading) {
    return (
      <div className="flex items-center justify-center h-full">
        <Loader2 className="w-8 h-8 animate-spin text-primary" />
      </div>
    );
  }

  const isConnected = status?.connected;

  return (
    <div className="p-6 max-w-3xl mx-auto space-y-6">
      <div className="flex items-center gap-3 mb-6">
        <Youtube className="w-8 h-8 text-red-500" />
        <div>
          <h1 className="text-2xl font-bold" data-testid="text-youtube-title">YouTube Connect</h1>
          <p className="text-muted-foreground">Connect your YouTube channel for automated uploads</p>
        </div>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="text-base flex items-center gap-3">
            {isConnected ? (
              <CheckCircle2 className="w-5 h-5 text-green-500" />
            ) : (
              <XCircle className="w-5 h-5 text-red-500" />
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
            <div className="flex items-center justify-between gap-4 p-3 rounded-md bg-secondary/30">
              <div className="flex items-center gap-2">
                <Key className="w-4 h-4 text-muted-foreground" />
                <span className="text-sm">OAuth Token</span>
              </div>
              <span className={`text-sm font-medium ${isConnected ? 'text-green-500' : 'text-yellow-500'}`} data-testid="text-oauth-status">
                {isConnected ? 'Valid' : 'Not Connected'}
              </span>
            </div>

            <div className="flex items-center justify-between gap-4 p-3 rounded-md bg-secondary/30">
              <div className="flex items-center gap-2">
                <Shield className="w-4 h-4 text-muted-foreground" />
                <span className="text-sm">Google Credentials</span>
              </div>
              <span className={`text-sm font-medium ${status?.hasClientSecrets ? 'text-green-500' : 'text-red-500'}`} data-testid="text-credentials-status">
                {status?.hasClientSecrets ? 'Configured' : 'Missing'}
              </span>
            </div>

            {status?.channelInfo?.expiresAt && (
              <div className="flex items-center justify-between gap-4 p-3 rounded-md bg-secondary/30">
                <div className="flex items-center gap-2">
                  <RefreshCw className="w-4 h-4 text-muted-foreground" />
                  <span className="text-sm">Token Expires</span>
                </div>
                <span className="text-sm text-muted-foreground">
                  {new Date(status.channelInfo.expiresAt).toLocaleString()}
                </span>
              </div>
            )}
          </div>

          <div className="pt-4 flex gap-3 flex-wrap">
            <Button
              onClick={() => refetch()}
              variant="outline"
              data-testid="button-refresh-status"
            >
              <RefreshCw className="w-4 h-4 mr-2" />
              Refresh
            </Button>

            {!isConnected && status?.hasClientSecrets && (
              <Button
                onClick={() => connectMutation.mutate()}
                disabled={connectMutation.isPending}
                data-testid="button-connect-youtube"
              >
                <Youtube className="w-4 h-4 mr-2" />
                {connectMutation.isPending ? "Starting..." : "Connect YouTube"}
              </Button>
            )}

            {isConnected && (
              <>
                <Button
                  onClick={() => connectMutation.mutate()}
                  disabled={connectMutation.isPending}
                  variant="outline"
                  data-testid="button-reconnect-youtube"
                >
                  <RefreshCw className="w-4 h-4 mr-2" />
                  Reconnect
                </Button>
                <Button
                  onClick={() => disconnectMutation.mutate()}
                  disabled={disconnectMutation.isPending}
                  variant="outline"
                  data-testid="button-disconnect-youtube"
                >
                  <Unlink className="w-4 h-4 mr-2" />
                  Disconnect
                </Button>
              </>
            )}
          </div>
        </CardContent>
      </Card>

      {showCodeInput && (
        <Card className="border-primary">
          <CardHeader>
            <CardTitle className="text-base">Paste Authorization Code</CardTitle>
            <CardDescription>
              After signing in with Google, copy the authorization code and paste it below.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            {authUrl && (
              <div className="text-sm">
                <p className="text-muted-foreground mb-2">If the window didn't open, click this link:</p>
                <Button variant="outline" size="sm" asChild>
                  <a href={authUrl} target="_blank" rel="noopener noreferrer">
                    <ExternalLink className="w-4 h-4 mr-2" />
                    Open Google Sign-In
                  </a>
                </Button>
              </div>
            )}

            <div className="space-y-2">
              <Label htmlFor="authCode">Authorization Code</Label>
              <Input
                id="authCode"
                placeholder="Paste the code from Google here..."
                value={authCode}
                onChange={(e) => setAuthCode(e.target.value)}
                data-testid="input-auth-code"
              />
            </div>

            <div className="flex gap-3">
              <Button
                onClick={() => callbackMutation.mutate(authCode.trim())}
                disabled={!authCode.trim() || callbackMutation.isPending}
                data-testid="button-submit-code"
              >
                {callbackMutation.isPending ? (
                  <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                ) : (
                  <CheckCircle2 className="w-4 h-4 mr-2" />
                )}
                Submit Code
              </Button>
              <Button
                variant="outline"
                onClick={() => { setShowCodeInput(false); setAuthCode(""); }}
                data-testid="button-cancel-connect"
              >
                Cancel
              </Button>
            </div>
          </CardContent>
        </Card>
      )}

      {!status?.hasClientSecrets && (
        <Card>
          <CardHeader>
            <CardTitle className="text-base text-yellow-500">Setup Required</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            <p className="text-sm text-muted-foreground">To connect YouTube, you need Google Cloud credentials:</p>
            <ol className="list-decimal list-inside space-y-2 text-sm text-muted-foreground">
              <li>Go to the Google Cloud Console</li>
              <li>Create a new project or select an existing one</li>
              <li>Enable the YouTube Data API v3</li>
              <li>Create OAuth 2.0 credentials (Desktop App type)</li>
              <li>Download the credentials JSON</li>
              <li>Set it as the GOOGLE_CREDENTIALS_JSON secret in your app settings</li>
            </ol>
            <Button variant="outline" size="sm" asChild>
              <a href="https://console.cloud.google.com/apis/credentials" target="_blank" rel="noopener noreferrer">
                <ExternalLink className="w-4 h-4 mr-2" />
                Open Google Cloud Console
              </a>
            </Button>
          </CardContent>
        </Card>
      )}

      {isConnected && !showCodeInput && (
        <Card>
          <CardHeader>
            <CardTitle className="text-base text-green-500 flex items-center gap-2">
              <CheckCircle2 className="w-5 h-5" />
              Ready to Upload
            </CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-sm text-muted-foreground">Your YouTube account is connected. The automation engine can now upload videos directly to your channel.</p>
            <ul className="mt-4 space-y-2 text-sm text-muted-foreground">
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
