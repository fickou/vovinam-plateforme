/** Regroupe les retards par destinataire et rédige le message. Fonctions pures. */
import type { Member } from '../types';

export interface Late { member: Member; registration: boolean; months: number[]; amount: number }
export interface Recipient { key: string; phone: string; guardian: boolean; name: string; children: Late[]; total: number }

const names = ['janvier', 'février', 'mars', 'avril', 'mai', 'juin', 'juillet', 'août', 'septembre', 'octobre', 'novembre', 'décembre'];
const money = (n: number) => `${String(n).replace(/\B(?=(\d{3})+(?!\d))/g, ' ')} FCFA`;
const join = (parts: string[]) => (parts.length < 2 ? parts.join('') : `${parts.slice(0, -1).join(', ')} et ${parts[parts.length - 1]}`);
/** « +221 77… », « 00221 77… » et « 77… » désignent le même numéro. */
export const phoneKey = (phone: string) => phone.replace(/\D/g, '').replace(/^(00)?221(?=\d{9}$)/, '');

/** Le numéro du tuteur est prioritaire : ses enfants sont réunis dans un seul message. */
export function recipients(late: Late[]): Recipient[] {
  const list = new Map<string, Recipient>();
  for (const item of late) {
    const guardian = phoneKey(item.member.guardianPhone) !== '';
    const phone = guardian ? item.member.guardianPhone : item.member.phone;
    const key = guardian ? `t:${phoneKey(phone)}` : `m:${item.member.id}`;
    const found = list.get(key);
    const name = guardian ? (item.member.guardianName ?? '').trim() : `${item.member.firstName} ${item.member.lastName}`;
    if (found) {
      found.children.push(item);
      found.total += item.amount;
      found.name ||= name;
    } else list.set(key, { key, phone, guardian, name, children: [item], total: item.amount });
  }
  return [...list.values()];
}

export function due(item: Late): string {
  const parts = [
    ...(item.registration ? ['l’inscription'] : []),
    ...(item.months.length === 1 ? [`la mensualité de ${names[item.months[0] - 1]}`] : []),
    ...(item.months.length > 1 ? [`les mensualités de ${join(item.months.map((m) => names[m - 1]))}`] : []),
  ];
  return join(parts);
}

export function message(r: Recipient, options: { hour: number; wave: string }): string {
  const hello = options.hour >= 17 ? 'Bonsoir' : 'Bonjour';
  const pay = options.wave ? `Vous pouvez régler par Wave (*${options.wave}*) ou en espèces auprès du trésorier.` : 'Vous pouvez régler auprès du trésorier.';
  const already = 'Si c’est déjà fait, merci de nous envoyer la capture au 782829673 et de ne pas tenir compte de ce message.';
  const end = '\n *Le bureau du Vovinam UGB*';
  const [first] = r.children;

  if (!r.guardian) {
    return [`${hello} ${first.member.firstName},`, 'Nous espérons que vous allez bien. Petit rappel de la part du club :',
      `il reste à régler ${due(first)}, soit *${money(r.total)}*.`, pay, already, `Au plaisir de vous retrouver à l’entraînement. ${end}`].join('\n\n');
  }
  const lines = r.children.map((c) => `• ${c.member.firstName} : ${due(c)} (${money(c.amount)})`);
  return [`${hello}${r.name ? ` ${r.name}` : ''},`,
    `Nous espérons que vous et votre famille allez bien. ${r.children.length > 1 ? 'Vos enfants font' : `${first.member.firstName} fait`} partie du club et nous en sommes heureux.`,
    `Voici un petit rappel des cotisations à régler :\n${lines.join('\n')}`,
    ...(r.children.length > 1 ? [`Total : ${money(r.total)}.`] : []), pay, already, end].join('\n\n');
}
