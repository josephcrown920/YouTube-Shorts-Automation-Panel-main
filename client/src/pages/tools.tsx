import { useState, useRef, useCallback } from "react";
import { useMutation } from "@tanstack/react-query";
import { apiRequest } from "@/lib/queryClient";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Progress } from "@/components/ui/progress";
import { useToast } from "@/hooks/use-toast";
import { Upload, Download, Wand2, ZoomIn, ImageIcon, Film, Loader2, X, AlertCircle, Sparkles, Copy, Check } from "lucide-react";

type ProcessingState = "idle" | "uploading" | "processing" | "ready" | "error";
type FileType = "image" | "video" | null;
type Mode = "upscale" | "remove-watermark" | "hook-generator";

interface HookItem {
  text: string;
  type: string;
}

function useCopyHook() {
  const [copied, setCopied] = useState<number | null>(null);
  const copy = (text: string, idx: number) => {
    navigator.clipboard.writeText(text).then(() => {
      setCopied(idx);
      setTimeout(() => setCopied(null), 2000);
    });
  };
  return { copied, copy };
}

function HookGenerator() {
  const { toast } = useToast();
  const { copied, copy } = useCopyHook();
  const [topic, setTopic] = useState("");
  const [platform, setPlatform] = useState("YouTube Shorts");
  const [style, setStyle] = useState("curiosity");
  const [hooks, setHooks] = useState<HookItem[]>([]);

  const mutation = useMutation({
    mutationFn: async () => {
      const res = await apiRequest("POST", "/api/tools/hook-generator", { topic, platform, style });
      return res.json();
    },
    onSuccess: (data) => {
      setHooks(data.hooks || []);
      if (!data.hooks?.length) {
        toast({ title: "No hooks returned", description: "Try a different topic or style.", variant: "destructive" });
      }
    },
    onError: (err: any) => {
      toast({ title: "Generation failed", description: err.message || "Please try again.", variant: "destructive" });
    },
  });

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-base">AI Hook Generator</CardTitle>
        <CardDescription>Generate viral opening lines and titles that stop the scroll instantly.</CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="space-y-3">
          <div className="space-y-1">
            <Label htmlFor="hook-topic">Video topic or idea</Label>
            <Textarea
              id="hook-topic"
              placeholder="e.g. NBA Josh drops 50 points against pros, cooking ramen in 60 seconds, sneaker collection tour"
              value={topic}
              onChange={(e) => setTopic(e.target.value)}
              rows={2}
              data-testid="input-hook-topic"
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1">
              <Label htmlFor="hook-platform">Platform</Label>
              <Select value={platform} onValueChange={setPlatform}>
                <SelectTrigger id="hook-platform" data-testid="select-hook-platform">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="YouTube Shorts">YouTube Shorts</SelectItem>
                  <SelectItem value="TikTok">TikTok</SelectItem>
                  <SelectItem value="Instagram Reels">Instagram Reels</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1">
              <Label htmlFor="hook-style">Hook style</Label>
              <Select value={style} onValueChange={setStyle}>
                <SelectTrigger id="hook-style" data-testid="select-hook-style">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="curiosity">Curiosity gap</SelectItem>
                  <SelectItem value="controversy">Controversy</SelectItem>
                  <SelectItem value="challenge">Challenge / dare</SelectItem>
                  <SelectItem value="story">Story-driven</SelectItem>
                  <SelectItem value="listicle">Listicle</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>
          <Button
            onClick={() => mutation.mutate()}
            disabled={mutation.isPending || topic.trim().length < 3}
            className="w-full"
            data-testid="button-generate-hooks"
          >
            {mutation.isPending ? (
              <><Loader2 className="w-4 h-4 animate-spin mr-2" />Generating hooks...</>
            ) : (
              <><Sparkles className="w-4 h-4 mr-2" />Generate 8 Hooks</>
            )}
          </Button>
        </div>

        {mutation.isPending && (
          <div className="py-6 text-center text-muted-foreground">
            <Loader2 className="w-8 h-8 animate-spin mx-auto mb-2 text-primary" />
            <p className="text-sm">Crafting scroll-stopping hooks...</p>
          </div>
        )}

        {hooks.length > 0 && !mutation.isPending && (
          <div className="space-y-2 pt-1">
            <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">Generated Hooks — click to copy</p>
            {hooks.map((hook, i) => (
              <button
                key={i}
                onClick={() => copy(hook.text, i)}
                className="w-full flex items-start justify-between gap-3 p-3 rounded-lg border border-border hover:bg-muted/40 text-left transition-colors group"
                data-testid={`hook-item-${i}`}
              >
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-medium leading-snug">{hook.text}</p>
                  {hook.type && (
                    <p className="text-xs text-muted-foreground mt-0.5">{hook.type}</p>
                  )}
                </div>
                <div className="shrink-0 mt-0.5">
                  {copied === i
                    ? <Check className="w-4 h-4 text-green-500" />
                    : <Copy className="w-4 h-4 text-muted-foreground group-hover:text-foreground transition-colors" />}
                </div>
              </button>
            ))}
          </div>
        )}

        {hooks.length === 0 && !mutation.isPending && (
          <div className="py-8 text-center text-muted-foreground">
            <Sparkles className="w-10 h-10 mx-auto mb-3 opacity-20" />
            <p className="text-sm">Enter your video topic above and generate 8 hooks optimised for maximum scroll-stop rate.</p>
          </div>
        )}
      </CardContent>
    </Card>
  );
}

