import { newDeck } from './deck';

const KEY = 'catan-event-cards';

export const COLOURS = [
  { id: 'Red', bg: '#c8372d', ink: '#fff' },
  { id: 'Blue', bg: '#1f62c4', ink: '#fff' },
  { id: 'White', bg: '#f4f4f2', ink: '#1c1c1c' },
  { id: 'Orange', bg: '#ee8a1d', ink: '#1c1c1c' },
  { id: 'Green', bg: '#2e7d46', ink: '#fff' },
  { id: 'Purple', bg: '#7b4bb3', ink: '#fff' },
];

export function load() {
  try { return JSON.parse(localStorage.getItem(KEY)); } catch { return null; }
}
export function save(game) {
  try { localStorage.setItem(KEY, JSON.stringify(game)); } catch { /* storage unavailable */ }
}

export function newRolls(players) {
  const all = players.map((_, i) => i);
  return { phase: 'roll', players, rolls: {}, queue: all, contenders: all, starter: null };
}

export function roll(game) {
  const d = () => 1 + Math.floor(Math.random() * 6);
  const [who, ...queue] = game.queue;
  const rolls = { ...game.rolls, [who]: [d(), d()] };
  if (queue.length) return { ...game, rolls, queue };
  const total = (i) => rolls[i][0] + rolls[i][1];
  const best = Math.max(...game.contenders.map(total));
  const tied = game.contenders.filter((i) => total(i) === best);
  if (tied.length > 1) return { ...game, rolls, queue: tied, contenders: tied };
  return { ...game, rolls, queue: [], starter: tied[0] };
}

// Seating order is kept; play begins with the highest roller.
export function startPlay({ players, starter }) {
  const order = [...players.slice(starter), ...players.slice(0, starter)];
  return { phase: 'play', players: order, deck: newDeck(), card: null, turn: null, next: 0, history: [], year: 1 };
}

export function draw(game) {
  if (!game.deck.length) return { ...game, deck: newDeck(), card: null, turn: null, year: (game.year ?? 1) + 1 };
  const deck = [...game.deck];
  const card = deck.pop();
  const { name, colour } = game.players[game.next];
  const entry = { name, colour: colour.bg, number: card.number, title: card.title, year: game.year ?? 1 };
  const history = [...(game.history ?? []), entry];
  return { ...game, deck, card, history, turn: game.next, next: (game.next + 1) % game.players.length };
}
