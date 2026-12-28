"use client";

import type { CSSProperties, MouseEvent } from "react";
import { Bubble, Mascot } from "@/components/kiosk/mascot";
import { pluck } from "@/components/kiosk/sound";

export type Activity = "practice" | "quiz" | "leaderboard" | "books";

const COVERS: { id: Activity; mark: string; hi: string; en: string; noteHi: string; noteEn: string }[] = [
  { id: "practice", mark: "“", hi: "ज़ोर से पढ़ें", en: "Read aloud", noteHi: "अपनी आवाज़ का स्कोर देखें", noteEn: "Score your reading" },
  { id: "quiz", mark: "?", hi: "क्विज़ खेलें", en: "Take the quiz", noteHi: "साहित्य के 8 सवाल", noteEn: "8 literature questions" },
  { id: "leaderboard", mark: "१", hi: "लीडरबोर्ड", en: "Leaderboard", noteHi: "सबसे आगे कौन है?", noteEn: "Who is on top?" },
  { id: "books", mark: "क", hi: "किताबें खोजें", en: "Find a book", noteHi: "अगली किताब चुनें", noteEn: "Pick your next read" },
];

export function HomeScreen({ hindi, name, onOpen }: { hindi: boolean; name?: string; onOpen: (activity: Activity, event: MouseEvent<HTMLElement>) => void }) {
  const first = name?.trim().split(/\s+/)[0];
  return <div className="k-home">
    <div className="k-hang">{COVERS.map((cover, index) => <button key={cover.id} className={`k-hung is-${cover.id}`} style={{ "--i": index } as CSSProperties} onPointerDown={() => pluck(index * 2)} onClick={(event) => onOpen(cover.id, event)}>
      <span className="k-mark" aria-hidden="true">{cover.mark}</span><strong>{hindi ? cover.hi : cover.en}</strong><small>{hindi ? cover.noteHi : cover.noteEn}</small>
    </button>)}</div>
    <div className="k-greet"><Mascot /><Bubble>{hindi ? `नमस्ते${first ? ` ${first}` : ""}! मैं किताबदोस्त हूँ। कौन-सी किताब खोलें?` : `Namaste${first ? ` ${first}` : ""}! I'm Kitabdost. Which book shall we open?`}</Bubble></div>
  </div>;
}
