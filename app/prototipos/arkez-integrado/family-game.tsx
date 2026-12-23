"use client";

import { useEffect, useState } from "react";
import { useLanguage } from "./language";
import {
  allowance, bankRate, board, businesses, cards, goals, marketDie, tokenColors,
  type Card, type Mode, type Text,
} from "./family-game-data";

type Player = {
  name: string; color: string; goal: string; pos: number;
  cash: number; bank: number; fund: number; owned: string[]; paused: string[];
  stars: number; interest: number; income: number; treats: number; shocks: number;
};
type Pending =
  | { type: "business"; id: string }
  | { type: "treat" }
  | { type: "card"; card: Card };
type Game = {
  mode: Mode; players: Player[]; turn: number; die: number | null; round: number;
  pending: Pending | null; log: Text[]; winner: number | null; market: number | null;
};

const storageKey = "arkez-ciudad-ahorro";
const T = (es: string, en: string): Text => ({ es, en });
const total = (p: Player) => p.cash + p.bank + p.fund;
const goalOf = (p: Player) => goals.find((g) => g.id === p.goal) ?? goals[0];

/** Casilla → posición en una cuadrícula de 6×6 (solo el borde). */
function cell(index: number) {
  if (index <= 5) return { row: 1, col: index + 1 };
  if (index <= 9) return { row: index - 4, col: 6 };
  if (index <= 15) return { row: 6, col: 6 - (index - 10) };
  return { row: 6 - (index - 15), col: 1 };
}

/** Paga primero con efectivo, luego con el banco y al final con el fondo. Nadie queda en negativo. */
function pay(p: Player, amount: number) {
  let due = amount;
  for (const key of ["cash", "bank", "fund"] as const) {
    const take = Math.min(p[key], due);
    p[key] -= take;
    due -= take;
  }
  return amount - due;
}

function payday(g: Game, p: Player) {
  const log: Text[] = [];
  p.cash += allowance;
  const interest = p.bank > 0 ? Math.max(1, Math.round(p.bank * bankRate)) : 0;
  p.bank += interest;
  p.interest += interest;
  log.push(T(`Día de pago: +$${allowance} de mesada${interest ? ` y +$${interest} de intereses del banco` : ""}.`,
    `Payday: +$${allowance} allowance${interest ? ` and +$${interest} bank interest` : ""}.`));
  for (const id of p.owned) {
    const b = businesses.find((item) => item.id === id)!;
    if (p.paused.includes(id)) { log.push(T(`${b.icon} ${b.name.es} no vendió esta vez.`, `${b.icon} ${b.name.en} sold nothing this time.`)); continue; }
    if (Math.random() < 1 / 6) { log.push(T(`${b.icon} ${b.name.es} tuvo un mal mes: $0.`, `${b.icon} ${b.name.en} had a bad month: $0.`)); continue; }
    p.cash += b.pays;
    p.income += b.pays;
    log.push(T(`${b.icon} ${b.name.es} pagó $${b.pays}.`, `${b.icon} ${b.name.en} paid $${b.pays}.`));
  }
  p.paused = [];
  if (g.mode === "teens" && p.fund > 0) {
    const change = marketDie[Math.floor(Math.random() * marketDie.length)];
    const delta = Math.round(p.fund * change / 100);
    p.fund = Math.max(0, p.fund + delta);
    g.market = change;
    log.push(T(`Fondo de la ciudad: ${change > 0 ? "+" : ""}${change} % (${delta >= 0 ? "+" : "−"}$${Math.abs(delta)}).`,
      `City fund: ${change > 0 ? "+" : ""}${change}% (${delta >= 0 ? "+" : "−"}$${Math.abs(delta)}).`));
  }
  return log;
}

function newGame(mode: Mode, players: { name: string; goal: string }[]): Game {
  return {
    mode, turn: 0, die: null, round: 1, pending: null, winner: null, market: null,
    log: [T("¡Empieza el juego! Tira el dado.", "The game begins! Roll the die.")],
    players: players.map((p, i) => ({
      name: p.name, goal: p.goal, color: tokenColors[i], pos: 0,
      cash: 15, bank: 0, fund: 0, owned: [], paused: [], stars: 0, interest: 0, income: 0, treats: 0, shocks: 0,
    })),
  };
}

