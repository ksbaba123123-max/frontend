export const RACE = {
  title: "R7 2700M PACE S",
  min: "100",
  max: "5k",
};

export const RUNNERS = [
  row("madrigal", "Madrigal", "Amy Day", 6, "#2458d6", [[2, 5.06], [3.5, 4.05], [1.62, 8.1]], [[0, 0], [0, 0], [0, 0]]),
  row("crime", "Crime Writer", "Matthew Craven", 10, "#1f8a4c", [[1.33, 1.52], [2, 5.06], [1.48, 6.4]], [[0, 0], [0, 0], [0, 0]]),
  row("naked", "The Naked Art", "Michael Bellman", 5, "#c45a12", [[1.33, 1.52], [2, 5.06], [1.55, 4.2]], [[0, 0], [0, 0], [0, 0]]),
  row("komodo", "Komodo", "Jackie Barker", 5, "#7a2ea8", [[1.33, 1.52], [2, 5.06], [3.5, 4.06]], [[0, 0], [0, 0], [0, 0]]),
  row("zenario", "Zenario", "James Herbertson", 4, "#b08900", [[1.33, 1.52], [2, 5.06], [3.5, 4.07]], [[0, 0], [0, 0], [0, 0]]),
  row("shadow", "Shadow Celt", "Darby Mcguigan", 6, "#0e7490", [[1.38, 4.05], [2, 5.06], [3.5, 4.03]], [[0, 0], [0, 0], [0, 0]]),
  row("coastal", "Coastal Drive", "David Moran", 4, "#be185d", [[0, 0], [0, 0], [1.9, 12.12]], [[2, 5.06], [6.4, 5.38], [0, 0]]),
  row("royal", "Royal Appointment", "Jack Laugher", 6, "#1d4ed8", [[1.38, 4.05], [2, 5.06], [3.5, 4.1]], [[0, 0], [0, 0], [0, 0]]),
  row("louie", "Alot Like Louie", "Laura Wilson", 5, "#15803d", [[1.38, 4.05], [2, 5.06], [3.5, 4.2]], [[0, 0], [0, 0], [0, 0]]),
  row("calexico", "Calexico", "Damian Wilson", 4, "#b91c1c", [[1.33, 1.52], [2, 5.06], [3.5, 4.07]], [[0, 0], [0, 0], [0, 0]]),
];

function row(id, name, jockey, age, silk, back, lay) {
  return { id, name, jockey, age, silk, suspended: true, back, lay };
}

export function nudge(list, origin) {
  return list.map((runner, index) => ({
    ...runner,
    back: runner.back.map((cell, i) => step(cell, origin[index].back[i])),
    lay: runner.lay.map((cell, i) => step(cell, origin[index].lay[i])),
  }));
}

function step(cell, base) {
  const price = Number(cell[0]);
  const origin = Number(base[0]);
  if (!(price > 1) || !(origin > 1)) return cell;
  if (Math.random() > 0.45) return cell;
  const delta = origin >= 8 ? 0.1 : 0.02;
  const next = price + (Math.random() < 0.5 ? -delta : delta);
  const clamped = Math.min(origin * 1.12, Math.max(origin * 0.88, next));
  return [Math.round(clamped * 100) / 100, cell[1]];
}
