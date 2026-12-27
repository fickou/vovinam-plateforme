/** Lit ce qu'un lien reçu par e-mail ajoute à l'adresse, avant que Supabase ne l'efface. */
export function readAuthLink(hash: string) {
  const params = new URLSearchParams(hash.replace(/^#/, ''));
  const failed = params.has('error') || params.has('error_code');
  return {
    needsPassword: failed || ['invite', 'recovery'].includes(params.get('type') ?? ''),
    error: failed ? 'Ce lien a expiré ou a déjà été utilisé. Demandez une nouvelle invitation.' : '',
  };
}

export const initialLink = readAuthLink(typeof window === 'undefined' ? '' : window.location.hash);
