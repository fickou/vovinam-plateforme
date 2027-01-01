import type { Member } from '../../types';
import type { BoardPost, NewMember, Season } from '../club.types';
import type { Payment } from '../finance.types';

export interface MemberRow {
  id: string; user_id?: string | null; member_number: string | null; first_name: string; last_name: string; phone: string | null; email: string | null;
  birth_date: string | null; guardian_phone: string | null; guardian_name?: string | null; grade: string | null; status: Member['status']; joined_on: string | null;
}
export interface SeasonRow {
  id: string; name: string; start_date: string; end_date: string; registration_fee: number; monthly_fee: number; annual_total: number; is_active: boolean;
}
export interface BoardRow { id: string; season_id: string; member_id: string; position: string }

export const toMember = (r: MemberRow): Member => ({
  id: r.id, userId: r.user_id ?? undefined, memberNumber: r.member_number ?? '', firstName: r.first_name, lastName: r.last_name, phone: r.phone ?? '', email: r.email ?? '',
  birthDate: r.birth_date ?? '', guardianPhone: r.guardian_phone ?? '', guardianName: r.guardian_name ?? '', grade: r.grade ?? '', status: r.status, joinedOn: r.joined_on ?? '',
});
/** Un champ vide devient NULL : la base refuse une date « "" ». */
export const fromMember = (m: NewMember) => ({
  first_name: m.firstName, last_name: m.lastName, phone: m.phone || null, email: m.email || null, birth_date: m.birthDate || null,
  guardian_phone: m.guardianPhone || null, guardian_name: m.guardianName || null, grade: m.grade || null, status: m.status, joined_on: m.joinedOn || null,
});
export const toSeason = (r: SeasonRow): Season => ({
  id: r.id, name: r.name, start: r.start_date, end: r.end_date, registrationFee: r.registration_fee,
  monthlyFee: r.monthly_fee, annualTotal: r.annual_total, active: r.is_active,
});
export const toPost = (r: BoardRow): BoardPost => ({ id: r.id, seasonId: r.season_id, memberId: r.member_id, position: r.position });

export interface PaymentRow {
  id: string; member_id: string; season_id: string; type: string; month: number | null; amount: number;
  method: Payment['method']; status: string; paid_on: string; proof_path: string | null; notes: string | null;
}
export const toPayment = (r: PaymentRow, proof = ''): Payment => ({
  id: r.id, memberId: r.member_id, seasonId: r.season_id, type: r.type === 'monthly' || r.type === 'registration' ? r.type : 'other',
  month: r.month ?? undefined, amount: r.amount, method: r.method, date: r.paid_on,
  status: r.status === 'validated' ? 'validated' : 'pending', proof, notes: r.notes ?? '',
});
