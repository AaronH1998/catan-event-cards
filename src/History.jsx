import { useEffect, useRef } from 'react';

export default function History({ entries, onClose }) {
  const ref = useRef(null);
  useEffect(() => { if (!ref.current.open) ref.current.showModal(); }, []);
  return (
    <dialog ref={ref} className="history" onClose={onClose}>
      <div className="row">
        <h2 className="grow">History</h2>
        <button autoFocus onClick={onClose}>Close</button>
      </div>
      {!entries.length && <p>No cards drawn yet.</p>}
      <ol reversed>
        {[...entries].reverse().map((e, i) => (
          <li key={entries.length - i} className="row">
            <span className="dot" style={{ background: e.colour }} />
            <span className="grow"><b>{e.title}</b><br />{e.name}, year {e.year}</span>
            <span className="num">{e.number}</span>
          </li>
        ))}
      </ol>
    </dialog>
  );
}
