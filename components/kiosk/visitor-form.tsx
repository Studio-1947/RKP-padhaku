"use client";

import { FormEvent, useState } from "react";
import type { ReaderDetails } from "@/lib/reader-storage";

type Errors = Partial<Record<keyof ReaderDetails, string>>;

/** Name first; everything optional stays folded away so the form is one tap long. */
export function VisitorForm({ hindi, initial, saving, error, privacy, requireConsent = false, canJoinLeaderboard = true, submitLabel, onSubmit }: {
  hindi: boolean; initial: ReaderDetails; saving: boolean; error?: string; privacy: string;
  requireConsent?: boolean; canJoinLeaderboard?: boolean; submitLabel: string;
  onSubmit: (details: ReaderDetails) => void;
}) {
  const [details, setDetails] = useState(initial);
  const [errors, setErrors] = useState<Errors>({});
  const [consent, setConsent] = useState(false);
  const [consentMissing, setConsentMissing] = useState(false);
  const [more, setMore] = useState(false);
  const tr = (hi: string, en: string) => hindi ? hi : en;

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const next: Errors = {};
    const age = Number(details.age);
    if (!details.name.trim()) next.name = tr("अपना नाम लिखें।", "Enter your name.");
    if (details.age && (!Number.isInteger(age) || age < 5 || age > 120)) next.age = tr("5 से 120 के बीच आयु लिखें।", "Enter an age from 5 to 120.");
    if (details.phone && details.phone.replace(/\D/g, "").length < 10) next.phone = tr("10 अंकों का फ़ोन नंबर लिखें।", "Enter a 10-digit phone number.");
    if (details.email && !/^\S+@\S+\.\S+$/.test(details.email)) next.email = tr("सही ईमेल लिखें।", "Enter a valid email.");
    setErrors(next);
    setConsentMissing(requireConsent && !consent);
    if (next.age || next.phone || next.email) setMore(true);
    if (Object.keys(next).length || (requireConsent && !consent)) return;
    onSubmit({ ...details, leaderboardOptIn: canJoinLeaderboard && details.leaderboardOptIn !== false });
  }

  const input = (key: "name" | "age" | "phone" | "email" | "place", label: string, props: React.InputHTMLAttributes<HTMLInputElement> = {}) => <label className="k-field">
    <span>{label}</span>
    <input {...props} value={details[key]} onChange={(event) => setDetails({ ...details, [key]: event.target.value })} autoComplete="off" aria-invalid={Boolean(errors[key])} />
    {errors[key] && <em role="alert">{errors[key]}</em>}
  </label>;

  return <form onSubmit={submit} className="k-form" noValidate>
    {input("name", tr("आपका नाम", "Your name"), { maxLength: 80, enterKeyHint: "done" })}
    <button type="button" className="k-link" aria-expanded={more} onClick={() => setMore(!more)}>{more ? tr("कम दिखाएँ", "Show less") : tr("शहर, फ़ोन, आयु भी जोड़ें (ऐच्छिक)", "Add city, phone or age (optional)")}</button>
    {more && <div className="k-form-more">
      {input("place", tr("शहर", "City"), { maxLength: 80 })}
      {input("phone", tr("फ़ोन नंबर", "Phone number"), { inputMode: "tel", maxLength: 20 })}
      {input("age", tr("आयु", "Age"), { inputMode: "numeric", maxLength: 3 })}
      {input("email", tr("ईमेल", "Email"), { inputMode: "email", maxLength: 120 })}
    </div>}
    {canJoinLeaderboard && <label className="k-check"><input type="checkbox" checked={details.leaderboardOptIn !== false} onChange={(event) => setDetails({ ...details, leaderboardOptIn: event.target.checked })} /><span>{tr("मेरा स्कोर लीडरबोर्ड पर दिखाएँ। मेरा पहला नाम सबको दिखेगा।", "Show my score on the leaderboard. My first name will be public.")}</span></label>}
    {requireConsent && <label className={`k-check ${consentMissing ? "is-missing" : ""}`}><input type="checkbox" checked={consent} onChange={(event) => { setConsent(event.target.checked); setConsentMissing(false); }} /><span>{tr("राजकमल मेरे स्कोर के लिए ये विवरण इस्तेमाल कर सकता है।", "Rajkamal may use these details for my score.")}{consentMissing && <em role="alert"> {tr("आगे बढ़ने के लिए इसे चुनें।", "Tick this to continue.")}</em>}</span></label>}
    {error && <p className="k-form-error" role="alert">{error}</p>}
    <button className="k-button is-main" disabled={saving}>{saving ? tr("सहेजा जा रहा है…", "Saving…") : submitLabel}</button>
    <p className="k-fine">{privacy}</p>
  </form>;
}
