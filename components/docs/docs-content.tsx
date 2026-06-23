"use client";

import { useEffect, useState } from "react";
import { PageHead } from "@/components/page-head";

const API_KEY = "sk-relay-XXXX-xxxxxxxxxxxxxxxx";

type CodeTab = { key: string; label: string; lang: string; code: string };

function openaiTabs(baseUrl: string): CodeTab[] {
  return [
    { key: "curl", label: "cURL", lang: "bash", code: `curl -X POST ${baseUrl}/v1/chat/completions \\
  -H "content-type: application/json" \\
  -H "authorization: Bearer ${API_KEY}" \\
  -d '{
    "model": "gpt-5-mini",
    "messages": [{ "role": "user", "content": "hello" }]
  }'` },
    { key: "js", label: "JavaScript", lang: "ts", code: `import OpenAI from "openai";

const client = new OpenAI({
  apiKey: "${API_KEY}",
  baseURL: "${baseUrl}/v1",
});

const res = await client.chat.completions.create({
  model: "gpt-5-mini",
  messages: [{ role: "user", content: "hello" }],
});` },
    { key: "py", label: "Python", lang: "python", code: `from openai import OpenAI

client = OpenAI(
    api_key="${API_KEY}",
    base_url="${baseUrl}/v1",
)

res = client.chat.completions.create(
    model="gpt-5-mini",
    messages=[{"role": "user", "content": "hello"}],
)

print(res.choices[0].message.content)` },
    { key: "stream", label: "Streaming", lang: "python", code: `from openai import OpenAI

client = OpenAI(
    api_key="${API_KEY}",
    base_url="${baseUrl}/v1",
)

stream = client.chat.completions.create(
    model="gpt-5-mini",
    messages=[{"role": "user", "content": "hello stream"}],
    stream=True,
)

for event in stream:
    delta = event.choices[0].delta.content
    if delta:
        print(delta, end="", flush=True)` },
  ];
}

function claudeTabs(baseUrl: string): CodeTab[] {
  return [
    { key: "curl", label: "cURL", lang: "bash", code: `curl -X POST ${baseUrl}/v1/messages \\
  -H "content-type: application/json" \\
  -H "authorization: Bearer ${API_KEY}" \\
  -H "anthropic-version: 2023-06-01" \\
  -d '{
    "model": "claude-haiku-4-5",
    "max_tokens": 512,
    "messages": [{ "role": "user", "content": "hello" }]
  }'` },
    { key: "js", label: "JavaScript", lang: "ts", code: `import Anthropic from "@anthropic-ai/sdk";

const client = new Anthropic({
  apiKey: "${API_KEY}",
  baseURL: "${baseUrl}",
});

const res = await client.messages.create({
  model: "claude-haiku-4-5",
  max_tokens: 512,
  messages: [{ role: "user", content: "hello" }],
});` },
    { key: "py", label: "Python", lang: "python", code: `from anthropic import Anthropic

client = Anthropic(
    api_key="${API_KEY}",
    base_url="${baseUrl}",
)

res = client.messages.create(
    model="claude-haiku-4-5",
    max_tokens=512,
    messages=[{"role": "user", "content": "hello"}],
)

print(res.content[0].text)` },
    { key: "stream", label: "Streaming", lang: "python", code: `from anthropic import Anthropic

client = Anthropic(
    api_key="${API_KEY}",
    base_url="${baseUrl}",
)

with client.messages.stream(
    model="claude-haiku-4-5",
    max_tokens=512,
    messages=[{"role": "user", "content": "hello stream"}],
) as stream:
    for text in stream.text_stream:
        print(text, end="", flush=True)` },
  ];
}

export default function DocsContent() {
  return <DocsBody />;
}

