import { Mail, MapPin, Phone } from 'lucide-react';
import { Link } from 'react-router-dom';
import type { SiteContent } from '../services/site.types';

const heading = 'mb-4 text-[11px] font-semibold uppercase tracking-widest text-vitrine-gold';
const link = 'text-white/80 hover:text-white hover:underline';

/** Pied de page : le club, les rubriques, les séances et les contacts. */
export function Footer({ links, schedule, contact }: { links: string[][]; schedule: SiteContent['schedule']; contact: SiteContent['contact'] }) {
  return (
    <footer className="relative bg-vitrine-deep text-sm text-white">
      <span aria-hidden="true" className="absolute inset-y-0 right-6 flex gap-1"><i className="w-1 bg-vitrine-gold" /><i className="w-1 bg-brand" /></span>
      <div className="mx-auto grid max-w-6xl gap-10 px-5 py-14 sm:grid-cols-2 lg:grid-cols-[1.4fr_1fr_1fr_1.2fr]">
        <div>
          <p className="flex items-center gap-3 font-display text-3xl font-light"><img src="/logo.png" alt="" width={48} height={48} />Vovinam <span className="text-vitrine-gold">UGB</span></p>
          <p className="mt-4 max-w-xs text-white/75">Club de Vovinam Việt Võ Đạo de l’Université Gaston Berger de Saint-Louis. Être fort pour être utile.</p>
        </div>
        <nav aria-label="Pied de page">
          <p className={heading}>Le club</p>
          <ul className="space-y-2">
            {links.map(([id, label]) => <li key={id}><a className={link} href={`#${id}`}>{label}</a></li>)}
            <li><Link className={link} to="/connexion">Espace Membre</Link></li>
            <li><a className={link} href="https://www.ugb.sn/" target="_blank" rel="noopener noreferrer">Université Gaston Berger</a></li>
          </ul>
        </nav>
        <div>
          <p className={heading}>Séances</p>
          <ul className="space-y-2 text-white/80">
            {schedule.map((s, i) => <li key={i}><strong className="block text-white">{s.day}</strong>{s.hours}</li>)}
          </ul>
        </div>
        <div>
          <p className={heading}>Contact</p>
          <ul className="space-y-3">
            {contact.place && <li className="flex gap-3 text-white/80"><MapPin size={18} className="shrink-0" aria-hidden="true" />{contact.place}</li>}
            {contact.phone && <li><a className={`flex gap-3 ${link}`} href={`tel:${contact.phone.replace(/[^\d+]/g, '')}`}><Phone size={18} className="shrink-0" aria-hidden="true" />{contact.phone}</a></li>}
            {contact.email && <li><a className={`flex gap-3 break-all ${link}`} href={`mailto:${contact.email}`}><Mail size={18} className="shrink-0" aria-hidden="true" />{contact.email}</a></li>}
          </ul>
        </div>
      </div>
      <p className="border-t border-white/15 px-5 py-4 text-center text-xs text-white/70">© {new Date().getFullYear()} Vovinam Viet Vo Dao Club UGB</p>
    </footer>
  );
}
