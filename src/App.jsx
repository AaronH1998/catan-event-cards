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

  function throwDice() {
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
      <div className="tray">
        <Die value={dice.values[0]} turns={dice.turns} extra={1} />
        <Die value={dice.values[1]} turns={dice.turns} extra={-1} />
      </div>
      {game.players.map((p, i) => (
        <div className="row" key={i}>
          <span className="dot" style={{ background: p.colour.bg }} />
          <span className="grow">{p.name}</span>
          <b>{game.rolls[i] ? `${game.rolls[i].join(' + ')} = ${game.rolls[i][0] + game.rolls[i][1]}` : 'Not rolled'}</b>
        </div>
      ))}
      {current ? (
        <button className="primary" disabled={!!pending} style={{ background: current.colour.bg, color: current.colour.ink }} onClick={throwDice}>
          {pending ? 'Rolling…' : 'Roll dice'}
        </button>
      ) : <button className="primary" onClick={onStart}>Start game</button>}
    </div>
  );
}

// One step back through setup. Other screens are left as they are.
function stepBack(game) {
  if (game?.phase === 'seats') return { phase: 'names', players: game.players };
  if (game?.phase === 'roll') return { phase: 'seats', players: game.players };
  return game;
}

export default function App() {
  const [game, setGame] = useState(load);
  const [home, setHome] = useState(() => load() !== null);
  useEffect(() => { if (game) save(game); else save(null); }, [game]);

  const [showHistory, setShowHistory] = useState(false);
  const viewRef = useRef();
  viewRef.current = { home, showHistory, game };
  // Each step forward adds a browser history entry, so the phone's back gesture works too.
  const forward = (next) => { window.history.pushState({ step: next.phase }, ''); setGame(next); };
  const back = () => { if (window.history.state) window.history.back(); else setGame(stepBack); };
  useEffect(() => {
    const close = (e) => {
      const now = viewRef.current;
      if (now.showHistory) setShowHistory(false);
      else if (now.home) { if (e.state) window.history.back(); } // skip old entries
      else if (now.game?.phase === 'play') setHome(true);
      else setGame(stepBack);
    };
    window.addEventListener('popstate', close);
    return () => window.removeEventListener('popstate', close);
  }, []);
  const openHistory = () => { window.history.pushState({ page: 'history' }, ''); setShowHistory(true); };
  const fresh = () => { setGame(null); setHome(false); };
  let screen;
  if (showHistory && game) {
    screen = <HistoryPage entries={game.history ?? []} />;
  } else if (home && game) {
    screen = (
      <div className="panel">
        <h2>Welcome back</h2>
        <p>{game.players.map((p) => p.name).join(', ')}</p>
        <button className="primary" onClick={() => { window.history.pushState({ step: game.phase }, ''); setHome(false); }}>Continue game</button>
        <button onClick={() => { setGame({ phase: 'seats', players: game.players }); setHome(false); }}>Restart with same players</button>
        <button onClick={fresh}>New game</button>
      </div>
    );
  } else if (!game) {
    screen = <Setup onStart={(players) => forward({ phase: 'seats', players })} />;
  } else if (game.phase === 'names') {
    screen = <Setup initial={game.players} onStart={(players) => forward({ phase: 'seats', players })} />;
  } else if (game.phase === 'seats') {
    screen = <Seats players={game.players} onChange={(players) => setGame({ ...game, players })} onDone={() => forward(newRolls(game.players))} />;
  } else if (game.phase === 'roll') {
    screen = <Rolls game={game} onRoll={setGame} onStart={() => forward(startPlay(game))} />;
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
    <main className={game && !home && !showHistory && game.phase === 'play' ? 'playing' : ''}>
      <header>
        <h1>Catan Event Cards</h1>
        {showHistory ? <button onClick={() => window.history.back()}>Back</button> : game && !home && game.phase !== 'names' && (
          <div className="actions">
            {(game.phase === 'seats' || game.phase === 'roll') && <button onClick={back}>Back</button>}
            {game.phase === 'play' && <button onClick={openHistory}>History</button>}
            <button onClick={() => setHome(true)}>Menu</button>
          </div>
        )}
      </header>
      {screen}
    </main>
  );
}