function DocsBody() {
  const [baseUrl, setBaseUrl] = useState("");

  useEffect(() => {
    setBaseUrl(window.location.origin);
  }, []);

  return (
    <div className="container docs">
      <PageHead
        title="API Documentation"
        sub={
          <>
            <span>OpenAI / Claude Compatible Endpoints</span>
            <span className="sep">/</span>
            <span>Unified auth, channel routing, and logging</span>
          </>
        }
      />

      <section className="docs-section">
        <h2>Basics</h2>
        <table className="table docs-table">
          <tbody>
            <tr><td>Base URL</td><td className="mono">{baseUrl || "正在读取浏览器地址"}</td></tr>
            <tr><td>Auth Method</td><td className="mono">Authorization: Bearer {API_KEY}</td></tr>
            <tr><td>OpenAI Endpoint</td><td className="mono">POST /v1/chat/completions</td></tr>
            <tr><td>Claude Endpoint</td><td className="mono">POST /v1/messages</td></tr>
            <tr><td>Model List</td><td className="mono">GET /v1/models</td></tr>
            <tr><td>Usage Query</td><td className="mono">GET /api/v1/usage/:key?range=24h|7d|30d</td></tr>
          </tbody>
        </table>
      </section>

      <section className="docs-section">
        <h2>OpenAI Examples</h2>
        <p>Point your client's base URL to our <span className="mono">/v1</span> endpoint and use an API key generated from this console.</p>
        <CodeTabs tabs={openaiTabs(baseUrl)} />
      </section>

      <section className="docs-section">
        <h2>Claude Examples</h2>
        <p>The Claude-compatible endpoint uses the Messages format. Requests are routed to Claude upstream based on model and channel type.</p>
        <CodeTabs tabs={claudeTabs(baseUrl)} />
      </section>

      <section className="docs-section">
        <h2>Model & Channel Routing</h2>
        <ul>
          <li>OpenAI endpoints only select channels with <span className="mono">type=openai</span>.</li>
          <li>Claude endpoints only select channels with <span className="mono">type=claude</span>.</li>
          <li>When a channel's model list is empty or contains <span className="mono">*</span>, all models are supported.</li>
          <li>When multiple channels match, they are selected by weight. 429, 5xx, and network errors auto-failover to backup channels.</li>
        </ul>
      </section>

      <section className="docs-section">
        <h2>Fetch Model List</h2>
        <p>Use the standard <span className="mono">GET /v1/models</span> endpoint. OpenAI requests only query OpenAI channels; Claude requests only query Claude channels. When an API key allows all channels, the provider is inferred from headers. You can also use <span className="mono">provider=claude|openai</span> to specify explicitly.</p>
        <h3>OpenAI Format</h3>
        <Code lang="bash">{`curl "${baseUrl}/v1/models?provider=openai&format=openai" \
  -H "authorization: Bearer ${API_KEY}"`}</Code>
        <p>Response:</p>
        <Code lang="json">{`{
  "object": "list",
  "data": [
    {
      "id": "gpt-5-mini",
      "object": "model",
      "created": 1780000000,
      "owned_by": "api-proxy"
    }
  ]
}`}</Code>
        <h3>Claude Format</h3>
        <Code lang="bash">{`curl "${baseUrl}/v1/models?provider=claude&format=claude" \
  -H "x-api-key: ${API_KEY}" \
  -H "anthropic-version: 2023-06-01"`}</Code>
        <p>Response:</p>
        <Code lang="json">{`{
  "data": [
    {
      "id": "claude-haiku-4-5",
      "type": "model",
      "display_name": "claude-haiku-4-5",
      "created_at": "1970-01-01T00:00:00Z"
    }
  ],
  "object": "list"
}`}</Code>
      </section>

      <section className="docs-section">
        <h2>Usage Query</h2>
        <Code lang="bash">{`curl "${baseUrl}/api/v1/usage/${API_KEY}?range=24h"`}</Code>
        <p>Returns request count, input/output tokens, cache tokens, success/failure counts, and per-model breakdown.</p>
      </section>
    </div>
  );
}

function escapeHtml(s: string) {
  return s
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function highlight(code: string, lang: string) {
  let html = escapeHtml(code);
  html = html.replace(/(&quot;.*?&quot;|'[^']*')/g, '<span class="tok-str">$1</span>');
  html = html.replace(/\b(import|from|const|await|new|return|curl|POST|GET|with|for|in|as|if|print)\b/g, '<span class="tok-kw">$1</span>');
  if (lang === "bash") {
    html = html.replace(/(\s)(-[A-Za-z]|--[a-zA-Z0-9-]+)/g, '$1<span class="tok-flag">$2</span>');
  }
  html = html.replace(/\b(true|false|null|True|False|None)\b/g, '<span class="tok-lit">$1</span>');
  return html;
}

function CodeTabs({ tabs }: { tabs: CodeTab[] }) {
  const [active, setActive] = useState(tabs[0]?.key ?? "");
  const tab = tabs.find(t => t.key === active) ?? tabs[0];
  return (
    <div className="docs-tabs">
      <div className="docs-tabbar">
        {tabs.map(t => (
          <button
            key={t.key}
            className={t.key === tab.key ? "active" : ""}
            onClick={() => setActive(t.key)}
          >
            {t.label}
          </button>
        ))}
      </div>
      <Code lang={tab.lang}>{tab.code}</Code>
    </div>
  );
}

function Code({ children, lang = "text" }: { children: string; lang?: string }) {
  const [copied, setCopied] = useState(false);
  async function copy() {
    await navigator.clipboard?.writeText(children);
    setCopied(true);
    setTimeout(() => setCopied(false), 1200);
  }
  return (
    <div className="docs-code-wrap">
      <div className="docs-code-head">
        <span className="mono">{lang}</span>
        <button className="btn sm ghost" onClick={copy}>{copied ? "Copied" : "Copy"}</button>
      </div>
      <pre className="docs-code"><code dangerouslySetInnerHTML={{ __html: highlight(children, lang) }} /></pre>
    </div>
  );
}
