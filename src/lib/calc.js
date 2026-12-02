/**
 * Indicative desk arithmetic. Every constant is passed in from norms.json.
 * Schedules assume equal annual principal after the moratorium and subvention
 * on the opening balance. Banks use their own day-count and claim formats.
 */

function warn(list, message) {
  list.push(message);
  return list;
}

export function calcAif(input, c) {
  const warnings = [];
  const projectCost = input.projectCost;
  const promoterShare = input.promoterShare;
  const annualRate = input.annualRate;
  const years = input.years;
  const moratoriumYears = input.moratoriumYears;

  if ([projectCost, promoterShare, annualRate, years, moratoriumYears].some((v) => v == null)) {
    return { ok: false, warnings, error: "incomplete" };
  }
  if (projectCost <= 0 || years <= 0) return { ok: false, warnings, error: "invalid" };
  if (promoterShare < c.minPromoterShare - 1e-9) {
    warn(warnings, "promoter-below-min");
  }
  if (years > c.maxYears + 1e-9) warn(warnings, "years-above-subvention");
  if (moratoriumYears > c.maxMoratoriumYears + 1e-9) warn(warnings, "moratorium-above-max");
  if (moratoriumYears >= years) warn(warnings, "moratorium-covers-tenure");
  if (annualRate > c.lendingCapRate + 1e-9) warn(warnings, "rate-above-published-cap");

  const equity = projectCost * promoterShare;
  const loan = projectCost - equity;
  const repayYears = Math.max(years - moratoriumYears, 0);
  const principalInstalment = repayYears > 0 ? loan / repayYears : 0;
  const subYears = Math.min(years, c.maxYears);
  let outstanding = loan;
  const rows = [];
  let totalSubvention = 0;
  let totalGrossInterest = 0;

  for (let year = 1; year <= Math.ceil(years); year += 1) {
    if (year > years + 1e-9) break;
    const opening = outstanding;
    const inSubventionWindow = year <= subYears + 1e-9;
    const subvention = inSubventionWindow ? Math.min(opening, c.subventionCapInr) * c.subventionRate : 0;
    const grossInterest = opening * annualRate;
    const principalPaid = year <= moratoriumYears + 1e-9 ? 0 : Math.min(principalInstalment, outstanding);
    outstanding = Math.max(0, outstanding - principalPaid);
    totalSubvention += subvention;
    totalGrossInterest += grossInterest;
    rows.push({
      year,
      opening,
      principal: principalPaid,
      grossInterest,
      subvention,
      netInterest: grossInterest - subvention,
      closing: outstanding,
    });
  }

  return {
    ok: true,
    warnings,
    equity,
    loan,
    subventionBase: Math.min(loan, c.subventionCapInr),
    totalSubvention,
    totalGrossInterest,
    totalNetInterest: totalGrossInterest - totalSubvention,
    rows,
  };
}

export function calcPmfme(input, c) {
  const warnings = [];
  const plant = input.plant;
  const civil = input.civil;
  if (plant == null || civil == null) return { ok: false, warnings, error: "incomplete" };
  if (plant < 0 || civil < 0) return { ok: false, warnings, error: "invalid" };

  const maxCivil = plant === 0 ? 0 : (c.civilShareCap / (1 - c.civilShareCap)) * plant;
  const civilAllowed = Math.min(civil, maxCivil);
  const civilExcess = Math.max(0, civil - civilAllowed);
  if (civilExcess > 1) warn(warnings, "civil-capped");
  const eligible = plant + civilAllowed;
  const uncappedSubsidy = eligible * c.subsidyRate;
  const subsidy = Math.min(uncappedSubsidy, c.subsidyCapInr);
  if (uncappedSubsidy - subsidy > 1) warn(warnings, "subsidy-capped");
  const promoterMin = eligible * c.minPromoterShare;
  const bankAtSanction = eligible - promoterMin;
  const residualAfterRelease = bankAtSanction - subsidy;

  return {
    ok: true,
    warnings,
    eligible,
    civilAllowed,
    civilExcess,
    subsidy,
    promoterMin,
    bankAtSanction,
    residualAfterRelease,
  };
}

export function calcSeedCapital(input, c) {
  const warnings = [];
  const members = input.members;
  if (members == null) return { ok: false, warnings, error: "incomplete" };
  if (members < 0) return { ok: false, warnings, error: "invalid" };
  const raw = members * c.perMemberInr;
  const grant = Math.min(raw, c.perShgCapInr);
  if (raw - grant > 1) warn(warnings, "shg-capped");
  return { ok: true, warnings, raw, grant, members };
}

export function calcAhidf(input, c) {
  const warnings = [];
  const projectCost = input.projectCost;
  const loanShare = input.loanShare;
  const annualRate = input.annualRate;
  const years = input.years;
  const moratoriumYears = input.moratoriumYears;
  if ([projectCost, loanShare, annualRate, years, moratoriumYears].some((v) => v == null)) {
    return { ok: false, warnings, error: "incomplete" };
  }
  if (projectCost <= 0 || years <= 0) return { ok: false, warnings, error: "invalid" };
  if (loanShare > c.maxLoanShare + 1e-9) warn(warnings, "loan-above-max");
  if (years > c.maxYears + 1e-9) warn(warnings, "years-above-max");
  if (moratoriumYears > c.maxMoratoriumYears + 1e-9) warn(warnings, "moratorium-above-max");
  if (moratoriumYears >= years) warn(warnings, "moratorium-covers-tenure");

  const loanRequested = projectCost * loanShare;
  const loan = Math.min(loanRequested, projectCost * c.maxLoanShare);
  const repayYears = Math.max(years - moratoriumYears, 0);
  const principalInstalment = repayYears > 0 ? loan / repayYears : 0;
  let outstanding = loan;
  const rows = [];
  let totalSubvention = 0;

  for (let year = 1; year <= Math.ceil(years); year += 1) {
    const opening = outstanding;
    const subvention = year <= c.subventionYears + 1e-9 ? opening * c.subventionRate : 0;
    const grossInterest = opening * annualRate;
    const principalPaid = year <= moratoriumYears + 1e-9 ? 0 : Math.min(principalInstalment, outstanding);
    outstanding = Math.max(0, outstanding - principalPaid);
    totalSubvention += subvention;
    rows.push({
      year,
      opening,
      principal: principalPaid,
      grossInterest,
      subvention,
      netInterest: grossInterest - subvention,
      closing: outstanding,
    });
  }

  return {
    ok: true,
    warnings,
    loan,
    equity: projectCost - loanRequested,
    totalSubvention,
    rows,
  };
}

