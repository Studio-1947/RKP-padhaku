"use client";
/* eslint-disable @next/next/no-img-element -- Static local covers and QR code. */

import { useState } from "react";
import { ExternalLink } from "lucide-react";
import { BOOKS } from "@/components/kiosk/config";
import { pluck } from "@/components/kiosk/sound";

export function BooksScreen({ hindi }: { hindi: boolean }) {
  const [open, setOpen] = useState(0);
  const book = BOOKS[open];
  const tr = (hi: string, en: string) => hindi ? hi : en;
  const say = (text: { hi: string; en: string }) => tr(text.hi, text.en);
  return <div className="k-books">
    <div className="k-shelf">{BOOKS.map((item, index) => <button key={item.title} aria-pressed={index === open} aria-label={`${item.title}, ${item.author}`} onClick={(event) => { pluck(index + 2); setOpen(index); event.currentTarget.scrollIntoView({ block: "nearest", inline: "center", behavior: "smooth" }); }}><img src={item.cover} alt="" draggable={false} /></button>)}</div>
    <aside className="k-panel k-book-detail" key={book.title}>
      <header><img src={book.cover} alt={tr(`${book.title} का आवरण`, `Cover of ${book.title}`)} /><div><p>{say(book.kind)}</p><h1>{book.title}</h1><h2>{book.author}</h2></div></header>
      <div className="k-book-body">
        <p className="k-book-story">{say(book.story)}</p>
        <dl>{book.facts.map((fact) => <div key={fact.label.en}><dt>{say(fact.label)}</dt><dd>{say(fact.value)}</dd></div>)}</dl>
        <section><h3>{tr("लेखक के बारे में", "About the author")}</h3><p>{say(book.writer)}</p></section>
      </div>
      <footer className="k-qr"><img src="/qr-rajkamal.svg" alt={tr("राजकमल वेबसाइट का QR कोड", "QR code for the Rajkamal website")} /><p><strong>{tr("यह किताब घर ले जाएँ", "Take this book home")}</strong>{tr("फ़ोन से स्कैन करें और इसे rajkamalprakashan.com पर खोजें।", "Scan with your phone and look for it on rajkamalprakashan.com.")}</p>
        <a className="k-button is-main k-visit" href="https://rajkamalprakashan.com" target="_blank" rel="noopener noreferrer">{tr("राजकमल की वेबसाइट खोलें", "Open Rajkamal's website")}<ExternalLink /></a></footer>
    </aside>
  </div>;
}
