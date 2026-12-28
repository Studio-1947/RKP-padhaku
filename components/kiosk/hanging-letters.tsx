"use client";

import { useEffect, useRef, type PointerEvent } from "react";
import { pluck } from "@/components/kiosk/sound";

const LETTERS = [
  { char: "अ", drop: 13, color: "#ffc229" }, { char: "क", drop: 27, color: "#fff6e6" }, { char: "ह", drop: 8, color: "#f7a3b9" },
  { char: "म", drop: 21, color: "#ffc229" }, { char: "र", drop: 34, color: "#fff6e6" }, { char: "ज", drop: 17, color: "#7fd6cf" },
  { char: "ल", drop: 10, color: "#ffc229" }, { char: "ष", drop: 5, color: "#fff6e6" }, { char: "ढ़", drop: 18, color: "#f7a3b9" },
];

/** Letters hang from the shirorekha and swing and chime when touched. */
export function HangingLetters() {
  const nodes = useRef<(HTMLButtonElement | null)[]>([]);
  const swing = useRef(LETTERS.map((_, index) => ({ angle: (index % 2 ? 1 : -1) * 9, speed: 0 })));
  const lastX = useRef<number | null>(null);

  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    let frame = 0;
    let previous = performance.now();
    const tick = (now: number) => {
      const dt = Math.min(0.032, (now - previous) / 1000);
      previous = now;
      swing.current.forEach((item, index) => {
        const stiffness = 26 - LETTERS[index].drop * 0.42;
        const breeze = Math.sin(now / 1700 + index * 0.8) * 9;
        item.speed += (-stiffness * item.angle - 0.85 * item.speed + breeze) * dt;
        item.angle += item.speed * dt;
        const node = nodes.current[index];
        if (node) node.style.transform = `rotate(${item.angle.toFixed(2)}deg)`;
      });
      frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, []);

  function hit(index: number, push: number) {
    swing.current[index].speed += push;
    pluck(index);
  }

  // Dragging a finger across the row strums every letter it passes.
  function strum(event: PointerEvent<HTMLDivElement>) {
    if (!event.buttons) { lastX.current = null; return; }
    const from = lastX.current;
    lastX.current = event.clientX;
    if (from === null) return;
    nodes.current.forEach((node, index) => {
      if (!node) return;
      const box = node.getBoundingClientRect();
      const middle = box.left + box.width / 2;
      if (event.clientY <= box.bottom && Math.min(from, event.clientX) < middle && Math.max(from, event.clientX) >= middle) hit(index, event.clientX > from ? -130 : 130);
    });
  }

  return <div className="k-letters" onPointerMove={strum} onPointerUp={() => { lastX.current = null; }} aria-hidden="true">
    {LETTERS.map(({ char, drop, color }, index) => <button
      key={char} type="button" tabIndex={-1} ref={(node) => { nodes.current[index] = node; }}
      style={{ color, ["--drop" as string]: `${drop}vh` }}
      onPointerDown={() => hit(index, index % 2 ? 150 : -150)}
    ><i /><b>{char}</b></button>)}
  </div>;
}
