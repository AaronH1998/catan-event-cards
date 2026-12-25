import { useRef, useState } from 'react';

export default function Card({ game, onDraw }) {
  const [angle, setAngle] = useState(0);
  const [moving, setMoving] = useState(false); // true while animating
  const start = useRef(null);
  const busy = useRef(false);
  const { card, turn, players } = game;
  const player = turn === null ? null : players[turn];
  const colour = player?.colour ?? { bg: '#621708', ink: '#f6aa1c' };

  function flip() {
    if (busy.current) return;
    busy.current = true;
    setMoving(true);
    setAngle(90);
    setTimeout(() => {
      onDraw();
      setMoving(false);
      setAngle(-90);
      requestAnimationFrame(() => requestAnimationFrame(() => {
        setMoving(true);
        setAngle(0);
        setTimeout(() => { busy.current = false; }, 220);
      }));
    }, 220);
  }

  function down(e) {
    if (busy.current) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    start.current = { x: e.clientX, width: e.currentTarget.parentElement.offsetWidth };
    setMoving(false);
  }
  function move(e) {
    if (!start.current) return;
    const dx = Math.max(0, e.clientX - start.current.x);
    setAngle(Math.min(1, dx / (start.current.width * 0.6)) * 90);
  }
  function up() {
    if (!start.current) return;
    start.current = null;
    if (angle >= 45) flip();
    else { setMoving(true); setAngle(0); }
  }
  function cancel() { start.current = null; setMoving(true); setAngle(0); }

  return (
    <div className="stage">
      <div
        className={`card ${moving ? 'moving' : ''}`}
        style={{ background: colour.bg, color: colour.ink, transform: `rotateY(${angle}deg)` }}
        onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={cancel}
        onKeyDown={(e) => {
          if (['Enter', ' ', 'ArrowRight'].includes(e.key)) { e.preventDefault(); if (!e.repeat) flip(); }
        }}
        tabIndex={0} role="button" aria-label="Draw the next event card"
      >
        <div aria-live="polite" className="face">
          <h2>{player ? `${player.name}’s turn` : 'Happy New Year, settlers!'}</h2>
          {card ? (
            <>
              <div className={`token ${[6, 8].includes(card.number) ? 'hot' : ''}`}>{card.number}</div>
              <h3>{card.title}</h3>
              <p>{card.text}</p>
            </>
          ) : <p>Claim the first resource of this bountiful year!</p>}
        </div>
        <span className="hint">Slide right to draw ››</span>
      </div>
    </div>
  );
}
