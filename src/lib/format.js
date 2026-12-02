export function inr(value) {
  if (!Number.isFinite(value)) return "—";
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 0,
  }).format(Math.round(value));
}

export function inrExact(value) {
  if (!Number.isFinite(value)) return "—";
  const digits = Math.abs(value - Math.round(value)) < 0.001 ? 0 : 2;
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    minimumFractionDigits: digits,
    maximumFractionDigits: digits,
  }).format(value);
}

export function num(value, digits = 2) {
  if (!Number.isFinite(value)) return "—";
  return new Intl.NumberFormat("en-IN", {
    maximumFractionDigits: digits,
  }).format(value);
}

export function pct(value) {
  if (!Number.isFinite(value)) return "—";
  return `${new Intl.NumberFormat("en-IN", { maximumFractionDigits: 2 }).format(value * 100)}%`;
}

export function parsePositive(raw) {
  if (raw === "" || raw == null) return null;
  const n = Number(String(raw).replace(/,/g, ""));
  if (!Number.isFinite(n) || n < 0) return null;
  return n;
}

export function t(node, lang) {
  if (node == null) return "";
  if (typeof node === "string") return node;
  return node[lang] || node.en || "";
}

export function normValueText(norm, lang) {
  if (norm.status === "unverified" || norm.value == null || norm.value === "") {
    return lang === "te"
      ? "Verify with latest guideline · తాజా మార్గదర్శకంతో ధృవీకరించండి"
      : "Verify with latest guideline";
  }
  return String(norm.value);
}
