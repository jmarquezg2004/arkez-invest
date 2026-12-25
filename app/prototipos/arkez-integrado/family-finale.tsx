"use client";

import type { ReactNode } from "react";
import { avatars, badges, floors, levelNames, perfect, pointsFor, studies, topStars, type Text } from "./family-tower-data";
import { bestOf, pointsOf, rankOf, starsTotal, wealthOf, weakest, type Mark, type Tower } from "./family-tower-logic";
import { learnHref } from "./routes";

const T = (es: string, en: string): Text => ({ es, en });
const nameOf = (id: string) => avatars.find((a) => a.id === id)!.name;
const paint = ["#f2b632", "#e8604c", "#2fb7b0", "#8a6ff0", "#ff8fb8", "#8dff7a"];

/** Lluvia de confeti sobre toda la página. Con movimiento reducido no aparece (lo decide el CSS). */
export function Confetti() {
  return <div className="tw-confetti" aria-hidden="true">{Array.from({ length: 110 }, (_, i) => <i key={i} style={{ left: `${(i * 37.7) % 100}%`, background: paint[i % paint.length], animationDelay: `${(i * 0.173) % 5}s`, animationDuration: `${3.2 + (i * 0.61) % 2.6}s`, width: `${7 + i % 5}px`, height: `${11 + (i * 3) % 8}px` }} />)}</div>;
}

/** El gran final: récord explicado, mejores decisiones, clasificación de este equipo y qué estudiar después. */
export function Finale({ game, ranking, counts, sample, t, face }: { game: Tower; ranking: readonly Mark[]; counts: boolean; sample: boolean; t: (x: Text) => string; face(id: string): ReactNode }) {
  const list = ranking.filter((m) => m.mode === game.mode), weak = weakest(game.players), grown = game.mode === "adults", n = (x: number) => x.toLocaleString(t(T("es-CO", "en-US")));
  const mine = new Set(counts ? game.players.map((p) => { const total = pointsOf(p).total; return list.findIndex((m) => m.avatar === p.avatar && m.points === total); }) : []);
  const young = <div key="young"><h5>{t(T("Para niños y adolescentes", "For kids and teens"))}</h5><ul>{weak.map((f) => <li key={f}><b>{t(studies[f].topic)}.</b> {t(game.mode === "kids" ? studies[f].kids : studies[f].teens)}</li>)}</ul></div>;
  const old = <div key="old"><h5>{t(T("Para adultos", "For adults"))}</h5><ul>{weak.map((f) => <li key={f}><b>{t(studies[f].topic)}.</b> {t(studies[f].adults)} <a href={learnHref(studies[f].link)}>{t(studies[f].page)}</a></li>)}</ul></div>;
  return <section className="tw-finale" id="final" aria-labelledby="tw-finale-title">
    <h3 id="tw-finale-title" tabIndex={-1}>{t(T("El récord de tu torre", "Your tower's record"))}</h3>
    {sample && <p className="tw-route-note"><b>{t(T("Partida de ejemplo: estos números no son tuyos.", "Sample game: these numbers are not yours."))}</b></p>}
    <ul className="tw-records">{game.players.map((p) => { const points = pointsOf(p), rank = rankOf(p), best = bestOf(p); return <li key={p.avatar}>
      <p className="tw-record-who">{face(p.avatar)} <b>{nameOf(p.avatar)}</b> <span>{rank.icon} {t(rank.name)}</span></p>
      <p className="tw-record-total"><b>{n(points.total)}</b> {t(T("puntos", "points"))}</p>
      <p className="tw-of"><i style={{ width: `${Math.min(100, points.total / perfect[game.mode] * 100)}%` }} /></p>
      <p className="tw-fine">{t(T(`Una torre casi perfecta en este nivel ronda los ${n(perfect[game.mode])} puntos.`, `A nearly perfect tower at this level is around ${n(perfect[game.mode])} points.`))}</p>
      <dl>
        <dt>💰 {t(T("Dinero ganado en los retos", "Money earned in challenges"))}: ${n(p.won)} × {pointsFor.money}</dt><dd>{n(points.money)}</dd>
        <dt>⭐ {t(T("Estrellas", "Stars"))}: {starsTotal(p)} {t(T("de", "of"))} {topStars} × {pointsFor.star}</dt><dd>{n(points.stars)}</dd>
        <dt>🎢 {t(T("Monedas de los viajes", "Coins from the rides"))}: ${n(p.railCoins)} × {pointsFor.ride}</dt><dd>{n(points.ride)}</dd>
        {points.key > 0 && <><dt>🗝️ {t(T("Usaste la llave: es un atajo", "You used the key: it's a shortcut"))}</dt><dd>−{n(points.key)}</dd></>}
      </dl>
      <p>🏗️ {t(T("Todo lo que juntaste en la torre", "Everything you built up in the tower"))}: <b>${n(wealthOf(p))}</b></p>
      <p><b>{t(T("Tus mejores decisiones al ahorrar e invertir", "Your best saving and investing decisions"))}</b></p>
      <ul className="tw-medals">{best.map((id) => <li key={id} title={t(badges[id].text)}><span aria-hidden="true">{badges[id].icon}</span> {t(badges[id].name)}</li>)}</ul>
    </li>; })}</ul>
    <div className="tw-finale-two">
      <div><h4>🏆 {t(T("Clasificación", "Ranking"))} · {t(levelNames[game.mode])}</h4>
        {list.length ? <ol className="tw-ranking">{list.slice(0, 5).map((m, i) => <li key={i} data-mine={mine.has(i) || undefined}><b>{i + 1}</b> {face(m.avatar)} <span>{nameOf(m.avatar)}{mine.has(i) && <em> · {t(i ? T("esta partida", "this game") : T("¡nuevo récord!", "new record!"))}</em>}</span> <small>⭐ {m.stars}</small> <b>{n(m.points)}</b></li>)}</ol>
          : <p>{t(T("Todavía no hay partidas completas en este nivel. ¡La primera marca puede ser tuya!", "No complete games at this level yet. The first mark could be yours!"))}</p>}
        <p className="tw-fine">{t(counts ? T("La tabla vive solo en este equipo: guarda avatar, nivel, puntos y estrellas.", "The table lives only on this device: it keeps avatar, level, points and stars.") : T("Entraste por un enlace directo: esta partida no cuenta para la tabla.", "You came in through a direct link: this game doesn't count for the table."))}</p></div>
      <div className="tw-study"><h4>📚 {t(T("Para seguir creciendo", "Keep growing"))}</h4>
        <p>{t(T("Según los pisos donde quedaron menos estrellas:", "Based on the floors with the fewest stars:"))} {weak.map((f) => t(floors[f].name).split(" · ")[1]).join(", ")}.</p>
        <div className="tw-study-two">{grown ? [old, young] : [young, old]}</div></div>
    </div>
  </section>;
}
