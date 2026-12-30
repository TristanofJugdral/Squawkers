export const categoryOptions = [
  { value: "all", label: "All" },
  { value: "literature", label: "Lit" },
  { value: "mathematics", label: "Maths" },
  { value: "gaming", label: "Gaming" },
] as const;
export const labels: Record<string, string> = {
  literature: "Literature", mathematics: "Mathematics", gaming: "Gaming", __unknown__: "Other",
};
export function age(date: string): string {
  const minutes = Math.max(0, Math.floor((Date.now() - Date.parse(date)) / 60_000));
  if (minutes < 1) return "just now";
  if (minutes < 60) return `${minutes}m ago`;
  if (minutes < 1440) return `${Math.floor(minutes / 60)}h ago`;
  return `${Math.floor(minutes / 1440)}d ago`;
}
export function sentences(body: string): {start:number;end:number;text:string}[] {
  const out: {start:number;end:number;text:string}[]=[];
  // Split prose paragraphs, but never split a formula at its punctuation or line breaks.
  for(const match of body.matchAll(/[^\n]+(?:\n(?!\n)[^\n]+)*/g)) {
    const text=match[0].trim();
    if(!text) continue;
    const start=match.index+match[0].length-match[0].trimStart().length;
    out.push({start,end:start+text.length,text});
  }
  return out;
}
