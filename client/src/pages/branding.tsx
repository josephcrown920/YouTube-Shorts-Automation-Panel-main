import { useQuery, useMutation } from "@tanstack/react-query";
import { queryClient, apiRequest } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Loader2, Palette, Save, Sparkles } from "lucide-react";
import { useState, useEffect } from "react";
import type { ChannelBranding } from "@shared/schema";

export default function BrandingPage() {
  const { toast } = useToast();
  const { data: branding, isLoading } = useQuery<ChannelBranding>({ queryKey: ["/api/branding"] });

  const [channelName, setChannelName] = useState("");
  const [niche, setNiche] = useState("");
  const [tone, setTone] = useState("energetic");
  const [targetAudience, setTargetAudience] = useState("18-35");
  const [keywords, setKeywords] = useState("");
  const [sampleTitles, setSampleTitles] = useState("");
  const [uploadPrivacy, setUploadPrivacy] = useState("private");

  useEffect(() => {
    if (branding) {
      setChannelName(branding.channelName || "");
      setNiche(branding.niche || "");
      setTone(branding.tone || "energetic");
      setTargetAudience(branding.targetAudience || "18-35");
      setKeywords(branding.keywords || "");
      setSampleTitles(branding.sampleTitles || "");
      setUploadPrivacy(branding.uploadPrivacy || "private");
    }
  }, [branding]);

  const saveMutation = useMutation({
    mutationFn: async () => {
      const res = await apiRequest("PUT", "/api/branding", {
        channelName, niche, tone, targetAudience, keywords, sampleTitles, uploadPrivacy,
      });
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/branding"] });
      toast({ title: "Branding saved", description: "Your channel branding has been updated. The AI will now match your style." });
    },
    onError: () => {
      toast({ title: "Error", description: "Failed to save branding settings.", variant: "destructive" });
    },
  });

  if (isLoading) {
    return (
      <div className="flex items-center justify-center h-64">
        <Loader2 className="w-6 h-6 animate-spin text-muted-foreground" />
      </div>
    );
  }

  return (
    <div className="p-6 max-w-3xl mx-auto space-y-6">
      <div>
        <h1 className="text-2xl font-bold flex items-center gap-2" data-testid="text-branding-title">
          <Palette className="w-6 h-6" />
          Channel Branding
        </h1>
        <p className="text-muted-foreground text-sm mt-1">
          Configure your channel identity so the AI generates titles, descriptions, and hashtags that match your brand perfectly.
        </p>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="text-base flex items-center gap-2">
            <Sparkles className="w-4 h-4" />
            Brand Identity
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-5">
          <div className="space-y-2">
            <Label htmlFor="channelName">Channel Name</Label>
            <Input
              id="channelName"
              placeholder="e.g. NBA Josh, Out The Mud Records"
              value={channelName}
              onChange={(e) => setChannelName(e.target.value)}
              data-testid="input-channel-name"
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="niche">Niche / Category</Label>
            <Input
              id="niche"
              placeholder="e.g. Gaming, Music, Fitness, Comedy, Education"
              value={niche}
              onChange={(e) => setNiche(e.target.value)}
              data-testid="input-niche"
            />
            <p className="text-xs text-muted-foreground">What type of content does your channel focus on?</p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="tone">Content Tone</Label>
              <Select value={tone} onValueChange={setTone}>
                <SelectTrigger data-testid="select-tone">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="energetic">Energetic / Hype</SelectItem>
                  <SelectItem value="casual">Casual / Chill</SelectItem>
                  <SelectItem value="professional">Professional / Clean</SelectItem>
                  <SelectItem value="funny">Funny / Humorous</SelectItem>
                  <SelectItem value="dramatic">Dramatic / Intense</SelectItem>
                  <SelectItem value="educational">Educational / Informative</SelectItem>
                  <SelectItem value="inspirational">Inspirational / Motivational</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-2">
              <Label htmlFor="targetAudience">Target Audience</Label>
              <Select value={targetAudience} onValueChange={setTargetAudience}>
                <SelectTrigger data-testid="select-audience">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="13-17">Teens (13-17)</SelectItem>
                  <SelectItem value="18-24">Young Adults (18-24)</SelectItem>
                  <SelectItem value="18-35">Gen Z + Millennials (18-35)</SelectItem>
                  <SelectItem value="25-44">Adults (25-44)</SelectItem>
                  <SelectItem value="all">All Ages</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>

          <div className="space-y-2">
            <Label htmlFor="keywords">Brand Keywords</Label>
            <Input
              id="keywords"
              placeholder="e.g. NBA, basketball, highlights, game clips, sports"
              value={keywords}
              onChange={(e) => setKeywords(e.target.value)}
              data-testid="input-keywords"
            />
            <p className="text-xs text-muted-foreground">Comma-separated words the AI should weave into titles and descriptions</p>
          </div>

          <div className="space-y-2">
            <Label htmlFor="sampleTitles">Sample Titles (for AI reference)</Label>
            <Textarea
              id="sampleTitles"
              placeholder={"Paste 3-5 titles you've used before so the AI can learn your style:\n\ne.g.\nLeBron's INSANE Dunk Nobody Saw Coming\nThis Play Changed EVERYTHING\nYou Won't Believe What Happened Next"}
              value={sampleTitles}
              onChange={(e) => setSampleTitles(e.target.value)}
              rows={5}
              data-testid="input-sample-titles"
            />
            <p className="text-xs text-muted-foreground">The AI will study these to match your naming style</p>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">Upload Settings</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="uploadPrivacy">Default Upload Privacy</Label>
            <Select value={uploadPrivacy} onValueChange={setUploadPrivacy}>
              <SelectTrigger data-testid="select-privacy">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="private">Private (only you can see)</SelectItem>
                <SelectItem value="unlisted">Unlisted (anyone with link)</SelectItem>
                <SelectItem value="public">Public (visible to everyone)</SelectItem>
              </SelectContent>
            </Select>
            <p className="text-xs text-muted-foreground">
              Private is recommended until your YouTube API app is verified. You can change individual videos to public later on YouTube.
            </p>
          </div>
        </CardContent>
      </Card>

      <Button
        onClick={() => saveMutation.mutate()}
        disabled={saveMutation.isPending}
        size="lg"
        className="w-full"
        data-testid="button-save-branding"
      >
        {saveMutation.isPending ? (
          <Loader2 className="w-4 h-4 animate-spin mr-2" />
        ) : (
          <Save className="w-4 h-4 mr-2" />
        )}
        Save Branding Settings
      </Button>
    </div>
  );
}
