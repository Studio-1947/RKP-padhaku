"use client";

import { useCallback, useEffect, useMemo, useRef, useState, type MouseEvent } from "react";
import { ArrowLeft, Ear, Languages, LogOut, Mic, RotateCcw, Shuffle, Square } from "lucide-react";
import { ScoreGuide } from "@/components/reading-context";
import { ReaderDashboard } from "@/components/reader-dashboard";
import { ReaderProfile } from "@/components/reader-profile";
import { AuthControls } from "@/components/auth-controls";
import { BrandLogo } from "@/components/brand-logo";
import { BooksScreen } from "@/components/kiosk/books";
import { HomeScreen, type Activity } from "@/components/kiosk/home";
import { LeaderboardScreen } from "@/components/kiosk/leaderboard";
import { Bubble, Mascot } from "@/components/kiosk/mascot";
import { QuizScreen } from "@/components/kiosk/quiz";
import { BigScore, cheer } from "@/components/kiosk/score";
import { VisitorForm } from "@/components/kiosk/visitor-form";
import { VoiceString } from "@/components/kiosk/voice-string";
import { ReadingScore, scoreReading } from "@/lib/scoring";
import { loadSavedReaderDetails, saveReaderAttempt, type ReaderDetails } from "@/lib/reader-storage";
import type { QuizItem } from "@/lib/quiz-playable";
import { createClient } from "@/utils/supabase/client";

type Language = "hi" | "en";
type View = "home" | Activity | "progress" | "profile";

type Status = "ready" | "recording" | "transcribing" | "details" | "result" | "unsupported";
export type Passage = { id: string; sequence: number; title: string; difficulty_editorial: string; lines: string[]; reference_text: string; word_count_whitespace: number; audio_url?: string | null };
type Details = { name: string; age: string; phone: string; email: string; place: string; consent: boolean; leaderboardOptIn: boolean };
type Props = { passages: Passage[]; quiz: QuizItem[]; onFinish: () => void; onBusy: (busy: boolean) => void };
type TranscriptSource = "browser" | "server";
const MAX_RECORDING_SECONDS = 90;
type SpeechRecognitionResultEventLike = {
  resultIndex: number;
  results: ArrayLike<{ isFinal: boolean; 0: { transcript: string } }>;
};
type BrowserSpeechRecognition = {
  lang: string;
  continuous: boolean;
  interimResults: boolean;
  maxAlternatives: number;
  start(): void;
  stop(): void;
  abort(): void;
  onstart: (() => void) | null;
  onresult: ((event: SpeechRecognitionResultEventLike) => void) | null;
  onerror: ((event: { error: string }) => void) | null;
  onend: (() => void) | null;
};

async function normalizeRecordingToWav(recording: Blob) {
  const context = new AudioContext();
  try {
    const decoded = await context.decodeAudioData(await recording.arrayBuffer());
    const targetRate = 16_000;
    const frameCount = Math.max(1, Math.round(decoded.duration * targetRate));
    const pcm = new Int16Array(frameCount);
    const rateRatio = decoded.sampleRate / targetRate;
    const channels = Array.from({ length: decoded.numberOfChannels }, (_, channel) => decoded.getChannelData(channel));

    for (let frame = 0; frame < frameCount; frame += 1) {
      const sourceFrame = Math.min(decoded.length - 1, Math.floor(frame * rateRatio));
      let sample = 0;
      for (const channel of channels) {
        sample += channel[sourceFrame] || 0;
      }
      sample = Math.max(-1, Math.min(1, sample / channels.length));
      pcm[frame] = sample < 0 ? sample * 0x8000 : sample * 0x7fff;
    }

    const wav = new ArrayBuffer(44 + pcm.byteLength);
    const view = new DataView(wav);
    const writeText = (offset: number, value: string) => {
      for (let index = 0; index < value.length; index += 1) view.setUint8(offset + index, value.charCodeAt(index));
    };
    writeText(0, "RIFF");
    view.setUint32(4, 36 + pcm.byteLength, true);
    writeText(8, "WAVE");
    writeText(12, "fmt ");
    view.setUint32(16, 16, true);
    view.setUint16(20, 1, true);
    view.setUint16(22, 1, true);
    view.setUint32(24, targetRate, true);
    view.setUint32(28, targetRate * 2, true);
    view.setUint16(32, 2, true);
    view.setUint16(34, 16, true);
    writeText(36, "data");
    view.setUint32(40, pcm.byteLength, true);
    new Int16Array(wav, 44).set(pcm);
    return new Blob([wav], { type: "audio/wav" });
  } finally {
    await context.close().catch(() => undefined);
  }
}
type SpeechRecognitionConstructor = new () => BrowserSpeechRecognition;

