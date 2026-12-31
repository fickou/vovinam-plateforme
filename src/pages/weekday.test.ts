import { describe, expect, it } from 'vitest';
import { nextSlot } from './weekday';

const slots = ['Lundi', 'Mercredi', 'Vendredi'];

describe('prochaine séance', () => {
  it('reconnaît la séance du jour', () => expect(nextSlot(slots, 3)).toEqual({ index: 1, today: true }));
  it('repart au lundi après le vendredi', () => expect(nextSlot(slots, 6)).toEqual({ index: 0, today: false }));
  it('ignore un jour non reconnu', () => expect(nextSlot(['À définir'], 1).index).toBe(-1));
});
