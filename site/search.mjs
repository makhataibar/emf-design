import index from "./index.mjs";
const fold = (s) => s.normalize("NFKC").toLowerCase().replaceAll("ё", "е");
export function search(query, lang) {
  const q = fold(query.trim());
  if (!q) return [];
  const words = q.split(/\s+/);
  const hits = [];
  for (const [href, translations] of Object.entries(index)) {
    const key = href.split("#")[1] || href.slice(0, -1);
    let score = 0;
    for (const { title, text } of Object.values(translations)) {
      const heading = fold(title);
      const body = fold(text);
      const all = key + " " + heading + " " + body;
      if (!words.every((w) => all.includes(w))) continue;
      const rank =
        heading === q || key === q
          ? 10
          : heading.includes(q)
            ? 7
            : body.includes(q)
              ? 5
              : 3;
      score = Math.max(
        score,
        rank + (href.startsWith("docs/#") ? 3 : href.includes("#") ? 1 : 0),
      );
    }
    if (!score) continue;
    const { title, text } = translations[lang];
    const pos = fold(text).indexOf(q);
    const start = pos > 38 ? text.lastIndexOf(" ", pos - 20) + 1 : 0;
    const excerpt =
      (start ? "…" : "") +
      text.slice(start, start + 108) +
      (text.length > start + 108 ? "…" : "");
    hits.push({ href, title, excerpt, score });
  }
  return hits.sort((a, b) => b.score - a.score);
}
