import { useEffect, useMemo, useState } from "react";
import { ui } from "../i18n.js";
import { inr, inrExact, num, pct, parsePositive } from "../lib/format.js";
import {
  calcAhidf,
  calcAif,
  calcAmi,
  calcColdVolume,
  calcKusumA,
  calcKusumB,
  calcKusumFls,
  calcMidh,
  calcPmfme,
  calcSeedCapital,
} from "../lib/calc.js";

function Field({ label, children, hint }) {
  return (
    <label className="field">
      <span>{label}</span>
      {children}
      {hint ? <small>{hint}</small> : null}
    </label>
  );
}

function Money({ label, value, onChange, hint }) {
  return (
    <Field label={label} hint={hint}>
      <input inputMode="decimal" value={value ?? ""} onChange={(e) => onChange(e.target.value)} />
    </Field>
  );
}

function Check({ label, checked, onChange }) {
  return (
    <label className="check">
      <input type="checkbox" checked={checked} onChange={(e) => onChange(e.target.checked)} />
      <span>{label}</span>
    </label>
  );
}

function Ledger({ title, rows, formula, warnings, copy }) {
  return (
    <div className="ledger">
      <h3>{title}</h3>
      {warnings?.length ? (
        <ul className="warn">
          {warnings.map((key) => (
            <li key={key}>{copy.warn[key] || key}</li>
          ))}
        </ul>
      ) : null}
      <dl>
        {rows.map((row) => (
          <div key={row.label}>
            <dt>{row.label}</dt>
            <dd>{row.value}</dd>
          </div>
        ))}
      </dl>
      {formula ? <p className="formula">{formula}</p> : null}
    </div>
  );
}