const copy = {
  hi: {
    title: "राजकमल रीडर", motto: "अपनी आवाज़ में साहित्य", newPassage: "नई रचना", listen: "पहले सुनें", stopListen: "सुनना रोकें",
    start: "रिकॉर्ड करना शुरू करें", finish: "रिकॉर्डिंग पूरी करें", ready: "तैयार होने पर शुरू करें", help: "पंक्तियाँ अपनी आवाज़ में पढ़ें",
    recording: "आपकी आवाज़ रिकॉर्ड हो रही है", recordingHelp: "आराम से और स्पष्ट पढ़ें", transcribing: "आपकी reading जाँची जा रही है…", transcribingHelp: "कुछ क्षण लग सकते हैं",
    profileTag: "स्कोर अनलॉक करें", profileTitle: "अपना विस्तृत स्कोर देखें", profileHelp: "अपनी accuracy, pace और passage coverage देखने के लिए ये विवरण भरें।",
    name: "पूरा नाम *", age: "आयु (ऐच्छिक)", phone: "फ़ोन नंबर (ऐच्छिक)", email: "ईमेल (ऐच्छिक)", place: "शहर / स्थान (ऐच्छिक)",
    consent: "मैं सहमत हूँ कि राजकमल मेरे स्कोर के लिए ये विवरण इस्तेमाल कर सकता है।",
    privacy: "आपकी रिकॉर्डिंग सुरक्षित ट्रांसक्रिप्शन सेवा को भेजी जाती है और काम पूरा होते ही हटाने का अनुरोध किया जाता है। यह ऐप सहमति के बाद आपके विवरण, पहचाना गया पाठ और स्कोर सहेजता है।",
    view: "मेरा स्कोर देखें", saving: "सहेजा जा रहा है…", result: "आपका परिणाम", great: "आपका पाठ पूरा हुआ", score: "कुल स्कोर",
    accuracy: "शुद्धता", fluency: "प्रवाह", completion: "पूर्णता", speed: "गति", retry: "फिर पढ़ें", share: "परिणाम शेयर करें",
    unsupported: "इस browser में audio recording उपलब्ध नहीं है। नया Chrome, Edge, Firefox या Safari इस्तेमाल करें।",
    recordingError: "माइक्रोफ़ोन की अनुमति दें और फिर कोशिश करें।", processingError: "रिकॉर्डिंग को पढ़ा नहीं जा सका। फिर से कोशिश करें।",
    voiceError: "Hindi आवाज़ उपलब्ध नहीं है। अपनी device voice settings जाँचें।", missing: "यह जानकारी भरें।",
    ageError: "5 से 120 के बीच आयु भरें।", phoneError: "मान्य फ़ोन नंबर भरें।", emailError: "मान्य ईमेल भरें।", copied: "परिणाम कॉपी हो गया है।",
    noMicFound: "कोई माइक्रोफ़ोन नहीं मिला। अपनी device settings जाँचें।",
    serviceBlocked: "इस browser ने आवाज़ पहचान सेवा रोक दी है। Chrome या Edge पर कोशिश करें।",
    networkError: "आवाज़ पहचान सेवा तक नहीं पहुँचा जा सका। इंटरनेट जाँचें और फिर कोशिश करें।",
    langUnsupported: "इस browser में हिंदी आवाज़ पहचान उपलब्ध नहीं है। Chrome या Edge पर कोशिश करें।",
    noSpeechHint: "अभी कुछ सुनाई नहीं दिया — माइक के पास थोड़ा तेज़ पढ़ें।",
    stalled: "कोई आवाज़ पहचानी नहीं गई। माइक्रोफ़ोन जाँचें और फिर पढ़ें।",
  },
  en: {
    title: "Rajkamal Reader", motto: "Literature in your voice", newPassage: "New passage", listen: "Listen first", stopListen: "Stop listening",
    start: "Start recording", finish: "Finish recording", ready: "Ready when you are", help: "Read the passage aloud in your own voice",
    recording: "Your voice is being recorded", recordingHelp: "Read slowly and clearly", transcribing: "Checking your reading…", transcribingHelp: "This may take a few moments",
    profileTag: "UNLOCK YOUR SCORE", profileTitle: "See your reading breakdown", profileHelp: "Complete these details to unlock your accuracy, pace and passage-coverage metrics.",
    name: "Full name *", age: "Age (optional)", phone: "Phone number (optional)", email: "Email (optional)", place: "City / place (optional)",
    consent: "I agree that Rajkamal may use these details for my score.",
    privacy: "Your recording is sent to a secure transcription service and deletion is requested after processing. This app saves your details, recognized text and score after consent.",
    view: "View my score", saving: "Saving…", result: "YOUR RESULT", great: "Your reading is complete", score: "TOTAL SCORE",
    accuracy: "Accuracy", fluency: "Fluency", completion: "Completion", speed: "Speed", retry: "Read again", share: "Share result",
    unsupported: "Audio recording is unavailable in this browser. Use a current version of Chrome, Edge, Firefox, or Safari.",
    recordingError: "Allow microphone access and try again.", processingError: "We could not process this recording. Please try again.",
    voiceError: "A Hindi voice is unavailable. Check your device voice settings.", missing: "Complete this field.",
    ageError: "Enter an age from 5 to 120.", phoneError: "Enter a valid phone number.", emailError: "Enter a valid email.", copied: "Your result is copied and ready to share.",
    noMicFound: "No microphone was found. Check your device settings.",
    serviceBlocked: "This browser blocked the speech service. Try Chrome or Edge.",
    networkError: "We could not reach the speech service. Check your internet connection and try again.",
    langUnsupported: "Hindi speech recognition is unavailable in this browser. Try Chrome or Edge.",
    noSpeechHint: "We can't hear you yet — read a little louder, closer to the mic.",
    stalled: "We could not hear any reading. Check your microphone and read again.",
  },
} as const;

const emptyScore: ReadingScore = { total: 0, accuracy: 0, fluency: 0, completion: 0, consistency: 0, wordsRead: 0, expectedWords: 0, wordsPerMinute: 0, xp: 0 };

const micLog = (event: string, details: Record<string, unknown> = {}) => {
  console.info(`[Rajkamal Reader][mic] ${event}`, { at: new Date().toISOString(), ...details });
};

