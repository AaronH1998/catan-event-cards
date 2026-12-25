const DICE = { 2: 1, 3: 2, 4: 3, 5: 4, 6: 5, 8: 5, 9: 4, 10: 3, 11: 2, 12: 1 };

const EVENTS = [
  ['Epidemic', 2, 'Each player receives only 1 resource for each of his cities that produces this turn.'],
  ['Earthquake', 1, 'Each player turns 1 of his roads sideways. You may not build roads until your turned road is repaired. The repairs cost is 1 lumber and 1 brick. Roads turned sideways are still counted towards the "longest road".'],
  ['Good Neighbours', 1, "Each player gives the player to his left 1 resource of the giver's choice (if he has one)."],
  ['Tournament', 1, 'The player(s) with the most knight cards revealed takes 1 resource of his choice from the bank.'],
  ['Trade Advantage', 1, 'The player with the "Longest Road" card (or the player with the most roads if not claimed) may take one resource from any player.'],
  ['Calm Seas', 2, 'The player(s) with the most harbours receives 1 resource card of their choice from the bank.'],
  ['Robber Flees', 2, 'The robber returns to the desert. Do not draw a card from any player.'],
  ['Neighbourly Assistance', 2, "The player(s) with the most victory points give(s) one player with fewer victory points 1 resource card of their choice. If a giver doesn't have a resource card to give, that giver ignores this event."],
  ['Conflict', 1, 'The player with the "Largest Army" (if not claimed, the single player with the most knight cards) takes 1 resource card at random from any one player.'],
  ['Plentiful Year', 1, 'Each player may take 1 resource of their choice from the bank.'],
  ['Catan Prospers', 16, 'The settlers labour. Catan prospers!'],
];

const ROBBER = {
  number: 7,
  title: 'Robber Attacks!',
  text: "1. Each player with more than 7 cards must discard half (rounded down).\n2. Move the robber. Draw a random resource card from any 1 player with a settlement and/or city next to the robber's new hex.",
};

export function shuffle(list) {
  const a = [...list];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

export function newDeck() {
  const numbers = shuffle(Object.entries(DICE).flatMap(([n, c]) => Array(c).fill(Number(n))));
  const events = shuffle(EVENTS.flatMap(([title, c, text]) => Array(c).fill({ title, text })));
  const cards = numbers.map((number, i) => ({ number, ...events[i] }));
  return shuffle([...cards, ...Array(6).fill(ROBBER)]);
}
