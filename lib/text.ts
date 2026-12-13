/**
 * Very small, deliberately light profanity filter. It is a speed bump,
 * not a moderation system: the admin can delete anything.
 */
const BLOCKED = [
  "putangina",
  "putang ina",
  "puta",
  "gago",
  "gaga",
  "tangina",
  "tang ina",
  "bobo",
  "tarantado",
  "ulol",
  "punyeta",
  "kingina",
  "fuck",
  "shit",
  "bitch",
  "asshole",
  "dick",
  "porn",
  "sex",
  "bobo ka",
];

const PATTERNS = BLOCKED.map(
  (word) => new RegExp(word.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), "gi"),
);

export function cleanText(input: string, maxLength: number): string {
  let text = input.replace(/\s+/g, " ").trim();
  for (const pattern of PATTERNS) {
    text = text.replace(pattern, (match) => "*".repeat(match.length));
  }
  if (text.length > maxLength) text = text.slice(0, maxLength).trimEnd();
  return text;
}

export function isValidNickname(name: string): boolean {
  const trimmed = name.trim();
  return trimmed.length > 0 && trimmed.length <= 24;
}

export function clampNickname(name: string): string {
  return name.replace(/\s+/g, " ").trim().slice(0, 24);
}
