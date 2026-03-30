import { useQuery, useMutation } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Upload, Trash2, Send, Film, HardDrive, RefreshCw, FileVideo, FileAudio, Search, SendHorizonal, CheckSquare } from "lucide-react";
import { queryClient, apiRequest } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import { useState } from "react";
import { VideoDropZone } from "@/components/video-drop-zone";

interface VaultFile {
  filename: string;
  size: number;
  addedAt: string;
}

function formatFileSize(bytes: number): string {
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  if (bytes < 1024 * 1024 * 1024) return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
  return `${(bytes / (1024 * 1024 * 1024)).toFixed(2)} GB`;
}

function formatDate(dateStr: string): string {
  return new Date(dateStr).toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

export default function VaultPage() {
  const { toast } = useToast();
  const [searchTerm, setSearchTerm] = useState("");
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [showDropZone, setShowDropZone] = useState(false);

  const { data: files, isLoading } = useQuery<VaultFile[]>({
    queryKey: ["/api/vault"],
    refetchInterval: 10000,
  });

  const deleteMutation = useMutation({
    mutationFn: async (filename: string) => {
      await apiRequest("DELETE", `/api/vault/${encodeURIComponent(filename)}`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/vault"] });
      toast({ title: "Video removed from vault" });
    },
    onError: () => {
      toast({ title: "Failed to delete video", variant: "destructive" });
    },
  });

  const sendToQueueMutation = useMutation({
    mutationFn: async (filename: string) => {
      await apiRequest("POST", `/api/vault/send-to-queue/${encodeURIComponent(filename)}`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/vault"] });
      queryClient.invalidateQueries({ queryKey: ["/api/queue"] });
      toast({ title: "Video sent to automation queue" });
    },
    onError: () => {
      toast({ title: "Failed to send video to queue", variant: "destructive" });
    },
  });

  const sendAllMutation = useMutation({
    mutationFn: async () => {
      const res = await apiRequest("POST", "/api/vault/send-all-to-queue");
      return res.json();
    },
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: ["/api/vault"] });
      queryClient.invalidateQueries({ queryKey: ["/api/queue"] });
      toast({ title: "Sent to queue", description: data.message });
    },
    onError: () => {
      toast({ title: "Failed to send videos", variant: "destructive" });
    },
  });

  const sendSelectedMutation = useMutation({
    mutationFn: async (filenames: string[]) => {
      for (const fn of filenames) {
        await apiRequest("POST", `/api/vault/send-to-queue/${encodeURIComponent(fn)}`);
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/vault"] });
      queryClient.invalidateQueries({ queryKey: ["/api/queue"] });
      setSelected(new Set());
      toast({ title: "Selected videos sent to queue" });
    },
    onError: () => {
      toast({ title: "Failed to send some videos", variant: "destructive" });
    },
  });

  const toggleSelect = (filename: string) => {
    setSelected(prev => {
      const next = new Set(prev);
      if (next.has(filename)) next.delete(filename);
      else next.add(filename);
      return next;
    });
  };

  const selectAll = () => {
    if (selected.size === filteredFiles.length) {
      setSelected(new Set());
    } else {
      setSelected(new Set(filteredFiles.map(f => f.filename)));
    }
  };

  const filteredFiles = (files || []).filter((f) =>
    f.filename.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const totalSize = (files || []).reduce((sum, f) => sum + f.size, 0);

  return (
    <div className="p-4 md:p-6 max-w-4xl mx-auto space-y-6">
      <div className="flex items-center justify-between flex-wrap gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight" data-testid="text-vault-title">Media Vault</h1>
          <p className="text-sm text-muted-foreground mt-1">Store, manage, and send videos and audio to the automation queue</p>
        </div>
        <div className="flex gap-2">
          <Button
            variant="outline"
            onClick={() => setShowDropZone(!showDropZone)}
            data-testid="button-toggle-dropzone"
          >
            <Upload className="w-4 h-4 mr-2" />
            {showDropZone ? "Hide Upload" : "Upload Files"}
          </Button>
          {(files?.length ?? 0) > 0 && (
            <Button
              variant="secondary"
              onClick={() => sendAllMutation.mutate()}
              disabled={sendAllMutation.isPending}
              data-testid="button-send-all-queue"
            >
              <SendHorizonal className="w-4 h-4 mr-2" />
              {sendAllMutation.isPending ? "Sending..." : "Send All to Queue"}
            </Button>
          )}
        </div>
      </div>

      {showDropZone && (
        <Card>
          <CardContent className="pt-6">
            <VideoDropZone
              destination="vault"
              onUploadComplete={() => queryClient.invalidateQueries({ queryKey: ["/api/vault"] })}
            />
          </CardContent>
        </Card>
      )}

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <Card>
          <CardContent className="pt-4 pb-4 flex items-center gap-3">
            <div className="bg-primary/10 p-2 rounded-md">
              <Film className="w-5 h-5 text-primary" />
            </div>
            <div>
              <p className="text-2xl font-bold" data-testid="text-vault-count">{files?.length ?? 0}</p>
              <p className="text-xs text-muted-foreground">Files in Vault</p>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-4 pb-4 flex items-center gap-3">
            <div className="bg-primary/10 p-2 rounded-md">
              <HardDrive className="w-5 h-5 text-primary" />
            </div>
            <div>
              <p className="text-2xl font-bold" data-testid="text-vault-size">{formatFileSize(totalSize)}</p>
              <p className="text-xs text-muted-foreground">Total Storage</p>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-4 pb-4 flex items-center gap-3">
            <div className="bg-primary/10 p-2 rounded-md">
              <Send className="w-5 h-5 text-primary" />
            </div>
            <div>
              <p className="text-2xl font-bold" data-testid="text-vault-ready">{filteredFiles.length}</p>
              <p className="text-xs text-muted-foreground">Ready to Send</p>
            </div>
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader className="flex flex-row items-center justify-between gap-4 pb-4">
          <div className="flex items-center gap-3">
            <CardTitle className="text-base">Your Files</CardTitle>
            {selected.size > 0 && (
              <Button
                size="sm"
                onClick={() => sendSelectedMutation.mutate(Array.from(selected))}
                disabled={sendSelectedMutation.isPending}
                data-testid="button-send-selected"
              >
                <Send className="w-3 h-3 mr-1" />
                Send {selected.size} to Queue
              </Button>
            )}
          </div>
          <div className="flex items-center gap-2">
            {filteredFiles.length > 0 && (
              <Button
                variant="ghost"
                size="sm"
                onClick={selectAll}
                data-testid="button-select-all"
              >
                <CheckSquare className="w-4 h-4 mr-1" />
                {selected.size === filteredFiles.length ? "Deselect" : "Select All"}
              </Button>
            )}
            <div className="relative w-full max-w-xs">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
              <Input
                placeholder="Search files..."
                className="pl-9"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                data-testid="input-vault-search"
              />
            </div>
          </div>
        </CardHeader>
        <CardContent>
          {isLoading ? (
            <div className="flex items-center justify-center py-12">
              <RefreshCw className="w-6 h-6 animate-spin text-muted-foreground" />
            </div>
          ) : filteredFiles.length === 0 ? (
            <div className="text-center py-12 text-muted-foreground">
              <FileVideo className="w-12 h-12 mx-auto mb-3 opacity-30" />
              <p className="font-medium">No files in your vault</p>
              <p className="text-sm mt-1">Upload videos or audio to get started</p>
              <Button
                className="mt-4"
                onClick={() => setShowDropZone(true)}
                data-testid="button-empty-upload"
              >
                <Upload className="w-4 h-4 mr-2" />
                Upload Your First File
              </Button>
            </div>
          ) : (
            <div className="space-y-2">
              {filteredFiles.map((file) => (
                <div
                  key={file.filename}
                  className={`flex items-center justify-between gap-3 p-3 rounded-md border cursor-pointer transition-colors ${
                    selected.has(file.filename)
                      ? "border-primary bg-primary/5"
                      : "border-border hover:bg-muted/30"
                  }`}
                  onClick={() => toggleSelect(file.filename)}
                  data-testid={`row-vault-${file.filename}`}
                >
                  <div className="flex items-center gap-3 min-w-0 flex-1">
                    <div className={`w-5 h-5 rounded border-2 flex items-center justify-center shrink-0 transition-colors ${
                      selected.has(file.filename)
                        ? "border-primary bg-primary text-primary-foreground"
                        : "border-muted-foreground/30"
                    }`}>
                      {selected.has(file.filename) && (
                        <svg className="w-3 h-3" viewBox="0 0 12 12" fill="none">
                          <path d="M2 6L5 9L10 3" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
                        </svg>
                      )}
                    </div>
                    {/\.(mp3|wav|aac|m4a|ogg|flac|opus|wma)$/i.test(file.filename)
                      ? <FileAudio className="w-5 h-5 text-primary shrink-0" />
                      : <FileVideo className="w-5 h-5 text-primary shrink-0" />
                    }
                    <div className="min-w-0">
                      <p className="text-sm font-medium truncate">{file.filename}</p>
                      <div className="flex items-center gap-2 text-xs text-muted-foreground flex-wrap">
                        <span>{formatFileSize(file.size)}</span>
                        <span>{formatDate(file.addedAt)}</span>
                      </div>
                    </div>
                  </div>
                  <div className="flex items-center gap-2 shrink-0" onClick={(e) => e.stopPropagation()}>
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => sendToQueueMutation.mutate(file.filename)}
                      disabled={sendToQueueMutation.isPending}
                      data-testid={`button-send-${file.filename}`}
                    >
                      <Send className="w-3 h-3 mr-1" />
                      Queue
                    </Button>
                    <Button
                      size="icon"
                      variant="ghost"
                      onClick={() => deleteMutation.mutate(file.filename)}
                      disabled={deleteMutation.isPending}
                      data-testid={`button-delete-${file.filename}`}
                    >
                      <Trash2 className="w-4 h-4 text-destructive" />
                    </Button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
