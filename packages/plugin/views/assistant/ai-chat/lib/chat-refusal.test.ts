import {
  isAuthError,
  mentionsStatus,
  toChatRefusedError,
} from "./chat-refusal";

const refusal = (status: number, body: unknown) =>
  toChatRefusedError(
    new Response(typeof body === "string" ? body : JSON.stringify(body), {
      status,
    })
  );

describe("chat refusals", () => {
  it("does not take a token count containing 401 for a refused key", async () => {
    const error = await refusal(429, {
      error: "Token limit exceeded. Used 1401234/1403500 tokens.",
    });
    expect(error.message).toContain("Used 1401234");
    expect(isAuthError(error)).toBe(false);
    [401, 403, 500].forEach(status =>
      expect(mentionsStatus(error, status)).toBe(false)
    );
  });

  it("recognises a refused key whatever the server's wording", async () => {
    expect(isAuthError(await refusal(401, { error: "Invalid key" }))).toBe(true);
  });

  it("falls back to the status when the body is a gateway page", async () => {
    const error = await refusal(429, "<html>Too many requests</html>");
    expect(mentionsStatus(error, 429)).toBe(true);
    expect(isAuthError(error)).toBe(false);
  });

  it("still reads the text of errors that carry no status", () => {
    expect(isAuthError(new Error("Unauthorized"))).toBe(true);
    expect(mentionsStatus(new Error("Request failed, status 500"), 500)).toBe(true);
  });
});
