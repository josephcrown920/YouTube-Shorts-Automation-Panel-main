import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Bot, X, Send, Loader2, Sparkles, Mic, MicOff, Volume2, VolumeX } from "lucide-react";
import { useState, useRef, useEffect, useCallback, type KeyboardEvent } from "react";
import { useToast } from "@/hooks/use-toast";

interface Message {
  role: "user" | "assistant";
  content: string;
}

function stopMediaRecorder(recorder: MediaRecorder | null) {
  if (recorder && recorder.state !== "inactive") {
    recorder.stop();
  }
}

export function AIAssistant() {
  const [open, setOpen] = useState(false);
  const [messages, setMessages] = useState<Message[]>([
    { role: "assistant", content: "Hey! I'm your AI assistant for YouTube Shorts Automation for Creators. I can help you with uploading videos, understanding features, troubleshooting issues, or anything else. What do you need?" }
  ]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [recording, setRecording] = useState(false);
  const [voiceEnabled, setVoiceEnabled] = useState(true);
  const [transcribing, setTranscribing] = useState(false);
  const scrollRef = useRef<HTMLDivElement>(null);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const chunksRef = useRef<Blob[]>([]);
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const audioBlobUrlRef = useRef<string | null>(null);
  const voiceEnabledRef = useRef(voiceEnabled);
  voiceEnabledRef.current = voiceEnabled;
  const openRef = useRef(open);
  openRef.current = open;
  const { toast } = useToast();

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [messages]);

  useEffect(() => {
    if (!open) {
      stopMediaRecorder(mediaRecorderRef.current);
      setRecording(false);
      if (audioRef.current) {
        audioRef.current.pause();
      }
      if (audioBlobUrlRef.current) {
        URL.revokeObjectURL(audioBlobUrlRef.current);
        audioBlobUrlRef.current = null;
      }
    }
  }, [open]);

  useEffect(() => {
    return () => {
      stopMediaRecorder(mediaRecorderRef.current);
      if (audioRef.current) {
        audioRef.current.pause();
      }
      if (audioBlobUrlRef.current) {
        URL.revokeObjectURL(audioBlobUrlRef.current);
        audioBlobUrlRef.current = null;
      }
    };
  }, []);

  const playTTS = useCallback(async (text: string) => {
    if (!voiceEnabledRef.current || !openRef.current) return;
    try {
      const res = await fetch("/api/ai/speak", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ text }),
      });
      if (!res.ok) {
        toast({ title: "Voice output failed", description: "Could not generate audio. Please try again.", variant: "destructive" });
        return;
      }
      const blob = await res.blob();
      if (audioRef.current) {
        audioRef.current.pause();
      }
      if (audioBlobUrlRef.current) {
        URL.revokeObjectURL(audioBlobUrlRef.current);
      }
      if (!voiceEnabledRef.current || !openRef.current) return;
      const url = URL.createObjectURL(blob);
      audioBlobUrlRef.current = url;
      const audio = new Audio(url);
      audioRef.current = audio;
      audio.play().catch(() => {
        toast({ title: "Autoplay blocked", description: "Your browser blocked audio playback. Click to enable autoplay for this site.", variant: "destructive" });
      });
    } catch {
      toast({ title: "Voice output failed", description: "Could not generate audio. Please try again.", variant: "destructive" });
    }
  }, [toast]);

  const handleVoiceToggle = () => {
    setVoiceEnabled(prev => {
      if (prev && audioRef.current) {
        audioRef.current.pause();
      }
      return !prev;
    });
  };

  const sendMessage = async (text?: string) => {
    const userMsg = (text ?? input).trim();
    if (!userMsg || loading) return;

    setInput("");
    setMessages(prev => [...prev, { role: "user", content: userMsg }]);
    setLoading(true);

    try {
      const res = await fetch("/api/ai/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ message: userMsg, history: messages }),
      });
      const data = await res.json();
      const reply = data.reply || "Sorry, I couldn't process that. Please try again.";
      setMessages(prev => [...prev, { role: "assistant", content: reply }]);
      playTTS(reply);
    } catch {
      const errorReply = "Something went wrong. Please try again in a moment.";
      setMessages(prev => [...prev, { role: "assistant", content: errorReply }]);
      playTTS(errorReply);
    } finally {
      setLoading(false);
    }
  };

  const handleKeyDown = (e: KeyboardEvent) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      sendMessage();
    }
  };

  const startRecording = async () => {
    let stream: MediaStream | null = null;
    try {
      stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      chunksRef.current = [];
      const mimeType = ["audio/webm", "audio/ogg", "audio/mp4"].find(t => MediaRecorder.isTypeSupported(t));
      if (!mimeType) {
        stream.getTracks().forEach(t => t.stop());
        toast({ title: "Recording not supported", description: "Your browser does not support audio recording.", variant: "destructive" });
        return;
      }
      const recorder = new MediaRecorder(stream, { mimeType });
      mediaRecorderRef.current = recorder;

      recorder.ondataavailable = (e) => {
        if (e.data.size > 0) chunksRef.current.push(e.data);
      };

      recorder.onstop = async () => {
        stream!.getTracks().forEach(t => t.stop());
        setRecording(false);
        if (!openRef.current) return;
        const blob = new Blob(chunksRef.current, { type: mimeType });
        setTranscribing(true);
        try {
          const formData = new FormData();
          const ext = mimeType.split("/")[1] ?? "webm";
          formData.append("audio", blob, `recording.${ext}`);
          const res = await fetch("/api/ai/transcribe", {
            method: "POST",
            body: formData,
          });
          if (!res.ok) throw new Error("Transcription failed");
          const data = await res.json();
          if (openRef.current) {
            if (data.text?.trim()) {
              setInput(data.text.trim());
            } else {
              toast({ title: "No speech detected", description: "Please try speaking again.", variant: "destructive" });
            }
          }
        } catch {
          if (openRef.current) {
            toast({ title: "Transcription failed", description: "Could not process audio. Please try again.", variant: "destructive" });
          }
        } finally {
          setTranscribing(false);
        }
      };

      recorder.start();
      setRecording(true);
    } catch (err: unknown) {
      stream?.getTracks().forEach(t => t.stop());
      if (err instanceof DOMException && err.name === "NotAllowedError") {
        toast({ title: "Microphone access denied", description: "Please allow microphone access in your browser settings.", variant: "destructive" });
      } else {
        toast({ title: "Microphone error", description: "Could not access microphone.", variant: "destructive" });
      }
    }
  };

  const stopRecording = () => {
    if (mediaRecorderRef.current && recording) {
      mediaRecorderRef.current.stop();
      setRecording(false);
    }
  };

  const handleMicClick = () => {
    if (recording) {
      stopRecording();
    } else {
      startRecording();
    }
  };

  const isInputDisabled = loading || recording || transcribing;

  if (!open) {
    return (
      <Button
        onClick={() => setOpen(true)}
        size="icon"
        className="fixed bottom-6 right-6 z-50 h-14 w-14 rounded-full shadow-lg"
        data-testid="button-ai-open"
      >
        <Bot className="w-6 h-6" />
      </Button>
    );
  }

  return (
    <Card className="fixed bottom-6 right-6 z-50 w-[360px] h-[480px] flex flex-col shadow-2xl overflow-hidden">
      <div className="flex items-center justify-between gap-2 p-3 border-b border-border bg-primary text-primary-foreground">
        <div className="flex items-center gap-2">
          <Sparkles className="w-5 h-5" />
          <span className="font-bold text-sm">AI Assistant</span>
        </div>
        <div className="flex items-center gap-1">
          <Button
            size="icon"
            variant="ghost"
            onClick={handleVoiceToggle}
            className="text-primary-foreground hover:text-primary-foreground/80 no-default-hover-elevate h-8 w-8"
            data-testid="button-ai-voice-toggle"
            title={voiceEnabled ? "Mute voice output" : "Unmute voice output"}
          >
            {voiceEnabled ? <Volume2 className="w-4 h-4" /> : <VolumeX className="w-4 h-4" />}
          </Button>
          <Button
            size="icon"
            variant="ghost"
            onClick={() => setOpen(false)}
            className="text-primary-foreground hover:text-primary-foreground/80 no-default-hover-elevate"
            data-testid="button-ai-close"
          >
            <X className="w-4 h-4" />
          </Button>
        </div>
      </div>

      <div ref={scrollRef} className="flex-1 overflow-y-auto p-3 space-y-3">
        {messages.map((msg, i) => (
          <div key={i} className={`flex ${msg.role === "user" ? "justify-end" : "justify-start"}`}>
            <div
              className={`max-w-[85%] px-3 py-2 rounded-md text-sm ${
                msg.role === "user"
                  ? "bg-primary text-primary-foreground"
                  : "bg-muted text-foreground"
              }`}
              data-testid={`chat-message-${i}`}
            >
              {msg.content}
            </div>
          </div>
        ))}
        {loading && (
          <div className="flex justify-start">
            <div className="bg-muted px-3 py-2 rounded-md">
              <Loader2 className="w-4 h-4 animate-spin text-muted-foreground" />
            </div>
          </div>
        )}
      </div>

      <div className="p-3 border-t border-border">
        {(recording || transcribing) && (
          <div className="flex items-center gap-2 mb-2 text-xs text-muted-foreground">
            {recording && (
              <>
                <span className="inline-block w-2 h-2 rounded-full bg-red-500 animate-pulse" />
                <span>Recording... tap mic to stop</span>
              </>
            )}
            {transcribing && (
              <>
                <Loader2 className="w-3 h-3 animate-spin" />
                <span>Transcribing...</span>
              </>
            )}
          </div>
        )}
        <div className="flex items-center gap-2">
          <Button
            size="icon"
            variant={recording ? "destructive" : "outline"}
            onClick={handleMicClick}
            disabled={loading || transcribing}
            className={recording ? "animate-pulse" : ""}
            data-testid="button-ai-mic"
            title={recording ? "Stop recording" : "Start voice input"}
          >
            {recording ? <MicOff className="w-4 h-4" /> : <Mic className="w-4 h-4" />}
          </Button>
          <Input
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={handleKeyDown}
            placeholder={recording ? "Recording..." : transcribing ? "Transcribing..." : "Ask anything..."}
            disabled={isInputDisabled}
            data-testid="input-ai-chat"
          />
          <Button
            size="icon"
            onClick={() => sendMessage()}
            disabled={isInputDisabled || !input.trim()}
            data-testid="button-ai-send"
          >
            <Send className="w-4 h-4" />
          </Button>
        </div>
      </div>
    </Card>
  );
}
