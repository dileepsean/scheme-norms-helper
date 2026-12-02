import { useCallback, useMemo, useState } from "react";
import { ui } from "../i18n.js";
import { t, normValueText } from "../lib/format.js";
import { downloadMarkdown, downloadPdf } from "../lib/export.js";
import Calculator from "./Calculator.jsx";

const TABS = ["checklist", "calculator", "norms", "documents"];

export default function Desk({ data, scheme, project, projects, onProject, lang, checks, onToggle, onClear }) {
  const copy = ui[lang];
  const [tab, setTab] = useState("checklist");
  const [lines, setLines] = useState([]);
  const onLines = useCallback((next) => setLines(next), []);

  const eligibility = useMemo(
    () => [...scheme.eligibility, ...project.eligibility],
    [scheme, project],
  );
  const documents = useMemo(
    () => [...(scheme.documents || []), ...(project.documents || [])],
    [scheme, project],
  );
  const norms = useMemo(() => [...(scheme.norms || []), ...(project.norms || [])], [scheme, project]);
  const ticked = eligibility.filter((item) => checks[key(scheme, project, item.id)]).length;

  const payload = { data, scheme, project, lang, checks, resultLines: lines };

  return (
    <section className="desk">
      <header className="desk-head">
        <p className="eyebrow">{scheme.abbr}</p>
        <h2>{t(scheme.name, lang)}</h2>
        <p className="lede">{t(scheme.summary, lang)}</p>
        <p className="window">{t(scheme.window, lang)}</p>
        <p className="links">
          <a href={scheme.portal} target="_blank" rel="noreferrer">
            {copy.portal}
          </a>
          <a href={scheme.guideline.url} target="_blank" rel="noreferrer">
            {copy.guideline}: {scheme.guideline.title}
          </a>
        </p>
      </header>

      <div className="projects" role="tablist" aria-label={t(scheme.name, lang)}>
        {projects.map((item) => (
          <button
            key={item.id}
            type="button"
            role="tab"
            aria-selected={item.id === project.id}
            className={item.id === project.id ? "on" : ""}
            onClick={() => {
              onProject(item.id);
              setTab("checklist");
            }}
          >
            {t(item.name, lang)}
          </button>
        ))}
      </div>
      <p className="blurb">{t(project.blurb, lang)}</p>

      <div className="tabs" role="tablist">
        {TABS.map((id) => (
          <button key={id} type="button" role="tab" aria-selected={tab === id} className={tab === id ? "on" : ""} onClick={() => setTab(id)}>
            {copy[id]}
          </button>
        ))}
      </div>

      {tab === "checklist" ? (
        <div className="panel">
          <div className="panel-bar">
            <p>
              {ticked} {copy.of} {eligibility.length} {copy.marked}
            </p>
            <button type="button" className="text" onClick={onClear}>
              {copy.reset}
            </button>
          </div>
          <ul className="ticks">
            {eligibility.map((item) => {
              const id = key(scheme, project, item.id);
              return (
                <li key={item.id}>
                  <label>
                    <input type="checkbox" checked={Boolean(checks[id])} onChange={() => onToggle(id)} />
                    <span>{t(item.text, lang)}</span>
                  </label>
                </li>
              );
            })}
          </ul>
        </div>
      ) : null}

      {tab === "calculator" ? (
        <div className="panel">
          <Calculator key={project.id} project={project} lang={lang} onLines={onLines} />
        </div>
      ) : null}

      {tab === "norms" ? (
        <div className="panel">
          <ul className="norms">
            {norms.map((norm) => (
              <li key={norm.id} className={`norm ${norm.status}`}>
                <div className="norm-top">
                  <h3>{t(norm.parameter, lang)}</h3>
                  <span className={`badge ${norm.status}`}>{copy.status[norm.status]}</span>
                </div>
                <p className="value">
                  {normValueText(norm, lang)}
                  {norm.status !== "unverified" && t(norm.unit, lang) ? <small> {t(norm.unit, lang)}</small> : null}
                </p>
                {norm.applicability ? <p>{t(norm.applicability, lang)}</p> : null}
                {norm.note ? <p className="note">{t(norm.note, lang)}</p> : null}
                <p className="meta">
                  <span>{copy.statusHint[norm.status]}</span>
                  <a href={norm.sourceUrl} target="_blank" rel="noreferrer">
                    {norm.sourceTitle}
                  </a>
                  <span>
                    {copy.verifiedOn} {norm.lastVerified}
                  </span>
                </p>
              </li>
            ))}
          </ul>
        </div>
      ) : null}

      {tab === "documents" ? (
        <div className="panel">
          <ul className="ticks">
            {documents.map((doc) => {
              const id = key(scheme, project, `doc/${doc.id}`);
              return (
                <li key={doc.id}>
                  <label>
                    <input type="checkbox" checked={Boolean(checks[id])} onChange={() => onToggle(id)} />
                    <span>
                      <em className={doc.status === "confirm" ? "confirm" : "stated"}>
                        {doc.status === "confirm" ? copy.confirm : copy.stated}
                      </em>
                      {t(doc.text, lang)}
                    </span>
                  </label>
                </li>
              );
            })}
          </ul>
        </div>
      ) : null}

      <div className="export">
        <button type="button" onClick={() => downloadMarkdown(payload)}>
          {copy.downloadMd}
        </button>
        <button type="button" onClick={() => downloadPdf(payload)}>
          {copy.downloadPdf}
        </button>
        <button type="button" className="ghost" onClick={() => window.print()}>
          {copy.print}
        </button>
        <p>{copy.pdfNote}</p>
      </div>
    </section>
  );
}

function key(scheme, project, id) {
  return `${scheme.id}/${project.id}/${id}`;
}
