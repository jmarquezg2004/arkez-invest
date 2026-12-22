"use client";

import { useEffect, useRef, useState } from "react";
import { ArrowLeft, ArrowRight, Check, RotateCcw } from "lucide-react";
import { ddSteps, quiz, routeFor, type Answers } from "./learn-data";
import { learnHref } from "./routes";
import { useLanguage } from "./language";

export function StartQuiz() {
  const [answers, setAnswers] = useState<Answers>({});
  const [step, setStep] = useState(0);
  const { locale } = useLanguage();
  const heading = useRef<HTMLHeadingElement>(null);
  const focus = useRef(false);
  const done = step >= quiz.length;
  const result = done ? routeFor(answers) : null;
  const q = quiz[Math.min(step, quiz.length - 1)];

  useEffect(() => {
    if (focus.current) heading.current?.focus();
    focus.current = false;
  }, [step]);

  function go(next: number) { focus.current = true; setStep(next); }
  function choose(value: string) {
    setAnswers((prev) => ({ ...prev, [q.id]: value }));
    go(step + 1);
  }

  if (result) return <div className="lx-quiz" aria-live="polite">
    <p className="lx-kicker">Tu resultado</p>
    <h3 ref={heading} tabIndex={-1}>{result.route.name}</h3>
    <p className="lx-quiz-summary">{result.route.summary}</p>
    {result.notes.length > 0 && <ul className="lx-notes">{result.notes.map((n) => <li key={n}>{n}</li>)}</ul>}
    <ol className="lx-route-steps">{result.route.steps.map(([label, href], i) =>
      <li key={label}><span>{String(i + 1).padStart(2, "0")}</span><a href={learnHref(href)}>{label}</a></li>)}</ol>
    <div className="lx-quiz-actions">
      <button type="button" onClick={() => { setAnswers({}); go(0); }}><RotateCcw size={16} aria-hidden="true" />Repetir</button>
      <a href={learnHref("mapa")}>Ver el mapa completo <ArrowRight size={16} aria-hidden="true" /></a>
    </div>
    <p className="lx-fine">Resultado orientativo y educativo. No es una recomendación personalizada de inversión.</p>
  </div>;

  return <div className="lx-quiz">
    <div className="lx-progress" aria-hidden="true">{quiz.map((item, i) => <span key={item.id} data-on={i <= step} />)}</div>
    <p className="lx-kicker">{locale === "en" ? `Question ${step + 1} of ${quiz.length}` : `Pregunta ${step + 1} de ${quiz.length}`}</p>
    <h3 ref={heading} tabIndex={-1}>{q.question}</h3>
    <div className="lx-options" role="group" aria-label={q.question}>
      {q.options.map(([value, label]) => <button type="button" key={value} aria-pressed={answers[q.id] === value} onClick={() => choose(value)}>
        {answers[q.id] === value && <Check size={16} aria-hidden="true" />}{label}</button>)}
    </div>
    {step > 0 && <button type="button" className="lx-back" onClick={() => go(step - 1)}><ArrowLeft size={16} aria-hidden="true" />Anterior</button>}
  </div>;
}

export function DueDiligenceChecklist() {
  const [checked, setChecked] = useState<Record<string, boolean>>({});
  const total = ddSteps.reduce((n, s) => n + s.checks.length, 0);
  const done = Object.values(checked).filter(Boolean).length;
  const missingSteps = ddSteps.filter((s) => s.checks.some((_, i) => !checked[`${s.id}-${i}`])).length;
  const light = done === total ? "verde" : missingSteps <= 2 && done >= total - 3 ? "amarillo" : "rojo";
  const verdict = {
    verde: "Completaste las 18 verificaciones. Puedes pasar a un unboxing con un monto pequeño.",
    amarillo: "Faltan pocas verificaciones. No aportes hasta cerrarlas o entender por qué no se pueden cumplir.",
    rojo: "Aún faltan verificaciones importantes. Con esta información, no inviertas.",
  }[light];

  return <div className="lx-dd">
    <div className="lx-dd-score" data-light={light} aria-live="polite">
      <strong>{done}/{total}</strong><span>{verdict}</span>
      <button type="button" onClick={() => setChecked({})}><RotateCcw size={15} aria-hidden="true" />Reiniciar</button>
    </div>
    <ol className="lx-dd-steps">
      {ddSteps.map((s, n) => <li key={s.id} id={s.id}>
        <header><span className="lx-num">{n + 1}</span><div><h3>{s.title}</h3><p>{s.text}</p></div></header>
        <ul>{s.checks.map((c, i) => {
          const key = `${s.id}-${i}`;
          return <li key={key}><label><input type="checkbox" checked={!!checked[key]} onChange={(e) => setChecked((p) => ({ ...p, [key]: e.target.checked }))} />{c}</label></li>;
        })}</ul>
        {s.tools.length > 0 && <p className="lx-tools">Dónde verificar: {s.tools.map(([label, href], i) =>
          <span key={href}>{i > 0 && " · "}<a href={href} target="_blank" rel="noopener noreferrer">{label}</a></span>)}</p>}
        {s.id === "activo" && <p className="lx-tools"><a href={learnHref("mapa")}>Abrir el mapa de inversiones</a></p>}
        <p className="lx-red"><strong>Señal de alerta:</strong> {s.red}</p>
      </li>)}
    </ol>
  </div>;
}
