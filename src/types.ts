export type Role = 'super_admin' | 'admin' | 'treasurer' | 'coach' | 'member';

export interface User { id: string; firstName: string; lastName: string; role: Role }

export interface Member {
  id: string; memberNumber: string; firstName: string; lastName: string;
  grade: string; status: 'active' | 'new' | 'suspended' | 'former';
  userId?: string; activated?: boolean; phone: string; guardianPhone: string; guardianName?: string; email: string; birthDate: string; joinedOn: string;
}

export interface ServiceError { code: string; message: string }

export interface AccessRequest { firstName: string; lastName: string; email: string; phone?: string }