interface Result {
  url: string;
  filename: string;
}

function detectFileType(file: File): FileType {
  if (file.type.startsWith("image/")) return "image";
  if (file.type.startsWith("video/")) return "video";
  return null;
}

export default function ToolsPage() {
  const { toast } = useToast();
  const [mode, setMode] = useState<Mode>("hook-generator");
  const [file, setFile] = useState<File | null>(null);
  const [fileType, setFileType] = useState<FileType>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [processingState, setProcessingState] = useState<ProcessingState>("idle");
  const [progress, setProgress] = useState(0);
  const [result, setResult] = useState<Result | null>(null);
  const [scale, setScale] = useState<"2" | "4">("2");

  const [wmX, setWmX] = useState("");
  const [wmY, setWmY] = useState("");
  const [wmW, setWmW] = useState("");
  const [wmH, setWmH] = useState("");

  const canvasRef = useRef<HTMLCanvasElement>(null);
  const imgRef = useRef<HTMLImageElement>(null);
  const [isDrawing, setIsDrawing] = useState(false);
  const [drawStart, setDrawStart] = useState<{ x: number; y: number } | null>(null);
  const [drawBox, setDrawBox] = useState<{ x: number; y: number; w: number; h: number } | null>(null);
  const [naturalSize, setNaturalSize] = useState<{ w: number; h: number } | null>(null);

  const fileInputRef = useRef<HTMLInputElement>(null);

  const resetState = () => {
    setFile(null);
    setFileType(null);
    if (previewUrl) URL.revokeObjectURL(previewUrl);
    setPreviewUrl(null);
    setProcessingState("idle");
    setProgress(0);
    setResult(null);
    setDrawBox(null);
    setWmX(""); setWmY(""); setWmW(""); setWmH("");
  };

  const handleFileSelect = useCallback((selected: File) => {
    const type = detectFileType(selected);
    if (!type) {
      toast({ title: "Unsupported file", description: "Please upload an image or video file.", variant: "destructive" });
      return;
    }
    resetState();
    setFile(selected);
    setFileType(type);
    const url = URL.createObjectURL(selected);
    setPreviewUrl(url);
    setProcessingState("idle");
  }, []);

  const onDrop = useCallback((e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    const dropped = e.dataTransfer.files[0];
    if (dropped) handleFileSelect(dropped);
  }, [handleFileSelect]);

  const onInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const selected = e.target.files?.[0];
    if (selected) handleFileSelect(selected);
  };

  const getCanvasCoords = (e: React.MouseEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current;
    if (!canvas) return { x: 0, y: 0 };
    const rect = canvas.getBoundingClientRect();
    return {
      x: e.clientX - rect.left,
      y: e.clientY - rect.top,
    };
  };

  const onMouseDown = (e: React.MouseEvent<HTMLCanvasElement>) => {
    const pos = getCanvasCoords(e);
    setIsDrawing(true);
    setDrawStart(pos);
    setDrawBox(null);
  };

  const onMouseMove = (e: React.MouseEvent<HTMLCanvasElement>) => {
    if (!isDrawing || !drawStart) return;
    const pos = getCanvasCoords(e);
    const box = {
      x: Math.min(drawStart.x, pos.x),
      y: Math.min(drawStart.y, pos.y),
      w: Math.abs(pos.x - drawStart.x),
      h: Math.abs(pos.y - drawStart.y),
    };
    setDrawBox(box);
    drawOverlay(box);
  };

  const onMouseUp = (e: React.MouseEvent<HTMLCanvasElement>) => {
    if (!isDrawing || !drawStart) return;
    setIsDrawing(false);
    const pos = getCanvasCoords(e);
    const box = {
      x: Math.min(drawStart.x, pos.x),
      y: Math.min(drawStart.y, pos.y),
      w: Math.abs(pos.x - drawStart.x),
      h: Math.abs(pos.y - drawStart.y),
    };
    setDrawBox(box);
    drawOverlay(box);

    if (naturalSize && canvasRef.current) {
      const canvas = canvasRef.current;
      const scaleX = naturalSize.w / canvas.width;
      const scaleY = naturalSize.h / canvas.height;
      setWmX(String(Math.round(box.x * scaleX)));
      setWmY(String(Math.round(box.y * scaleY)));
      setWmW(String(Math.round(box.w * scaleX)));
      setWmH(String(Math.round(box.h * scaleY)));
    }
  };

  const drawOverlay = (box: { x: number; y: number; w: number; h: number }) => {
    const canvas = canvasRef.current;
    const img = imgRef.current;
    if (!canvas || !img) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
    ctx.fillStyle = "rgba(220, 38, 38, 0.4)";
    ctx.fillRect(box.x, box.y, box.w, box.h);
    ctx.strokeStyle = "rgb(220, 38, 38)";
    ctx.lineWidth = 2;
    ctx.strokeRect(box.x, box.y, box.w, box.h);
  };

  const onImgLoad = () => {
    const canvas = canvasRef.current;
    const img = imgRef.current;
    if (!canvas || !img) return;
    canvas.width = img.clientWidth;
    canvas.height = img.clientHeight;
    setNaturalSize({ w: img.naturalWidth, h: img.naturalHeight });
    const ctx = canvas.getContext("2d");
    if (ctx) ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
  };

  const simulateProgress = (onDone: () => void) => {
    let p = 0;
    setProgress(0);
    const interval = setInterval(() => {
      p += Math.random() * 15 + 5;
      if (p >= 90) {
        clearInterval(interval);
        setProgress(90);
        onDone();
      } else {
        setProgress(Math.min(p, 90));
      }
    }, 400);
    return interval;
  };

  const handleProcess = async () => {
    if (!file) return;

    if (mode === "remove-watermark") {
      const x = parseInt(wmX);
      const y = parseInt(wmY);
      const w = parseInt(wmW);
      const h = parseInt(wmH);
      if ([x, y, w, h].some(v => isNaN(v) || v < 0)) {
        toast({ title: "Invalid region", description: "Please specify or draw a valid watermark region.", variant: "destructive" });
        return;
      }
      if (w === 0 || h === 0) {
        toast({ title: "Invalid region", description: "Watermark region must have non-zero width and height.", variant: "destructive" });
        return;
      }
    }

    setProcessingState("uploading");
    setProgress(0);
    setResult(null);

    const formData = new FormData();
    formData.append("file", file);

    if (mode === "upscale") {
      formData.append("scale", scale);
    } else {
      formData.append("x", wmX);
      formData.append("y", wmY);
      formData.append("width", wmW);
      formData.append("height", wmH);
    }

    const endpoint = mode === "upscale" ? "/api/tools/upscale" : "/api/tools/remove-watermark";

    let progressInterval: ReturnType<typeof setInterval>;

    try {
      await new Promise(r => setTimeout(r, 400));
      setProgress(5);
      setProcessingState("processing");
      progressInterval = simulateProgress(() => {});

      const response = await fetch(endpoint, {
        method: "POST",
        body: formData,
      });

      clearInterval(progressInterval);

      if (!response.ok) {
        const err = await response.json().catch(() => ({ message: "Processing failed" }));
        throw new Error(err.message || "Processing failed");
      }

      const data = await response.json();
      setProgress(100);
      setResult({ url: data.url, filename: data.filename });
      setProcessingState("ready");
      toast({ title: "Processing complete", description: "Your file is ready to download." });
    } catch (err: any) {
      clearInterval(progressInterval!);
      setProcessingState("error");
      setProgress(0);
      toast({ title: "Processing failed", description: err.message || "An error occurred. Please try again.", variant: "destructive" });
    }
  };

  const isProcessing = processingState === "uploading" || processingState === "processing";

  return (
    <div className="p-6 max-w-4xl mx-auto space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Media Tools</h1>
        <p className="text-muted-foreground text-sm mt-1">Upscale images and videos or remove watermarks using AI.</p>
      </div>

      <Tabs value={mode} onValueChange={(v) => { setMode(v as Mode); resetState(); }}>
        <TabsList className="mb-4" data-testid="tabs-mode">
          <TabsTrigger value="hook-generator" data-testid="tab-hook-generator">
            <Sparkles className="w-4 h-4 mr-2" />
            Hook Generator
          </TabsTrigger>
          <TabsTrigger value="upscale" data-testid="tab-upscale">
            <ZoomIn className="w-4 h-4 mr-2" />
            Upscale
          </TabsTrigger>
          <TabsTrigger value="remove-watermark" data-testid="tab-remove-watermark">
            <Wand2 className="w-4 h-4 mr-2" />
            Remove Watermark
          </TabsTrigger>
        </TabsList>

        <TabsContent value="hook-generator">
          <HookGenerator />
        </TabsContent>

        <TabsContent value="upscale">
          <Card>
            <CardHeader>
              <CardTitle className="text-base">Upscale Resolution</CardTitle>
              <CardDescription>Enhance image or video quality by 2x or 4x using AI super-resolution.</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <UploadZone
                file={file}
                fileType={fileType}
                previewUrl={previewUrl}
                onDrop={onDrop}
                onInputChange={onInputChange}
                onReset={resetState}
                fileInputRef={fileInputRef}
                accept="image/*,video/*"
              />
              {file && (
                <div className="space-y-2">
                  <Label htmlFor="scale-select">Target Scale</Label>
                  <Select value={scale} onValueChange={(v) => setScale(v as "2" | "4")}>
                    <SelectTrigger id="scale-select" className="w-48" data-testid="select-scale">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="2">2x Resolution</SelectItem>
                      <SelectItem value="4">4x Resolution</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="remove-watermark">
          <Card>
            <CardHeader>
              <CardTitle className="text-base">Remove Watermark</CardTitle>
              <CardDescription>
                For images: draw a selection box over the watermark. For videos: specify the region coordinates.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <UploadZone
                file={file}
                fileType={fileType}
                previewUrl={previewUrl}
                onDrop={onDrop}
                onInputChange={onInputChange}
                onReset={resetState}
                fileInputRef={fileInputRef}
                accept="image/*,video/*"
              />

              {file && fileType === "image" && previewUrl && (
                <div className="space-y-2">
                  <Label>Draw watermark region</Label>
                  <p className="text-xs text-muted-foreground">Click and drag on the image below to select the watermark area.</p>
                  <div className="relative inline-block border border-border rounded-md overflow-hidden">
                    <img
                      ref={imgRef}
                      src={previewUrl}
                      alt="Upload preview"
                      className="block max-w-full max-h-64 object-contain"
                      onLoad={onImgLoad}
                      style={{ display: "block" }}
                    />
                    <canvas
                      ref={canvasRef}
                      className="absolute inset-0 cursor-crosshair"
                      onMouseDown={onMouseDown}
                      onMouseMove={onMouseMove}
                      onMouseUp={onMouseUp}
                      data-testid="canvas-watermark-draw"
                    />
                  </div>
                  {drawBox && (
                    <p className="text-xs text-muted-foreground">
                      Region: x={wmX}, y={wmY}, w={wmW}, h={wmH}
                    </p>
                  )}
                </div>
              )}

              {file && (
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                  <div className="space-y-1">
                    <Label htmlFor="wm-x">X (px)</Label>
                    <Input id="wm-x" type="number" min="0" value={wmX} onChange={(e) => setWmX(e.target.value)} placeholder="0" data-testid="input-wm-x" />
                  </div>
                  <div className="space-y-1">
                    <Label htmlFor="wm-y">Y (px)</Label>
                    <Input id="wm-y" type="number" min="0" value={wmY} onChange={(e) => setWmY(e.target.value)} placeholder="0" data-testid="input-wm-y" />
                  </div>
                  <div className="space-y-1">
                    <Label htmlFor="wm-w">Width (px)</Label>
                    <Input id="wm-w" type="number" min="1" value={wmW} onChange={(e) => setWmW(e.target.value)} placeholder="100" data-testid="input-wm-width" />
                  </div>
                  <div className="space-y-1">
                    <Label htmlFor="wm-h">Height (px)</Label>
                    <Input id="wm-h" type="number" min="1" value={wmH} onChange={(e) => setWmH(e.target.value)} placeholder="50" data-testid="input-wm-height" />
                  </div>
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>

      {file && processingState !== "ready" && (
        <div className="flex justify-end">
          <Button onClick={handleProcess} disabled={isProcessing} data-testid="button-process">
            {isProcessing ? (
              <>
                <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                {processingState === "uploading" ? "Uploading..." : "Processing..."}
              </>
            ) : (
              <>
                <Wand2 className="w-4 h-4 mr-2" />
                {mode === "upscale" ? `Upscale ${scale}x` : "Remove Watermark"}
              </>
            )}
          </Button>
        </div>
      )}

      {isProcessing && (
        <Card>
          <CardContent className="pt-6 space-y-3">
            <div className="flex items-center justify-between text-sm">
              <span className="text-muted-foreground">{processingState === "uploading" ? "Uploading file..." : "Processing with AI..."}</span>
              <span className="font-medium">{Math.round(progress)}%</span>
            </div>
            <Progress value={progress} data-testid="progress-bar" />
          </CardContent>
        </Card>
      )}

      {processingState === "error" && (
        <Card className="border-destructive/50">
          <CardContent className="pt-6 flex items-center gap-3 text-destructive">
            <AlertCircle className="w-5 h-5 shrink-0" />
            <span className="text-sm">Processing failed. Please try again.</span>
          </CardContent>
        </Card>
      )}

      {processingState === "ready" && result && (
        <Card className="border-primary/50">
          <CardHeader>
            <CardTitle className="text-base flex items-center gap-2">
              <Badge variant="default" className="text-xs">Ready</Badge>
              Result
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            {fileType === "image" && (
              <div className="rounded-md overflow-hidden border border-border">
                <img src={result.url} alt="Processed result" className="max-w-full max-h-80 object-contain block" data-testid="img-result" />
              </div>
            )}
            {fileType === "video" && (
              <video src={result.url} controls className="w-full max-h-80 rounded-md border border-border" data-testid="video-result" />
            )}
            <div className="flex justify-end">
              <a href={result.url} download={result.filename}>
                <Button data-testid="button-download">
                  <Download className="w-4 h-4 mr-2" />
                  Download Result
                </Button>
              </a>
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
}

interface UploadZoneProps {
  file: File | null;
  fileType: FileType;
  previewUrl: string | null;
  onDrop: (e: React.DragEvent<HTMLDivElement>) => void;
  onInputChange: (e: React.ChangeEvent<HTMLInputElement>) => void;
  onReset: () => void;
  fileInputRef: React.RefObject<HTMLInputElement>;
  accept: string;
}

function UploadZone({ file, fileType, previewUrl, onDrop, onInputChange, onReset, fileInputRef, accept }: UploadZoneProps) {
  if (file) {
    return (
      <div className="flex items-center gap-3 p-3 bg-muted/40 rounded-md border border-border">
        {fileType === "image" ? <ImageIcon className="w-5 h-5 text-muted-foreground shrink-0" /> : <Film className="w-5 h-5 text-muted-foreground shrink-0" />}
        <div className="flex-1 min-w-0">
          <p className="text-sm font-medium truncate" data-testid="text-filename">{file.name}</p>
          <p className="text-xs text-muted-foreground">{(file.size / (1024 * 1024)).toFixed(2)} MB · {fileType}</p>
        </div>
        <Button variant="ghost" size="icon" onClick={onReset} data-testid="button-remove-file">
          <X className="w-4 h-4" />
        </Button>
      </div>
    );
  }

  return (
    <div
      className="border-2 border-dashed border-border rounded-md p-8 text-center cursor-pointer hover:border-primary/50 hover:bg-muted/30 transition-colors"
      onDrop={onDrop}
      onDragOver={(e) => e.preventDefault()}
      onClick={() => fileInputRef.current?.click()}
      data-testid="upload-zone"
    >
      <Upload className="w-8 h-8 mx-auto mb-3 text-muted-foreground" />
      <p className="text-sm font-medium">Drop your file here or click to browse</p>
      <p className="text-xs text-muted-foreground mt-1">Supports images (JPG, PNG, WebP) and videos (MP4, MOV, MKV)</p>
      <input
        ref={fileInputRef}
        type="file"
        accept={accept}
        className="hidden"
        onChange={onInputChange}
        data-testid="input-file-upload"
      />
    </div>
  );
}