export function FamilyGame() {
  const { locale } = useLanguage();
  const t = (x: Text) => x[locale];
  const [game, setGame] = useState<Game | null>(null);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    try {
      const saved = localStorage.getItem(storageKey);
      if (saved) setGame(JSON.parse(saved));
    } catch {}
    setReady(true);
  }, []);
  useEffect(() => {
    if (!ready) return;
    try { if (game) localStorage.setItem(storageKey, JSON.stringify(game)); else localStorage.removeItem(storageKey); } catch {}
  }, [game, ready]);

  if (!ready) return <div className="fg" data-arkez-localized aria-busy="true" />;
  if (!game) return <div className="fg" data-arkez-localized><Setup t={t} locale={locale} onStart={setGame} /></div>;

  const update = (change: (g: Game) => void) => setGame((current) => {
    if (!current) return current;
    const next: Game = structuredClone(current);
    change(next);
    next.log = next.log.slice(-8);
    return next;
  });
  const player = game.players[game.turn];

  function finishTurn(g: Game) {
    const p = g.players[g.turn];
    if (total(p) >= goalOf(p).cost) {
      g.winner = g.turn;
      g.log.push(T(`🎉 ${p.name} juntó $${goalOf(p).cost} y compró su ${goalOf(p).name.es.toLowerCase()}.`,
        `🎉 ${p.name} saved $${goalOf(p).cost} and bought their ${goalOf(p).name.en.toLowerCase()}.`));
      return;
    }
    g.turn = (g.turn + 1) % g.players.length;
    if (g.turn === 0) g.round += 1;
  }

  function roll() {
    update((g) => {
      const p = g.players[g.turn];
      const die = 1 + Math.floor(Math.random() * 6);
      g.die = die;
      g.market = null;
      const from = p.pos;
      p.pos = (p.pos + die) % board.length;
      g.log.push(T(`${p.name} sacó ${die}.`, `${p.name} rolled ${die}.`));
      if (p.pos < from || p.pos === 0) g.log.push(...payday(g, p));
      const square = board[p.pos];
      if (square.kind === "business") {
        const id = square.business!;
        const owner = g.players.findIndex((other) => other.owned.includes(id));
        const b = businesses.find((item) => item.id === id)!;
        if (owner === -1) { g.pending = { type: "business", id }; return; }
        g.log.push(owner === g.turn
          ? T(`Visitas tu ${b.name.es.toLowerCase()}. Todo en orden.`, `You visit your ${b.name.en.toLowerCase()}. All good.`)
          : T(`Compras algo en el negocio de ${g.players[owner].name}. Buen vecino.`, `You shop at ${g.players[owner].name}'s business. Good neighbor.`));
      } else if (square.kind === "event") {
        const deck = cards.filter((c) => g.mode === "teens" || !c.teens);
        const card = deck[Math.floor(Math.random() * deck.length)];
        if (card.choice) { g.pending = { type: "card", card }; return; }
        applyCard(g, p, card);
      } else if (square.kind === "treat") { g.pending = { type: "treat" }; return; }
      else if (square.kind === "work") { p.cash += 5; g.log.push(T("Trabajo extra: +$5.", "Extra job: +$5.")); }
      else if (square.kind === "bank") g.log.push(T(`Banco: lo que guardas aquí gana ${bankRate * 100} % en cada día de pago.`, `Bank: what you keep here earns ${bankRate * 100}% every payday.`));
      else if (square.kind === "market") g.log.push(g.mode === "teens"
        ? T("Mercado: el Fondo de la ciudad sube o baja en cada día de pago. Nadie sabe cuánto.", "Market: the City fund goes up or down every payday. Nobody knows how much.")
        : T("Feria del mercado: miras, no compras.", "Market fair: you look, you don't buy."));
      else if (square.kind === "rest") g.log.push(T("Día de parque: descansar también es gratis.", "Park day: resting is free too."));
      finishTurn(g);
    });
  }

  function applyCard(g: Game, p: Player, card: Card) {
    g.log.push(T(`✉️ ${card.title.es}: ${card.text.es}`, `✉️ ${card.title.en}: ${card.text.en}`));
    if (card.amount && card.amount > 0) p.cash += card.amount;
    if (card.amount && card.amount < 0) {
      const paid = pay(p, -card.amount);
      p.shocks += 1;
      if (paid < -card.amount) g.log.push(T(`Solo alcanzó para $${paid}. Sin colchón, la sorpresa duele más.`, `Only $${paid} was available. Without a cushion, surprises hurt more.`));
    }
    if (card.businessPause && p.owned.includes(card.businessPause)) p.paused.push(card.businessPause);
    g.log.push(T(`💬 ${card.talk.es}`, `💬 ${card.talk.en}`));
  }

  function decide(accept: boolean) {
    update((g) => {
      const p = g.players[g.turn];
      const pending = g.pending;
      g.pending = null;
      if (!pending) return;
      if (pending.type === "business") {
        const b = businesses.find((item) => item.id === pending.id)!;
        if (accept) {
          p.cash -= b.cost;
          p.owned.push(b.id);
          g.log.push(T(`${p.name} abrió ${b.name.es.toLowerCase()}: pagará $${b.pays} en cada día de pago.`, `${p.name} opened the ${b.name.en.toLowerCase()}: it pays $${b.pays} every payday.`));
        } else g.log.push(T("Decidiste no invertir esta vez.", "You decided not to invest this time."));
      } else if (pending.type === "treat") {
        if (accept) { pay(p, 5); p.stars += 1; p.treats += 5; g.log.push(T("🍦 Te diste un gusto: −$5 y +1 ⭐.", "🍦 You treated yourself: −$5 and +1 ⭐.")); }
        else g.log.push(T("Guardaste los $5. Tu meta está más cerca.", "You kept the $5. Your goal is closer."));
      } else {
        const { card } = pending;
        g.log.push(T(`✉️ ${card.title.es}`, `✉️ ${card.title.en}`));
        if (accept && card.choice) {
          pay(p, -card.choice.yesAmount);
          if (card.choice.yesStar) { p.stars += 1; p.treats += -card.choice.yesAmount; }
          if (card.id === "estafa") g.log.push(T("El perfil desapareció con los $10. Era una estafa.", "The profile vanished with the $10. It was a scam."));
          else g.log.push(T(`Compraste: −$${-card.choice.yesAmount}${card.choice.yesStar ? " y +1 ⭐" : ""}.`, `You bought it: −$${-card.choice.yesAmount}${card.choice.yesStar ? " and +1 ⭐" : ""}.`));
        } else g.log.push(T("Dijiste que no. Bien pensado.", "You said no. Well thought out."));
        g.log.push(T(`💬 ${card.talk.es}`, `💬 ${card.talk.en}`));
      }
      finishTurn(g);
    });
  }

  const move = (key: "bank" | "fund", amount: number) => update((g) => {
    const p = g.players[g.turn];
    if (amount > 0 && p.cash >= amount) { p.cash -= amount; p[key] += amount; }
    if (amount < 0 && p[key] >= -amount) { p[key] += amount; p.cash -= amount; }
  });

  const square = board[player.pos];
  const pending = game.pending;
  const winner = game.winner === null ? null : game.players[game.winner];

  return <div className="fg" data-arkez-localized>
    <div className="fg-layout">
      <div className="fg-board" role="img" aria-label={t(T("Tablero de La Ciudad del Ahorro", "Savings City board"))}>
        {board.map((sq, index) => {
          const { row, col } = cell(index);
          const owner = sq.business ? game.players.find((p) => p.owned.includes(sq.business!)) : undefined;
          return <div key={index} className={`fg-square fg-${sq.kind}`} style={{ gridRow: row, gridColumn: col, ...(owner && { boxShadow: `inset 0 0 0 3px ${owner.color}` }) }}>
            <span className="fg-icon" aria-hidden="true">{sq.icon}</span>
            <span className="fg-label">{t(sq.label)}</span>
            {sq.business && <span className="fg-price">${businesses.find((b) => b.id === sq.business)!.cost}</span>}
            <span className="fg-tokens">{game.players.map((p, i) => p.pos === index &&
              <i key={i} style={{ background: p.color }} title={p.name}>{p.name.slice(0, 1).toUpperCase()}</i>)}</span>
          </div>;
        })}
        <div className="fg-center">
          <p className="fg-title">{t(T("La Ciudad del Ahorro", "Savings City"))}</p>
          <div className="fg-die" aria-live="polite">{game.die ? ["⚀", "⚁", "⚂", "⚃", "⚄", "⚅"][game.die - 1] : "🎲"}</div>
          <p className="fg-round">{t(T(`Vuelta ${game.round}`, `Round ${game.round}`))}</p>
        </div>
      </div>

      <aside className="fg-panel">
        {winner ? <Summary game={game} t={t} onRestart={() => setGame(null)} /> : <>
          <div className="fg-turn" style={{ borderColor: player.color }}>
            <p className="fg-kicker">{t(T("Turno de", "Turn"))}</p>
            <h2 style={{ color: player.color }}>{player.name}</h2>
            <p>{t(T("Está en", "Is on"))}: <strong>{square.icon} {t(square.label)}</strong></p>
          </div>

          {pending ? <div className="fg-decision" role="dialog" aria-live="polite">
            {pending.type === "business" && (() => {
              const b = businesses.find((item) => item.id === pending.id)!;
              const can = player.cash >= b.cost;
              return <>
                <h3>{b.icon} {t(b.name)}</h3>
                <p>{t(T(`Cuesta $${b.cost} en efectivo y paga $${b.pays} en cada día de pago (a veces tiene un mal mes).`,
                  `Costs $${b.cost} in cash and pays $${b.pays} every payday (sometimes it has a bad month).`))}</p>
                {!can && <p className="fg-note">{t(T(`Tienes $${player.cash} en efectivo. Saca dinero del banco antes si quieres comprarlo.`, `You have $${player.cash} in cash. Withdraw from the bank first if you want it.`))}</p>}
                <div className="fg-actions">
                  <button type="button" disabled={!can} onClick={() => decide(true)}>{t(T("Abrir el negocio", "Open the business"))}</button>
                  <button type="button" className="fg-ghost" onClick={() => decide(false)}>{t(T("Ahora no", "Not now"))}</button>
                </div>
              </>;
            })()}
            {pending.type === "treat" && <>
              <h3>🍦 {t(T("Antojo", "Treat"))}</h3>
              <p>{t(T("¿Gastas $5 en un helado? Ganas una estrella de diversión, pero te alejas de tu meta.", "Spend $5 on ice cream? You earn a fun star, but move away from your goal."))}</p>
              <div className="fg-actions">
                <button type="button" onClick={() => decide(true)}>{t(T("Comprar ($5)", "Buy ($5)"))}</button>
                <button type="button" className="fg-ghost" onClick={() => decide(false)}>{t(T("Guardar", "Save it"))}</button>
              </div>
            </>}
            {pending.type === "card" && pending.card.choice && <>
              <h3>✉️ {t(pending.card.title)}</h3>
              <p>{t(pending.card.text)}</p>
              <div className="fg-actions">
                <button type="button" onClick={() => decide(true)}>{t(pending.card.choice.yes)}</button>
                <button type="button" className="fg-ghost" onClick={() => decide(false)}>{t(pending.card.choice.no)}</button>
              </div>
            </>}
          </div> : <>
            <div className="fg-money">
              <p className="fg-kicker">{t(T("Mover dinero antes de tirar", "Move money before rolling"))}</p>
              <div className="fg-move">
                <span>🏦 {t(T("Banco", "Bank"))} <small>+{bankRate * 100} %</small></span>
                <button type="button" disabled={player.cash < 5} onClick={() => move("bank", 5)}>{t(T("Guardar $5", "Save $5"))}</button>
                <button type="button" className="fg-ghost" disabled={player.bank < 5} onClick={() => move("bank", -5)}>{t(T("Sacar $5", "Take $5"))}</button>
              </div>
              {game.mode === "teens" && <div className="fg-move">
                <span>📈 {t(T("Fondo de la ciudad", "City fund"))} <small>±</small></span>
                <button type="button" disabled={player.cash < 5} onClick={() => move("fund", 5)}>{t(T("Invertir $5", "Invest $5"))}</button>
                <button type="button" className="fg-ghost" disabled={player.fund < 5} onClick={() => move("fund", -5)}>{t(T("Vender $5", "Sell $5"))}</button>
              </div>}
            </div>
            <button type="button" className="fg-roll" onClick={roll}>🎲 {t(T("Tirar el dado", "Roll the die"))}</button>
          </>}

          <ul className="fg-players">
            {game.players.map((p, i) => {
              const goal = goalOf(p);
              const progress = Math.min(100, Math.round(total(p) / goal.cost * 100));
              return <li key={i} className={i === game.turn ? "fg-active" : undefined}>
                <div className="fg-player-head"><i style={{ background: p.color }} aria-hidden="true" /> <strong>{p.name}</strong>
                  <span>{goal.icon} ${total(p)} / ${goal.cost}</span></div>
                <div className="fg-bar" role="progressbar" aria-valuenow={progress} aria-valuemin={0} aria-valuemax={100}
                  aria-label={t(T(`Avance hacia ${goal.name.es}`, `Progress toward ${goal.name.en}`))}>
                  <b style={{ width: progress + "%", background: p.color }} /></div>
                <small>💵 ${p.cash} · 🏦 ${p.bank}{game.mode === "teens" ? ` · 📈 $${p.fund}` : ""} · {p.owned.map((id) => businesses.find((b) => b.id === id)!.icon).join(" ")}{p.stars ? ` · ${"⭐".repeat(Math.min(p.stars, 5))}` : ""}</small>
              </li>;
            })}
          </ul>

          <ol className="fg-log" aria-live="polite">{[...game.log].reverse().map((line, i) => <li key={game.log.length - i}>{t(line)}</li>)}</ol>
          <button type="button" className="fg-link" onClick={() => setGame(null)}>{t(T("Terminar y empezar otra partida", "End and start a new game"))}</button>
        </>}
      </aside>
    </div>
  </div>;
}

