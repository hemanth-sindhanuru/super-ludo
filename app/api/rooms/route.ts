import { NextRequest, NextResponse } from "next/server";
import { createServerClient } from "@/lib/supabase";
import { generateRoomCode } from "@/lib/roomCode";

export async function POST(req: NextRequest) {
  const supabase = createServerClient();
  const code = generateRoomCode();

  const { error } = await supabase.from("rooms").insert({
    code,
    status: "waiting",
    player_count: 1,
  });

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  return NextResponse.json({ code });
}

export async function GET(req: NextRequest) {
  const code = req.nextUrl.searchParams.get("code");
  if (!code) {
    return NextResponse.json({ error: "Missing code" }, { status: 400 });
  }

  const supabase = createServerClient();
  const { data, error } = await supabase
    .from("rooms")
    .select("code, status, player_count")
    .eq("code", code.toUpperCase())
    .single();

  if (error || !data) {
    return NextResponse.json({ error: "Room not found" }, { status: 404 });
  }

  return NextResponse.json(data);
}
