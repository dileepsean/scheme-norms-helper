const STATUSES = new Set(["verified", "unverified", "model-scheme", "historical"]);

export function collectNorms(data) {
  const norms = [];
  for (const scheme of data.schemes) {
    for (const norm of scheme.norms || []) norms.push({ scheme: scheme.id, project: null, norm });
    for (const project of scheme.projectTypes) {
      for (const norm of project.norms || []) norms.push({ scheme: scheme.id, project: project.id, norm });
    }
  }
  return norms;
}

export function validateDataset(data) {
  const errors = [];
  const seen = new Set();
  if (!data?.meta?.lastReviewed) errors.push("meta.lastReviewed missing");
  if (!Array.isArray(data.schemes) || data.schemes.length === 0) errors.push("no schemes");

  for (const item of collectNorms(data)) {
    const norm = item.norm;
    const where = `${item.scheme}/${item.project || "scheme"}/${norm.id || "?"}`;
    if (!norm.id) errors.push(`${where}: missing id`);
    if (seen.has(norm.id)) errors.push(`${where}: duplicate id ${norm.id}`);
    seen.add(norm.id);
    if (!norm.parameter?.en) errors.push(`${where}: missing parameter.en`);
    if (!STATUSES.has(norm.status)) errors.push(`${where}: bad status`);
    if (!norm.sourceUrl || !/^https?:\/\//.test(norm.sourceUrl)) errors.push(`${where}: source URL missing`);
    if (!/^\d{4}-\d{2}-\d{2}$/.test(norm.lastVerified || "")) errors.push(`${where}: lastVerified`);
    if (norm.status === "unverified") {
      if (norm.value != null && norm.value !== "") errors.push(`${where}: unverified norm must not carry a value`);
    } else if (norm.value == null || norm.value === "") {
      errors.push(`${where}: ${norm.status} norm needs a value`);
    }
  }

  for (const scheme of data.schemes) {
    for (const project of scheme.projectTypes) {
      if (!project.calculator?.type) errors.push(`${scheme.id}/${project.id}: calculator type`);
      const eligibility = [...(scheme.eligibility || []), ...(project.eligibility || [])];
      const documents = [...(scheme.documents || []), ...(project.documents || [])];
      // scheme-level lists are shared; a project may add none of its own.
      if (!eligibility.length) errors.push(`${scheme.id}/${project.id}: eligibility`);
      if (!documents.length) errors.push(`${scheme.id}/${project.id}: documents`);
    }
  }
  return errors;
}
