import { isImage } from './imageType';

/** Lit une image choisie par l'utilisateur ; refuse les autres formats et plus de 2 Mo. */
export async function readImage(file: File): Promise<string> {
  const refused = 'Choisissez une image JPG ou PNG de 2 Mo maximum.';
  if (!['image/jpeg', 'image/png'].includes(file.type) || file.size > 2_000_000) throw new Error(refused);
  if (!isImage(new Uint8Array(await file.slice(0, 8).arrayBuffer()))) throw new Error(refused);
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(new Error('Lecture impossible.'));
    reader.readAsDataURL(file);
  });
}
