import { useState } from 'react';
import { Mail, MapPin, MessageCircle, Phone, Plus } from 'lucide-react';
import type { SiteContent } from '../services/site.types';
import { whatsappLink } from './format';

const eyebrow = 'text-[11px] font-semibold uppercase tracking-widest text-[#8a6a10]';
const heading = 'mt-3 font-display text-4xl font-light md:text-5xl';

/** Contact : moyens de joindre le club, lieu d'entraînement, puis questions fréquentes. */
export function Contact({ contact, faq }: { contact: SiteContent['contact']; faq: SiteContent['faq'] }) {
  const [map, setMap] = useState(false);
  const query = encodeURIComponent(contact.place);
  const ways = [
    { label: 'WhatsApp', value: 'Écrivez-nous', icon: MessageCircle, href: contact.whatsapp && whatsappLink(contact.whatsapp, 'Bonjour, je souhaite des informations sur le club Vovinam UGB.'), external: true },
    { label: 'Téléphone', value: contact.phone, icon: Phone, href: contact.phone && `tel:${contact.phone.replace(/[^\d+]/g, '')}`, external: false },
    { label: 'E-mail', value: contact.email, icon: Mail, href: contact.email && `mailto:${contact.email}`, external: false },
  ].filter((w) => w.href);

  return (
    <section id="contact" className="bg-vitrine-page">
      <div className="mx-auto max-w-6xl px-5 py-20">
        <div className="text-center">
          <p className={eyebrow}>Contact</p>
          <h2 className={heading}>Rejoignez-<span className="text-secondary">nous</span></h2>
          <p className="mx-auto mt-3 max-w-md text-ink-soft">Venez essayer une séance, débutants compris. Choisissez comment nous joindre.</p>
        </div>

        <ul className="mt-10 grid gap-4 sm:grid-cols-3">
          {ways.map((w) => (
            <li key={w.label}>
              <a href={w.href} {...(w.external ? { target: '_blank', rel: 'noopener noreferrer' } : {})}
                className="flex h-full items-center gap-4 rounded-xl border border-line bg-raised p-5 shadow-sm transition hover:-translate-y-0.5 hover:border-brand sm:flex-col sm:text-center">
                <span aria-hidden="true" className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-vitrine-sand text-brand"><w.icon size={22} strokeWidth={1.8} /></span>
                <span className="min-w-0">
                  <span className="block text-xs uppercase tracking-wider text-ink-muted">{w.label}</span>
                  <span className="block break-words font-semibold">{w.value}</span>
                </span>
              </a>
            </li>
          ))}
        </ul>

        {contact.place.trim() && (
          <div className="mt-6 overflow-hidden rounded-xl border border-line bg-raised shadow-sm md:grid md:grid-cols-[1fr_2fr]">
            <div className="flex flex-col justify-center gap-3 bg-vitrine-deep p-8 text-white">
              <p className="flex items-center gap-2 text-xs uppercase tracking-widest text-vitrine-gold"><MapPin size={16} aria-hidden="true" />Lieu d’entraînement</p>
              <p className="font-display text-2xl">{contact.place}</p>
              <a className="text-sm underline" href={`https://www.google.com/maps/search/?api=1&query=${query}`} target="_blank" rel="noopener noreferrer">Ouvrir dans Google Maps</a>
            </div>
            {/* la carte ne se charge qu'après un clic : rien n'est envoyé à Google avant */}
            {map ? (
              <iframe title={`Carte : ${contact.place}`} src={`https://www.google.com/maps?q=${query}&output=embed`} loading="lazy" referrerPolicy="no-referrer-when-downgrade" className="h-72 w-full border-0" />
            ) : (
              <div className="flex h-72 items-center justify-center bg-vitrine-tint">
                <button type="button" className="rounded-md bg-brand px-5 py-3 text-sm font-semibold text-white" onClick={() => setMap(true)}>Afficher la carte</button>
              </div>
            )}
          </div>
        )}

        {faq.length > 0 && (
          <div className="mx-auto mt-16 max-w-3xl">
            <h3 className="text-center font-display text-3xl font-light">Questions fréquentes</h3>
            <div className="mt-6 space-y-3">
              {faq.map((f, i) => (
                <details key={`${f.question}-${i}`} className="group rounded-xl border border-line bg-raised px-5 py-4">
                  <summary className="flex cursor-pointer list-none items-center justify-between gap-4 font-semibold">{f.question}
                    <span aria-hidden="true" className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-vitrine-sand transition group-open:rotate-45"><Plus size={16} /></span>
                  </summary>
                  <p className="pt-3 text-sm leading-relaxed text-ink-soft">{f.answer}</p>
                </details>
              ))}
            </div>
          </div>
        )}
      </div>
    </section>
  );
}
