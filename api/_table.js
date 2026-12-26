// Turns a worksheet (rows + merge ranges) into text that keeps every column in place,
// so each question count stays under its own "Senaryo N" header.
export function tableText(rows, merges = []) {
  const grid = rows.map(row => [...row].map(v => String(v ?? "").replace(/\s+/g, " ").trim()));
  for (const { s, e } of merges) {
    const value = grid[s.r]?.[s.c];
    // Merged headings apply to every cell they cover; merged counts must not be duplicated.
    if (!value || /^\d+([.,]\d+)?$/.test(value)) continue;
    for (let r = s.r; r <= e.r && r < grid.length; r++)
      for (let c = s.c; c <= e.c; c++) grid[r][c] = value;
  }
  const filled = grid.filter(row => row.some(Boolean));
  const used = [];
  filled.forEach(row => row.forEach((v, c) => { if (v) used[c] = true; }));
  const columns = used.flatMap((isUsed, c) => (isUsed ? [c] : []));
  return filled.map(row => columns.map(c => row[c] || "-").join(" | ")).join("\n");
}
