const CHARS = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789"; // no O, I, 0, 1 (ambiguous)

export function generateRoomCode(length = 6): string {
  let code = "";
  for (let i = 0; i < length; i++) {
    code += CHARS[Math.floor(Math.random() * CHARS.length)];
  }
  return code;
}
