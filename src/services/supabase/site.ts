import type { SupabaseClient } from '@supabase/supabase-js';
import { defaultContent } from '../defaultContent';
import type { Category, SiteContent, SiteService } from '../site.types';
import { fail } from './client';
import { upload } from './files';

export function createSupabaseSite(db: SupabaseClient): SiteService {
  const url = (path: string) => db.storage.from('media').getPublicUrl(path).data.publicUrl;
  const check = (result: { data: unknown[] | null; error: unknown }) => {
    if (result.error || !result.data?.length) fail('forbidden', 'Enregistrement impossible.');
  };

  return {
    getContent: async () => {
      const { data, error } = await db.from('site_content').select('section,content');
      if (error) return fail('load', 'Chargement du site impossible.');
      return { ...defaultContent, ...Object.fromEntries(data.map((row) => [row.section, row.content])) } as SiteContent;
    },
    saveContent: async (content) => {
      // les images nouvellement choisies sont envoyées, leurs adresses remplacent les données
      const store = async (image: string) => (image.startsWith('data:') ? url(await upload(db, 'media', image)) : image);
      const hero = { ...content.hero, image: await store(content.hero.image), slides: await Promise.all((content.hero.slides ?? []).map(store)) };
      const word = { ...content.word, photo: await store(content.word.photo) };
      const rows = Object.entries({ ...content, hero, word }).map(([section, value]) => ({ section, content: value }));
      check(await db.from('site_content').upsert(rows).select('section'));
    },
    listPhotos: async () => {
      const { data, error } = await db.from('gallery_photos').select('*').order('position');
      if (error) return fail('load', 'Chargement de la galerie impossible.');
      return data.map((p) => ({ id: p.id, title: p.title, category: p.category as Category, image: url(p.image_path) }));
    },
    addPhoto: async (p) => {
      const path = await upload(db, 'media', p.image);
      // les plus récentes d'abord
      check(await db.from('gallery_photos').insert({ title: p.title, category: p.category, image_path: path, position: -Math.floor(Date.now() / 1000) }).select('id'));
    },
    removePhoto: async (id) => {
      const result = await db.from('gallery_photos').delete().eq('id', id).select('image_path');
      check(result);
      await db.storage.from('media').remove([result.data![0].image_path]);
    },
    listEvents: async () => {
      const { data, error } = await db.from('events').select('*').order('happens_on');
      if (error) return fail('load', 'Chargement des événements impossible.');
      return data.map((e) => ({ id: e.id, title: e.title, date: e.happens_on, description: e.description ?? '', images: (e.image_paths as string[]).map(url) }));
    },
    addEvent: async (e) => {
      const paths = await Promise.all(e.images.map((image) => upload(db, 'media', image)));
      check(await db.from('events').insert({ title: e.title, happens_on: e.date, description: e.description || null, image_paths: paths }).select('id'));
    },
    removeEvent: async (id) => {
      const result = await db.from('events').delete().eq('id', id).select('image_paths');
      check(result);
      const paths = result.data![0].image_paths as string[];
      if (paths.length) await db.storage.from('media').remove(paths);
    },
  };
}
