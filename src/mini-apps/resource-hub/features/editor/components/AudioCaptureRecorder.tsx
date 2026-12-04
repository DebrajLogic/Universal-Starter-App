"use client";

// SA-GATHER-AUDIO-CAPTURE-RECORDER
// Let people record a voice note right where an idea appears.
import { useEffect, useRef, useState } from "react";
import { Mic, Square } from "lucide-react";
import { Button } from "../../../components/ui/button";

const MAX_AUDIO_BYTES = 20 * 1024 * 1024;

type AudioCaptureRecorderProps = {
  disabled?: boolean;
  onRecordingReady: (file: File) => void;
};

function getAudioExtension(mimeType: string) {
  if (mimeType.includes("mp4")) return "m4a";
  if (mimeType.includes("ogg")) return "ogg";
  if (mimeType.includes("wav")) return "wav";
  return "webm";
}

export function AudioCaptureRecorder({
  disabled = false,
  onRecordingReady,
}: AudioCaptureRecorderProps) {
  const recorderRef = useRef<MediaRecorder | null>(null);
  const mountedRef = useRef(true);
  const streamRef = useRef<MediaStream | null>(null);
  const chunksRef = useRef<BlobPart[]>([]);
  const [isSupported, setIsSupported] = useState(true);
  const [isRecording, setIsRecording] = useState(false);
  const [seconds, setSeconds] = useState(0);
  const [error, setError] = useState("");

  useEffect(() => {
    setIsSupported(
      typeof navigator !== "undefined" &&
      Boolean(navigator.mediaDevices?.getUserMedia) &&
      typeof MediaRecorder !== "undefined",
    );
  }, []);

  useEffect(() => {
    if (!isRecording) return;
    const interval = window.setInterval(() => setSeconds((value) => value + 1), 1000);
    return () => window.clearInterval(interval);
  }, [isRecording]);

  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
      recorderRef.current?.stop();
      streamRef.current?.getTracks().forEach((track) => track.stop());
    };
  }, []);

  async function startRecording() {
    setError("");
    setSeconds(0);
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      streamRef.current = stream;
      chunksRef.current = [];

      const mimeType = MediaRecorder.isTypeSupported("audio/webm;codecs=opus")
        ? "audio/webm;codecs=opus"
        : undefined;
      const recorder = new MediaRecorder(stream, mimeType ? { mimeType } : undefined);
      recorderRef.current = recorder;

      recorder.ondataavailable = (event) => {
        if (event.data.size) chunksRef.current.push(event.data);
      };
      recorder.onerror = () => {
        stream.getTracks().forEach((track) => track.stop());
        streamRef.current = null;
        if (mountedRef.current) {
          setError("The recording stopped because of a browser error.");
          setIsRecording(false);
        }
      };
      recorder.onstop = () => {
        const blob = new Blob(chunksRef.current, {
          type: recorder.mimeType || "audio/webm",
        });
        stream.getTracks().forEach((track) => track.stop());
        streamRef.current = null;
        recorderRef.current = null;
        if (!mountedRef.current) return;
        setIsRecording(false);

        if (!blob.size) {
          setError("No audio was recorded. Try again.");
          return;
        }
        if (blob.size > MAX_AUDIO_BYTES) {
          setError("This recording is larger than 20 MB. Record a shorter note.");
          return;
        }

        const extension = getAudioExtension(blob.type);
        onRecordingReady(new File([blob], `voice-note.${extension}`, {
          type: blob.type,
        }));
      };

      recorder.start(1000);
      setIsRecording(true);
    } catch {
      streamRef.current?.getTracks().forEach((track) => track.stop());
      streamRef.current = null;
      if (mountedRef.current) {
        setError("Allow microphone access to record a voice note.");
        setIsRecording(false);
      }
    }
  }

  function stopRecording() {
    if (recorderRef.current?.state === "recording") {
      recorderRef.current.stop();
    }
  }

  const timeLabel = `${Math.floor(seconds / 60).toString().padStart(2, "0")}:${(seconds % 60).toString().padStart(2, "0")}`;

  if (!isSupported) {
    return <p className="text-sm text-muted-foreground">This browser cannot record audio here. You can upload an audio file instead.</p>;
  }

  return (
    <div data-component-id="SA-GATHER-AUDIO-CAPTURE-RECORDER" className="flex flex-wrap items-center gap-3 rounded-xl border bg-card p-3">
      <Button type="button" variant={isRecording ? "destructive" : "secondary"} disabled={disabled} onClick={isRecording ? stopRecording : startRecording}>
        {isRecording ? <Square className="size-4" /> : <Mic className="size-4" />}
        {isRecording ? "Stop recording" : "Record voice note"}
      </Button>
      <span className="text-sm tabular-nums text-muted-foreground">
        {isRecording ? `Recording · ${timeLabel}` : seconds ? `Recorded · ${timeLabel}` : "Microphone is off"}
      </span>
      {error && <p role="alert" className="w-full text-sm text-destructive">{error}</p>}
    </div>
  );
}