export function calcMidh(input, c) {
  const warnings = [];
  const units = input.units;
  const actualCost = input.actualCost;
  const specialArea = Boolean(input.specialArea);
  if (units == null || actualCost == null) return { ok: false, warnings, error: "incomplete" };
  if (units < 0 || actualCost < 0) return { ok: false, warnings, error: "invalid" };

  const rate = specialArea ? c.assistanceSpecial : c.assistanceGeneral;
  if (specialArea && c.assistanceSpecial == null) warn(warnings, "special-rate-missing");
  const capUnits = c.maxUnits == null ? units : Math.min(units, c.maxUnits);
  if (c.maxUnits != null && units - capUnits > 1e-6) warn(warnings, "units-above-cap");
  const normative = capUnits * c.normPerUnitInr;
  const considered = Math.min(actualCost, normative);
  const assistance = considered * (rate ?? 0);
  return {
    ok: true,
    warnings,
    rate: rate ?? 0,
    assistedUnits: capUnits,
    normative,
    considered,
    assistance,
    specialArea,
  };
}

export function calcColdVolume(input, c) {
  const volume = input.volumeM3;
  if (volume == null) return { ok: false, warnings: [], error: "incomplete" };
  if (volume < 0) return { ok: false, warnings: [], error: "invalid" };
  const mt = c.cumPerMt > 0 ? volume / c.cumPerMt : null;
  return { ok: mt != null, warnings: [], volume, mt };
}

export function calcKusumB(input, c) {
  const warnings = [];
  const benchmark = input.benchmark;
  const tender = input.tender;
  const special = Boolean(input.special);
  const withState = Boolean(input.withState);
  if (benchmark == null) return { ok: false, warnings, error: "incomplete" };
  if (benchmark <= 0) return { ok: false, warnings, error: "invalid" };
  const basis = tender != null && tender > 0 ? Math.min(benchmark, tender) : benchmark;
  if (tender != null && tender > 0 && tender < benchmark) warn(warnings, "tender-lower");
  const centralRate = special ? c.cfaSpecial : c.cfaGeneral;
  const central = basis * centralRate;
  let state = 0;
  let farmer = basis - central;
  if (withState) {
    state = basis * c.stateShareMin;
    farmer = basis - central - state;
  }
  return { ok: true, warnings, basis, centralRate, central, state, farmer, withState, special };
}

export function calcKusumA(input, c) {
  const warnings = [];
  const mw = input.mw;
  const units = input.units;
  if (mw == null || units == null) return { ok: false, warnings, error: "incomplete" };
  if (mw < 0 || units < 0) return { ok: false, warnings, error: "invalid" };
  if (mw > 0 && (mw < c.minMw - 1e-9 || mw > c.maxMw + 1e-9)) warn(warnings, "mw-outside-band");
  const perUnit = units * c.pbiPerUnitInr;
  const perMw = mw * c.pbiPerMwInr;
  const annual = Math.min(perUnit, perMw);
  return { ok: true, warnings, perUnit, perMw, annual, fiveYear: annual * c.pbiYears };
}

export function calcKusumFls(input, c) {
  const warnings = [];
  const mw = input.mw;
  const cost = input.cost;
  const special = Boolean(input.special);
  if (mw == null || cost == null) return { ok: false, warnings, error: "incomplete" };
  if (mw < 0 || cost < 0) return { ok: false, warnings, error: "invalid" };
  const rate = special ? c.cfaSpecial : c.cfaGeneral;
  const byPercent = cost * rate;
  const statedPerMw = special ? c.statedPerMwSpecial : c.statedPerMwGeneral;
  const byStated = statedPerMw == null ? null : mw * statedPerMw;
  return { ok: true, warnings, rate, byPercent, byStated, statedPerMw, special };
}

export function calcAmi(input, c) {
  const warnings = [];
  const capacity = input.capacity;
  const ratePerMt = input.ratePerMt;
  const subsidyRate = input.subsidyRate;
  if (capacity == null || ratePerMt == null || subsidyRate == null) {
    return { ok: false, warnings, error: "incomplete" };
  }
  if (capacity < 0 || ratePerMt < 0 || subsidyRate < 0) return { ok: false, warnings, error: "invalid" };
  if (capacity > 0 && capacity < c.minMt) warn(warnings, "below-min-capacity");
  if (capacity > c.maxMtGeneral) warn(warnings, "above-general-max");
  const normative = capacity * ratePerMt;
  const subsidy = normative * subsidyRate;
  const pibPerMt = subsidyRate >= 0.333 && subsidyRate <= 0.334 ? (ratePerMt >= 8000 ? c.pibNePerMt : c.pibPlainPerMt) : null;
  return { ok: true, warnings, normative, subsidy, pibIllustration: pibPerMt == null ? null : capacity * pibPerMt };
}