function Setup({ t, locale, onStart }: { t: (x: Text) => string; locale: "es" | "en"; onStart: (g: Game) => void }) {
  const [mode, setMode] = useState<Mode>("kids");
  const [count, setCount] = useState(2);
  const [names, setNames] = useState(["", "", "", ""]);
  const [chosen, setChosen] = useState(["bici", "bici", "bici", "bici"]);
  return <form className="fg-setup" onSubmit={(event) => {
    event.preventDefault();
    onStart(newGame(mode, Array.from({ length: count }, (_, i) => ({
      name: names[i].trim().slice(0, 14) || (locale === "es" ? `Jugador ${i + 1}` : `Player ${i + 1}`), goal: chosen[i],
    }))));
  }}>
    <fieldset><legend>{t(T("¿Quién juega?", "Who's playing?"))}</legend>
      <div className="fg-chips">{[2, 3, 4].map((n) => <label key={n}><input type="radio" name="fg-count" checked={count === n} onChange={() => setCount(n)} /> {n} {t(T("jugadores", "players"))}</label>)}</div>
    </fieldset>
    <fieldset><legend>{t(T("Edad", "Age"))}</legend>
      <div className="fg-chips">
        <label><input type="radio" name="fg-mode" checked={mode === "kids"} onChange={() => setMode("kids")} /> {t(T("Niños (7–12)", "Kids (7–12)"))}</label>
        <label><input type="radio" name="fg-mode" checked={mode === "teens"} onChange={() => setMode("teens")} /> {t(T("Jóvenes (13–17): con Fondo de la ciudad y cartas de estafas y crédito", "Teens (13–17): with City fund plus scam and credit cards"))}</label>
      </div>
    </fieldset>
    <div className="fg-setup-players">{Array.from({ length: count }, (_, i) => <div key={i} className="fg-setup-player" style={{ borderColor: tokenColors[i] }}>
      <label htmlFor={`fg-name-${i}`}>{t(T(`Jugador ${i + 1}`, `Player ${i + 1}`))}</label>
      <input id={`fg-name-${i}`} maxLength={14} autoComplete="off" placeholder={t(T("Nombre o apodo", "Name or nickname"))} value={names[i]}
        onChange={(event) => setNames(names.map((n, j) => j === i ? event.target.value : n))} />
      <span className="fg-kicker">{t(T("Su meta", "Their goal"))}</span>
      <div className="fg-goals">{goals.map((g) => <label key={g.id}>
        <input type="radio" name={`fg-goal-${i}`} checked={chosen[i] === g.id} onChange={() => setChosen(chosen.map((c, j) => j === i ? g.id : c))} />
        <span>{g.icon} {t(g.name)} <b>${g.cost}</b></span></label>)}</div>
    </div>)}</div>
    <button type="submit" className="fg-roll">{t(T("Empezar a jugar", "Start playing"))}</button>
    <p className="fg-note">{t(T("Se juega en un mismo dispositivo, pasándolo de mano en mano. No pedimos datos: la partida se guarda solo en este navegador.",
      "Play on one device, passing it around. We ask for no data: the game is saved only in this browser."))}</p>
  </form>;
}

