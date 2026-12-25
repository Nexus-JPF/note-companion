import { requestUrl } from "obsidian";

export type ObsidianFetchInit = {
  method?: string;
  headers?: Record<string, string> | Headers;
  body?: string | ArrayBuffer | FormData | Blob | null;
  signal?: AbortSignal;
  /**
   * Pass true to throw on 4xx/5xx. By default a refusal comes back as a normal
   * Response, like fetch, so callers must check `ok` before using the body.
   */
  throw?: boolean;
};

function normalizeHeaders(
  headers?: Record<string, string> | Headers
): Record<string, string> {
  if (!headers) return {};
  if (headers instanceof Headers) {
    const result: Record<string, string> = {};
    headers.forEach((value, key) => {
      result[key] = value;
    });
    return result;
  }
  return { ...headers };
}

async function normalizeBody(
  body?: string | ArrayBuffer | FormData | Blob | null,
  headers: Record<string, string> = {}
): Promise<{
  body?: string | ArrayBuffer;
  contentType?: string;
  headers: Record<string, string>;
}> {
  if (body == null) {
    return { headers };
  }
  if (typeof body === "string" || body instanceof ArrayBuffer) {
    return { body, headers };
  }
  if (body instanceof Blob) {
    return { body: await body.arrayBuffer(), headers };
  }
  if (body instanceof FormData) {
    const boundary = `----ObsidianFetch${Date.now()}`;
    const chunks: Uint8Array[] = [];
    const encoder = new TextEncoder();

    const entries: [string, FormDataEntryValue][] = [];
    body.forEach((value, key) => {
      entries.push([key, value]);
    });

    for (const [key, value] of entries) {
      if (value instanceof Blob) {
        const fileName = value instanceof File ? value.name : "blob";
        const partHeader =
          `--${boundary}\r\n` +
          `Content-Disposition: form-data; name="${key}"; filename="${fileName}"\r\n` +
          `Content-Type: ${value.type || "application/octet-stream"}\r\n\r\n`;
        chunks.push(encoder.encode(partHeader));
        chunks.push(new Uint8Array(await value.arrayBuffer()));
        chunks.push(encoder.encode("\r\n"));
      } else {
        const part =
          `--${boundary}\r\n` +
          `Content-Disposition: form-data; name="${key}"\r\n\r\n` +
          `${value}\r\n`;
        chunks.push(encoder.encode(part));
      }
    }
    chunks.push(encoder.encode(`--${boundary}--\r\n`));

    const totalLength = chunks.reduce((sum, chunk) => sum + chunk.length, 0);
    const combined = new Uint8Array(totalLength);
    let offset = 0;
    for (const chunk of chunks) {
      combined.set(chunk, offset);
      offset += chunk.length;
    }

    const normalizedHeaders = { ...headers };
    delete normalizedHeaders["Content-Type"];
    delete normalizedHeaders["content-type"];

    return {
      body: combined.buffer,
      contentType: `multipart/form-data; boundary=${boundary}`,
      headers: normalizedHeaders,
    };
  }

  return { body: String(body), headers };
}

function createBodyStream(text: string): ReadableStream<Uint8Array> {
  const encoded = new TextEncoder().encode(text);
  return new ReadableStream({
    start(controller) {
      controller.enqueue(encoded);
      controller.close();
    },
  });
}

/** Header the server reads to tag its error reports with the plugin version. */
export const PLUGIN_VERSION_HEADER = "X-Note-Companion-Version";

/**
 * Header that marks a request as made while an inbox file is processed. The
 * server uses the first one to learn the account is activated (see
 * docs/adr/0003-activation-from-inbox-header.md). No request is ever made just
 * to send it.
 */
export const REQUEST_SOURCE_HEADER = "X-Note-Companion-Source";

let inboxRunsInFlight = 0;

/**
 * Runs `task` with requests to the server marked as coming from the inbox.
 * Requests from elsewhere (sidebar, chat) made while an inbox file is being
 * processed are marked too; that only matters for an account's first
 * activation, which the inbox run is already causing.
 */
export async function runAsInboxRequests<T>(task: () => Promise<T>): Promise<T> {
  inboxRunsInFlight++;
  try {
    return await task();
  } finally {
    inboxRunsInFlight--;
  }
}

let serverContext: { getServerUrl: () => string; version: string } | null =
  null;

/**
 * Called once at plugin load. Requests to the Note Companion server then carry
 * the plugin version, so server-side error reports show which release failed.
 * Requests to any other host are left unchanged.
 */
export function setServerRequestContext(
  getServerUrl: () => string,
  version: string
): void {
  serverContext = { getServerUrl, version };
}

export function withPluginVersionHeader(
  url: string,
  headers: Record<string, string>
): Record<string, string> {
  if (!serverContext) return headers;
  const base = serverContext.getServerUrl().replace(/\/$/, "");
  if (!base || !(url === base || url.startsWith(`${base}/`))) return headers;
  const withVersion = { ...headers, [PLUGIN_VERSION_HEADER]: serverContext.version };
  return inboxRunsInFlight > 0
    ? { ...withVersion, [REQUEST_SOURCE_HEADER]: "inbox" }
    : withVersion;
}

function resolveUrl(input: string | URL | Request): string {
  if (typeof input === "string") return input;
  if (input instanceof URL) return input.toString();
  return input.url;
}

/**
 * Wraps Obsidian's requestUrl to match the fetch API signature.
 * Use instead of global fetch in the Obsidian Electron environment.
 * Like fetch, it only throws when no answer arrives, never for a 4xx or 5xx.
 */
export async function obsidianFetch(
  input: string | URL | Request,
  init?: ObsidianFetchInit
): Promise<Response> {
  const urlString = resolveUrl(input);
  const method =
    init?.method || (input instanceof Request ? input.method : "GET");
  const headers = withPluginVersionHeader(
    urlString,
    normalizeHeaders(
      init?.headers || (input instanceof Request ? input.headers : undefined)
    )
  );
  const bodyInput =
    init?.body ?? (input instanceof Request ? undefined : undefined);

  const {
    body,
    contentType,
    headers: requestHeaders,
  } = await normalizeBody(bodyInput, headers);

  const fetchPromise = requestUrl({
    url: urlString,
    method,
    headers: requestHeaders,
    body,
    contentType,
    // requestUrl throws on 4xx/5xx unless told not to, which hides the server's message
    throw: init?.throw ?? false,
  }).then(response => {
    const responseText = response.text;

    return {
      ok: response.status >= 200 && response.status < 300,
      status: response.status,
      statusText: "",
      body: createBodyStream(responseText),
      text: async () => responseText,
      json: async () => {
        try {
          return typeof response.json === "string"
            ? (JSON.parse(response.json) as unknown)
            : (response.json as unknown);
        } catch {
          throw new Error("Invalid JSON response");
        }
      },
      headers: new Headers(response.headers || {}),
    } as Response;
  });

  if (init?.signal) {
    if (init.signal.aborted) {
      throw new DOMException("The operation was aborted.", "AbortError");
    }
    return Promise.race([
      fetchPromise,
      new Promise<Response>((_, reject) => {
        init.signal?.addEventListener("abort", () => {
          reject(new DOMException("The operation was aborted.", "AbortError"));
        });
      }),
    ]);
  }

  return fetchPromise;
}
