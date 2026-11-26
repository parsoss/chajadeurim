const segmenter = new Intl.Segmenter("en", { granularity: "grapheme" });

export function safeText(value) {
  return String(value).replace(/[\p{Cc}\p{Cf}]/gu, " ");
}

function widthOf(grapheme) {
  const code = grapheme.codePointAt(0);
  if (/[\p{Extended_Pictographic}\p{Regional_Indicator}\u20e3]/u.test(grapheme)) return 2;
  if (/^\p{Mark}/u.test(grapheme)) return 0;
  return code >= 0x1100 && (
    code <= 0x115f || code === 0x2329 || code === 0x232a ||
    (code >= 0x2e80 && code <= 0xa4cf) ||
    (code >= 0xac00 && code <= 0xd7a3) ||
    (code >= 0xf900 && code <= 0xfaff) ||
    (code >= 0xfe10 && code <= 0xfe19) ||
    (code >= 0xfe30 && code <= 0xfe6f) ||
    (code >= 0xff01 && code <= 0xff60) ||
    (code >= 0xffe0 && code <= 0xffe6) ||
    (code >= 0x20000 && code <= 0x3fffd)
  ) ? 2 : 1;
}

export function wrapLine(value, columns) {
  const lines = [];
  let line = "";
  let width = 0;
  for (const { segment } of segmenter.segment(safeText(value))) {
    const size = widthOf(segment);
    if (width + size > columns && line) {
      lines.push(line);
      line = "";
      width = 0;
    }
    line += segment;
    width += size;
  }
  lines.push(line);
  return lines;
}

function formatValue(key, value, compact) {
  if (value === null) return "NULL";
  if (typeof value === "object") return safeText(JSON.stringify(value));
  if (key.endsWith("_at") && typeof value === "string") {
    const date = new Date(value);
    if (!Number.isNaN(date.getTime())) {
      return date.toLocaleString("en-GB", { timeZone: "Asia/Seoul", hour12: false });
    }
  }
  if (compact && key === "id" && /^[0-9a-f-]{36}$/i.test(value)) {
    return `${value.slice(0, 8)}...`;
  }
  return safeText(value);
}

export function modelLines(models, selected, columns) {
  const lines = [];
  for (const [index, model] of models.entries()) {
    if (selected !== "all" && selected !== model.table) continue;
    lines.push(...wrapLine(
      `[${index + 1}] ${model.model} / ${model.table} (${model.total} rows, showing ${model.rows.length})`,
      columns,
    ));
    if (!model.rows.length) lines.push("  No rows.");
    for (const [rowIndex, row] of model.rows.entries()) {
      if (selected === "all") {
        const summary = model.summary_fields.map((key) =>
          `${key}=${formatValue(key, row[key], true)}`,
        ).join(" | ");
        lines.push(...wrapLine(`  Row ${rowIndex + 1}: ${summary}`, columns));
      } else {
        lines.push(`  Row ${rowIndex + 1}`);
        for (const [key, value] of Object.entries(row)) {
          lines.push(...wrapLine(`    ${key}: ${formatValue(key, value, false)}`, columns));
        }
        lines.push("");
      }
    }
    lines.push("");
  }
  return lines;
}