function speechChunks(lines: string[], maxLength = 150) {
  const sentences = lines.flatMap((line) => line.match(/[^।!?]+[।!?]?/gu) ?? [line]);
  const chunks: string[] = [];
  for (const sentence of sentences) {
    const words = sentence.trim().split(/\s+/u).filter(Boolean);
    let chunk = "";
    for (const word of words) {
      const candidate = chunk ? `${chunk} ${word}` : word;
      if (chunk && candidate.length > maxLength) {
        chunks.push(chunk);
        chunk = word;
      } else {
        chunk = candidate;
      }
    }
    if (chunk) chunks.push(chunk);
  }
  return chunks;
}

export default function OpenReader({ passages: initialPassages, quiz, onFinish, onBusy }: Props) {
  const [passages, setPassages] = useState<Passage[]>(initialPassages);
  const [language, setLanguage] = useState<Language>("hi");
  const [activeView, setActiveView] = useState<View>("home");
  const [index, setIndex] = useState(0);
  const [status, setStatus] = useState<Status>("ready");
  const [seconds, setSeconds] = useState(0);
  const [transcript, setTranscript] = useState("");
  const [score, setScore] = useState<ReadingScore>(emptyScore);
  const [error, setError] = useState("");
  const [samplePlaying, setSamplePlaying] = useState(false);
  const [transcriptionStatus, setTranscriptionStatus] = useState("");
  const [transcriptionSeconds, setTranscriptionSeconds] = useState(0);
  const [transcriptSource, setTranscriptSource] = useState<TranscriptSource>("browser");
  const [transcriptionProof, setTranscriptionProof] = useState("");
  const [isSaving, setIsSaving] = useState(false);
  const [browserHint, setBrowserHint] = useState("");
  const [recordingUrl, setRecordingUrl] = useState("");
  const recordingUrlRef = useRef("");
  const recognitionRestart = useRef<ReturnType<typeof setTimeout> | null>(null);
  const recordingTimeout = useRef<number | null>(null);
  const recognitionFinish = useRef<Promise<void>>(Promise.resolve());
  const resolveRecognitionFinish = useRef<(() => void) | null>(null);
  const recognitionRetries = useRef(0);
  const [details, setDetails] = useState<Details>({ name: "", age: "", phone: "", email: "", place: "", consent: false, leaderboardOptIn: true });
  const [activeLine, setActiveLine] = useState(-1);
  const [savedReader, setSavedReader] = useState<Details | null>(null);
  const [completedPassageIds, setCompletedPassageIds] = useState<Set<string>>(new Set());
  const passageIndexInitialized = useRef(false);
  const mediaRecorder = useRef<MediaRecorder | null>(null);
  const pageRef = useRef<HTMLElement | null>(null);
  const microphoneStream = useRef<MediaStream | null>(null);
  const microphoneStarting = useRef(false);
  const audioChunks = useRef<Blob[]>([]);
  const browserRecognition = useRef<BrowserSpeechRecognition | null>(null);
  const browserFinalTranscript = useRef("");
  const browserLatestTranscript = useRef("");
  const stoppedAt = useRef(0);
  const listeningToken = useRef(0);
  const listening = useRef(false);
  const narration = useRef<HTMLAudioElement | null>(null);
  const startedAt = useRef(0);
  const attempts = useRef(0);
  const savedReaderRef = useRef<Details | null>(null);
  const [profileRefreshKey, setProfileRefreshKey] = useState(0);

  useEffect(() => {
    let cancelled = false;
    const timer = window.setTimeout(() => {
      void fetch("/api/content/passages").then((response) => response.ok ? response.json() : null).then((payload: { passages?: Passage[] } | null) => {
        if (!cancelled && payload?.passages?.length) { setPassages(payload.passages); setIndex(Math.floor(Math.random() * payload.passages.length)); }
      }).catch(() => undefined);
    }, 0);
    return () => { cancelled = true; window.clearTimeout(timer); };
  }, []);

  const passage = passages[index];
  const t = copy[language];
  const recording = status === "recording";
  const busy = recording || status === "transcribing";
  const elapsed = `${String(Math.floor(seconds / 60)).padStart(2, "0")}:${String(seconds % 60).padStart(2, "0")}`;

  async function refreshSavedReader() {
    const saved = await loadSavedReaderDetails().catch(() => null);
    if (!saved) {
      savedReaderRef.current = null;
      setSavedReader(null);
      setDetails({ name: "", age: "", phone: "", email: "", place: "", consent: false, leaderboardOptIn: true });
      setProfileRefreshKey((k) => k + 1);
      return;
    }
    const restored: Details = { ...saved, consent: true, leaderboardOptIn: saved.leaderboardOptIn === true };
    savedReaderRef.current = restored;
    setSavedReader(restored);
    setDetails(restored);
    setProfileRefreshKey((k) => k + 1);
  }

  useEffect(() => {
    if (!recording) return;
    const timer = window.setInterval(() => setSeconds(Math.floor((Date.now() - startedAt.current) / 1000)), 500);
    return () => window.clearInterval(timer);
  }, [recording]);

  useEffect(() => {
    if (status !== "transcribing") return;
    const started = Date.now();
    const timer = window.setInterval(() => setTranscriptionSeconds(Math.floor((Date.now() - started) / 1000)), 1000);
    return () => window.clearInterval(timer);
  }, [status]);

  useEffect(() => {
    let cancelled = false;
    async function restoreReader() {
      try {
        await refreshSavedReader();
        if (cancelled) return;
      } catch {
        // A missing/expired anonymous session simply behaves like a new reader.
      }
    }
    void restoreReader();
    return () => { cancelled = true; };
  }, []);

  useEffect(() => {
    let cancelled = false;
    // Signed-in readers continue with a passage they have not read yet.
    async function loadHistory() {
      try {
        const supabase = createClient();
        const { data: auth } = await supabase.auth.getUser();
        if (!auth.user) return;
        const { data: history } = await supabase.from("reading_attempts").select("passage_id").order("created_at", { ascending: false }).limit(370);
        if (cancelled || !history) return;
        const doneIds = new Set(history.map((row) => row.passage_id));
        setCompletedPassageIds(doneIds);
        if (!passageIndexInitialized.current) {
          passageIndexInitialized.current = true;
          setIndex((current) => {
            if (!doneIds.has(passages[current]?.id)) return current;
            const unseen = passages.findIndex((item) => !doneIds.has(item.id));
            return unseen === -1 ? current : unseen;
          });
        }
      } catch { /* history only affects passage order */ }
    }
    void loadHistory();
    return () => { cancelled = true; };
  }, [status, passages]);

  const silenceListening = useCallback(() => {
    listeningToken.current += 1;
    listening.current = false;
    narration.current?.pause();
    narration.current = null;
    window.speechSynthesis?.cancel();
  }, []);

  const stopListening = useCallback(() => {
    silenceListening();
    setSamplePlaying(false);
    setActiveLine(-1);
  }, [silenceListening]);

  useEffect(() => () => {
    micLog("component cleanup");
    stoppedAt.current = Date.now();
    if (recognitionRestart.current) clearTimeout(recognitionRestart.current);
    if (recordingTimeout.current) clearTimeout(recordingTimeout.current);
    if (recordingUrlRef.current) URL.revokeObjectURL(recordingUrlRef.current);
    resolveRecognitionFinish.current?.();
    const recorder = mediaRecorder.current;
    mediaRecorder.current = null;
    if (recorder && recorder.state !== "inactive") {
      recorder.ondataavailable = null;
      recorder.onstop = null;
      recorder.onerror = null;
      recorder.stop();
    }
    microphoneStream.current?.getTracks().forEach((track) => track.stop());
    microphoneStream.current = null;
    browserRecognition.current?.abort();
    browserRecognition.current = null;
    silenceListening();
  }, [silenceListening]);

  // Never keep reading a passage that is no longer on screen.
  useEffect(() => () => stopListening(), [passage.id, activeView, stopListening]);

  function releaseMicrophone(reason = "unspecified") {
    micLog("releasing media stream", {
      reason,
      tracks: microphoneStream.current?.getTracks().map((track) => ({
        kind: track.kind,
        enabled: track.enabled,
        muted: track.muted,
        readyState: track.readyState,
      })) ?? [],
    });
    microphoneStream.current?.getTracks().forEach((track) => track.stop());
    microphoneStream.current = null;
    microphoneStarting.current = false;
  }

  function resetAttempt() {
    setStatus("ready"); setSeconds(0); setTranscript(""); setScore(emptyScore); setError(""); setTranscriptionStatus(""); setTranscriptSource("browser");
    browserFinalTranscript.current = "";
    browserLatestTranscript.current = "";
  }

  function nextPassage() {
    if (busy) return;
    setIndex((value) => {
      for (let step = 1; step <= passages.length; step += 1) {
        const candidate = (value + step) % passages.length;
        if (!completedPassageIds.has(passages[candidate].id)) return candidate;
      }
      return (value + 1) % passages.length;
    });
    resetAttempt();
  }

  function startBrowserRecognition() {
    const speechWindow = window as typeof window & {
      SpeechRecognition?: SpeechRecognitionConstructor;
      webkitSpeechRecognition?: SpeechRecognitionConstructor;
    };
    const Recognition = speechWindow.SpeechRecognition ?? speechWindow.webkitSpeechRecognition;
    if (!Recognition) {
      setBrowserHint(language === "hi" ? "लाइव पाठ उपलब्ध नहीं है। रिकॉर्डिंग से पाठ बनाया जाएगा।" : "Live text is unavailable. Your recording will still be transcribed.");
      return;
    }

    const recognition = new Recognition();
    browserRecognition.current = recognition;
    const prefix = browserFinalTranscript.current;
    let retryable = true;
    recognitionFinish.current = new Promise<void>((resolve) => { resolveRecognitionFinish.current = resolve; });
    const finish = resolveRecognitionFinish.current;
    recognition.lang = "hi-IN";
    recognition.continuous = true;
    recognition.interimResults = true;
    recognition.maxAlternatives = 1;
    recognition.onstart = () => {
      micLog("browser recognition listening");
      setBrowserHint(language === "hi" ? "लाइव पाठ सुन रहा है…" : "Listening for live text…");
    };
    recognition.onresult = (event) => {
      if (browserRecognition.current !== recognition) return;
      recognitionRetries.current = 0;
      let interim = "";
      let final = prefix;
      for (let item = 0; item < event.results.length; item += 1) {
        const result = event.results[item];
        const text = result[0]?.transcript?.trim() ?? "";
        if (result.isFinal && text) final = `${final} ${text}`.trim();
        else if (text) interim = `${interim} ${text}`.trim();
      }
      browserFinalTranscript.current = final;
      browserLatestTranscript.current = `${final} ${interim}`.trim();
      setTranscript(browserLatestTranscript.current);
    };
    recognition.onerror = (event) => {
      micLog("browser speech recognition error", { error: event.error });
      retryable = event.error === "no-speech" || event.error === "network";
      setBrowserHint(event.error === "no-speech" ? t.noSpeechHint : event.error === "network" ? t.networkError : t.serviceBlocked);
    };
    recognition.onend = () => {
      micLog("browser recognition ended", { retryable, retries: recognitionRetries.current });
      finish?.();
      if (browserRecognition.current !== recognition) return;
      browserRecognition.current = null;
      if (!stoppedAt.current && mediaRecorder.current?.state === "recording" && retryable && recognitionRetries.current < 3) {
        recognitionRetries.current += 1;
        recognitionRestart.current = setTimeout(() => {
          if (!stoppedAt.current && mediaRecorder.current?.state === "recording") startBrowserRecognition();
        }, 300);
      }
    };
    try { recognition.start(); }
    catch (caught) {
      finish?.(); browserRecognition.current = null;
      setBrowserHint(t.serviceBlocked);
      micLog("browser speech recognition unavailable", { error: String(caught) });
    }
  }

  async function transcribeWithSpeechmatics(blob: Blob) {
    const supabase = createClient();
    let { data: sessionData } = await supabase.auth.getSession();
    if (!sessionData.session) {
      const created = await supabase.auth.signInAnonymously();
      if (created.error || !created.data.session) throw new Error("Unable to start a secure reader session.");
      sessionData = { session: created.data.session };
    }
    const body = new FormData();
    const extension = blob.type.includes("wav") ? "wav" : blob.type.includes("mp4") ? "mp4" : blob.type.includes("ogg") ? "ogg" : "webm";
    body.append("audio", blob, `reading.${extension}`);
    body.append("passageId", passage.id);
    const response = await fetch("/api/transcribe", { method: "POST", body, headers: { Authorization: `Bearer ${sessionData.session.access_token}` }, signal: AbortSignal.timeout(55_000) });
    const payload = await response.json().catch(() => ({ error: "Transcription returned an invalid response." })) as { text?: string; proof?: string; error?: string; code?: string; detail?: string; requestId?: string };
    if (!response.ok || !payload.text || !payload.proof) throw new Error(`${payload.error || "Transcription failed."} [${payload.code || response.status}${payload.detail ? ` : ${payload.detail}` : ""}${payload.requestId ? ` / ${payload.requestId}` : ""}]`);
    return { text: payload.text.trim(), proof: payload.proof };
  }

  async function startRecording() {
    if (mediaRecorder.current || microphoneStarting.current) return;
    microphoneStarting.current = true;
    setError("");
    micLog("start requested", {
      mediaRecorderSupported: typeof MediaRecorder !== "undefined",
      mediaDevicesSupported: Boolean(navigator.mediaDevices?.getUserMedia),
      visibilityState: document.visibilityState,
      secureContext: window.isSecureContext,
    });
    if (typeof MediaRecorder === "undefined" || !navigator.mediaDevices?.getUserMedia) {
      microphoneStarting.current = false;
      setStatus("unsupported");
      return;
    }

    try {
      micLog("requesting browser microphone permission");
      microphoneStream.current = await navigator.mediaDevices.getUserMedia({ audio: true });
      const audioTracks = microphoneStream.current.getAudioTracks();
      micLog("media stream acquired", {
        active: microphoneStream.current.active,
        tracks: audioTracks.map((track) => ({ enabled: track.enabled, muted: track.muted, readyState: track.readyState })),
      });
      audioTracks.forEach((track) => {
        track.addEventListener("mute", () => micLog("media track muted", { readyState: track.readyState }));
        track.addEventListener("unmute", () => micLog("media track unmuted", { readyState: track.readyState }));
        track.addEventListener("ended", () => micLog("media track ended by browser/device", { readyState: track.readyState }));
      });
    } catch (caught) {
      const permissionError = caught instanceof DOMException ? { name: caught.name, message: caught.message } : { value: String(caught) };
      console.error("[Rajkamal Reader][mic] getUserMedia failed", permissionError);
      microphoneStarting.current = false;
      setStatus("ready");
      setError(t.recordingError);
      return;
    }

    stopListening();
    audioChunks.current = [];
    stoppedAt.current = 0;
    startedAt.current = Date.now();
    attempts.current += 1;
    setTranscript("");
    setBrowserHint("");
    recognitionRetries.current = 0;
    recognitionFinish.current = Promise.resolve();
    if (recordingUrlRef.current) URL.revokeObjectURL(recordingUrlRef.current);
    recordingUrlRef.current = "";
    setRecordingUrl("");
    browserFinalTranscript.current = "";
    browserLatestTranscript.current = "";
    setSeconds(0);
    const mimeType = ["audio/webm;codecs=opus", "audio/webm", "audio/mp4"]
      .find((candidate) => MediaRecorder.isTypeSupported(candidate));
    try {
      const recorder = new MediaRecorder(microphoneStream.current, {
        ...(mimeType ? { mimeType } : {}),
        audioBitsPerSecond: 32_000,
      });
      mediaRecorder.current = recorder;
      recorder.ondataavailable = (event) => {
        if (event.data.size) audioChunks.current.push(event.data);
      };
      recorder.onerror = (event) => {
        console.error("[Rajkamal Reader][mic] MediaRecorder error", event);
        setError(t.processingError);
      };
      recorder.onstop = async () => {
        mediaRecorder.current = null;
        await Promise.race([recognitionFinish.current, new Promise<void>((resolve) => setTimeout(resolve, 1500))]);
        if (browserRecognition.current) {
          browserRecognition.current.onresult = null;
          browserRecognition.current.abort();
          browserRecognition.current = null;
        }
        releaseMicrophone("recording completed");
        const duration = Math.max(1, Math.floor((stoppedAt.current - startedAt.current) / 1000));
        setSeconds(duration);
        try {
          const recordedBlob = new Blob(audioChunks.current, { type: recorder.mimeType || "audio/webm" });
          let blob = recordedBlob;
          try {
            blob = await normalizeRecordingToWav(recordedBlob);
            micLog("recording normalized for Speechmatics", { originalBytes: recordedBlob.size, wavBytes: blob.size });
          } catch (caught) {
            micLog("recording normalization unavailable; using original container", { error: String(caught) });
          }
          recordingUrlRef.current = URL.createObjectURL(blob);
          setRecordingUrl(recordingUrlRef.current);
          micLog("recording ready for Speechmatics transcription", { bytes: blob.size, mimeType: blob.type, duration });
          setTranscriptionStatus(language === "hi" ? "रिकॉर्डिंग का सुरक्षित ट्रांसक्रिप्शन हो रहा है…" : "Securely transcribing your recording…");
          const { text, proof } = await transcribeWithSpeechmatics(blob);
          if (!text) throw new Error("No speech was recognized");
          setTranscript(text);
          setTranscriptionProof(proof);
          setTranscriptSource("server");
          const nextScore = scoreReading(passage.reference_text, text, duration, attempts.current);
          setScore(nextScore);
          setError("");
          const returningReader = savedReaderRef.current;
          if (returningReader) {
            setIsSaving(true);
            await saveReaderAttempt({ details: { ...returningReader, leaderboardOptIn: returningReader.leaderboardOptIn && true }, passage, transcript: text, durationSeconds: duration, score: nextScore, scoringSource: "server", proof });
            setStatus("result");
            setIsSaving(false);
          } else {
            setStatus("details");
          }
        } catch (caught) {
          console.error("[Rajkamal Reader][mic] Speechmatics transcription failed", caught);
          const fallback = browserLatestTranscript.current.trim();
          if (fallback) {
            setTranscript(fallback);
            setTranscriptionProof("");
            setTranscriptSource("browser");
            const nextScore = scoreReading(passage.reference_text, fallback, duration, attempts.current);
            setScore(nextScore);
            setError(language === "hi" ? "सर्वर उपलब्ध नहीं था—यह browser का अनुमानित अभ्यास स्कोर है और सेव नहीं किया जा सकता।" : "The server was unavailable—this is an unverified browser practice score and cannot be saved.");
            // Unverified transcripts have no signed proof, and saveReaderAttempt requires one,
            // so there is nothing to persist here regardless of whether the reader is known.
            // Go straight to the result view instead of the save modal, which would only fail.
            setStatus("result");
          } else {
            const crowded = caught instanceof Error && /too many|429/i.test(caught.message);
            setError(crowded ? (language === "hi" ? "अभी बहुत लोग पढ़ रहे हैं। थोड़ी देर में फिर कोशिश करें, तब तक क्विज़ खेलें!" : "Lots of people are reading right now. Try again in a while, and play the quiz meanwhile!") : t.processingError);
            setStatus("ready");
          }
        }
      };
      recorder.start(1000);
      recordingTimeout.current = window.setTimeout(finishRecording, MAX_RECORDING_SECONDS * 1000);
      startBrowserRecognition();
      micLog("MediaRecorder started", { mimeType: recorder.mimeType });
      microphoneStarting.current = false;
      setStatus("recording");
    } catch (caught) {
      console.error("[Rajkamal Reader][mic] MediaRecorder start failed", caught);
      mediaRecorder.current = null;
      releaseMicrophone("MediaRecorder start failed");
      setStatus("ready");
      setError(t.recordingError);
    }
  }

  function finishRecording() {
    const recorder = mediaRecorder.current;
    if (!recorder || recorder.state === "inactive" || stoppedAt.current) return;
    stoppedAt.current = Date.now();
    if (recordingTimeout.current) {
      clearTimeout(recordingTimeout.current);
      recordingTimeout.current = null;
    }
    micLog("finish requested by reader");
    setTranscriptionSeconds(0);
    setStatus("transcribing");
    if (recognitionRestart.current) clearTimeout(recognitionRestart.current);
    try { browserRecognition.current?.stop(); }
    catch (caught) { micLog("browser recognition stop failed", { error: String(caught) }); }
    // Explicitly flush the current MediaRecorder segment before stopping. Some
    // mobile browsers otherwise produce a non-empty WebM/MP4 blob whose final
    // container metadata/audio cluster is incomplete and rejected by the ASR.
    try { recorder.requestData(); }
    catch (caught) { micLog("final audio flush failed", { error: String(caught) }); }
    window.setTimeout(() => {
      if (recorder.state !== "inactive") recorder.stop();
    }, 150);
  }

  function listen() {
    if (listening.current || samplePlaying) { stopListening(); return; }
    if (passage.audio_url) playNarration(passage.audio_url);
    else speakPassage();
  }

  function playNarration(url: string) {
    silenceListening();
    const token = listeningToken.current;
    const audio = new Audio(url);
    narration.current = audio;
    listening.current = true;
    setSamplePlaying(true);
    setError("");
    const ends = passage.lines.map((_, line) => passage.lines.slice(0, line + 1).join("").length);
    audio.ontimeupdate = () => {
      if (listeningToken.current !== token || !audio.duration) return;
      const spoken = (audio.currentTime / audio.duration) * ends[ends.length - 1];
      setActiveLine(ends.findIndex((end) => spoken <= end));
    };
    audio.onended = () => { if (listeningToken.current === token) stopListening(); };
    // A failed load reports through both onerror and play(); speakPassage() moves
    // the token on, so only the first one falls back to the browser voice.
    const fallBack = () => {
      if (listeningToken.current !== token) return;
      silenceListening();
      setActiveLine(-1);
      speakPassage();
    };
    audio.onerror = fallBack;
    audio.play().catch(fallBack);
  }

  function speakPassage() {
    const synth = window.speechSynthesis;
    if (!synth || typeof SpeechSynthesisUtterance === "undefined") { setSamplePlaying(false); setError(t.voiceError); return; }
    const token = listeningToken.current + 1;
    listeningToken.current = token;
    listening.current = true;
    setSamplePlaying(true);
    setError("");
    synth.cancel();
    if (synth.paused) synth.resume();
    const chunks = speechChunks(passage.lines);
    let chunkIndex = 0;
    const stop = () => {
      if (listeningToken.current !== token) return;
      listening.current = false;
      setSamplePlaying(false);
    };
    const speakNext = () => {
      if (listeningToken.current !== token) return;
      const text = chunks[chunkIndex];
      if (!text) { stop(); return; }
      chunkIndex += 1;
      const utterance = new SpeechSynthesisUtterance(text);
      utterance.lang = "hi-IN";
      utterance.rate = 0.82;
      utterance.pitch = 1;
      const voices = synth.getVoices();
      utterance.voice = voices.find((voice) => voice.lang.toLowerCase() === "hi-in")
        ?? voices.find((voice) => voice.lang.toLowerCase().startsWith("hi"))
        ?? null;
      utterance.onend = () => window.setTimeout(speakNext, 35);
      utterance.onerror = (event) => {
        if (listeningToken.current !== token || event.error === "canceled" || event.error === "interrupted") return;
        stop();
        setError(t.voiceError);
      };
      synth.speak(utterance);
    };
    speakNext();
  }

  async function submit(entered: ReaderDetails) {
    const chosen: Details = { ...details, ...entered, consent: true, leaderboardOptIn: transcriptSource === "server" && entered.leaderboardOptIn === true };
    setDetails(chosen);
    setIsSaving(true); setError("");
    try {
      await saveReaderAttempt({ details: chosen, passage, transcript, durationSeconds: seconds, score, scoringSource: transcriptSource, proof: transcriptionProof });
      savedReaderRef.current = chosen;
      setSavedReader(chosen);
      setStatus("result");
    } catch {
      setError(tr("स्कोर सेव नहीं हो पाया। इंटरनेट जाँचकर फिर कोशिश करें।", "We couldn't save your score. Check the internet and try again."));
    } finally { setIsSaving(false); }
  }

  const tr = (hi: string, en: string) => language === "hi" ? hi : en;
  const occupied = busy || isSaving;
  useEffect(() => { onBusy(occupied || samplePlaying); }, [occupied, samplePlaying, onBusy]);

  // While recording, light each line once the live transcript has reached it.
  const readingLine = useMemo(() => {
    const spoken = transcript.trim() ? transcript.trim().split(/\s+/).length : 0;
    let total = 0;
    return passage.lines.findIndex((line) => { total += line.trim().split(/\s+/).length; return spoken < total; });
  }, [passage.lines, transcript]);
  const litLine = samplePlaying ? activeLine : recording ? readingLine : -1;
  // A new stage starts at its top, wherever the last one was scrolled to.
  useEffect(() => { document.querySelector(".k-shell")?.scrollTo(0, 0); }, [activeView, status]);
  // On small screens the passage scrolls inside its card, so keep the current line in view.
  useEffect(() => {
    if (litLine < 0) return;
    const line = pageRef.current?.querySelector(".is-lit");
    const calm = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    line?.scrollIntoView({ block: "center", behavior: calm ? "auto" : "smooth" });
  }, [litLine]);

  function open(view: View, event?: MouseEvent<HTMLElement>) {
    // The new screen opens out from the point that was touched.
    const root = document.documentElement.style;
    root.setProperty("--tap-x", `${event?.clientX || window.innerWidth / 2}px`);
    root.setProperty("--tap-y", `${event?.clientY || window.innerHeight / 2}px`);
    if (view === "practice" && status === "result") resetAttempt();
    setActiveView(view);
  }

  const hindi = language === "hi";
  const refreshKey = `${status}-${profileRefreshKey}`;
  const speech = error ? error
    : recording ? (transcript ? tr("सुन रहा हूँ… बहुत अच्छे!", "I'm listening… lovely!") : browserHint || tr("सुन रहा हूँ… आराम से पढ़िए।", "I'm listening… take your time."))
    : status === "transcribing" ? tr("ज़रा रुकिए, स्कोर बना रहा हूँ…", "One moment, working out your score…")
    : samplePlaying ? tr("ध्यान से सुनिए, फिर आपकी बारी!", "Listen closely, then it's your turn!")
    : tr("तैयार हों तो माइक छुएँ और ज़ोर से पढ़ें।", "When you're ready, touch the mic and read aloud.");

  const practice = status === "details" ? <div className="k-split">
    <div className="k-side"><Mascot mood="cheer" /><Bubble>{tr("पढ़ लिया! स्कोर किसके नाम लिखूँ?", "Done! Whose name goes on the score?")}</Bubble></div>
    <div className="k-panel"><VisitorForm key={profileRefreshKey} hindi={hindi} initial={details} saving={isSaving} error={error} privacy={t.privacy} canJoinLeaderboard={transcriptSource === "server"} submitLabel={tr("मेरा स्कोर दिखाएँ", "Show my score")} onSubmit={(entered) => void submit(entered)} /></div>
  </div> : status === "result" ? <div className="k-split">
    <div className="k-side"><BigScore value={score.total} label={t.score} /><h1>{cheer(score.total, hindi)}</h1><Mascot mood={score.total >= 55 ? "cheer" : "hello"} /></div>
    <div className="k-panel">
      <h2>{passage.title}</h2>
      {error && <p className="k-form-error" role="alert">{error}</p>}
      <dl className="k-metrics">{[[t.accuracy, score.accuracy], [t.fluency, score.fluency], [t.completion, score.completion]].map(([label, value]) => <div key={label}><dt>{label}</dt><dd>{value}%</dd><i><b style={{ width: `${value}%` }} /></i></div>)}</dl>
      <p className="k-pace">{tr(`आपने ${score.wordsPerMinute} शब्द प्रति मिनट की गति से पढ़ा।`, `You read at ${score.wordsPerMinute} words per minute.`)}</p>
      {recordingUrl && <label className="k-replay"><span>{tr("अपनी आवाज़ सुनें", "Hear yourself")}</span><audio controls controlsList="nodownload" src={recordingUrl} /></label>}
      <div className="k-actions"><button className="k-button is-main" onClick={(event) => open("quiz", event)}>{tr("अब क्विज़ खेलें", "Now try the quiz")}</button><button className="k-button is-line" onClick={() => { resetAttempt(); nextPassage(); }}><Shuffle />{t.newPassage}</button><button className="k-button is-line" onClick={resetAttempt}><RotateCcw />{t.retry}</button></div>
      <ScoreGuide hindi={hindi} />
    </div>
  </div> : <div className="k-read">
    <article ref={pageRef} className="k-page" lang="hi"><h1>{passage.title}</h1>{passage.lines.map((line, position) => <p key={`${position}-${line}`} className={litLine === position ? "is-lit" : litLine > position ? "is-read" : ""}>{line}</p>)}</article>
    <aside className="k-coach"><Mascot mood={status === "transcribing" ? "think" : recording || samplePlaying ? "listen" : "hello"} /><Bubble tone={error ? "alert" : ""}>{status === "unsupported" ? t.unsupported : speech}</Bubble></aside>
    <div className={`k-dock ${recording ? "is-live" : ""}`} aria-busy={status === "transcribing"}>
      <VoiceString mode={recording ? "live" : status === "transcribing" ? "busy" : "idle"} getStream={() => microphoneStream.current} />
      <button className="k-button is-line" onClick={listen} disabled={busy} aria-pressed={samplePlaying}><Ear />{samplePlaying ? t.stopListen : t.listen}</button>
      {recording ? <button className="k-mic is-live" onClick={finishRecording}><Square /><span>{tr("पढ़ लिया", "I'm done")}<time>{elapsed}</time></span></button>
        : <button className="k-mic" onClick={startRecording} disabled={status === "transcribing"}><Mic /><span>{status === "transcribing" ? tr("जाँच रहा हूँ…", "Checking…") : tr("पढ़ना शुरू करें", "Start reading")}{status === "transcribing" && <time>{transcriptionSeconds}s</time>}</span></button>}
      <button className="k-button is-line" onClick={nextPassage} disabled={busy}><Shuffle />{t.newPassage}</button>
      <p className="k-fine">{status === "transcribing" ? transcriptionStatus : tr("स्कोर बनाने के लिए आपकी रिकॉर्डिंग एक सुरक्षित सेवा को भेजी जाती है।", "Your recording is sent to a secure service to work out your score.")}</p>
    </div>
  </div>;

  return <main className={`k-shell is-${activeView}`}>
    <header className="k-bar">
      {activeView === "home" ? <span className="k-bar-gap" /> : <button className="k-chip" disabled={occupied} onClick={(event) => open("home", event)}><ArrowLeft />{tr("सभी खेल", "All activities")}</button>}
      <BrandLogo on="light" className="k-logo" />
      <div className="k-bar-end">
        <button className="k-chip" disabled={occupied} onClick={() => setLanguage(hindi ? "en" : "hi")}><Languages />{hindi ? "English" : "हिंदी"}</button>
        <AuthControls hindi={hindi} onAuthenticated={refreshSavedReader} onProfile={() => open("profile")} />
        <button className="k-chip is-finish" disabled={occupied} onClick={onFinish}><LogOut />{tr("हो गया", "Finish")}</button>
      </div>
    </header>
    <section className="k-screen" key={activeView}>
      {activeView === "home" ? <HomeScreen hindi={hindi} name={savedReader?.name} onOpen={open} />
        : activeView === "practice" ? practice
        : activeView === "quiz" ? <QuizScreen hindi={hindi} builtIn={quiz} privacy={tr("यह ऐप सहमति के बाद आपके विवरण और स्कोर सहेजता है।", "With your consent, this app saves your details and score.")} onBusy={onBusy} onSaved={() => void refreshSavedReader()} />
        : activeView === "leaderboard" ? <LeaderboardScreen hindi={hindi} onRead={() => open("practice")} />
        : activeView === "books" ? <BooksScreen hindi={hindi} />
        : <div className="k-account">
          <div className="k-tabs" role="tablist"><button role="tab" aria-selected={activeView === "profile"} onClick={() => setActiveView("profile")}>{tr("प्रोफ़ाइल", "Profile")}</button><button role="tab" aria-selected={activeView === "progress"} onClick={() => setActiveView("progress")}>{tr("मेरी प्रगति", "My progress")}</button></div>
          {activeView === "profile" ? <ReaderProfile hindi={hindi} refresh={refreshKey} onSignedOut={refreshSavedReader} /> : <ReaderDashboard hindi={hindi} refresh={refreshKey} onPractice={() => open("practice")} />}
        </div>}
    </section>
  </main>;
}
