import { isSwitchingAccount, switchAccountPath } from './switch-account';
import { challengeForVerifier, isValidChallenge, isValidState } from './plugin-connect';

const challenge = challengeForVerifier('a-verifier');
const state = 'abcdefghij_-12345678';

describe('switch account', () => {
  it('returns to the same plugin request', () => {
    const { pathname, searchParams } = new URL(switchAccountPath(challenge, state), 'https://app.example.com');
    expect(pathname).toBe('/connect-plugin');
    expect(searchParams.get('challenge')).toBe(challenge);
    expect(searchParams.get('state')).toBe(state);
    expect(isValidChallenge(searchParams.get('challenge'))).toBe(true);
    expect(isValidState(searchParams.get('state'))).toBe(true);
  });

  it('is recognised on the sign-in page, relative or absolute', () => {
    const path = switchAccountPath(challenge, state);
    expect(isSwitchingAccount(path)).toBe(true);
    expect(isSwitchingAccount(`https://app.example.com${path}`)).toBe(true);
  });

  it('leaves every other sign-in alone', () => {
    expect(isSwitchingAccount(null)).toBe(false);
    expect(isSwitchingAccount(`/connect-plugin?challenge=${challenge}&state=${state}`)).toBe(false);
    expect(isSwitchingAccount('/dashboard?switch=1')).toBe(false);
    expect(isSwitchingAccount('http://')).toBe(false);
  });
});
