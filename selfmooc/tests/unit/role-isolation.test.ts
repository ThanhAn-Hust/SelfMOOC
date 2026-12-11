import { describe, it, expect } from 'vitest';
import { isOwnMessage } from '@/modules/chats/utils/chat.util';

describe('cross-role ID isolation', () => {
  it('distinguishes teacher#1 from parent#1 when comparing chat message ownership', () => {
    const teacher = { id: 1, role: 'teacher' as const };
    const msgFromParent1 = { sender_id: 1, sender_role: 'parent' };
    const msgFromTeacher1 = { sender_id: 1, sender_role: 'teacher' };

    expect(isOwnMessage(msgFromParent1, teacher)).toBe(false);
    expect(isOwnMessage(msgFromTeacher1, teacher)).toBe(true);
  });

  it('rejects messages without matching role even if numeric ID matches', () => {
    const parent = { id: 5, role: 'parent' as const };
    expect(isOwnMessage({ sender_id: 5 }, parent)).toBe(false);
    expect(isOwnMessage({ sender_id: '5', sender_role: 'parent' }, parent)).toBe(true);
  });
});
