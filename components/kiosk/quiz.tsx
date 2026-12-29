"use client";

import { useCallback, useEffect, useState } from "react";
import { Check, RotateCcw, X } from "lucide-react";
import { loadSavedReaderDetails, saveQuizAttempt, type ReaderDetails } from "@/lib/reader-storage";
import { Bubble, Mascot } from "@/components/kiosk/mascot";
import { BigScore, cheer } from "@/components/kiosk/score";
import { VisitorForm } from "@/components/kiosk/visitor-form";
import { pluck } from "@/components/kiosk/sound";
import { playable, ROUND, type QuizItem } from "@/lib/quiz-playable";

type Quiz = { id?: string; questions: QuizItem[] };
type Dealt = QuizItem & { order: number[] };
type Result = { totalScore: number; correctCount: number; totalQuestions: number; correctQuestionIds?: string[] };

const SEEN_KEY = "quiz_seen_questions";
const NOBODY: ReaderDetails = { name: "", age: "", phone: "", email: "", place: "", leaderboardOptIn: true };

function shuffled<T>(items: T[]) {
  const deck = [...items];
  for (let i = deck.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [deck[i], deck[j]] = [deck[j], deck[i]];
  }
  return deck;
}

function drawRound(questions: QuizItem[]): Dealt[] {
  let seen: string[] = [];
  try { seen = JSON.parse(localStorage.getItem(SEEN_KEY) || "[]"); } catch { /* start a fresh pool */ }
  let pool = questions.filter((question) => !seen.includes(question.id));
  if (pool.length < ROUND) { pool = questions; seen = []; }
  const round = shuffled(pool).slice(0, ROUND);
  localStorage.setItem(SEEN_KEY, JSON.stringify([...seen, ...round.map((question) => question.id)]));
  // Options are shown shuffled; answers keep the original index the server scores.
  return round.map((question) => ({ ...question, order: shuffled(question.options.map((_, index) => index)) }));
}

