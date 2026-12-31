import { connectReturnPath, connectReturnValue } from './plugin-connect-return';
import { challengeForVerifier, isValidChallenge, isValidState } from './plugin-connect';

const challenge = challengeForVerifier('a-verifier');
const state = 'abcdefghij_-12345678';
const request = new URLSearchParams({ challenge, state });

describe('plugin connect return', () => {
  it('brings a new account that lands on the home page back to the same request', () => {
    const path = connectReturnPath('/', connectReturnValue(request)!);
    const url = new URL(path!, 'https://app.example.com');
    expect(url.pathname).toBe('/connect-plugin');
    expect(url.searchParams.get('challenge')).toBe(challenge);
    expect(url.searchParams.get('state')).toBe(state);
    expect(isValidChallenge(url.searchParams.get('challenge'))).toBe(true);
    expect(isValidState(url.searchParams.get('state'))).toBe(true);
  });

  it('leaves other pages, and visitors who did not come from the plugin, alone', () => {
    const value = connectReturnValue(request)!;
    expect(connectReturnPath('/onboarding', value)).toBeNull();
    expect(connectReturnPath('/connect-plugin', value)).toBeNull();
    expect(connectReturnPath('/', undefined)).toBeNull();
  });

  it('ignores incomplete requests and tampered cookies', () => {
    expect(connectReturnValue(new URLSearchParams())).toBeNull();
    expect(connectReturnValue(new URLSearchParams({ challenge }))).toBeNull();
    expect(connectReturnPath('/', '//evil.example')).toBeNull();
    expect(connectReturnPath('/', `${challenge}.${state}&next=//evil.example`)).toBeNull();
  });
});
