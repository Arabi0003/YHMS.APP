import { kb, type Entry } from "./knowledge.ts";

const STOP = new Set(["the","a","an","is","are","was","were","be","been","being","have","has","had","do","does","did","will","would","could","should","may","might","shall","can","need","dare","ought","used","to","of","in","for","on","with","at","by","from","as","into","through","during","before","after","above","below","between","out","off","over","under","again","further","then","once","here","there","when","where","why","how","all","each","every","both","few","more","most","other","some","such","no","nor","not","only","own","same","so","than","too","very","just","because","but","and","or","if","while","although","though","even","also","that","this","these","those","i","me","my","we","our","you","your","he","him","his","she","her","it","its","they","them","their","what","which","who","whom","whose","about","up","want","know","get","go","make","like","take","see","come","think","look","use","find","give","tell","work","call","try","ask","seem","feel","leave","put","mean","keep","let","begin","show","hear","play","run","move","live","believe","bring","happen","must","provide","sit","stand","lose","pay","meet","include","continue","set","learn","change","lead","understand","watch","follow","stop","create","speak","read","allow","add","spend","grow","open","walk","win","teach","offer","remember","love","consider","appear","buy","wait","serve","die","send","expect","build","stay","fall","cut","reach","kill","remain","suggest","raise","pass","sell","require","report","decide","pull","develop"]);

function tokenize(text: string): string[] {
  return text.toLowerCase().replace(/[^\w\s\u0600-\u06FF]/g, "").split(/\s+/).filter(w => w.length > 1 && !STOP.has(w));
}

function score(entry: Entry, tokens: string[]): number {
  let s = 0;
  const kw = entry.k;
  for (const t of tokens) {
    for (const k of kw) {
      if (k === t) s += 3;
      else if (k.includes(t) || t.includes(k)) s += 1;
    }
    if (entry.e.toLowerCase().includes(t)) s += 0.5;
    if (entry.a.includes(t)) s += 0.5;
  }
  return s;
}

export function search(query: string, locale: string): string {
  const tokens = tokenize(query);
  if (tokens.length === 0) return locale === "ar" ? "\u0645\u0631\u062d\u0628\u0627! \u0643\u064a\u0641 \u064a\u0645\u0643\u0646\u0646\u064a \u0645\u0633\u0627\u0639\u062f\u062a\u0643 \u0627\u0644\u064a\u0648\u0645\u061f" : "Hello! How can I help you today?";

  const ranked = kb.map(e => ({ e, s: score(e, tokens) })).filter(x => x.s > 0).sort((a, b) => b.s - a.s);

  if (ranked.length === 0) {
    return locale === "ar"
      ? "\u0639\u0630\u0631\u0627\u064b\u060c \u0644\u0645 \u0623\u062c\u062f \u0625\u062c\u0627\u0628\u0629 \u0645\u062d\u062f\u062f\u0629. \u062d\u0627\u0648\u0644 \u0625\u0639\u0627\u062f\u0629 \u0635\u064a\u0627\u063a\u0629 \u0633\u0624\u0627\u0644\u0643 \u0623\u0648 \u062a\u0648\u0627\u0635\u0644 \u0645\u0639 \u0627\u0644\u062f\u0639\u0645."
      : "I couldn't find a specific answer. Try rephrasing your question or contact support.";
  }

  const top = ranked[0].e;
  const answer = locale === "ar" ? top.a : top.e;
  if (ranked.length > 1 && ranked[1].s >= ranked[0].s * 0.6) {
    const related = locale === "ar" ? "\n\n\u0631\u0628\u0645\u0627 \u064a\u0647\u0645\u0643 \u0623\u064a\u0636\u0627\u064b: " : "\n\nYou might also want to know: ";
    return answer + related + (locale === "ar" ? ranked[1].e.a : ranked[1].e.e);
  }
  return answer;
}

export function detectLocale(text: string): "en" | "ar" {
  const arChars = (text.match(/[\u0600-\u06FF]/g) || []).length;
  return arChars > text.length * 0.15 ? "ar" : "en";
}