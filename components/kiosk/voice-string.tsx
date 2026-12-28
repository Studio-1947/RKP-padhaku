"use client";

import { useEffect, useRef } from "react";

type Mode = "idle" | "live" | "busy";

/** The shirorekha as an instrument string: it vibrates with the reader's voice. */
export function VoiceString({ mode, getStream }: { mode: Mode; getStream: () => MediaStream | null }) {
  const canvas = useRef<HTMLCanvasElement | null>(null);
  const streamGetter = useRef(getStream);
  useEffect(() => { streamGetter.current = getStream; });

  useEffect(() => {
    const element = canvas.current;
    const pen = element?.getContext("2d");
    if (!element || !pen) return;
    const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    let audio: AudioContext | null = null;
    let analyser: AnalyserNode | null = null;
    const stream = mode === "live" ? streamGetter.current() : null;
    if (stream) {
      try {
        audio = new AudioContext();
        analyser = audio.createAnalyser();
        analyser.fftSize = 1024;
        analyser.smoothingTimeConstant = 0.7;
        audio.createMediaStreamSource(stream).connect(analyser);
      } catch { analyser = null; }
    }
    const samples = new Uint8Array(1024);
    let level = 0;
    let frame = 0;

    const draw = (now: number) => {
      const ratio = Math.min(2, window.devicePixelRatio || 1);
      const width = element.clientWidth;
      const height = element.clientHeight;
      if (element.width !== Math.round(width * ratio) || element.height !== Math.round(height * ratio)) {
        element.width = Math.round(width * ratio);
        element.height = Math.round(height * ratio);
      }
      pen.setTransform(ratio, 0, 0, ratio, 0, 0);
      pen.clearRect(0, 0, width, height);
      let loudness = 0;
      if (analyser) {
        analyser.getByteTimeDomainData(samples);
        for (const value of samples) loudness += ((value - 128) / 128) ** 2;
        loudness = Math.min(1, Math.sqrt(loudness / samples.length) * 5);
      }
      level += (loudness - level) * 0.25;
      const middle = height / 2;
      const strands = mode === "live" ? 3 : 1;
      for (let strand = strands - 1; strand >= 0; strand -= 1) {
        pen.beginPath();
        for (let x = 0; x <= width; x += 4) {
          const place = x / width;
          const envelope = Math.sin(Math.PI * place);
          let offset = 0;
          if (mode === "live") offset = envelope * (level * height * 0.42 + 2) * Math.sin(place * (15 + strand * 5) - now / (85 + strand * 30));
          else if (mode === "busy" && !still) offset = height * 0.2 * Math.exp(-(((place - ((now / 1400) % 1.3) + 0.15) * 9) ** 2));
          if (x === 0) pen.moveTo(x, middle + offset); else pen.lineTo(x, middle + offset);
        }
        pen.strokeStyle = ["#ffc229", "rgba(255,246,230,.55)", "rgba(247,163,185,.5)"][strand];
        pen.lineWidth = strand ? 3 : 8;
        pen.lineCap = "round";
        pen.stroke();
      }
      if (mode !== "idle") frame = requestAnimationFrame(draw);
    };
    frame = requestAnimationFrame(draw);
    const observer = new ResizeObserver(() => { if (mode === "idle") frame = requestAnimationFrame(draw); });
    observer.observe(element);
    return () => {
      cancelAnimationFrame(frame);
      observer.disconnect();
      void audio?.close().catch(() => undefined);
    };
  }, [mode]);

  return <canvas ref={canvas} className="k-string" aria-hidden="true" />;
}
