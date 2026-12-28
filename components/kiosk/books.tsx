"use client";
/* eslint-disable @next/next/no-img-element -- Static local QR code. */

import { useState } from "react";
import { BOOKS, type Book } from "@/components/kiosk/config";
import { pluck } from "@/components/kiosk/sound";

function Cover({ book }: { book: Book }) {
  return <span className="k-cover" style={{ background: book.color, color: book.ink }}><b>{book.title}</b><small>{book.author}</small></span>;
}

export function BooksScreen({ hindi }: { hindi: boolean }) {
  const [open, setOpen] = useState(0);
  const book = BOOKS[open];
  const tr = (hi: string, en: string) => hindi ? hi : en;
  return <div className="k-books">
    <div className="k-shelf">{BOOKS.map((item, index) => <button key={item.title} aria-pressed={index === open} aria-label={`${item.title}, ${item.author}`} onClick={() => { pluck(index + 2); setOpen(index); }}><Cover book={item} /></button>)}</div>
    <aside className="k-panel k-book-detail" key={book.title}>
      <h1>{book.title}</h1><h2>{book.author}</h2><p>{hindi ? book.hi : book.en}</p>
      <div className="k-qr"><img src="/qr-rajkamal.svg" alt={tr("राजकमल वेबसाइट का QR कोड", "QR code for the Rajkamal website")} /><p><strong>{tr("फ़ोन से स्कैन करें", "Scan with your phone")}</strong>{tr("और किताब rajkamalprakashan.com पर खोजें।", "and look for the book on rajkamalprakashan.com.")}</p></div>
    </aside>
  </div>;
}
