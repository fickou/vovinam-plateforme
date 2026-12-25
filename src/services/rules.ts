/** Calculs financiers, indépendants de la source des données. */
import type { Member } from '../types';
import type { Season } from './club.types';
import type { Operation, Payment } from './finance.types';
import { seasonMonths } from '../pages/format';

export function lateMembers(members: Member[], season: Season, payments: Payment[], today: string) {
  if (today < season.start) return [];
  const until = today.slice(0, 7) > season.end.slice(0, 7) ? season.end : today;
  const due = seasonMonths(season.start, until);
  return members.filter((m) => m.status === 'active' || m.status === 'new').flatMap((member) => {
    const paid = payments.filter((p) => p.memberId === member.id && p.seasonId === season.id && p.status === 'validated');
    const registration = !paid.some((p) => p.type === 'registration');
    const months = due.filter((month) => !paid.some((p) => p.type === 'monthly' && p.month === month));
    const amount = (registration ? season.registrationFee : 0) + months.length * season.monthlyFee;
    return amount > 0 ? [{ member, registration, months, amount }] : [];
  });
}

export function balance(seasonId: string, payments: Payment[], operations: Operation[]) {
  const byCategory: Record<string, number> = {};
  const add = (key: string, amount: number) => { byCategory[key] = (byCategory[key] ?? 0) + amount; };
  let income = 0;
  let expense = 0;
  for (const p of payments.filter((x) => x.seasonId === seasonId && x.status === 'validated')) {
    add('706', p.amount);
    income += p.amount;
  }
  for (const o of operations.filter((x) => x.seasonId === seasonId)) {
    add(o.category, o.amount);
    if (o.kind === 'income') income += o.amount; else expense += o.amount;
  }
  return { byCategory, income, expense, net: income - expense };
}

export function monthly(season: Season, payments: Payment[], operations: Operation[]) {
  let cumulated = 0;
  return seasonMonths(season.start, season.end).map((month) => {
    const inMonth = (iso: string) => Number(iso.slice(5, 7)) === month;
    const ops = operations.filter((o) => o.seasonId === season.id && inMonth(o.date));
    const income = payments.filter((p) => p.seasonId === season.id && p.status === 'validated' && inMonth(p.date)).reduce((s, p) => s + p.amount, 0)
      + ops.filter((o) => o.kind === 'income').reduce((s, o) => s + o.amount, 0);
    const expense = ops.filter((o) => o.kind === 'expense').reduce((s, o) => s + o.amount, 0);
    cumulated += income - expense;
    return { month, income, expense, net: income - expense, cumulated };
  });
}
