const PIPS = { 1: [4], 2: [2, 6], 3: [2, 4, 6], 4: [0, 2, 6, 8], 5: [0, 2, 4, 6, 8], 6: [0, 2, 3, 5, 6, 8] };
// Cube rotation (x, y) that brings each value to the front.
const SHOW = { 1: [0, 0], 2: [0, -90], 3: [-90, 0], 4: [90, 0], 5: [0, 90], 6: [0, 180] };

export default function Die({ value, turns, extra }) {
  const [x, y] = SHOW[value];
  const spin = turns * 720;
  return (
    <div className="die">
      <div className="cube" style={{ transform: `rotateX(${x + spin}deg) rotateY(${y + spin * extra}deg)` }}>
        {[1, 2, 3, 4, 5, 6].map((n) => (
          <div key={n} className={`side s${n}`}>
            {Array.from({ length: 9 }, (_, i) => <i key={i} className={PIPS[n].includes(i) ? 'pip' : ''} />)}
          </div>
        ))}
      </div>
    </div>
  );
}
