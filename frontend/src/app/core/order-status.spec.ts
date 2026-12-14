import { isOrderStatus, nextStatuses } from './order-status';

describe('order status helper (mirrors the backend state machine)', () => {
  it('offers only the allowed next steps', () => {
    expect(nextStatuses('pending')).toEqual(['confirmed', 'cancelled']);
    expect(nextStatuses('confirmed')).toEqual(['shipped', 'cancelled']);
    expect(nextStatuses('shipped')).toEqual(['delivered']);
  });

  it('has no next step after a final status', () => {
    expect(nextStatuses('delivered')).toEqual([]);
    expect(nextStatuses('cancelled')).toEqual([]);
  });

  it('never allows going backwards or skipping', () => {
    expect(nextStatuses('shipped')).not.toContain('pending');
    expect(nextStatuses('pending')).not.toContain('delivered');
  });

  it('isOrderStatus accepts only real statuses (URL input is untrusted)', () => {
    expect(isOrderStatus('pending')).toBeTrue();
    expect(isOrderStatus('teleported')).toBeFalse();
    expect(isOrderStatus(undefined)).toBeFalse();
    expect(isOrderStatus('')).toBeFalse();
  });
});
