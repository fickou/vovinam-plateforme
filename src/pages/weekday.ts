const days = ['dimanche', 'lundi', 'mardi', 'mercredi', 'jeudi', 'vendredi', 'samedi'];

/** Position du prochain créneau (aujourd'hui compris) ; -1 si aucun jour n'est reconnu. */
export function nextSlot(slotDays: string[], weekday: number) {
  let best = -1;
  let wait = 7;
  slotDays.forEach((label, i) => {
    const day = days.indexOf(label.trim().toLowerCase());
    const delta = (day - weekday + 7) % 7;
    if (day >= 0 && delta < wait) { best = i; wait = delta; }
  });
  return best < 0 ? { index: -1, today: false } : { index: best, today: wait === 0 };
}
