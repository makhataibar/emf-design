const glyphs = {
  checks: "M3 5l2 2 4-4m3 3h9M3 12l2 2 4-4m3 3h9M3 19l2 2 4-4m3 3h9",
  menu: "M3 5h18M3 12h18M3 19h18",
  search: "M17 10a7 7 0 1 1-14 0 7 7 0 0 1 14 0m-2 5 6 6",
  globe:
    "M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0M2 12h20M12 2q-9 10 0 20 9-10 0-20",
  arrow: "M3 12h18m-7-7 7 7-7 7",
  play: "M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0M10 8l6 4-6 4z",
  copy: "M8 8h12v13H8zM4 16V3h12",
  down: "M6 9l6 6 6-6",
  analyst: "M5 3h14v18H5zM9 8h6m-6 4h6m-6 4h3",
  designer:
    "M3 21l4-12 12-6 2 2-6 12-12 4 8-8M10 12a2 2 0 1 0 4 0 2 2 0 1 0-4 0",
  implement: "M7 7l-5 5 5 5m10-10 5 5-5 5M14 3l-4 18",
  tokens: "M3 3h9l10 10-9 9L3 12zM7 7h1v1H7z",
  screenshot: "M3 4h18v16H3zM4 17l6-6 5 5 3-3 3 3M15 8h1",
  "emf-design": "M12 2l10 5-10 5L2 7zM2 12l10 5 10-5M2 17l10 5 10-5",
  home: "M3 10l9-8 9 8v11h-6v-7H9v7H3z",
  examples: "M3 3h7v7H3zM14 3h7v7h-7zM3 14h7v7H3zM14 14h7v7h-7z",
};
export const icon = (k) =>
  `<svg aria-hidden="true" viewBox="0 0 24 24"><path d="${glyphs[k]}"/></svg>`;
export const diagram = `<svg class="diagram" viewBox="0 0 260 244" role="img" aria-label="r = 16px">
<defs><marker id="arr" markerWidth="6" markerHeight="6" refX="3" refY="3" orient="auto-start-reverse"><path d="M6 0L0 3L6 6" fill="none" stroke="currentColor"/></marker></defs>
<g fill="none" stroke="currentColor" stroke-width="1.5">
<path d="M14 218V74H94A84 84 0 0 1 178 158V218" fill="var(--sky)" stroke="none"/>
<path d="M14 74H94A84 84 0 0 1 178 158V218" stroke-width="2"/>
<path stroke-dasharray="4 4" d="M94 76V28M178 158V28M94 74H226M178 158H226"/>
<path d="M98 44H174M214 78V154" marker-start="url(#arr)" marker-end="url(#arr)"/>
<path d="M103 157l46-56" marker-end="url(#arr)"/></g>
<g fill="currentColor" font-weight="600" font-size="15"><text x="115" y="33">16px</text><text x="218" y="120">16px</text><text x="32" y="170">r = 16px</text></g></svg>`;