function Schedule({ rows, copy }) {
  if (!rows?.length) return null;
  return (
    <div className="schedule-wrap">
      <table className="schedule">
        <thead>
          <tr>
            <th>{copy.year}</th>
            <th>{copy.opening}</th>
            <th>{copy.principal}</th>
            <th>{copy.gross}</th>
            <th>{copy.subvention}</th>
            <th>{copy.net}</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((row) => (
            <tr key={row.year}>
              <td>{row.year}</td>
              <td>{inr(row.opening)}</td>
              <td>{inr(row.principal)}</td>
              <td>{inr(row.grossInterest)}</td>
              <td>{inr(row.subvention)}</td>
              <td>{inr(row.netInterest)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export default function Calculator({ project, lang, onLines }) {
  const copy = ui[lang];
  const type = project.calculator.type;
  const c = project.calculator.constants;
  const [form, setForm] = useState({});
  const set = (key) => (value) => setForm((prev) => ({ ...prev, [key]: value }));

  useEffect(() => {
    setForm({});
  }, [project.id]);

  const model = useMemo(() => build(type, form, c), [type, form, c]);
  const lines = model.ok ? model.lines(copy) : [];
  const serialized = JSON.stringify(lines);

  useEffect(() => {
    onLines(JSON.parse(serialized));
  }, [serialized, onLines]);

  return (
    <div className="calc">
      <form
        className="calc-form"
        onSubmit={(e) => e.preventDefault()}
      >
        {fieldsFor(type, form, set, copy, c, lang)}
      </form>
      {model.ok ? (
        <>
          <Ledger title={copy.result} rows={lines} formula={model.formula(copy)} warnings={model.warnings} copy={copy} />
          <Schedule rows={model.schedule} copy={copy} />
        </>
      ) : (
        <p className="empty">{copy.noResult}</p>
      )}
    </div>
  );
}

function fieldsFor(type, form, set, copy, c, lang) {
  const f = copy.fields;
  if (type === "aif-interest" || type === "ahidf-interest") {
    const shareLabel = type === "aif-interest" ? f.promoterShare : f.loanShare;
    const shareKey = type === "aif-interest" ? "promoter" : "loan";
    const shareHint = type === "aif-interest"
      ? (lang === "te" ? "కనీసం 10" : "At least 10")
      : (lang === "te" ? "గరిష్ఠం 90" : "At most 90");
    return (
      <>
        <Money label={`${f.projectCost} (₹)`} value={form.cost} onChange={set("cost")} />
        <Money label={`${shareLabel} (%)`} value={form[shareKey]} onChange={set(shareKey)} hint={shareHint} />
        <Money label={`${f.annualRate} (%)`} value={form.rate} onChange={set("rate")} />
        <Money label={f.years} value={form.years} onChange={set("years")} />
        <Money label={f.moratorium} value={form.mora} onChange={set("mora")} />
      </>
    );
  }
  if (type === "pmfme-subsidy") {
    return (
      <>
        <Money label={`${f.plant} (₹)`} value={form.plant} onChange={set("plant")} />
        <Money label={`${f.civil} (₹)`} value={form.civil} onChange={set("civil")} />
      </>
    );
  }
  if (type === "pmfme-seed") {
    return <Money label={f.members} value={form.members} onChange={set("members")} />;
  }
  if (type === "midh-cost") {
    return (
      <>
        {c.choices ? (
          <Field label={f.rate}>
            <select value={form.choice || c.choices[0].id} onChange={(e) => set("choice")(e.target.value)}>
              {c.choices.map((choice) => (
                <option key={choice.id} value={choice.id}>
                  {choice.label[lang]}
                </option>
              ))}
            </select>
          </Field>
        ) : null}
        <Money label={`${f.units} (${c.unitLabel[lang]})`} value={form.units} onChange={set("units")} />
        <Money label={`${f.actualCost} (₹)`} value={form.actual} onChange={set("actual")} />
        <Check label={f.special} checked={Boolean(form.special)} onChange={set("special")} />
        {c.volume ? <Money label={`${f.volume} (m³)`} value={form.volume} onChange={set("volume")} hint="3.4 m³ = 1 MT, or 11 m³ for ripening" /> : null}
      </>
    );
  }
  if (type === "kusum-b") {
    return (
      <>
        <Money label={`${f.benchmark} (₹)`} value={form.benchmark} onChange={set("benchmark")} />
        <Money label={`${f.tender} (₹)`} value={form.tender} onChange={set("tender")} />
        <Check
          label={lang === "te" ? "ఈశాన్యం, కొండ ప్రాంతం లేదా దీవులు (50% CFA)" : "North East, hilly region or islands (50% CFA)"}
          checked={Boolean(form.special)}
          onChange={set("special")}
        />
        <Check label={f.withState} checked={Boolean(form.withState)} onChange={set("withState")} />
      </>
    );
  }
  if (type === "kusum-a") {
    return (
      <>
        <Money label={`${f.mw} (MW)`} value={form.mw} onChange={set("mw")} />
        <Money label={f.unitsEnergy} value={form.units} onChange={set("units")} />
      </>
    );
  }
  if (type === "kusum-c") {
    return (
      <>
        <Money label={`${f.mw} (MW)`} value={form.mw} onChange={set("mw")} />
        <Money label={`${f.flsCost} (₹)`} value={form.cost} onChange={set("cost")} />
        <Check
          label={lang === "te" ? "ఈశాన్యం, కొండ ప్రాంతం లేదా దీవులు" : "North East, hilly region or islands"}
          checked={Boolean(form.special)}
          onChange={set("special")}
        />
      </>
    );
  }
  if (type === "ami-storage") {
    return (
      <>
        <Money label={`${f.capacity} (MT)`} value={form.capacity} onChange={set("capacity")} />
        <Field label={f.rate}>
          <select value={form.rateId || c.rates[0].id} onChange={(e) => set("rateId")(e.target.value)}>
            {c.rates.map((rate) => (
              <option key={rate.id} value={rate.id}>
                {rate.label[lang]}
              </option>
            ))}
          </select>
        </Field>
        <Field label={f.subsidyRate}>
          <select value={form.subId || c.subsidies[0].id} onChange={(e) => set("subId")(e.target.value)}>
            {c.subsidies.map((rate) => (
              <option key={rate.id} value={rate.id}>
                {rate.label[lang]}
              </option>
            ))}
          </select>
        </Field>
        <Check label={f.stateAgency} checked={Boolean(form.stateAgency)} onChange={set("stateAgency")} />
      </>
    );
  }
  if (type === "cold-volume") {
    return <Money label={`${f.volume} (m³)`} value={form.volume} onChange={set("volume")} />;
  }
  return null;
}

function line(label, value) {
  return { label, value };
}

function build(type, form, c) {
  const fail = { ok: false, warnings: [], schedule: [], lines: () => [], formula: () => "" };
  if (type === "aif-interest") {
    const result = calcAif(
      {
        projectCost: parsePositive(form.cost),
        promoterShare: parsePositive(form.promoter) == null ? null : parsePositive(form.promoter) / 100,
        annualRate: parsePositive(form.rate) == null ? null : parsePositive(form.rate) / 100,
        years: parsePositive(form.years),
        moratoriumYears: parsePositive(form.mora) ?? 0,
      },
      c,
    );
    if (!result.ok) return fail;
    return {
      ok: true,
      warnings: result.warnings,
      schedule: result.rows,
      formula: (copy) => copy.formulaAif,
      lines: (copy) => [
        line(copy.rows.equity, inr(result.equity)),
        line(copy.rows.loan, inr(result.loan)),
        line(copy.rows.subBase, inr(result.subventionBase)),
        line(copy.rows.totalSub, inr(result.totalSubvention)),
        line(copy.rows.totalGross, inr(result.totalGrossInterest)),
        line(copy.rows.totalNet, inr(result.totalNetInterest)),
      ],
    };
  }
  if (type === "ahidf-interest") {
    const result = calcAhidf(
      {
        projectCost: parsePositive(form.cost),
        loanShare: parsePositive(form.loan) == null ? null : parsePositive(form.loan) / 100,
        annualRate: parsePositive(form.rate) == null ? null : parsePositive(form.rate) / 100,
        years: parsePositive(form.years),
        moratoriumYears: parsePositive(form.mora) ?? 0,
      },
      c,
    );
    if (!result.ok) return fail;
    return {
      ok: true,
      warnings: result.warnings,
      schedule: result.rows,
      formula: (copy) => copy.formulaAhidf,
      lines: (copy) => [
        line(copy.rows.loan, inr(result.loan)),
        line(copy.rows.totalSub, inr(result.totalSubvention)),
      ],
    };
  }
  if (type === "pmfme-subsidy") {
    const result = calcPmfme({ plant: parsePositive(form.plant), civil: parsePositive(form.civil) }, c);
    if (!result.ok) return fail;
    return {
      ok: true,
      warnings: result.warnings,
      schedule: [],
      formula: (copy) => copy.formulaPmfme,
      lines: (copy) => [
        line(copy.rows.eligible, inr(result.eligible)),
        line(copy.rows.civilAllowed, inr(result.civilAllowed)),
        line(copy.rows.civilExcess, inr(result.civilExcess)),
        line(copy.rows.subsidy, inr(result.subsidy)),
        line(copy.rows.promoterMin, inr(result.promoterMin)),
        line(copy.rows.bank, inr(result.bankAtSanction)),
        line(copy.rows.residual, inr(result.residualAfterRelease)),
      ],
    };
  }
  if (type === "pmfme-seed") {
    const result = calcSeedCapital({ members: parsePositive(form.members) }, c);
    if (!result.ok) return fail;
    return {
      ok: true,
      warnings: result.warnings,
      schedule: [],
      formula: (copy) => copy.formulaSeed,
      lines: (copy) => [line(copy.rows.raw, inr(result.raw)), line(copy.rows.grant, inr(result.grant))],
    };
  }
  if (type === "midh-cost") {
    const choice = c.choices?.find((item) => item.id === (form.choice || c.choices[0].id));
    const constants = { ...c, normPerUnitInr: choice ? choice.normPerUnitInr : c.normPerUnitInr };
    const result = calcMidh(
      { units: parsePositive(form.units), actualCost: parsePositive(form.actual), specialArea: Boolean(form.special) },
      constants,
    );
    const volume = c.volume ? calcColdVolume({ volumeM3: parsePositive(form.volume) }, c.volume) : null;
    if (!result.ok) return fail;
    const lines = (copy) => {
      const rows = [
        line(copy.rows.rate, pct(result.rate)),
        line(copy.rows.assistedUnits, num(result.assistedUnits, 2)),
        line(copy.rows.normative, inr(result.normative)),
        line(copy.rows.considered, inr(result.considered)),
        line(copy.rows.assistance, inr(result.assistance)),
      ];
      if (volume?.ok) rows.push(line(copy.rows.mt, `${num(volume.mt, 2)} MT`));
      return rows;
    };
    return { ok: true, warnings: result.warnings, schedule: [], formula: (copy) => copy.formulaMidh, lines };
  }
  if (type === "kusum-b") {
    const result = calcKusumB(
      {
        benchmark: parsePositive(form.benchmark),
        tender: parsePositive(form.tender),
        special: Boolean(form.special),
        withState: Boolean(form.withState),
      },
      c,
    );
    if (!result.ok) return fail;
    return {
      ok: true,
      warnings: result.warnings,
      schedule: [],
      formula: (copy) => copy.formulaKusumB,
      lines: (copy) => [
        line(copy.rows.basis, inr(result.basis)),
        line(copy.rows.central, inr(result.central)),
        line(copy.rows.state, inr(result.state)),
        line(copy.rows.farmer, inr(result.farmer)),
      ],
    };
  }
  if (type === "kusum-a") {
    const result = calcKusumA({ mw: parsePositive(form.mw), units: parsePositive(form.units) }, c);
    if (!result.ok) return fail;
    return {
      ok: true,
      warnings: result.warnings,
      schedule: [],
      formula: (copy) => copy.formulaKusumA,
      lines: (copy) => [line(copy.rows.annual, inrExact(result.annual)), line(copy.rows.five, inrExact(result.fiveYear))],
    };
  }
  if (type === "kusum-c") {
    const result = calcKusumFls(
      { mw: parsePositive(form.mw), cost: parsePositive(form.cost), special: Boolean(form.special) },
      c,
    );
    if (!result.ok) return fail;
    return {
      ok: true,
      warnings: result.warnings,
      schedule: [],
      formula: (copy) => copy.formulaKusumC,
      lines: (copy) => [
        line(copy.rows.byPercent, inr(result.byPercent)),
        line(copy.rows.byStated, result.byStated == null ? "—" : inr(result.byStated)),
      ],
    };
  }
  if (type === "ami-storage") {
    const rate = c.rates.find((item) => item.id === (form.rateId || c.rates[0].id));
    const subsidy = c.subsidies.find((item) => item.id === (form.subId || c.subsidies[0].id));
    const constants = form.stateAgency ? { ...c, maxMtGeneral: c.maxMtState } : c;
    const result = calcAmi(
      { capacity: parsePositive(form.capacity), ratePerMt: rate.ratePerMt, subsidyRate: subsidy.rate },
      constants,
    );
    if (!result.ok) return fail;
    return {
      ok: true,
      warnings: result.warnings,
      schedule: [],
      formula: (copy) => copy.formulaAmi,
      lines: (copy) => {
        const rows = [line(copy.rows.normative, inr(result.normative)), line(copy.rows.subsidy, inr(result.subsidy))];
        if (result.pibIllustration != null) rows.push(line(copy.rows.pib, inr(result.pibIllustration)));
        return rows;
      },
    };
  }
  if (type === "cold-volume") {
    const result = calcColdVolume({ volumeM3: parsePositive(form.volume) }, c);
    if (!result.ok) return fail;
    return {
      ok: true,
      warnings: [],
      schedule: [],
      formula: (copy) => copy.formulaVolume,
      lines: (copy) => [line(copy.rows.mt, `${num(result.mt, 2)} MT`)],
    };
  }
  return fail;
}
