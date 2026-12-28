"use client";

import { useEffect, useState } from "react";

const BITS = "अआइकखगचजटतनपमरलवसह".split("");
const COLORS = ["#d61f27", "#11458c", "#292961", "#8fabd0"];

/** Counts up to the score; good scores also shake letters loose from the line. */
export function BigScore({ value, label }: { value: number; label: string }) {
  const [shown, setShown] = useState(0);
  useEffect(() => {
    const quick = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const started = performance.now();
    let frame = 0;
    const tick = (now: number) => {
      const part = quick ? 1 : Math.min(1, (now - started) / 1300);
      setShown(Math.round(value * (1 - (1 - part) ** 3)));
      if (part < 1) frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [value]);

  return <>
    {value >= 55 && <div className="k-rain" aria-hidden="true">{BITS.map((char, index) => <i key={char} style={{ left: `${(index * 37) % 100}%`, color: COLORS[index % 4], animationDelay: `${(index * 0.19) % 1.6}s`, fontSize: `${2.4 + (index % 4) * 0.9}rem` }}>{char}</i>)}</div>}
    <p className="k-big-score" aria-label={`${label}: ${value} / 100`}><b>{shown}</b><span>/100</span></p>
  </>;
}

export function cheer(score: number, hindi: boolean) {
  if (score >= 80) return hindi ? "वाह! कमाल कर दिया!" : "Wow! That was brilliant!";
  if (score >= 55) return hindi ? "बहुत बढ़िया!" : "Very well done!";
  return hindi ? "अच्छी शुरुआत! एक बार और?" : "Good start! One more go?";
}
