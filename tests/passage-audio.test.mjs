import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { loadModule } from "./admin-route-harness.mjs";

const { passageAudioName, listPassageAudio, withPassageAudio } = await loadModule("../lib/server/passage-audio.ts");
const fakeAdmin = (list) => ({ storage: { from: (bucket) => ({
  list,
  getPublicUrl: (name) => ({ data: { publicUrl: `https://x.supabase.co/storage/v1/object/public/${bucket}/${name}` } }),
}) } });

test("audio is served only while the passage text matches the narrated text", async () => {
  const lines = ["पहली पंक्ति", "दूसरी पंक्ति"];
  const name = passageAudioName(lines);
  assert.match(name, /^[0-9a-f]{64}\.mp3$/);
  const admin = fakeAdmin(async () => ({ data: [{ name }], error: null }));
  const available = await listPassageAudio(admin);
  const [same, edited] = withPassageAudio(admin, [{ id: "a", lines }, { id: "a", lines: ["पहली पंक्ति", "बदली पंक्ति"] }], available);
  assert.equal(same.audio_url, `https://x.supabase.co/storage/v1/object/public/passage-audio/${name}`);
  assert.equal(edited.audio_url, null);
});

test("storage failures mean no audio instead of an error", async () => {
  assert.equal((await listPassageAudio(fakeAdmin(async () => ({ data: null, error: new Error("missing bucket") })))).size, 0);
  assert.equal((await listPassageAudio(fakeAdmin(async () => { throw new Error("offline"); }))).size, 0);
});

test("listing continues past the first page", async () => {
  const files = Array.from({ length: 1001 }, (_, i) => ({ name: `${i}.mp3` }));
  const admin = fakeAdmin(async (_path, { limit, offset }) => ({ data: files.slice(offset, offset + limit), error: null }));
  assert.equal((await listPassageAudio(admin)).size, 1001);
});

test("the security policy lets the browser play audio from Supabase", () => {
  const config = readFileSync(new URL("../next.config.mjs", import.meta.url), "utf8");
  assert.match(config, /media-src [^;]*https:\/\/\*\.supabase\.co/);
});
