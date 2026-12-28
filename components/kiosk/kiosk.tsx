"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import OpenReader, { type Passage } from "@/components/open-reader";
import { IDLE_SECONDS, WARNING_SECONDS } from "@/components/kiosk/config";
import { HangingLetters } from "@/components/kiosk/hanging-letters";
import { Mascot } from "@/components/kiosk/mascot";
import { BrandLogo } from "@/components/brand-logo";
import { endReaderSession } from "@/lib/reader-storage";
import type { QuizItem } from "@/lib/quiz-playable";
import "./kiosk.css";

const LAST_TOUCH = "kiosk-last-touch";
const LIMIT = (IDLE_SECONDS + WARNING_SECONDS) * 1000;

/**
 * Shared-tablet shell. Each visitor gets a fresh OpenReader; leaving or going
 * idle signs them out so the next visitor never sees or adds to their account.
 */
export function Kiosk({ passages, quiz }: { passages: Passage[]; quiz: QuizItem[] }) {
  const [visitor, setVisitor] = useState(0);
  const [awake, setAwake] = useState(false);
  const [secondsLeft, setSecondsLeft] = useState<number | null>(null);
  const [ending, setEnding] = useState(false);
  const lastTouch = useRef(0);
  const busy = useRef(false);

  const touch = useCallback(() => {
    lastTouch.current = Date.now();
    try { localStorage.setItem(LAST_TOUCH, String(lastTouch.current)); } catch { /* private mode */ }
  }, []);
  const setBusy = useCallback((value: boolean) => { busy.current = value; touch(); }, [touch]);

  const finish = useCallback(async () => {
    busy.current = false;
    setAwake(false); setSecondsLeft(null); setEnding(true);
    setVisitor((value) => value + 1);
    await endReaderSession();
    setEnding(false);
  }, []);

  // A tablet that restarted mid-visit must not wake up in someone's account.
  useEffect(() => {
    const last = Number(localStorage.getItem(LAST_TOUCH) || 0);
    if (last && Date.now() - last > LIMIT) void endReaderSession();
  }, []);

  useEffect(() => {
    if (!awake) return;
    touch();
    const events = ["pointerdown", "keydown", "input", "scroll"] as const;
    events.forEach((name) => window.addEventListener(name, touch, { capture: true, passive: true }));
    const timer = window.setInterval(() => {
      if (busy.current) { touch(); return; }
      const left = Math.ceil((LIMIT - (Date.now() - lastTouch.current)) / 1000);
      if (left <= 0) void finish();
      else setSecondsLeft(left <= WARNING_SECONDS ? left : null);
    }, 500);
    return () => {
      window.clearInterval(timer);
      events.forEach((name) => window.removeEventListener(name, touch, { capture: true }));
    };
  }, [awake, finish, touch]);

  if (!awake) return <main className="k-attract">
    <HangingLetters />
    <div className="k-attract-copy">
      <BrandLogo on="dark" className="k-attract-logo" />
      <h1>आइए, ज़ोर से पढ़ें!</h1>
      <button className="k-button is-gold is-huge" disabled={ending} onClick={() => setAwake(true)}>शुरू करने के लिए छुएँ<small>Touch to start</small></button>
    </div>
    <Mascot className="k-attract-mascot" />
  </main>;

  return <>
    <OpenReader key={visitor} passages={passages} quiz={quiz} onFinish={finish} onBusy={setBusy} />
    {secondsLeft !== null && <div className="k-idle" role="alertdialog" aria-label="क्या आप यहीं हैं?"><div>
      <Mascot mood="think" /><h2>क्या आप यहीं हैं?</h2><p>{secondsLeft} सेकंड में नया खेल शुरू होगा।<small>Still there? Starting over in {secondsLeft} seconds.</small></p>
      <button className="k-button is-gold" onClick={() => { touch(); setSecondsLeft(null); }}>हाँ, मैं यहीं हूँ</button>
    </div></div>}
  </>;
}
