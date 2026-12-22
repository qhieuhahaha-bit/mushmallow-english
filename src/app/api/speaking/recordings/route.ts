import { NextResponse } from "next/server";

import { AUDIO_EXTENSION, readAudio, refuse } from "@/lib/speaking/request";

/** POST a recording to keep it in the learner's private folder. */
export async function POST(request: Request) {
  const input = await readAudio(request);
  if ("error" in input) return input.error;
  const path = `${input.user.id}/${crypto.randomUUID()}.${AUDIO_EXTENSION[input.type]}`;
  const { error } = await input.supabase.storage.from("speaking-audio").upload(path, input.bytes, { contentType: input.type });
  return error ? refuse("Chưa lưu được bản ghi âm.", 502) : NextResponse.json({ ok: true, path });
}