export function QuizScreen({ hindi, builtIn, privacy, onBusy, onSaved }: { hindi: boolean; builtIn: QuizItem[]; privacy: string; onBusy: (busy: boolean) => void; onSaved: () => void }) {
  const [quiz, setQuiz] = useState<Quiz | null>(null);
  const [state, setState] = useState<"loading" | "empty" | "playing" | "details" | "result">("loading");
  const [round, setRound] = useState<Dealt[]>([]);
  const [index, setIndex] = useState(0);
  const [answers, setAnswers] = useState<Record<string, number>>({});
  const [result, setResult] = useState<Result | null>(null);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const tr = (hi: string, en: string) => hindi ? hi : en;

  useEffect(() => { document.querySelector(".k-shell")?.scrollTo(0, 0); }, [state]);

  const choice = (question: QuizItem, option: number) => (!hindi && question.options_en?.[option]) || question.options[option];

  const deal = useCallback((source: Quiz) => {
    const next = drawRound(source.questions);
    setRound(next); setIndex(0); setAnswers({}); setResult(null); setError("");
    setState(next.length === ROUND ? "playing" : "empty");
  }, []);

  useEffect(() => {
    let cancelled = false;
    void fetch("/api/content/quiz").then((response) => response.ok ? response.json() : null).catch(() => null).then((payload: { quiz?: { id: string; questions: QuizItem[] } | null } | null) => {
      if (cancelled) return;
      const live = playable(payload?.quiz?.questions ?? []);
      const ready: Quiz = live.length ? { id: payload?.quiz?.id, questions: live } : { questions: builtIn };
      setQuiz(ready);
      deal(ready);
    });
    return () => { cancelled = true; };
  }, [deal, builtIn]);

  async function save(details: ReaderDetails) {
    setSaving(true); setError(""); onBusy(true);
    try {
      setResult(await saveQuizAttempt({ details, answers, quizId: quiz?.id }) as Result);
      setState("result");
      onSaved();
    } catch (caught) {
      const limit = caught instanceof Error && /limit/i.test(caught.message);
      setError(limit
        ? tr("आज के तीन क्विज़ पूरे हो गए। कल फिर आइए!", "You've played today's three quizzes. Come back tomorrow!")
        : tr("स्कोर नहीं आ पाया। इंटरनेट जाँचकर फिर कोशिश करें।", "We couldn't get your score. Check the internet and try again."));
      setState("details");
    } finally { setSaving(false); onBusy(false); }
  }

  async function next() {
    if (index < round.length - 1) { setIndex(index + 1); return; }
    setSaving(true);
    const saved = await loadSavedReaderDetails().catch(() => null);
    setSaving(false);
    if (saved?.name) await save(saved);
    else setState("details");
  }

  if (state === "loading") return <div className="k-center"><Mascot mood="think" /><Bubble>{tr("सवाल चुन रहा हूँ…", "Picking your questions…")}</Bubble></div>;
  if (state === "empty") return <div className="k-center"><Mascot mood="think" /><Bubble>{tr("अभी कोई क्विज़ तैयार नहीं है। तब तक कुछ पढ़ें?", "No quiz is ready right now. Read something instead?")}</Bubble></div>;

  if (state === "details") return <div className="k-split">
    <div className="k-side"><Mascot mood="cheer" /><Bubble>{tr("आठों सवाल पूरे! स्कोर किसके नाम लिखूँ?", "All eight done! Whose name goes on the score?")}</Bubble></div>
    <div className="k-panel"><VisitorForm hindi={hindi} initial={NOBODY} saving={saving} error={error} privacy={privacy} requireConsent submitLabel={tr("मेरा स्कोर दिखाएँ", "Show my score")} onSubmit={(details) => void save(details)} /></div>
  </div>;

  if (state === "result" && result) {
    const correct = result.correctQuestionIds ? new Set(result.correctQuestionIds) : null;
    return <div className="k-split">
      <div className="k-side"><BigScore value={result.totalScore} label={tr("स्कोर", "Score")} /><h1>{cheer(result.totalScore, hindi)}</h1><Mascot mood={result.totalScore >= 55 ? "cheer" : "hello"} />
        <button className="k-button is-main" onClick={() => { if (quiz) deal(quiz); }}><RotateCcw />{tr("फिर खेलें", "Play again")}</button></div>
      <div className="k-panel"><h2>{tr(`${result.totalQuestions} में से ${result.correctCount} सही`, `${result.correctCount} of ${result.totalQuestions} correct`)}</h2>
        <ol className="k-review">{round.map((question) => { const right = correct?.has(question.id); return <li key={question.id} className={right ? "is-right" : correct ? "is-wrong" : ""}>
          <i>{!correct ? round.indexOf(question) + 1 : right ? <Check aria-label={tr("सही", "Correct")} /> : <X aria-label={tr("गलत", "Wrong")} />}</i><div><p>{hindi ? question.question_hi : question.question_en}</p><small>{tr("आपका जवाब", "Your answer")}: {choice(question, answers[question.id])}</small></div>
        </li>; })}</ol></div>
    </div>;
  }

  const question = round[index];
  if (!question) return null;
  const text = hindi ? question.question_hi : question.question_en;
  const chosen = answers[question.id];
  return <div className="k-quiz">
    <ol className="k-beads" aria-label={tr(`सवाल ${index + 1} / ${ROUND}`, `Question ${index + 1} of ${ROUND}`)}>{round.map((item, position) => <li key={item.id} className={position === index ? "is-now" : position < index ? "is-done" : ""}>{position + 1}</li>)}</ol>
    <h1 key={question.id} className={text.length > 130 ? "is-long" : ""}>{text}</h1>
    <div className="k-options">{question.order.map((option, position) => <button key={`${question.id}-${option}`} type="button" aria-pressed={chosen === option} onClick={() => { pluck(position + index); setAnswers({ ...answers, [question.id]: option }); }}><i>{"कखगघङच"[position]}</i><span>{choice(question, option)}</span></button>)}</div>
    <div className="k-quiz-foot"><p>{tr("एक जवाब चुनें। स्कोर आख़िर में दिखेगा।", "Pick one. Your score comes at the end.")}</p>
      <button className="k-button is-main" disabled={chosen === undefined || saving} onClick={() => void next()}>{saving ? tr("जाँच रहा हूँ…", "Checking…") : index === round.length - 1 ? tr("स्कोर देखें", "See my score") : tr("अगला सवाल", "Next question")}</button></div>
  </div>;
}
