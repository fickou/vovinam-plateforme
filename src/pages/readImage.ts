/** Lit une image choisie par l'utilisateur ; refuse les autres formats et plus de 2 Mo. */
export function readImage(file: File): Promise<string> {
  if (!['image/jpeg', 'image/png'].includes(file.type) || file.size > 2_000_000) {
    return Promise.reject(new Error('Choisissez une image JPG ou PNG de 2 Mo maximum.'));
  }
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(new Error('Lecture impossible.'));
    reader.readAsDataURL(file);
  });
}
