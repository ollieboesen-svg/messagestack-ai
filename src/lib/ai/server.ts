// ============================================================================
// Server-only model access. Reads secrets from the environment and must never
// be imported from a client component.
//
// Azure OpenAI is preferred (data stays in the customer's Azure tenant, which
// matters for enterprise security review). OpenAI is supported as a fallback.
//
//   AZURE_OPENAI_ENDPOINT     https://<resource>.openai.azure.com
//   AZURE_OPENAI_API_KEY      key from the Azure portal
//   AZURE_OPENAI_DEPLOYMENT   your deployment name, e.g. gpt-4o-mini
//   AZURE_OPENAI_API_VERSION  optional, defaults to 2024-10-21
//
//   OPENAI_API_KEY / OPENAI_MODEL (optional fallback, model defaults to gpt-4o-mini)
// ============================================================================

export interface AiConfig {
  provider: "azure" | "openai";
  label: string;
  url: string;
  headers: Record<string, string>;
  model?: string;
}

export class AiError extends Error {
  constructor(
    message: string,
    public status = 502
  ) {
    super(message);
  }
}

export function getAiConfig(): AiConfig | null {
  const endpoint = process.env.AZURE_OPENAI_ENDPOINT?.trim();
  const azureKey = process.env.AZURE_OPENAI_API_KEY?.trim();
  const deployment = process.env.AZURE_OPENAI_DEPLOYMENT?.trim();
  if (endpoint && azureKey && deployment) {
    const version = process.env.AZURE_OPENAI_API_VERSION?.trim() || "2024-10-21";
    return {
      provider: "azure",
      label: "Azure OpenAI",
      url: `${endpoint.replace(/\/+$/, "")}/openai/deployments/${encodeURIComponent(
        deployment
      )}/chat/completions?api-version=${encodeURIComponent(version)}`,
      headers: { "api-key": azureKey },
    };
  }

  const openaiKey = process.env.OPENAI_API_KEY?.trim();
  if (openaiKey) {
    return {
      provider: "openai",
      label: "OpenAI",
      url: "https://api.openai.com/v1/chat/completions",
      headers: { Authorization: `Bearer ${openaiKey}` },
      model: process.env.OPENAI_MODEL?.trim() || "gpt-4o-mini",
    };
  }

  return null;
}

const TIMEOUT_MS = 24_000;

/**
 * Ask the model for a JSON object. Starts with the widely supported
 * `max_tokens` + `temperature` parameters and, if the deployment rejects them
 * (newer reasoning models do), retries once with `max_completion_tokens`.
 */
export async function chatJson(cfg: AiConfig, system: string, user: string, maxTokens = 1400): Promise<string> {
  const base = {
    ...(cfg.model ? { model: cfg.model } : {}),
    messages: [
      { role: "system", content: system },
      { role: "user", content: user },
    ],
    response_format: { type: "json_object" },
  };

  const send = (legacyParams: boolean) =>
    fetch(cfg.url, {
      method: "POST",
      headers: { "Content-Type": "application/json", ...cfg.headers },
      body: JSON.stringify(
        legacyParams
          ? { ...base, temperature: 0.3, max_tokens: maxTokens }
          : { ...base, max_completion_tokens: maxTokens * 3 }
      ),
      signal: AbortSignal.timeout(TIMEOUT_MS),
    });

  let res: Response;
  try {
    res = await send(true);
    if (res.status === 400) {
      const detail = await res.text();
      if (/max_tokens|max_completion_tokens|temperature|unsupported/i.test(detail)) {
        res = await send(false);
      } else {
        throw new AiError(`${cfg.label} rejected the request (400)`, 502);
      }
    }
  } catch (err) {
    if (err instanceof AiError) throw err;
    const name = (err as Error)?.name;
    throw new AiError(
      name === "TimeoutError" || name === "AbortError"
        ? `${cfg.label} took too long to respond`
        : `Couldn't reach ${cfg.label}`,
      504
    );
  }

  if (res.status === 401 || res.status === 403) throw new AiError(`${cfg.label} rejected the credentials`, 502);
  if (res.status === 404) throw new AiError(`${cfg.label} deployment or model not found`, 502);
  if (res.status === 429) throw new AiError(`${cfg.label} rate limit reached, try again shortly`, 429);
  if (!res.ok) throw new AiError(`${cfg.label} returned an error (${res.status})`, 502);

  const data = (await res.json().catch(() => null)) as {
    choices?: { message?: { content?: string }; finish_reason?: string }[];
  } | null;
  const choice = data?.choices?.[0];
  if (choice?.finish_reason === "content_filter") throw new AiError(`${cfg.label} content filter blocked the response`);
  const content = choice?.message?.content;
  if (!content) throw new AiError(`${cfg.label} returned an empty response`);
  return content;
}
