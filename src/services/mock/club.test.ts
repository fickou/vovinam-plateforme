import { describe, expect, it } from 'vitest';
import { createMockClub } from './club';

const make = () => createMockClub(() => 'normal', 0, () => null);

describe('règles du club', () => {
  it('ne garde qu’une saison active', async () => {
    const { seasons } = make();
    await seasons.activate('s1');
    expect((await seasons.list()).filter((s) => s.active).map((s) => s.id)).toEqual(['s1']);
  });
  it('refuse un poste déjà occupé', async () => {
    await expect(make().board.nominate({ seasonId: 's2', memberId: '1', position: 'Président' })).rejects.toMatchObject({ code: 'rule' });
  });
  it('refuse de supprimer un membre du bureau', async () => {
    await expect(make().members.remove('2')).rejects.toMatchObject({ code: 'rule' });
  });
});
