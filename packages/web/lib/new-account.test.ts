import { isNewAccount } from './new-account';

describe('isNewAccount', () => {
  const now = Date.UTC(2027, 0, 2);
  const hour = 60 * 60 * 1000;

  it('is true during the first day only', () => {
    expect(isNewAccount(now - hour, now)).toBe(true);
    expect(isNewAccount(new Date(now - 23 * hour), now)).toBe(true);
    expect(isNewAccount(now - 25 * hour, now)).toBe(false);
  });

  it('is false when the date is unknown', () => {
    expect(isNewAccount(null, now)).toBe(false);
    expect(isNewAccount(undefined, now)).toBe(false);
  });
});
