/** Vérifie le contenu réel : un fichier renommé en .png n'est pas une image. */
export function isImage(bytes: Uint8Array) {
  const starts = (signature: number[]) => signature.every((b, i) => bytes[i] === b);
  return starts([0xff, 0xd8, 0xff]) || starts([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
}
