"use client";
/* eslint-disable @next/next/no-img-element -- Small local layers positioned by percentage. */

import { useEffect, useRef, useState } from "react";
import { startRig, type Rig } from "@/components/kiosk/mascot-rig";
import { pluck } from "@/components/kiosk/sound";

export type MascotMood = "hello" | "listen" | "think" | "cheer";

/**
 * Kitabdost. mascot-rig.ts draws the moving character on a canvas. The still
 * picture underneath shows until that is ready, and stays when the visitor asks
 * for less motion or the tablet has no WebGL 2.
 */
export function Mascot({ mood = "hello", className = "" }: { mood?: MascotMood; className?: string }) {
  const root = useRef<HTMLSpanElement | null>(null);
  const rig = useRef<Rig | null>(null);
  const latestMood = useRef(mood);
  const [live, setLive] = useState(false);

  useEffect(() => { latestMood.current = mood; rig.current?.setMood(mood); }, [mood]);

  useEffect(() => {
    const node = root.current;
    if (!node) return;
    if (!window.matchMedia("(prefers-reduced-motion: reduce)").matches) rig.current = startRig(node, latestMood.current, setLive);
    const look = (event: PointerEvent) => {
      const box = node.getBoundingClientRect();
      const dx = event.clientX - (box.left + box.width / 2);
      const dy = event.clientY - (box.top + box.height * 0.23);
      const distance = Math.hypot(dx, dy) || 1;
      const reach = Math.min(1, distance / 220) / distance;
      rig.current?.lookAt(dx * reach, dy * reach);
      node.style.setProperty("--look-x", (dx * reach).toFixed(3));
      node.style.setProperty("--look-y", (dy * reach).toFixed(3));
    };
    window.addEventListener("pointermove", look, { passive: true });
    window.addEventListener("pointerdown", look, { passive: true });
    return () => {
      window.removeEventListener("pointermove", look);
      window.removeEventListener("pointerdown", look);
      rig.current?.stop();
      rig.current = null;
    };
  }, []);

  return <span ref={root} className={`k-mascot is-${mood} ${live ? "is-live" : ""} ${className}`} aria-hidden="true" onPointerDown={() => { pluck(7); rig.current?.poke(); }}>
    <span className="k-mascot-body">
      {["left", "right"].map((side) => <span key={side} className={`k-eye is-${side}`}><img src="/mascot/iris.webp" alt="" draggable={false} /><i /></span>)}
      <img className="k-mascot-art" src="/mascot/body.webp" alt="" width={775} height={1100} draggable={false} />
    </span>
  </span>;
}

export function Bubble({ children, tone = "" }: { children: React.ReactNode; tone?: "" | "alert" }) {
  return <div className={`k-bubble ${tone}`} role={tone === "alert" ? "alert" : "status"}>{children}</div>;
}
