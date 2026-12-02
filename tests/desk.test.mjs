import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { validateDataset, collectNorms } from "../src/lib/validate.js";
import { normValueText } from "../src/lib/format.js";
import {
  calcAif,
  calcAhidf,
  calcAmi,
  calcColdVolume,
  calcKusumB,
  calcKusumFls,
  calcMidh,
  calcPmfme,
  calcSeedCapital,
} from "../src/lib/calc.js";
import { buildPdf, checklistMarkdown } from "../src/lib/export.js";

const data = JSON.parse(readFileSync(new URL("../src/data/norms.json", import.meta.url), "utf8"));

test("every norm has a source, a date, and no guessed unverified value", () => {
  const errors = validateDataset(data);
  assert.deepEqual(errors, []);
  const unverified = collectNorms(data).filter((row) => row.norm.status === "unverified");
  assert.ok(unverified.length > 0);
  for (const row of unverified) {
    assert.equal(normValueText(row.norm, "en"), "Verify with latest guideline");
    assert.match(normValueText(row.norm, "te"), /Verify with latest guideline/);
  }
});

test("PMFME caps technical civil work at 30% of eligible cost and the rupee ceiling", () => {
  const result = calcPmfme(
    { plant: 800000, civil: 500000 },
    { subsidyRate: 0.35, subsidyCapInr: 1000000, civilShareCap: 0.3, minPromoterShare: 0.1 },
  );
  assert.ok(result.ok);
  assert.equal(Math.round(result.civilAllowed), 342857);
  assert.equal(Math.round(result.eligible), 1142857);
  assert.equal(Math.round(result.subsidy), 400000);
  const inside = calcPmfme(
    { plant: 700000, civil: 200000 },
    { subsidyRate: 0.35, subsidyCapInr: 1000000, civilShareCap: 0.3, minPromoterShare: 0.1 },
  );
  assert.equal(inside.eligible, 900000);
  assert.equal(inside.subsidy, 315000);
  assert.equal(inside.promoterMin, 90000);
});

test("AIF subvention is 3% of the opening balance and stops at ₹2 crore", () => {
  const result = calcAif(
    { projectCost: 30000000, promoterShare: 0.1, annualRate: 0.09, years: 7, moratoriumYears: 2 },
    { subventionRate: 0.03, subventionCapInr: 20000000, maxYears: 7, maxMoratoriumYears: 2, minPromoterShare: 0.1, lendingCapRate: 0.09 },
  );
  assert.equal(result.loan, 27000000);
  assert.equal(result.subventionBase, 20000000);
  assert.equal(result.rows[0].subvention, 600000);
  assert.equal(result.rows[0].principal, 0);
  assert.equal(result.rows[2].principal, 27000000 / 5);
});

test("MIDH assistance uses the lower of actual and normative cost and caps MT", () => {
  const result = calcMidh(
    { units: 6000, actualCost: 50000000, specialArea: false },
    { normPerUnitInr: 9600, maxUnits: 5000, assistanceGeneral: 0.35, assistanceSpecial: 0.5 },
  );
  assert.equal(result.assistedUnits, 5000);
  assert.equal(result.normative, 48000000);
  assert.equal(result.assistance, 16800000);
  assert.ok(result.warnings.includes("units-above-cap"));
});

test("AMI does not blend the two plain-area rates and does not apply an old rupee ceiling", () => {
  const result = calcAmi(
    { capacity: 2000, ratePerMt: 6000, subsidyRate: 0.3333 },
    { minMt: 50, maxMtGeneral: 5000, pibPlainPerMt: 2333, pibNePerMt: 2666 },
  );
  assert.equal(result.normative, 12000000);
  assert.equal(Math.round(result.subsidy), 3999600);
  assert.equal(result.pibIllustration, 4666000);
});

test("PM-KUSUM uses the lower of benchmark and tender, and shows both feeder CFA statements", () => {
  const pump = calcKusumB(
    { benchmark: 400000, tender: 300000, special: false, withState: true },
    { cfaGeneral: 0.3, cfaSpecial: 0.5, stateShareMin: 0.3 },
  );
  assert.equal(pump.basis, 300000);
  assert.equal(pump.central, 90000);
  assert.equal(pump.state, 90000);
  assert.equal(pump.farmer, 120000);
  const feeder = calcKusumFls(
    { mw: 2, cost: 80000000, special: false },
    { cfaGeneral: 0.3, cfaSpecial: 0.5, statedPerMwGeneral: 10500000, statedPerMwSpecial: 17500000 },
  );
  assert.equal(feeder.byPercent, 24000000);
  assert.equal(feeder.byStated, 21000000);
});

test("seed capital, AHIDF loan cap, and cold-store volume", () => {
  const seed = calcSeedCapital({ members: 12 }, { perMemberInr: 40000, perShgCapInr: 400000 });
  assert.equal(seed.grant, 400000);
  const loan = calcAhidf(
    { projectCost: 10000000, loanShare: 0.95, annualRate: 0.1, years: 8, moratoriumYears: 2 },
    { subventionRate: 0.03, subventionYears: 8, maxLoanShare: 0.9, maxYears: 10, maxMoratoriumYears: 2 },
  );
  assert.equal(loan.loan, 9000000);
  assert.equal(loan.rows[0].subvention, 270000);
  const volume = calcColdVolume({ volumeM3: 340 }, { cumPerMt: 3.4 });
  assert.equal(volume.mt, 100);
});

test("markdown and pdf checklist include the disclaimer and an unverified phrase", () => {
  const scheme = data.schemes.find((item) => item.id === "ami");
  const project = scheme.projectTypes.find((item) => item.id === "godown");
  const md = checklistMarkdown({
    data,
    scheme,
    project,
    lang: "en",
    checks: {},
    resultLines: [{ label: "Normative cost", value: "Rs 1" }],
  });
  assert.match(md, /Verify with latest guideline/);
  assert.match(md, /not a sanction/);
  assert.match(md, /aigriworks.com/);
  const pdf = buildPdf(md);
  assert.ok(pdf.startsWith("%PDF-1.4"));
  assert.match(pdf, /%%EOF/);
});
