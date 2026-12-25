import { useEffect, useRef, useState } from 'react';
import Card from './Card';
import Die from './Dice';
import Seats from './Seats';
import HistoryPage from './HistoryPage';
import { COLOURS, load, save, newRolls, roll, startPlay, draw } from './game';

function Setup({ initial, onStart }) {
  const [players, setPlayers] = useState(() => initial ?? [0, 1].map((i) => ({ name: '', colour: COLOURS[i] })));
  const ready = players.every((p) => p.name.trim());
  const rename = (i, name) => setPlayers(players.map((p, j) => (j === i ? { ...p, name } : p)));
  // Picking a colour someone else has swaps the two, so colours stay unique.
  const recolour = (i, colour) => setPlayers(players.map((p, j) => {
    if (j === i) return { ...p, colour };
    return p.colour.bg === colour.bg ? { ...p, colour: players[i].colour } : p;
  }));
  const add = () => setPlayers([...players, { name: '', colour: COLOURS.find((c) => players.every((p) => p.colour.bg !== c.bg)) }]);

  return (
    <form className="panel" onSubmit={(e) => { e.preventDefault(); if (ready) onStart(players.map((p) => ({ ...p, name: p.name.trim() }))); }}>
      <h2>Who’s settling?</h2>
      {players.map((p, i) => (
        <div className="player" key={i}>
          <div className="row">
            <input value={p.name} maxLength={20} placeholder={`Player ${i + 1}`} aria-label={`Player ${i + 1} name`}
              onChange={(e) => rename(i, e.target.value)} />
            {players.length > 2 && (
              <button type="button" aria-label={`Remove player ${i + 1}`} onClick={() => setPlayers(players.filter((_, j) => j !== i))}>−</button>
            )}
          </div>
          <div className="row">
            {COLOURS.map((c) => (
              <button type="button" key={c.bg} className="swatch" style={{ background: c.bg }}
                aria-label={`${c.id} for player ${i + 1}`} aria-pressed={p.colour.bg === c.bg} onClick={() => recolour(i, c)} />
            ))}
          </div>
        </div>
      ))}
      {players.length < 4 && <button type="button" onClick={add}>Add player</button>}
      <button className="primary" disabled={!ready}>Choose seats</button>
    </form>
  );
}

function Rolls({ game, onRoll, onStart }) {
  const [dice, setDice] = useState({ values: [1, 1], turns: 0 });
  const [pending, setPending] = useState(null);
  useEffect(() => {
    if (!pending) return;
    const timer = setTimeout(() => { onRoll(pending); setPending(null); }, 1500);
    return () => clearTimeout(timer);
  }, [pending]);

  const [held, setHeld] = useState(null); // how far the dice have been dragged
  const start = useRef(null);

  function grab(e) {
    if (pending || !game.queue.length) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    start.current = { x: e.clientX, y: e.clientY };
    setHeld({ x: 0, y: 0 });
  }
  const offset = (e) => ({ x: e.clientX - start.current.x, y: e.clientY - start.current.y });
  function move(e) {
    if (!start.current) return;
    const { x, y } = offset(e);
    const limit = (v, max) => Math.max(-max, Math.min(max, v));
    setHeld({ x: limit(x, 90), y: limit(y, 60) });
  }
  function release(e) {
    if (!start.current) return;
    const { x, y } = offset(e);
    letGo();
    if (Math.hypot(x, y) > 40) throwDice();
  }
  function letGo() { start.current = null; setHeld(null); }

  function throwDice() {
    if (pending || !game.queue.length) return;
    const result = roll(game);
    setDice((d) => ({ values: result.rolls[game.queue[0]], turns: d.turns + 1 }));
    setPending(result);
  }

  const current = game.players[game.queue[0]];
  const tie = current && game.contenders.length < game.players.length;
  return (
    <div className="panel">
      <h2>{current ? `${current.name}, your roll` : `${game.players[game.starter].name} goes first`}</h2>
      {tie && <p>It’s a tie. Tied players roll again.</p>}
      <div className={`tray ${current ? 'ready' : ''}`} style={current && { borderColor: current.colour.bg }}
        role="button" tabIndex={current ? 0 : -1} aria-label="Roll the dice" aria-disabled={!current || !!pending}
        onPointerDown={grab} onPointerMove={move} onPointerUp={release} onPointerCancel={letGo}
        onKeyDown={(e) => { if (['Enter', ' '].includes(e.key)) { e.preventDefault(); if (!e.repeat) throwDice(); } }}>
        <div className={`hand ${held ? 'held' : ''}`} style={held && { transform: `translate(${held.x}px, ${held.y}px) rotate(${held.x / 6}deg) scale(1.12)` }}>
          <Die value={dice.values[0]} turns={dice.turns} extra={1} />
          <Die value={dice.values[1]} turns={dice.turns} extra={-1} />
        </div>
        {current && <span className="hint">{pending ? 'Rolling…' : held ? 'Let go to throw' : 'Grab the dice and flick to roll'}</span>}
      </div>
      {game.players.map((p, i) => (
        <div className="row" key={i}>
          <span className="dot" style={{ background: p.colour.bg }} />
          <span className="grow">{p.name}</span>
          <b>{game.rolls[i] ? `${game.rolls[i].join(' + ')} = ${game.rolls[i][0] + game.rolls[i][1]}` : 'Not rolled'}</b>
        </div>
      ))}
      {!current && <button className="primary" onClick={onStart}>Start game</button>}
    </div>
  );
}

