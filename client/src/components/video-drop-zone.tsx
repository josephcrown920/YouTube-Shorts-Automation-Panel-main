import { useState, useRef, useCallback } from "react";
import { Upload, X, CheckCircle2, AlertCircle, FileVideo, FileAudio, Smartphone } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { useToast } from "@/hooks/use-toast";
import { queryClient } from "@/lib/queryClient";

interface UploadFile {
  file: File;
  id: string;
  progress: number;
  status: "pending" | "uploading" | "done" | "error";
  error?: string;
}

interface VideoDropZoneProps {
  destination: "queue" | "vault";
  onUploadComplete?: () => void;
  compact?: boolean;
}

function formatSize(bytes: number): string {
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  if (bytes < 1024 * 1024 * 1024) return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
  return `${(bytes / (1024 * 1024 * 1024)).toFixed(2)} GB`;
}

export function VideoDropZone({ destination, onUploadComplete, compact = false }: VideoDropZoneProps) {
  const [files, setFiles] = useState<UploadFile[]>([]);
  const [isDragging, setIsDragging] = useState(false);
  const [isUploading, setIsUploading] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const galleryInputRef = useRef<HTMLInputElement>(null);
  const { toast } = useToast();

  const endpoint = destination === "vault" ? "/api/vault/upload" : "/api/upload";
  const invalidateKeys = destination === "vault"
    ? [["/api/vault"]]
    : [["/api/queue"], ["/api/stats"]];

  const addFiles = useCallback((newFiles: FileList | File[]) => {
    const videoFiles = Array.from(newFiles).filter(f =>
      f.type.startsWith("video/") || f.type.startsWith("audio/") ||
      /\.(mp4|mov|avi|mkv|webm|flv|wmv|m4v|mp3|wav|aac|m4a|ogg|flac|opus|wma)$/i.test(f.name)
    );
    if (videoFiles.length === 0) {
      toast({ title: "No media files found", description: "Only video and audio files are accepted.", variant: "destructive" });
      return;
    }
    const uploads: UploadFile[] = videoFiles.map(f => ({
      file: f,
      id: `${Date.now()}-${Math.random().toString(36).slice(2)}`,
      progress: 0,
      status: "pending",
    }));
    setFiles(prev => [...prev, ...uploads]);
  }, [toast]);

  const removeFile = (id: string) => {
    setFiles(prev => prev.filter(f => f.id !== id));
  };

  const clearCompleted = () => {
    setFiles(prev => prev.filter(f => f.status !== "done"));
  };

  const uploadAll = async () => {
    const pending = files.filter(f => f.status === "pending");
    if (pending.length === 0) return;

    setIsUploading(true);
    let successCount = 0;
    let failCount = 0;
    let duplicateCount = 0;

    for (const upload of pending) {
      setFiles(prev => prev.map(f => f.id === upload.id ? { ...f, status: "uploading" } : f));

      try {
        const formData = new FormData();
        formData.append("video", upload.file);

        await new Promise<void>((resolve, reject) => {
          const xhr = new XMLHttpRequest();
          xhr.open("POST", endpoint);
          xhr.withCredentials = true;

          xhr.upload.onprogress = (e) => {
            if (e.lengthComputable) {
              const pct = Math.round((e.loaded / e.total) * 100);
              setFiles(prev => prev.map(f => f.id === upload.id ? { ...f, progress: pct } : f));
            }
          };

          xhr.onload = () => {
            if (xhr.status >= 200 && xhr.status < 300) {
              setFiles(prev => prev.map(f => f.id === upload.id ? { ...f, status: "done", progress: 100 } : f));
              successCount++;
              resolve();
            } else if (xhr.status === 409) {
              let errorMsg = "This video has already been uploaded or posted.";
              try {
                const data = JSON.parse(xhr.responseText);
                if (data.message) errorMsg = data.message;
              } catch {}
              reject(Object.assign(new Error(errorMsg), { isDuplicate: true }));
            } else {
              reject(new Error(`Upload failed (${xhr.status})`));
            }
          };

          xhr.onerror = () => reject(new Error("Network error"));
          xhr.send(formData);
        });
      } catch (err: any) {
        failCount++;
        if (err.isDuplicate) {
          duplicateCount++;
        }
        setFiles(prev => prev.map(f => f.id === upload.id ? { ...f, status: "error", error: err.message } : f));
      }
    }

    for (const key of invalidateKeys) {
      queryClient.invalidateQueries({ queryKey: key });
    }

    setIsUploading(false);

    if (duplicateCount > 0) {
      toast({
        title: "Duplicate Video Detected",
        description: "This video has already been uploaded or posted.",
        variant: "destructive",
      });
    }

    if (successCount > 0) {
      const nonDuplicateFails = failCount - duplicateCount;
      const desc = nonDuplicateFails > 0
        ? `${successCount} uploaded, ${nonDuplicateFails} failed`
        : `${successCount} video(s) uploaded`;
      toast({ title: "Upload complete", description: desc });
    } else if (failCount > duplicateCount) {
      toast({ title: "Upload failed", description: `${failCount - duplicateCount} video(s) failed to upload`, variant: "destructive" });
    }

    onUploadComplete?.();
  };

  const handleDragOver = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(true);
  }, []);

  const handleDragLeave = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(false);
  }, []);

  const handleDrop = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(false);
    if (e.dataTransfer.files.length > 0) {
      addFiles(e.dataTransfer.files);
    }
  }, [addFiles]);

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files.length > 0) {
      addFiles(e.target.files);
    }
    if (fileInputRef.current) fileInputRef.current.value = "";
    if (galleryInputRef.current) galleryInputRef.current.value = "";
  };

  const pendingCount = files.filter(f => f.status === "pending").length;
  const doneCount = files.filter(f => f.status === "done").length;

  if (compact && files.length === 0) {
    return (
      <div className="flex gap-2 flex-wrap">
        <input
          ref={fileInputRef}
          type="file"
          accept="video/*,audio/*"
          multiple
          className="hidden"
          onChange={handleFileSelect}
          data-testid={`input-dropzone-${destination}`}
        />
        <input
          ref={galleryInputRef}
          type="file"
          accept="video/mp4,video/quicktime,video/x-m4v,video/*,audio/*"
          multiple
          className="hidden"
          onChange={handleFileSelect}
          data-testid={`input-gallery-${destination}`}
        />
        <Button
          variant="outline"
          size="sm"
          onClick={() => fileInputRef.current?.click()}
          data-testid={`button-quick-upload-${destination}`}
        >
          <Upload className="w-4 h-4 mr-2" />
          Upload Files
        </Button>
        <Button
          variant="outline"
          size="sm"
          onClick={() => galleryInputRef.current?.click()}
          data-testid={`button-phone-upload-${destination}`}
        >
          <Smartphone className="w-4 h-4 mr-2" />
          From Gallery
        </Button>
      </div>
    );
  }

  return (
    <div className="space-y-3">
      <input
        ref={fileInputRef}
        type="file"
        accept="video/*,audio/*"
        multiple
        className="hidden"
        onChange={handleFileSelect}
        data-testid={`input-dropzone-${destination}`}
      />
      <input
        ref={galleryInputRef}
        type="file"
        accept="video/mp4,video/quicktime,video/x-m4v,video/*,audio/*"
        multiple
        className="hidden"
        onChange={handleFileSelect}
        data-testid={`input-gallery-${destination}`}
      />

      <div
        className={`
          relative border-2 border-dashed rounded-lg transition-colors cursor-pointer
          ${isDragging
            ? "border-primary bg-primary/5"
            : "border-border hover:border-primary/50 hover:bg-muted/30"
          }
          ${compact ? "p-4" : "p-6"}
        `}
        onDragOver={handleDragOver}
        onDragLeave={handleDragLeave}
        onDrop={handleDrop}
        onClick={() => fileInputRef.current?.click()}
        data-testid={`dropzone-${destination}`}
      >
        <div className="flex flex-col items-center gap-2 text-center">
          <div className={`rounded-full bg-primary/10 ${compact ? "p-2" : "p-3"}`}>
            <Upload className={`text-primary ${compact ? "w-5 h-5" : "w-6 h-6"}`} />
          </div>
          <div>
            <p className={`font-medium ${compact ? "text-sm" : "text-base"}`}>
              {isDragging ? "Drop files here" : "Drag & drop video or audio here"}
            </p>
            <p className="text-muted-foreground text-xs mt-1">
              MP4, MOV, AVI, MKV, MP3, WAV, M4A, AAC and more
            </p>
          </div>
          <div className="flex gap-2 mt-1">
            <Button
              variant="secondary"
              size="sm"
              onClick={(e) => { e.stopPropagation(); fileInputRef.current?.click(); }}
              data-testid={`button-browse-${destination}`}
            >
              <FileVideo className="w-4 h-4 mr-1" />
              Browse Files
            </Button>
            <Button
              variant="outline"
              size="sm"
              onClick={(e) => { e.stopPropagation(); galleryInputRef.current?.click(); }}
              data-testid={`button-gallery-${destination}`}
            >
              <Smartphone className="w-4 h-4 mr-1" />
              Photo Library
            </Button>
          </div>
        </div>
      </div>

      {files.length > 0 && (
        <div className="space-y-2">
          <div className="flex items-center justify-between">
            <p className="text-sm font-medium">
              {pendingCount > 0 && `${pendingCount} ready to upload`}
              {pendingCount > 0 && doneCount > 0 && " · "}
              {doneCount > 0 && `${doneCount} completed`}
            </p>
            <div className="flex gap-2">
              {doneCount > 0 && (
                <Button variant="ghost" size="sm" onClick={clearCompleted} data-testid="button-clear-completed">
                  Clear done
                </Button>
              )}
              {pendingCount > 0 && (
                <Button
                  size="sm"
                  onClick={uploadAll}
                  disabled={isUploading}
                  data-testid={`button-upload-all-${destination}`}
                >
                  <Upload className="w-4 h-4 mr-1" />
                  Upload {pendingCount > 1 ? `All (${pendingCount})` : ""}
                </Button>
              )}
            </div>
          </div>

          <div className="max-h-48 overflow-y-auto space-y-1.5">
            {files.map((f) => (
              <div
                key={f.id}
                className="flex items-center gap-3 p-2 rounded-md border border-border bg-muted/20"
                data-testid={`upload-item-${f.id}`}
              >
                {f.status === "done" ? (
                  <CheckCircle2 className="w-4 h-4 text-green-500 shrink-0" />
                ) : f.status === "error" ? (
                  <AlertCircle className="w-4 h-4 text-destructive shrink-0" />
                ) : f.file.type.startsWith("audio/") || /\.(mp3|wav|aac|m4a|ogg|flac|opus|wma)$/i.test(f.file.name) ? (
                  <FileAudio className="w-4 h-4 text-primary shrink-0" />
                ) : (
                  <FileVideo className="w-4 h-4 text-primary shrink-0" />
                )}
                <div className="flex-1 min-w-0">
                  <p className="text-xs font-medium truncate">{f.file.name}</p>
                  <div className="flex items-center gap-2">
                    <span className="text-[10px] text-muted-foreground">{formatSize(f.file.size)}</span>
                    {f.status === "error" && (
                      <span className="text-[10px] text-destructive">{f.error}</span>
                    )}
                  </div>
                  {f.status === "uploading" && (
                    <Progress value={f.progress} className="h-1 mt-1" />
                  )}
                </div>
                {f.status === "pending" && (
                  <Button
                    variant="ghost"
                    size="icon"
                    className="h-6 w-6 shrink-0"
                    onClick={() => removeFile(f.id)}
                    data-testid={`button-remove-${f.id}`}
                  >
                    <X className="w-3 h-3" />
                  </Button>
                )}
                {f.status === "uploading" && (
                  <span className="text-xs font-mono text-primary shrink-0">{f.progress}%</span>
                )}
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
