import { describe, expect, it } from 'vitest';
import { access } from './permissions';

describe('droits', () => {
  it('le coach lit les finances sans les modifier', () => expect(access('coach', 'finance')).toBe('read'));
  it('le coach modifie les grades', () => expect(access('coach', 'grades')).toBe('write'));
  it('le membre n’accède pas à la gestion', () => expect(access('member', 'club')).toBe('none'));
});
