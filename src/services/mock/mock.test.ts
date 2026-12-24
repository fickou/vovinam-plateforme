import { describe, expect, it } from 'vitest';
import { createMockServices, type Scenario } from '.';

const make = (s: Scenario) => createMockServices(() => s, 0);

describe('services fictifs', () => {
  it('renvoie des membres', async () => {
    expect((await make('normal').members.list()).length).toBeGreaterThan(0);
  });
  it('simule une liste vide', async () => {
    expect(await make('empty').members.list()).toEqual([]);
  });
  it('simule une erreur', async () => {
    await expect(make('error').members.list()).rejects.toMatchObject({ code: 'mock_error' });
  });
  it('protège les données d’origine', async () => {
    const s = make('normal');
    (await s.members.list())[0].firstName = 'X';
    expect((await s.members.list())[0].firstName).not.toBe('X');
  });
});
