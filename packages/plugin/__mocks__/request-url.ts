/**
 * Makes a mocked `requestUrl` answer the way Obsidian's does: a 4xx or 5xx
 * throws unless the caller passed `throw: false`, and reading `json` throws
 * when the body is not JSON. Use it instead of a plain resolved value, which
 * hides the first case (that is how sign-in errors went unseen until 3.6.57).
 */
export function answerRequestUrl(
  requestUrl: jest.Mock,
  status: number,
  body: unknown
): void {
  const text = typeof body === "string" ? body : JSON.stringify(body);
  requestUrl.mockImplementation(async (request: { throw?: boolean }) => {
    if (status >= 400 && request.throw !== false) {
      throw Object.assign(new Error(`Request failed, status ${status}`), {
        status,
      });
    }
    return {
      status,
      text,
      headers: {},
      get json(): unknown {
        return JSON.parse(text);
      },
    };
  });
}
