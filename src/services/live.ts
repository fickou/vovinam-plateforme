/** Signal « les données ont changé » : les écrans ouverts se rechargent en arrière-plan. */
const listeners = new Set<() => void>();
let timer: ReturnType<typeof setTimeout> | undefined;

export function notify() {
  // plusieurs lignes modifiées d'un coup ne déclenchent qu'un seul rechargement
  clearTimeout(timer);
  timer = setTimeout(() => listeners.forEach((listener) => listener()), 400);
}

export function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => { listeners.delete(listener); };
}

// rattrapage au retour sur l'onglet, si la connexion temps réel a été coupée
if (typeof window !== 'undefined') {
  window.addEventListener('focus', notify);
  window.addEventListener('online', notify);
}
