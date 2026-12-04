export function ask(prompt: string, hidden = false): Promise<string> {
  process.stdout.write(prompt);
  const stdin = process.stdin;
  if (!hidden) {
    stdin.resume(); stdin.setEncoding("utf8");
    return new Promise((res) => stdin.once("data", (d: string) => { stdin.pause(); res(String(d).trim()); }));
  }
  stdin.setRawMode?.(true); stdin.resume(); stdin.setEncoding("utf8");
  let s = "";
  return new Promise((res) => stdin.on("data", function on(ch: string) {
    for (const c of ch) {
      if (c === "\r" || c === "\n") { stdin.setRawMode?.(false); stdin.pause(); stdin.off("data", on); process.stdout.write("\n"); return res(s); }
      if (c === "\u0003") process.exit(1);
      if (c === "\u007f") s = s.slice(0, -1); else s += c;
    }
  }));
}
export function need(...names: string[]) {
  const miss = names.filter((n) => !process.env[n]);
  if (miss.length) { console.error("Missing environment variables: " + miss.join(", ") + "\nLoad them first, e.g.:  set -a; . ./.env.local; set +a"); process.exit(1); }
}
