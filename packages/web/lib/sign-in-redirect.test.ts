import { NextRequest } from 'next/server';
import { signInRedirectUrl } from './sign-in-redirect';

const HTML = 'text/html,application/xhtml+xml,*/*;q=0.8';
const page = (path: string, method = 'GET', accept = HTML) =>
  new NextRequest(`https://app.test${path}`, { method, headers: { accept } });

describe('signInRedirectUrl', () => {
  it('sends a page load to /sign-in and back to the same path and query', () => {
    const url = signInRedirectUrl(page('/dashboard/pricing?plan=year&x=a%26b'));
    expect(url?.origin).toBe('https://app.test');
    expect(url?.pathname).toBe('/sign-in');
    expect(url?.searchParams.get('redirect_url')).toBe('/dashboard/pricing?plan=year&x=a%26b');
  });

  it('repeats campaign tags, and nothing else, on the sign-in page', () => {
    const url = signInRedirectUrl(page('/?utm_source=obsidian&utm_campaign=signup&plan=year'));
    expect([...url!.searchParams.keys()]).toEqual(['redirect_url', 'utm_source', 'utm_campaign']);
    expect(url?.searchParams.get('utm_campaign')).toBe('signup');
    expect(url?.searchParams.get('redirect_url')).toBe(
      '/?utm_source=obsidian&utm_campaign=signup&plan=year'
    );
  });

  it('never sends the user back to another site', () => {
    const back = signInRedirectUrl(page('//evil.test/x'))?.searchParams.get('redirect_url');
    expect(new URL(back!, 'https://app.test').origin).toBe('https://app.test');
  });

  it('leaves data requests and server actions alone', () => {
    expect(signInRedirectUrl(page('/dashboard', 'GET', '*/*'))).toBeNull();
    expect(signInRedirectUrl(page('/dashboard', 'POST'))).toBeNull();
  });
});
