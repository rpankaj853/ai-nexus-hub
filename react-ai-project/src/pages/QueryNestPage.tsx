import { useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { Toast } from "primereact/toast";
import ReactMarkdown from "react-markdown";
import { showToastError } from "@/common/utils";
import { TOKEN_KEYS, clearSessionAndRedirect } from "@/common/apiService";
import { ROUTES } from "@/routes/routes";

type SourceType = "pdf" | "url";

interface Source {
  source: string;
  page?: number;
}

function QueryNestPage() {
  const toastRef = useRef<Toast>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const navigate = useNavigate();
  const [limitExceeded, setLimitExceeded] = useState(false);

  const [sourceType, setSourceType] = useState<SourceType>("pdf");
  const [question, setQuestion] = useState("");
  const [url, setUrl] = useState("");
  const [file, setFile] = useState<File | null>(null);
  const [answer, setAnswer] = useState("");
  const [sources, setSources] = useState<Source[]>([]);
  const [loading, setLoading] = useState(false);

  function handleFileChange(e: React.ChangeEvent<HTMLInputElement>) {
    setFile(e.target.files?.[0] ?? null);
  }

  function handleSourceSwitch(type: SourceType) {
    setSourceType(type);
    setUrl("");
    setFile(null);
    setAnswer("");
    setSources([]);
    if (fileInputRef.current) fileInputRef.current.value = "";
  }

  async function handleAsk() {
    if (!question.trim()) {
      showToastError(toastRef, "Required", "Please enter a question.");
      return;
    }
    if (sourceType === "url" && !url.trim()) {
      showToastError(toastRef, "Required", "Please enter a URL.");
      return;
    }
    if (sourceType === "pdf" && !file) {
      showToastError(toastRef, "Required", "Please upload a PDF file.");
      return;
    }

    const formData = new FormData();
    formData.append("question", question.trim());
    formData.append("source_type", sourceType);
    if (sourceType === "url") formData.append("url", url.trim());
    if (sourceType === "pdf" && file) formData.append("file", file);

    setLoading(true);
    setAnswer("");
    setSources([]);
    setLimitExceeded(false);

    try {
      const token = localStorage.getItem(TOKEN_KEYS.access);
      const res = await fetch(`${import.meta.env.VITE_API_BASE_URL ?? ""}/api/v1/rag/ask`, {
        method: "POST",
        headers: { ...(token ? { Authorization: `Bearer ${token}` } : {}) },
        body: formData,
      });

      if (res.status === 401) {
        clearSessionAndRedirect();
        return;
      }
      if (!res.ok) {
        const errBody = await res.json().catch(() => null);
        // support both { status, message, data } wrapper and legacy { detail } shape
        const wrapper = errBody?.data ?? errBody?.detail ?? errBody;
        if (wrapper?.limit_exceeded) {
          setLimitExceeded(true);
          showToastError(toastRef, "Limit Reached", wrapper.message ?? errBody?.message ?? "Daily limit reached.");
        } else {
          showToastError(toastRef, "Error", errBody?.message ?? wrapper?.message ?? "Request failed. Please try again.");
        }
        return;
      }
      if (!res.body) {
        showToastError(toastRef, "Error", "No response body received.");
        return;
      }

      const reader = res.body.getReader();
      const decoder = new TextDecoder();
      let buffer = "";

      outer: while (true) {
        const { done, value } = await reader.read();
        if (done) break;

        // A network read can end mid-line, so keep the unfinished tail for the next read.
        buffer += decoder.decode(value, { stream: true });
        const lines = buffer.split("\n");
        buffer = lines.pop() ?? "";

        for (const line of lines) {
          if (!line.startsWith("data: ")) continue;
          try {
            const event = JSON.parse(line.slice(6));
            if (event.type === "metadata") {
              setSources(event.sources ?? []);
            } else if (event.type === "token") {
              setAnswer((prev) => prev + event.content);
            } else if (event.type === "error") {
              showToastError(toastRef, "Error", event.content ?? "Something went wrong.");
            } else if (event.type === "done") {
              break outer;
            }
          } catch {
            // skip malformed lines
          }
        }
      }
    } catch (err: unknown) {
      const message =
        (err as { message?: string })?.message ?? "Something went wrong. Please try again.";
      showToastError(toastRef, "Error", message);
    } finally {
      setLoading(false);
    }
  }

  const hasResult = answer || loading;

  const dedupedSources = Array.from(
    sources.reduce((map, s) => {
      if (!map.has(s.source)) map.set(s.source, []);
      if (s.page !== undefined) map.get(s.source)!.push(s.page);
      return map;
    }, new Map<string, number[]>())
  );

  return (
    <div className="relative z-10 flex min-h-screen flex-col items-center px-6 pt-6 sm:pt-28 pb-16 text-white">
      <Toast ref={toastRef} />

      {/* Back button */}
      <div className="mb-4 w-full max-w-5xl">
        <button
          onClick={() => navigate(-1)}
          className="flex items-center gap-2 rounded-full border border-white/15 bg-white/5 px-4 py-2 text-sm text-white/60 transition hover:bg-white/10 hover:text-white"
        >
          <i className="pi pi-arrow-left text-xs" />
          Back
        </button>
      </div>

      {/* Header */}
      <div className="mb-8 text-center">
        <div className="mx-auto mb-3 flex h-14 w-14 items-center justify-center rounded-2xl bg-linear-to-br from-violet-500 to-indigo-600 shadow-[0_8px_30px_rgba(109,40,217,0.4)]">
          <i className="pi pi-comments text-2xl" />
        </div>
        <h1 className="text-3xl font-bold">QueryNest</h1>
        <p className="mt-1 text-sm text-white/50">Ask anything from a PDF or a webpage.</p>
      </div>

      {/* Two-column layout */}
      <div className="w-full max-w-5xl flex flex-col lg:flex-row gap-6 items-start">

        {/* LEFT — form */}
        <div className="w-full lg:w-105 shrink-0 flex flex-col gap-5">
          {/* Source type toggle */}
          <div className="flex rounded-full border border-white/15 bg-white/5 p-1">
            {(["pdf", "url"] as SourceType[]).map((type) => (
              <button
                key={type}
                onClick={() => handleSourceSwitch(type)}
                className={`flex-1 rounded-full py-2 text-sm font-medium transition ${
                  sourceType === type
                    ? "bg-white text-black shadow"
                    : "text-white/60 hover:text-white"
                }`}
              >
                {type === "pdf" ? (
                  <><i className="pi pi-file-pdf mr-2" />PDF</>
                ) : (
                  <><i className="pi pi-link mr-2" />URL</>
                )}
              </button>
            ))}
          </div>

          {/* Source input */}
          {sourceType === "url" ? (
            <input
              type="url"
              placeholder="https://example.com/article"
              value={url}
              onChange={(e) => setUrl(e.target.value)}
              className="h-13.5 w-full rounded-full border border-white/30 bg-white/10 px-6 text-sm text-white placeholder:text-white/60 backdrop-blur-md outline-none focus:border-white/60 focus:bg-white/15 transition"
            />
          ) : (
            <label className="flex h-13.5 w-full cursor-pointer items-center gap-3 rounded-full border border-dashed border-white/30 bg-white/10 px-6 text-sm text-white/70 backdrop-blur-md transition hover:border-white/50 hover:bg-white/15">
              <i className="pi pi-upload text-base" />
              <span className="truncate">{file ? file.name : "Choose a PDF file"}</span>
              <input ref={fileInputRef} type="file" accept=".pdf" className="hidden" onChange={handleFileChange} />
            </label>
          )}

          {/* Question input */}
          <textarea
            placeholder="Ask your question here..."
            value={question}
            onChange={(e) => setQuestion(e.target.value)}
            rows={4}
            className="w-full resize-none rounded-2xl border border-white/30 bg-white/10 px-5 py-4 text-sm text-white placeholder:text-white/60 backdrop-blur-md outline-none focus:border-white/60 focus:bg-white/15 transition"
          />

          {/* Ask + Reset buttons */}
          <div className="flex gap-3">
            <button
              onClick={handleAsk}
              disabled={loading}
              className="flex h-13.5 flex-1 items-center justify-center gap-2 rounded-full bg-white text-sm font-semibold text-black shadow-[0_8px_30px_rgba(255,255,255,0.15)] transition hover:bg-white/90 disabled:opacity-60 disabled:cursor-not-allowed"
            >
              {loading ? (
                <><i className="pi pi-spin pi-spinner text-base" /> Thinking...</>
              ) : (
                <><i className="pi pi-send text-base" /> Ask QueryNest</>
              )}
            </button>
            <button
              onClick={() => {
                setQuestion("");
                setUrl("");
                setFile(null);
                setAnswer("");
                setSources([]);
                setLimitExceeded(false);
                if (fileInputRef.current) fileInputRef.current.value = "";
              }}
              disabled={loading}
              title="Reset"
              className="flex h-13.5 w-13.5 shrink-0 items-center justify-center rounded-full border border-white/20 bg-white/5 text-white/60 transition hover:bg-white/10 hover:text-white disabled:opacity-40 disabled:cursor-not-allowed"
            >
              <i className="pi pi-refresh text-base" />
            </button>
          </div>
        </div>

        {/* RIGHT — answer + sources */}
        <div className="flex-1 flex flex-col gap-4 min-w-0">
          {/* Limit exceeded banner */}
          {limitExceeded && (
            <div className="rounded-2xl border border-amber-400/30 bg-amber-400/10 p-5 flex flex-col gap-3">
              <div className="flex items-start gap-3">
                <i className="pi pi-exclamation-triangle text-amber-400 text-lg mt-0.5 shrink-0" />
                <div>
                  <p className="text-sm font-semibold text-amber-300">Daily limit reached</p>
                  <p className="mt-1 text-xs text-white/60 leading-relaxed">
                    You've used all your free queries for today. Upgrade to ask more questions.
                  </p>
                </div>
              </div>
              <button
                onClick={() => navigate(ROUTES.upgrade)}
                className="h-9 w-full rounded-full bg-amber-400 text-xs font-semibold text-black transition hover:bg-amber-300"
              >
                View Upgrade Plans
              </button>
            </div>
          )}

          {!hasResult && !sources.length && !limitExceeded ? (
            <div className="flex flex-col items-center justify-center h-64 rounded-2xl border border-dashed border-white/10 text-white/20 gap-3">
              <i className="pi pi-comments text-4xl" />
              <p className="text-sm">Your answer will appear here</p>
            </div>
          ) : (
            <>
              {/* Streaming answer */}
              {hasResult && (
                <div className="rounded-2xl border border-white/10 bg-white/5 p-5 backdrop-blur-md">
                  <p className="mb-3 text-xs font-semibold uppercase tracking-wider text-white/40">Answer</p>
                  <div className="prose prose-sm prose-invert max-w-none text-white/90
                    [&>p]:leading-relaxed [&>p]:mb-3 [&>p:last-child]:mb-0
                    [&>ol]:pl-5 [&>ol]:space-y-1.5
                    [&>ul]:pl-5 [&>ul]:space-y-1.5
                    [&_li]:leading-relaxed
                    [&_strong]:text-white [&_strong]:font-semibold">
                    <ReactMarkdown>{answer}</ReactMarkdown>
                    {loading && <span className="inline-block h-3.5 w-0.5 animate-pulse bg-white/70 align-middle" />}
                  </div>
                </div>
              )}

              {/* Sources */}
              {dedupedSources.length > 0 && (
                <div className="rounded-2xl border border-white/10 bg-white/5 p-5 backdrop-blur-md">
                  <p className="mb-3 text-xs font-semibold uppercase tracking-wider text-white/40">Sources</p>
                  <ul className="flex flex-col gap-2">
                    {dedupedSources.map(([src, pages]) => (
                      <li key={src} className="flex items-center gap-2 text-sm text-white/70">
                        <i className="pi pi-file text-xs text-white/30 shrink-0" />
                        <span className="truncate">{src}</span>
                        {pages.length > 0 && (
                          <span className="ml-auto shrink-0 text-xs text-white/30">
                            p.{[...new Set(pages)].sort((a, b) => a - b).join(", ")}
                          </span>
                        )}
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </>
          )}
        </div>
      </div>
    </div>
  );
}

export default QueryNestPage;
