import { useRef, useState } from 'react';

export default function Seats({ players, onChange, onDone }) {
  const [picked, setPicked] = useState(null);
  const [drag, setDrag] = useState(null);
  const start = useRef(null);

  function swap(a, b) {
    const next = [...players];
    [next[a], next[b]] = [next[b], next[a]];
    onChange(next);
    setPicked(null);
  }
  function tap(i) {
    if (picked === null) setPicked(i);
    else if (picked === i) setPicked(null);
    else swap(picked, i);
  }
  function up(e, i) {
    if (!start.current) return;
    start.current = null;
    if (!drag) return tap(i);
    const target = document.elementsFromPoint(e.clientX, e.clientY)
      .map((el) => el.closest('[data-seat]')).find((el) => el && Number(el.dataset.seat) !== i);
    setDrag(null);
    if (target) swap(i, Number(target.dataset.seat));
  }

  return (
    <div className="panel">
      <h2>Take your seats</h2>
      <p>Match where everyone is sitting. Drag a player onto another chair, or tap two players to swap them. Turns go clockwise.</p>
      <div className="table">
        <div className="board">↻</div>
        {players.map((p, i) => {
          const a = (i / players.length) * 2 * Math.PI;
          const moving = drag?.i === i;
          return (
            <button key={i} data-seat={i} aria-pressed={picked === i}
              className={`chair ${moving ? 'dragging' : ''}`}
              style={{
                left: `${50 + 36 * Math.sin(a)}%`, top: `${50 - 38 * Math.cos(a)}%`,
                background: p.colour.bg, color: p.colour.ink,
                translate: moving ? `${drag.x}px ${drag.y}px` : '0 0',
              }}
              onPointerDown={(e) => { e.currentTarget.setPointerCapture(e.pointerId); start.current = { x: e.clientX, y: e.clientY }; }}
              onPointerMove={(e) => {
                if (!start.current) return;
                const x = e.clientX - start.current.x, y = e.clientY - start.current.y;
                if (drag || Math.hypot(x, y) > 6) setDrag({ i, x, y });
              }}
              onPointerUp={(e) => up(e, i)}
              onPointerCancel={() => { start.current = null; setDrag(null); }}
              onClick={(e) => { if (e.detail === 0) tap(i); }}
            >
              {p.name}
            </button>
          );
        })}
      </div>
      <button className="primary" onClick={onDone}>Roll for initiative</button>
    </div>
  );
}