// One step back through setup. null means back to the welcome page.
function stepBack(draft) {
  if (draft.phase === 'roll') return { ...draft, phase: 'seats' };
  if (draft.phase === 'seats' && !draft.restart) return { ...draft, phase: 'names' };
  return null;
}

export default function App() {
  // game is the one in progress. draft is a new game being set up, and only replaces it on Start.
  const [game, setGame] = useState(() => { const saved = load(); return saved?.phase === 'play' ? saved : null; });
  const [draft, setDraft] = useState(null);
  const [home, setHome] = useState(true);
  const [showHistory, setShowHistory] = useState(false);
  useEffect(() => { if (game) save(game); }, [game]);

  const viewRef = useRef();
  viewRef.current = { home, draft, showHistory };
  const goHome = () => { setDraft(null); setHome(true); };
  const goUp = () => {
    const { draft } = viewRef.current;
    const previous = draft && stepBack(draft);
    if (previous) setDraft(previous); else goHome();
  };
  // A browser history entry lets the back button and gesture work.
  useEffect(() => {
    const close = (e) => {
      const now = viewRef.current;
      if (now.showHistory) setShowHistory(false);
      else if (now.home) { if (e.state) window.history.back(); } // skip old entries
      else goUp();
    };
    window.addEventListener('popstate', close);
    return () => window.removeEventListener('popstate', close);
  }, []);
  const push = () => window.history.pushState({ step: true }, '');
  const forward = (next) => { push(); setDraft(next); setHome(false); };
  const back = () => { if (window.history.state) window.history.back(); else goUp(); };
  const openHistory = () => { push(); setShowHistory(true); };
  const begin = () => { push(); setGame(startPlay(draft)); setDraft(null); };

  let screen;
  if (showHistory && game) {
    screen = <HistoryPage entries={game.history ?? []} />;
  } else if (home) {
    screen = (
      <div className="panel">
        <h2>{game ? 'Welcome back' : 'Welcome, settlers'}</h2>
        {game && (
          <>
            {game.players.map((p) => (
              <div className="row" key={p.colour.bg}>
                <span className="dot" style={{ background: p.colour.bg }} />
                <span className="grow">{p.name}</span>
              </div>
            ))}
            <button className="primary" onClick={() => { push(); setHome(false); }}>Continue game</button>
            <button onClick={() => forward({ phase: 'seats', players: game.players, restart: true })}>Restart with same players</button>
          </>
        )}
        <button className={game ? '' : 'primary'} onClick={() => forward({ phase: 'names' })}>New game</button>
      </div>
    );
  } else if (draft?.phase === 'names') {
    screen = <Setup initial={draft.players} onStart={(players) => forward({ phase: 'seats', players })} />;
  } else if (draft?.phase === 'seats') {
    screen = <Seats players={draft.players} onChange={(players) => setDraft({ ...draft, players })}
      onDone={() => forward({ ...newRolls(draft.players), restart: draft.restart })} />;
  } else if (draft) {
    screen = <Rolls game={draft} onRoll={setDraft} onStart={begin} />;
  } else {
    const next = game.players[game.next];
    screen = (
      <>
        <Card game={game} onDraw={() => setGame((g) => draw(g))} />
        <div className="row status">
          <span className="dot" style={{ background: next.colour.bg }} />
          <span className="grow">Next: {next.name}</span>
          <span>{game.deck.length ? `${game.deck.length} cards left` : 'New year next'}</span>
        </div>
      </>
    );
  }

  return (
    <main className={!home && !draft && !showHistory ? 'playing' : ''}>
      <header>
        <h1>Catan Event Cards</h1>
        {showHistory ? <button onClick={back}>Back</button> : !home && (
          <div className="actions">
            {draft && <button onClick={back}>Back</button>}
            {!draft && (
              <button className="icon" onClick={openHistory} aria-label="History" title="History">
                <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                  <path d="M3 12a9 9 0 1 0 3-6.7L3 8M3 3v5h5M12 7v5l3 2" />
                </svg>
              </button>
            )}
            {draft?.phase !== 'names' && <button onClick={goHome}>Menu</button>}
          </div>
        )}
      </header>
      {screen}
    </main>
  );
}
