import { readRequestUrlError } from "./api-json";
import { answerRequestUrl } from "../__mocks__/request-url";

const refusalFrom = async (status: number, body: unknown) => {
  const requestUrl = jest.fn();
  answerRequestUrl(requestUrl, status, body);
  return (await requestUrl({ throw: false })) as { json: unknown };
};

describe("readRequestUrlError", () => {
  it("reads the server's reason", async () => {
    const response = await refusalFrom(429, { error: "Token limit exceeded" });
    expect(readRequestUrlError(response)).toBe("Token limit exceeded");
  });

  it("is undefined, instead of throwing, for a gateway page", async () => {
    const response = await refusalFrom(502, "<html>Bad gateway</html>");
    expect(readRequestUrlError(response)).toBeUndefined();
  });
});
