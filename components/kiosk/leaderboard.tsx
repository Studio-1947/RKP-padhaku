"use client";

import { useEffect, useState } from "react";
import { createClient } from "@/utils/supabase/client";
import { Bubble, Mascot } from "@/components/kiosk/mascot";

type Leader = { reader_label: string; best_score: number };
const BOARDS = [
  { id: "practice_leaderboard", hi: "पढ़ना", en: "Reading" },
  { id: "quiz_leaderboard", hi: "क्विज़", en: "Quiz" },
  { id: "overall_leaderboard", hi: "कुल", en: "Overall" },
] as const;
type BoardId = typeof BOARDS[number]["id"];

export function LeaderboardScreen({ hindi, onRead }: { hindi: boolean; onRead: () => void }) {
  const [board, setBoard] = useState<BoardId>("practice_leaderboard");
  const [rows, setRows] = useState<Partial<Record<BoardId, Leader[] | "error">>>({});
  const tr = (hi: string, en: string) => hindi ? hi : en;

  useEffect(() => {
    let cancelled = false;
    BOARDS.forEach(({ id }) => {
      void (async () => {
        let value: Leader[] | "error" = "error";
        try { const { data, error } = await createClient().rpc(id); if (!error) value = data ?? []; } catch { /* shown as unavailable */ }
        if (!cancelled) setRows((current) => ({ ...current, [id]: value }));
      })();
    });
    return () => { cancelled = true; };
  }, []);

  const list = rows[board];
  const leaders = Array.isArray(list) ? list : [];
  const podium = [leaders[1], leaders[0], leaders[2]];
  return <div className="k-board">
    <div className="k-tabs" role="tablist">{BOARDS.map(({ id, hi, en }) => <button key={id} role="tab" aria-selected={board === id} onClick={() => setBoard(id)}>{hindi ? hi : en}</button>)}</div>
    {!list ? <div className="k-center"><Mascot mood="think" /><Bubble>{tr("नाम ला रहा हूँ…", "Fetching the names…")}</Bubble></div>
      : list === "error" ? <div className="k-center"><Mascot mood="think" /><Bubble tone="alert">{tr("सूची अभी नहीं खुल रही। थोड़ी देर में फिर देखें।", "The leaderboard won't open right now. Try again shortly.")}</Bubble></div>
      : !leaders.length ? <div className="k-center"><Mascot /><Bubble>{tr("यहाँ पहला नाम आपका हो सकता है!", "The first name here could be yours!")}</Bubble><button className="k-button is-red" onClick={onRead}>{tr("पढ़कर देखें", "Read a passage")}</button></div>
      : <div className="k-board-body" key={board}>
        <div className="k-podium">{podium.map((row, position) => { const place = [2, 1, 3][position]; return row ? <article key={place} className={`is-${place}`}><i>{place}</i><strong>{row.reader_label}</strong><b>{row.best_score}</b></article> : <span key={place} />; })}</div>
        {leaders.length > 3 && <ol className="k-rest" start={4}>{leaders.slice(3, 20).map((row, position) => <li key={`${position}-${row.reader_label}`}><i>{position + 4}</i><strong>{row.reader_label}</strong><b>{row.best_score}</b></li>)}</ol>}
      </div>}
  </div>;
}
