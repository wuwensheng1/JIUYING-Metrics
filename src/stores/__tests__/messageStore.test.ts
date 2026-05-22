import { describe, it, expect, beforeEach } from 'vitest';
import { useMessageStore } from '../messageStore';

describe('messageStore', () => {
  beforeEach(() => {
    localStorage.clear();
    useMessageStore.setState({
      messages: [],
      pushRules: [],
    });
  });

  it('addMessage adds a new message with auto-generated id', () => {
    useMessageStore.getState().addMessage({
      type: 'push',
      title: 'Test Message',
      content: 'Hello World',
      source: 'system',
      isRead: false,
    });
    expect(useMessageStore.getState().messages).toHaveLength(1);
    expect(useMessageStore.getState().messages[0].title).toBe('Test Message');
    expect(useMessageStore.getState().messages[0].id).toBeDefined();
    expect(useMessageStore.getState().messages[0].create_time).toBeDefined();
  });

  it('addMessage auto-increments id', () => {
    useMessageStore.getState().addMessage({ type: 'push', title: 'M1', content: 'C1', source: 'system', isRead: false });
    useMessageStore.getState().addMessage({ type: 'alert', title: 'M2', content: 'C2', source: 'analysis', isRead: false });
    const messages = useMessageStore.getState().messages;
    expect(messages[0].id).toBeGreaterThan(messages[1].id);
  });

  it('markAsRead marks a specific message as read', () => {
    useMessageStore.getState().addMessage({ type: 'push', title: 'M1', content: 'C1', source: 'system', isRead: false });
    const id = useMessageStore.getState().messages[0].id;
    useMessageStore.getState().markAsRead(id);
    expect(useMessageStore.getState().messages[0].isRead).toBe(true);
  });

  it('markAllAsRead marks all messages as read', () => {
    useMessageStore.getState().addMessage({ type: 'push', title: 'M1', content: 'C1', source: 'system', isRead: false });
    useMessageStore.getState().addMessage({ type: 'alert', title: 'M2', content: 'C2', source: 'analysis', isRead: false });
    useMessageStore.getState().markAllAsRead();
    expect(useMessageStore.getState().messages.every(m => m.isRead)).toBe(true);
  });

  it('deleteMessage removes a message by id', () => {
    useMessageStore.getState().addMessage({ type: 'push', title: 'M1', content: 'C1', source: 'system', isRead: false });
    useMessageStore.getState().addMessage({ type: 'alert', title: 'M2', content: 'C2', source: 'analysis', isRead: false });
    const id = useMessageStore.getState().messages[0].id;
    useMessageStore.getState().deleteMessage(id);
    expect(useMessageStore.getState().messages).toHaveLength(1);
  });

  it('clearMessages removes all messages', () => {
    useMessageStore.getState().addMessage({ type: 'push', title: 'M1', content: 'C1', source: 'system', isRead: false });
    useMessageStore.getState().clearMessages();
    expect(useMessageStore.getState().messages).toEqual([]);
  });

  it('addPushRule adds a new push rule', () => {
    useMessageStore.getState().addPushRule({
      name: 'Test Rule',
      type: 'ask',
      condition: { field: 'amount', operator: 'gt', value: '100' },
      status: 'enabled',
    });
    expect(useMessageStore.getState().pushRules).toHaveLength(1);
    expect(useMessageStore.getState().pushRules[0].name).toBe('Test Rule');
    expect(useMessageStore.getState().pushRules[0].id).toBeDefined();
  });

  it('updatePushRule updates a push rule', () => {
    useMessageStore.getState().addPushRule({
      name: 'Test Rule',
      type: 'ask',
      condition: { field: 'amount', operator: 'gt', value: '100' },
      status: 'enabled',
    });
    const id = useMessageStore.getState().pushRules[0].id;
    useMessageStore.getState().updatePushRule(id, { name: 'Updated Rule' });
    expect(useMessageStore.getState().pushRules[0].name).toBe('Updated Rule');
  });

  it('deletePushRule removes a push rule', () => {
    useMessageStore.getState().addPushRule({
      name: 'Test Rule',
      type: 'ask',
      condition: { field: 'amount', operator: 'gt', value: '100' },
      status: 'enabled',
    });
    const id = useMessageStore.getState().pushRules[0].id;
    useMessageStore.getState().deletePushRule(id);
    expect(useMessageStore.getState().pushRules).toHaveLength(0);
  });

  it('togglePushRule toggles status between enabled and disabled', () => {
    useMessageStore.getState().addPushRule({
      name: 'Test Rule',
      type: 'ask',
      condition: { field: 'amount', operator: 'gt', value: '100' },
      status: 'enabled',
    });
    const id = useMessageStore.getState().pushRules[0].id;
    useMessageStore.getState().togglePushRule(id);
    expect(useMessageStore.getState().pushRules[0].status).toBe('disabled');
    useMessageStore.getState().togglePushRule(id);
    expect(useMessageStore.getState().pushRules[0].status).toBe('enabled');
  });
});
