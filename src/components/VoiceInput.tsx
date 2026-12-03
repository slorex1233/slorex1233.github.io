"use client";

import { useCallback, useEffect, useRef, useState } from "react";

interface SpeechResultLike {
  readonly length: number;
  readonly isFinal: boolean;
  readonly [index: number]: { readonly transcript: string };
}
interface SpeechEventLike {
  readonly results: ArrayLike<SpeechResultLike>;
  readonly resultIndex: number;
}
interface SpeechRecognitionLike {
  continuous: boolean;
  interimResults: boolean;
  lang: string;
  onresult: ((event: SpeechEventLike) => void) | null;
  onerror: (() => void) | null;
  onend: (() => void) | null;
  start(): void;
  stop(): void;
  abort(): void;
}
type SpeechRecognitionConstructor = new () => SpeechRecognitionLike;

type SpeechWindow = Window & {
  SpeechRecognition?: SpeechRecognitionConstructor;
  webkitSpeechRecognition?: SpeechRecognitionConstructor;
};

interface VoiceInputProps {
  onTranscript: (text: string) => void;
  disabled?: boolean;
}

export function VoiceInput({ onTranscript, disabled = false }: VoiceInputProps) {
  const [listening, setListening] = useState(false);
  const [supported, setSupported] = useState(false);
  const recognitionRef = useRef<SpeechRecognitionLike | null>(null);
  const transcriptRef = useRef(onTranscript);
  const listeningRef = useRef(false);

  useEffect(() => {
    transcriptRef.current = onTranscript;
  }, [onTranscript]);

  useEffect(() => {
    const speechWindow = window as SpeechWindow;
    const Recognition = speechWindow.SpeechRecognition || speechWindow.webkitSpeechRecognition;
    if (!Recognition) return;

    const recognition = new Recognition();
    recognition.continuous = false;
    recognition.interimResults = false;
    recognition.lang = navigator.language || "en-US";
    recognition.onresult = (event) => {
      const finalResult = event.results[event.resultIndex];
      if (finalResult?.isFinal) {
        const transcript = finalResult[0]?.transcript?.trim();
        if (transcript) transcriptRef.current(transcript);
      }
    };
    recognition.onerror = () => {
      listeningRef.current = false;
      setListening(false);
    };
    recognition.onend = () => {
      listeningRef.current = false;
      setListening(false);
    };

    recognitionRef.current = recognition;
    setSupported(true);
    return () => {
      try { recognition.abort(); } catch { /* ignore unsupported teardown */ }
      recognitionRef.current = null;
    };
  }, []);

  useEffect(() => {
    if (disabled && listeningRef.current) {
      try { recognitionRef.current?.abort(); } catch { /* ignore */ }
      listeningRef.current = false;
      setListening(false);
    }
  }, [disabled]);

  const toggle = useCallback(() => {
    const recognition = recognitionRef.current;
    if (!supported || !recognition || disabled) return;
    if (listeningRef.current) {
      recognition.stop();
      listeningRef.current = false;
      setListening(false);
      return;
    }
    try {
      recognition.start();
      listeningRef.current = true;
      setListening(true);
    } catch {
      listeningRef.current = false;
      setListening(false);
    }
  }, [disabled, supported]);

  return (
    <button
      type="button"
      onClick={toggle}
      disabled={disabled || !supported}
      title={!supported ? "Speech recognition is not supported by this browser" : listening ? "Stop voice input" : "Start voice input"}
      className={`btn-icon ${listening ? "voice-listening" : ""} ${!supported ? "opacity-40" : ""}`}
      aria-label={listening ? "Stop recording" : "Start voice input"}
      aria-pressed={listening}
    >
      {listening ? "◉" : "🎤"}
    </button>
  );
}

export function speak(text: string, rate = 1) {
  if (typeof window === "undefined" || !("speechSynthesis" in window)) return;
  const utterance = new SpeechSynthesisUtterance(text);
  utterance.rate = Math.min(2, Math.max(0.5, rate));
  window.speechSynthesis.cancel();
  window.speechSynthesis.speak(utterance);
}

export function stopSpeaking() {
  if (typeof window !== "undefined" && "speechSynthesis" in window) {
    window.speechSynthesis.cancel();
  }
}
