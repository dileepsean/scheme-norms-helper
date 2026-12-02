import { inr, t, normValueText } from "./format.js";
import { ui } from "../i18n.js";

function download(filename, blob) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
}

function slug(value) {
  return String(value)
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
}

export function checklistMarkdown({ data, scheme, project, lang, checks, resultLines }) {
  const copy = ui[lang];
  const lines = [];
  lines.push(`# ${scheme.abbr} — ${t(project.name, lang)}`);
  lines.push("");
  lines.push(t(data.meta.title, lang));
  lines.push(t(data.meta.tagline, lang));
  lines.push("");
  lines.push(`${data.meta.owner}, ${data.meta.org}: ${data.meta.orgUrl}`);
  lines.push("");
  lines.push(`> ${copy.disclaimer}`);
  lines.push("");
  lines.push(`## ${copy.checklist}`);
  for (const item of [...scheme.eligibility, ...project.eligibility]) {
    const mark = checks[`${scheme.id}/${project.id}/${item.id}`] ? "x" : " ";
    lines.push(`- [${mark}] ${t(item.text, lang)}`);
  }
  lines.push("");
  lines.push(`## ${copy.calculator}`);
  if (!resultLines?.length) lines.push(copy.noResult);
  else resultLines.forEach((row) => lines.push(`- ${row.label}: ${row.value}`));
  lines.push("");
  lines.push(`## ${copy.norms}`);
  for (const norm of [...(scheme.norms || []), ...(project.norms || [])]) {
    const value = normValueText(norm, lang);
    const unit = t(norm.unit, lang);
    lines.push(`### ${t(norm.parameter, lang)}`);
    lines.push(`- ${copy.status[norm.status]}: ${value}${unit ? ` ${unit}` : ""}`);
    if (norm.applicability) lines.push(`- ${t(norm.applicability, lang)}`);
    if (norm.note) lines.push(`- ${t(norm.note, lang)}`);
    lines.push(`- ${copy.source}: ${norm.sourceTitle} — ${norm.sourceUrl}`);
    lines.push(`- ${copy.verifiedOn}: ${norm.lastVerified}`);
    lines.push("");
  }
  lines.push(`## ${copy.documents}`);
  for (const doc of [...(scheme.documents || []), ...(project.documents || [])]) {
    const mark = checks[`${scheme.id}/${project.id}/doc/${doc.id}`] ? "x" : " ";
    lines.push(`- [${mark}] ${t(doc.text, lang)}`);
  }
  lines.push("");
  lines.push(copy.separate);
  lines.push("");
  return lines.join("\n");
}

export function downloadMarkdown(payload) {
  const md = checklistMarkdown(payload);
  const name = `${slug(payload.scheme.id)}-${slug(payload.project.id)}-checklist.md`;
  download(name, new Blob([md], { type: "text/markdown;charset=utf-8" }));
}

function pdfEscape(text) {
  return text.replace(/\\/g, "\\\\").replace(/\(/g, "\\(").replace(/\)/g, "\\)");
}

function wrap(text, width) {
  const clean = text
    .replace(/₹/g, "Rs ")
    .replace(/[—–]/g, "-")
    .replace(/×/g, "x")
    .replace(/[^\x20-\x7E]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
  if (!clean) return [];
  const words = clean.split(" ");
  const lines = [];
  let line = "";
  for (const word of words) {
    const next = line ? `${line} ${word}` : word;
    if (next.length > width) {
      if (line) lines.push(line);
      line = word.length > width ? word.slice(0, width) : word;
    } else line = next;
  }
  if (line) lines.push(line);
  return lines;
}

export function buildPdf(markdown) {
  const raw = markdown.split("\n").flatMap((line) => {
    if (!line.trim()) return [""];
    const body = line.replace(/^#+\s/, "").replace(/^- \[[ x]\] /, "[ ] ");
    return wrap(body, 92);
  });
  const pageSize = 46;
  const pages = [];
  for (let i = 0; i < raw.length; i += pageSize) pages.push(raw.slice(i, i + pageSize));
  if (!pages.length) pages.push(["Empty checklist"]);

  const objects = [];
  const add = (body) => {
    objects.push(body);
    return objects.length;
  };

  const catalogId = add("<< /Type /Catalog /Pages 2 0 R >>");
  const pagesId = add("<< /Type /Pages /Kids [] /Count 0 >>");
  if (catalogId !== 1 || pagesId !== 2) throw new Error("PDF object order");

  const pageIds = [];
  const fontId = add("<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>");

  for (const lines of pages) {
    const commands = ["BT", "/F1 10 Tf", "48 790 Td", "14 TL"];
    lines.forEach((line, index) => {
      if (index === 0) commands.push(`(${pdfEscape(line)}) Tj`);
      else commands.push("T*", `(${pdfEscape(line)}) Tj`);
    });
    commands.push("ET");
    const stream = commands.join("\n");
    const contentId = add(`<< /Length ${stream.length} >>\nstream\n${stream}\nendstream`);
    const pageId = add(
      `<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595 842] /Contents ${contentId} 0 R /Resources << /Font << /F1 ${fontId} 0 R >> >> >>`,
    );
    pageIds.push(pageId);
  }

  objects[1] = `<< /Type /Pages /Kids [${pageIds.map((id) => `${id} 0 R`).join(" ")}] /Count ${pageIds.length} >>`;

  let pdf = "%PDF-1.4\n";
  const offsets = [0];
  objects.forEach((body, index) => {
    offsets.push(pdf.length);
    pdf += `${index + 1} 0 obj\n${body}\nendobj\n`;
  });
  const xref = pdf.length;
  pdf += `xref\n0 ${objects.length + 1}\n`;
  pdf += "0000000000 65535 f \n";
  for (let i = 1; i < offsets.length; i += 1) {
    pdf += `${String(offsets[i]).padStart(10, "0")} 00000 n \n`;
  }
  pdf += `trailer << /Size ${objects.length + 1} /Root 1 0 R >>\nstartxref\n${xref}\n%%EOF`;
  return pdf;
}

export function downloadPdf(payload) {
  const english = checklistMarkdown({ ...payload, lang: "en" });
  const pdf = buildPdf(english);
  const name = `${slug(payload.scheme.id)}-${slug(payload.project.id)}-checklist.pdf`;
  download(name, new Blob([pdf], { type: "application/pdf" }));
}

export function moneyRow(label, value) {
  return { label, value: inr(value) };
}
