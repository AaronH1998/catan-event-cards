export default function HistoryPage({ entries }) {
  return (
    <section>
      <h2>History</h2>
      {!entries.length && <p>No cards drawn yet.</p>}
      <ol className="history">
        {[...entries].reverse().map((e, i) => (
          <li key={entries.length - i} className="row">
            <span className="dot" style={{ background: e.colour }} />
            <span className="grow"><b>{e.title}</b><br />{e.name}, year {e.year}</span>
            <span className="num">{e.number}</span>
          </li>
        ))}
      </ol>
    </section>
  );
}
