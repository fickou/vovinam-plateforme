import { describe, expect, it } from 'vitest';
import { createMockSite } from './site';

describe('site fictif', () => {
  it('conserve le contenu enregistré', async () => {
    const site = createMockSite(() => 'normal', 0);
    const content = await site.getContent();
    content.hero.title = 'Nouveau titre';
    await site.saveContent(content);
    expect((await site.getContent()).hero.title).toBe('Nouveau titre');
  });
  it('ajoute puis retire une photo', async () => {
    const site = createMockSite(() => 'normal', 0);
    const before = (await site.listPhotos()).length;
    await site.addPhoto({ title: 'Test', category: 'Compétitions', image: '' });
    const [added] = await site.listPhotos();
    await site.removePhoto(added.id);
    expect((await site.listPhotos()).length).toBe(before);
  });
});
