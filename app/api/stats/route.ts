import { NextRequest, NextResponse } from "next/server";
import { createServerClient } from "@/lib/supabase";

export async function POST(req: NextRequest) {
  const body = await req.json();
  const { roomCode, winnerNickname, durationSeconds } = body;

  if (!roomCode || !winnerNickname) {
    return NextResponse.json({ error: "Missing fields" }, { status: 400 });
  }

  const supabase = createServerClient();

  const { error } = await supabase.from("game_results").insert({
    room_code: roomCode,
    winner_nickname: winnerNickname,
    duration_seconds: durationSeconds ?? 0,
  });

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  return NextResponse.json({ ok: true });
}
