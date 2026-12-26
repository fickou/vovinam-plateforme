import type { SupabaseClient } from '@supabase/supabase-js';
import { fail } from './client';

type Bucket = 'avatars' | 'proofs' | 'media';

export async function userId(db: SupabaseClient): Promise<string> {
  const { data } = await db.auth.getSession();
  return data.session?.user.id ?? fail('auth', 'Connexion requise.');
}

/** Envoie une image lue par l'écran (data URL) et renvoie son chemin dans le stockage. */
export async function upload(db: SupabaseClient, bucket: Bucket, dataUrl: string): Promise<string> {
  const blob = await (await fetch(dataUrl)).blob();
  const path = `${await userId(db)}/${crypto.randomUUID()}.${blob.type === 'image/png' ? 'png' : 'jpg'}`;
  const { error } = await db.storage.from(bucket).upload(path, blob, { contentType: blob.type });
  if (error) fail('upload', 'Envoi de l’image impossible.');
  return path;
}

/** Liens temporaires (1 h) pour les fichiers privés. */
export async function signedUrls(db: SupabaseClient, bucket: Bucket, paths: string[]): Promise<Map<string, string>> {
  const urls = new Map<string, string>();
  if (paths.length === 0) return urls;
  const { data } = await db.storage.from(bucket).createSignedUrls([...new Set(paths)], 3600);
  for (const item of data ?? []) if (item.path && item.signedUrl) urls.set(item.path, item.signedUrl);
  return urls;
}
