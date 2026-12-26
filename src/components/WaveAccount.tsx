import { useLoad } from './useLoad';
import { services } from '../services';

const fetchSettings = () => services.settings.get();

/** Coordonnées Wave : une seule source, les paramètres du club. */
export function WaveAccount() {
  const { data } = useLoad(fetchSettings);
  if (!data) return null;
  if (!data.waveNumber) return <p className="rounded-md bg-pending-subtle p-3 text-sm">Numéro Wave non renseigné : un administrateur doit le saisir dans les paramètres.</p>;
  return (
    <div className="flex items-center gap-4 rounded-md bg-vitrine-sand p-3 text-sm">
      {data.waveQr
        ? <img src={data.waveQr} alt="QR code Wave" className="h-24 w-24 shrink-0 object-contain" />
        : <div className="flex h-24 w-24 shrink-0 items-center justify-center rounded-md bg-raised text-ink-muted">QR Wave</div>}
      <p>Compte Wave du club<br />{data.waveHolder}<br /><strong className="font-mono text-xl">{data.waveNumber}</strong></p>
    </div>
  );
}
