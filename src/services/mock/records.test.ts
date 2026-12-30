import { describe, expect, it } from 'vitest';
import { createMockRecords } from './records';

describe('historique des grades', () => {
  it('garde les anciens grades', async () => {
    const { records } = createMockRecords();
    await records.addGrade('5', 'Jaune', '2026-12-20', '');
    expect((await records.grades('5')).map((g) => g.grade)).toEqual(['Jaune', 'Bleue']);
  });
  it('refuse de répéter le grade actuel', async () => {
    await expect(createMockRecords().records.addGrade('5', 'Bleue', '2026-12-20', '')).rejects.toMatchObject({ code: 'rule' });
  });
});
