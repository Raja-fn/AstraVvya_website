import type { BirthProfile } from "./birth-profiles";

let waiting: { page: string; then: (p: BirthProfile) => void } | null = null;

/** [page] sends people to add someone; [then] gets the person once saved. */
export function expectPerson(page: string, then: (p: BirthProfile) => void): void {
  waiting = { page, then };
}

/** A person was added on the way back to [page]. */
export function personAdded(page: string, person: BirthProfile): void {
  const w = waiting;
  waiting = null;
  if (w?.page === page) w.then(person);
}
