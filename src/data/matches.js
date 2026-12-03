import { event } from "./book";
import { CRICKET } from "./cricket";
import { FIXTURES } from "./fixtures";

export const MATCHES = [
  ...CRICKET.map((row) => event("Cricket", row)),
  ...FIXTURES.flatMap(([sport, rows]) => rows.map((row) => event(sport, row))),
];
