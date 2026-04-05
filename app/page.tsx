"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

export default function HomePage() {
  const router = useRouter();
  const [nickname, setNickname] = useState("");
  const [joinCode, setJoinCode] = useState("");
  const [mode, setMode] = useState<"home" | "create" | "join">("home");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  async function handleCreate() {
    if (!nickname.trim()) return;
    setLoading(true);
    setError("");
    try {
      const res = await fetch("/api/rooms", { method: "POST" });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? "Failed to create room");
      localStorage.setItem("nickname", nickname.trim());
      router.push(`/room/${data.code}`);
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : "Something went wrong");
      setLoading(false);
    }
  }

  async function handleJoin() {
    if (!nickname.trim() || !joinCode.trim()) return;
    setLoading(true);
    setError("");
    try {
      const code = joinCode.trim().toUpperCase();
      const res = await fetch(`/api/rooms?code=${code}`);
      if (!res.ok) throw new Error("Room not found");
      localStorage.setItem("nickname", nickname.trim());
      router.push(`/room/${code}`);
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : "Something went wrong");
      setLoading(false);
    }
  }

  return (
    <main className="min-h-screen bg-gradient-to-br from-purple-950 via-indigo-900 to-blue-950 flex items-center justify-center p-4">
      <div className="bg-white/10 backdrop-blur-sm border border-white/20 rounded-2xl p-8 w-full max-w-md shadow-2xl">
        <div className="text-center mb-8">
          <h1 className="text-5xl font-black text-white tracking-tight">
            Super Ludo
          </h1>
          <p className="text-indigo-200 mt-2 text-sm">
            Multiplayer Ludo with superpowers
          </p>
        </div>

        {mode === "home" && (
          <div className="space-y-3">
            <button
              onClick={() => setMode("create")}
              className="w-full bg-indigo-600 hover:bg-indigo-500 text-white font-bold py-3 px-6 rounded-xl transition-colors"
            >
              Create Room
            </button>
            <button
              onClick={() => setMode("join")}
              className="w-full bg-white/10 hover:bg-white/20 text-white font-bold py-3 px-6 rounded-xl border border-white/20 transition-colors"
            >
              Join Room
            </button>
          </div>
        )}

        {(mode === "create" || mode === "join") && (
          <div className="space-y-4">
            <div>
              <label className="block text-indigo-200 text-sm mb-1">
                Your nickname
              </label>
              <input
                type="text"
                value={nickname}
                onChange={(e) => setNickname(e.target.value)}
                maxLength={16}
                placeholder="Enter nickname..."
                className="w-full bg-white/10 border border-white/20 text-white placeholder-white/30 rounded-xl px-4 py-3 focus:outline-none focus:ring-2 focus:ring-indigo-400"
                autoFocus
              />
            </div>

            {mode === "join" && (
              <div>
                <label className="block text-indigo-200 text-sm mb-1">
                  Room code
                </label>
                <input
                  type="text"
                  value={joinCode}
                  onChange={(e) => setJoinCode(e.target.value.toUpperCase())}
                  maxLength={6}
                  placeholder="E.g. ABCD23"
                  className="w-full bg-white/10 border border-white/20 text-white placeholder-white/30 rounded-xl px-4 py-3 focus:outline-none focus:ring-2 focus:ring-indigo-400 font-mono tracking-widest uppercase"
                />
              </div>
            )}

            {error && (
              <p className="text-red-400 text-sm">{error}</p>
            )}

            <div className="flex gap-2">
              <button
                onClick={() => { setMode("home"); setError(""); }}
                className="flex-1 bg-white/5 hover:bg-white/10 text-white py-3 rounded-xl border border-white/10 transition-colors"
              >
                Back
              </button>
              <button
                onClick={mode === "create" ? handleCreate : handleJoin}
                disabled={loading || !nickname.trim() || (mode === "join" && !joinCode.trim())}
                className="flex-1 bg-indigo-600 hover:bg-indigo-500 disabled:opacity-40 text-white font-bold py-3 rounded-xl transition-colors"
              >
                {loading ? "..." : mode === "create" ? "Create" : "Join"}
              </button>
            </div>
          </div>
        )}
      </div>
    </main>
  );
}