function Summary({ game, t, onRestart }: { game: Game; t: (x: Text) => string; onRestart: () => void }) {
  const winner = game.players[game.winner!];
  return <div className="fg-summary">
    <p className="fg-kicker">{t(T(`Fin de la partida · ${game.round} vueltas`, `Game over · ${game.round} rounds`))}</p>
    <h2 style={{ color: winner.color }}>🎉 {t(T(`¡${winner.name} alcanzó su meta!`, `${winner.name} reached their goal!`))}</h2>
    <div className="fg-table"><table>
      <thead><tr><th>{t(T("Jugador", "Player"))}</th><th>{t(T("Ahorro", "Savings"))}</th><th>{t(T("Intereses", "Interest"))}</th><th>{t(T("Negocios", "Businesses"))}</th><th>{t(T("Antojos", "Treats"))}</th><th>{t(T("Sorpresas", "Surprises"))}</th></tr></thead>
      <tbody>{game.players.map((p, i) => <tr key={i}><td><i style={{ background: p.color }} aria-hidden="true" /> {p.name}</td>
        <td>${total(p)}</td><td>+${p.interest}</td><td>+${p.income}</td><td>−${p.treats} · {"⭐".repeat(Math.min(p.stars, 5)) || "—"}</td><td>{p.shocks}</td></tr>)}</tbody>
    </table></div>
    <h3>{t(T("Para conversar en la mesa", "Talk about it at the table"))}</h3>
    <ol>
      <li>{t(T("¿Qué le ayudó más a quien ganó: guardar en el banco, tener un negocio o decir que no a algunos antojos?", "What helped the winner most: saving in the bank, owning a business, or saying no to some treats?"))}</li>
      <li>{t(T("Cuando llegó una sorpresa cara, ¿quién tenía colchón y quién no? ¿Qué pasó?", "When an expensive surprise came, who had a cushion and who didn't? What happened?"))}</li>
      <li>{t(T("En la vida real, ¿cuál sería nuestra «bicicleta»? ¿Cuánto podríamos guardar cada semana?", "In real life, what would our \"bicycle\" be? How much could we save each week?"))}</li>
    </ol>
    <div className="fg-actions">
      <button type="button" onClick={onRestart}>{t(T("Jugar otra vez", "Play again"))}</button>
      <button type="button" className="fg-ghost" onClick={() => window.print()}>{t(T("Imprimir resumen", "Print summary"))}</button>
    </div>
  </div>;
}
