import { createHash } from "node:crypto";
import type { SupabaseClient } from "@supabase/supabase-js";

export const PASSAGE_AUDIO_BUCKET = "passage-audio";
const PAGE_SIZE = 1000;

// Narration files are named after the text they speak. Editing a passage changes
// the name, so outdated audio is never served and no database column is needed.
export function passageAudioName(lines: string[]) {
  const text = lines.map((line) => line.trim()).join("\n").normalize("NFC");
  return `${createHash("sha256").update(text, "utf8").digest("hex")}.mp3`;
}

// Narration is optional: any storage failure means "no audio", and the reader
// falls back to the browser voice.
export async function listPassageAudio(admin: SupabaseClient): Promise<Set<string>> {
  const names = new Set<string>();
  try {
    for (let offset = 0; ; offset += PAGE_SIZE) {
      const { data, error } = await admin.storage.from(PASSAGE_AUDIO_BUCKET).list("", { limit: PAGE_SIZE, offset });
      if (error || !data) break;
      data.forEach((file) => names.add(file.name));
      if (data.length < PAGE_SIZE) break;
    }
  } catch { /* fall back to the browser voice */ }
  return names;
}

export function withPassageAudio<T extends { lines: string[] }>(admin: SupabaseClient, passages: T[], available: Set<string>) {
  return passages.map((passage) => {
    const name = passageAudioName(passage.lines);
    const audio_url = available.has(name) ? admin.storage.from(PASSAGE_AUDIO_BUCKET).getPublicUrl(name).data.publicUrl : null;
    return { ...passage, audio_url };
  });
}
