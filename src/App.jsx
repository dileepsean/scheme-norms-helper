import { useEffect, useMemo, useState } from "react";
import data from "./data/norms.json";
import { ui } from "./i18n.js";
import { t } from "./lib/format.js";
import { collectNorms } from "./lib/validate.js";
import Desk from "./components/Desk.jsx";

const CHECKS_KEY = "aigri-checks";

export default function App() {
  const [lang, setLang] = useState(() => localStorage.getItem("aigri-lang") || "en");
  const [schemeId, setSchemeId] = useState(null);
  const [projectId, setProjectId] = useState(null);
  const [page, setPage] = useState("home");
  const [checks, setChecks] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem(CHECKS_KEY) || "{}");
    } catch {
      return {};
    }
  });

  useEffect(() => {
    localStorage.setItem("aigri-lang", lang);
    document.documentElement.lang = lang === "te" ? "te" : "en";
    document.title = lang === "te" ? "ఐగ్రి పథక డెస్క్" : "AiGri Scheme Desk";
  }, [lang]);

  useEffect(() => {
    localStorage.setItem(CHECKS_KEY, JSON.stringify(checks));
  }, [checks]);

  const copy = ui[lang];
  const scheme = data.schemes.find((item) => item.id === schemeId) || null;
  const project = scheme?.projectTypes.find((item) => item.id === projectId) || scheme?.projectTypes[0] || null;
  const counts = useMemo(() => countNorms(data), []);

  function openScheme(id) {
    const next = data.schemes.find((item) => item.id === id);
    setSchemeId(id);
    setProjectId(next.projectTypes[0].id);
    setPage("desk");
  }

  function toggle(id) {
    setChecks((prev) => ({ ...prev, [id]: !prev[id] }));
  }

  function clearProject() {
    if (!scheme || !project) return;
    const prefix = `${scheme.id}/${project.id}/`;
    setChecks((prev) => {
      const next = { ...prev };
      Object.keys(next).forEach((key) => {
        if (key.startsWith(prefix)) delete next[key];
      });
      return next;
    });
  }

  return (
    <>
      <a className="skip" href="#content">
        {lang === "te" ? "విషయానికి వెళ్లండి" : "Skip to content"}
      </a>
      <header className="mast">
        <div className="mast-inner">
          <div>
            <p className="brand">
              <span className="mark" aria-hidden="true" />
              {t(data.meta.title, lang)}
            </p>
            <p className="kicker">{copy.kicker}</p>
          </div>
          <div className="mast-actions">
            <button type="button" className="lang" onClick={() => setLang(lang === "en" ? "te" : "en")}>
              {copy.otherLang}
            </button>
            <button type="button" className="text" onClick={() => setPage(page === "sources" ? "home" : "sources")}>
              {copy.sources}
            </button>
          </div>
        </div>
      </header>

      <main id="content">
        {page === "sources" ? (
          <Sources data={data} lang={lang} copy={copy} onBack={() => setPage(scheme ? "desk" : "home")} />
        ) : null}
        {page === "home" ? (
          <Home data={data} copy={copy} lang={lang} counts={counts} onOpen={openScheme} onSources={() => setPage("sources")} />
        ) : null}
        {page === "desk" && scheme && project ? (
          <div className="wrap">
            <button type="button" className="text back" onClick={() => setPage("home")}>
              ← {copy.back}
            </button>
            <Desk
              data={data}
              scheme={scheme}
              project={project}
              projects={scheme.projectTypes}
              onProject={setProjectId}
              lang={lang}
              checks={checks}
              onToggle={toggle}
              onClear={clearProject}
            />
          </div>
        ) : null}
      </main>

      <footer className="colophon">
        <p>
          {copy.ownerLine}.{" "}
          <a href={data.meta.orgUrl}>{data.meta.org}</a>
        </p>
        <p>{copy.separate}</p>
        <p className="fine">{copy.disclaimer}</p>
      </footer>
    </>
  );
}

function Home({ data, copy, lang, counts, onOpen, onSources }) {
  return (
    <div className="wrap">
      <section className="hero">
        <p className="eyebrow">{copy.ownerLine}</p>
        <h1>{t(data.meta.tagline, lang)}</h1>
        <p className="hero-note">{copy.separate}</p>
      </section>

      <section className="steps" aria-label={copy.how}>
        <h2>{copy.how}</h2>
        <ol>
          <li>{copy.step1}</li>
          <li>{copy.step2}</li>
          <li>{copy.step3}</li>
        </ol>
      </section>

      <section>
        <div className="section-row">
          <h2>{copy.schemes}</h2>
          <button type="button" className="text" onClick={onSources}>
            {counts.unverified} · {copy.status.unverified}
          </button>
        </div>
        <ul className="cards">
          {data.schemes.map((scheme) => {
            const unverified = (scheme.norms || []).filter((norm) => norm.status === "unverified").length
              + scheme.projectTypes.reduce(
                (sum, project) => sum + (project.norms || []).filter((norm) => norm.status === "unverified").length,
                0,
              );
            return (
              <li key={scheme.id}>
                <article className="card">
                  <p className="abbr">{scheme.abbr}</p>
                  <h3>{t(scheme.name, lang)}</h3>
                  <p>{t(scheme.headline, lang)}</p>
                  <p className="card-meta">
                    {t(scheme.ministry, lang)}
                    {unverified ? ` · ${unverified} ${copy.status.unverified}` : ""}
                  </p>
                  <button type="button" onClick={() => onOpen(scheme.id)}>
                    {copy.open}
                  </button>
                </article>
              </li>
            );
          })}
        </ul>
      </section>
    </div>
  );
}

function Sources({ data, lang, copy, onBack }) {
  const rows = collectNorms(data);
  const groups = ["unverified", "historical", "model-scheme", "verified"];
  return (
    <div className="wrap sources">
      <button type="button" className="text back" onClick={onBack}>
        ← {copy.back}
      </button>
      <h1>{copy.sources}</h1>
      <p className="lede">
        {lang === "te"
          ? `చివరి సమీక్ష ${data.meta.lastReviewed}. ప్రతి వరుసకు మూలం మరియు తేదీ ఉంది.`
          : `Last reviewed ${data.meta.lastReviewed}. Every row has a source and a date.`}
      </p>
      {groups.map((status) => {
        const items = rows.filter((row) => row.norm.status === status);
        if (!items.length) return null;
        return (
          <section key={status}>
            <h2>
              {copy.status[status]} <span>{items.length}</span>
            </h2>
            <ul className="source-list">
              {items.map(({ scheme, project, norm }) => (
                <li key={norm.id}>
                  <strong>{t(norm.parameter, lang)}</strong>
                  <span>
                    {scheme}
                    {project ? ` / ${project}` : ""} · {norm.lastVerified}
                  </span>
                  <a href={norm.sourceUrl} target="_blank" rel="noreferrer">
                    {norm.sourceTitle}
                  </a>
                </li>
              ))}
            </ul>
          </section>
        );
      })}
    </div>
  );
}

function countNorms(dataset) {
  const rows = collectNorms(dataset);
  return {
    total: rows.length,
    unverified: rows.filter((row) => row.norm.status === "unverified").length,
  };
}
