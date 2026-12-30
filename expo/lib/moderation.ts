// Word check run before a squawk is posted, in the app and again on the server.
export const SQUAWK_WARNING = "Whoa, squawk at the ideas, not the person!";

const FLAGGED_PHRASES = [
  "idiot",
  "idiots",
  "moron",
  "morons",
  "stupid",
  "dumbass",
  "dumb",
  "loser",
  "retard",
  "retarded",
  "imbecile",
  "worthless",
  "pathetic",
  "shut up",
  "you suck",
  "kill yourself",
  "kys",
  "go die",
  "hate you",
  "ugly",
  "fuck you",
  "fuck off",
  "asshole",
  "bitch",
  "bastard",
  "dickhead",
  "cunt",
  "faggot",
  "nigger",
  "nigga",
  "tranny",
  "whore",
  "slut",
];

function escapeRegExp(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

const FLAGGED_PATTERN = new RegExp(
  `(^|[^a-z])(${FLAGGED_PHRASES.map(escapeRegExp).join("|")})(?=$|[^a-z])`,
  "i",
);

/** Returns the flagged word or phrase found in the text, or null when it is fine to post. */
export function findFlaggedWord(text: string): string | null {
  const normalized = text.toLowerCase().replace(/\s+/g, " ");
  const match = FLAGGED_PATTERN.exec(normalized);
  return match?.[2] ?? null;
}
