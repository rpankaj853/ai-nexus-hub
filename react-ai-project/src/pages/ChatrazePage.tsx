import { useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import ReactMarkdown from "react-markdown";
import { Toast } from "primereact/toast";
import { TOKEN_KEYS, clearSessionAndRedirect } from "@/common/apiService";
import { showToastError } from "@/common/utils";
import { ROUTES } from "@/routes/routes";

const API = (path: string) => `${import.meta.env.VITE_API_BASE_URL ?? ""}${path}`;

function authHeaders(): Record<string, string> {
  const token = localStorage.getItem(TOKEN_KEYS.access);
  return token ? { Authorization: `Bearer ${token}` } : {};
}

interface Conversation {
  id: string;
  title: string;
  is_compacted: boolean;
  created_at: string;
  updated_at: string;
}

interface Message {
  id: string;
  role: "user" | "assistant" | "system";
  content: string;
  is_summary: boolean;
  created_at: string;
}

// ── Date grouping ─────────────────────────────────────────────────────────────

function groupConversations(convs: Conversation[]) {
  if (!Array.isArray(convs)) return { Today: [], Yesterday: [], "Last 7 days": [], Older: [] };
  const now = new Date();
  const today = now.toDateString();
  const yesterday = new Date(now.getTime() - 86400000).toDateString();
  const weekAgo = new Date(now.getTime() - 7 * 86400000);

  const groups: Record<string, Conversation[]> = {
    Today: [],
    Yesterday: [],
    "Last 7 days": [],
    Older: [],
  };

  for (const c of convs) {
    const d = new Date(c.updated_at);
    const ds = d.toDateString();
    if (ds === today) groups["Today"].push(c);
    else if (ds === yesterday) groups["Yesterday"].push(c);
    else if (d >= weekAgo) groups["Last 7 days"].push(c);
    else groups["Older"].push(c);
  }

  return groups;
}

// ── Suggestion chips ──────────────────────────────────────────────────────────

const SUGGESTIONS = [
  { icon: "pi-pen-to-square", text: "Summarise a document for me" },
  { icon: "pi-search", text: "Explain a complex topic simply" },
  { icon: "pi-code", text: "Help me debug some code" },
  { icon: "pi-lightbulb", text: "Brainstorm ideas for a project" },
];

// ── Main component ────────────────────────────────────────────────────────────

function ChatrazePage() {
  const navigate = useNavigate();
  const toastRef = useRef<Toast>(null);
  const bottomRef = useRef<HTMLDivElement>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [conversations, setConversations] = useState<Conversation[]>([]);
  const [activeConvId, setActiveConvId] = useState<string | null>(null);
  const [messages, setMessages] = useState<Message[]>([]);
  const [documentName, setDocumentName] = useState<string | null>(null);
  const [isCompacted, setIsCompacted] = useState(false);

  const [input, setInput] = useState("");
  const [pendingFile, setPendingFile] = useState<File | null>(null);
  const [loading, setLoading] = useState(false);
  const [uploadingDoc, setUploadingDoc] = useState(false);
  const [limitExceeded, setLimitExceeded] = useState(false);
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [loadingConv, setLoadingConv] = useState(false);
  const [renamingId, setRenamingId] = useState<string | null>(null);
  const [renameValue, setRenameValue] = useState("");

  // ── Load conversations on mount ───────────────────────────────────────────

  useEffect(() => {
    fetchConversations();
  }, []);

  async function fetchConversations() {
    try {
      const res = await fetch(API("/api/v1/chatraze/conversations"), {
        headers: authHeaders(),
      });
      if (res.status === 401) { clearSessionAndRedirect(); return; }
      if (!res.ok) return;
      const json = await res.json();
      const data = json.data ?? json;
      setConversations(Array.isArray(data) ? data : []);
    } catch {
      // silently fail
    }
  }

  // ── Auto-scroll on new messages ───────────────────────────────────────────

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, loading]);

  // ── Auto-resize textarea ──────────────────────────────────────────────────

  useEffect(() => {
    const ta = textareaRef.current;
    if (!ta) return;
    ta.style.height = "auto";
    ta.style.height = `${Math.min(ta.scrollHeight, 200)}px`;
  }, [input]);

  // ── Select conversation ───────────────────────────────────────────────────

  async function selectConversation(id: string) {
    setSidebarOpen(false);
    setActiveConvId(id);
    setMessages([]);
    setLimitExceeded(false);
    setLoadingConv(true);
    try {
      const res = await fetch(API(`/api/v1/chatraze/conversations/${id}`), {
        headers: authHeaders(),
      });
      if (res.status === 401) { clearSessionAndRedirect(); return; }
      if (!res.ok) return;
      const json = await res.json();
      const data = json.data ?? json;
      setMessages(data.messages ?? []);
      setIsCompacted(data.is_compacted ?? false);
      setDocumentName(data.document ?? null);
    } catch {
      showToastError(toastRef, "Error", "Could not load conversation.");
    } finally {
      setLoadingConv(false);
    }
  }

  // ── New chat ──────────────────────────────────────────────────────────────

  async function newChat() {
    setSidebarOpen(false);
    try {
      const res = await fetch(API("/api/v1/chatraze/conversations"), {
        method: "POST",
        headers: authHeaders(),
      });
      if (res.status === 401) { clearSessionAndRedirect(); return; }
      if (!res.ok) return;
      const json = await res.json();
      const conv: Conversation = json.data ?? json;
      setConversations((prev) => [conv, ...prev]);
      setActiveConvId(conv.id);
      setMessages([]);
      setDocumentName(null);
      setIsCompacted(false);
      setLimitExceeded(false);
      setInput("");
      setPendingFile(null);
    } catch {
      showToastError(toastRef, "Error", "Could not create chat.");
    }
  }

  // ── Delete conversation ───────────────────────────────────────────────────

  async function deleteConversation(id: string, e: React.MouseEvent) {
    e.stopPropagation();
    try {
      const res = await fetch(API(`/api/v1/chatraze/conversations/${id}`), {
        method: "DELETE",
        headers: authHeaders(),
      });
      if (res.status === 401) { clearSessionAndRedirect(); return; }
      setConversations((prev) => prev.filter((c) => c.id !== id));
      if (activeConvId === id) {
        setActiveConvId(null);
        setMessages([]);
        setDocumentName(null);
        setIsCompacted(false);
      }
    } catch {
      showToastError(toastRef, "Error", "Could not delete.");
    }
  }

  // ── Rename conversation ───────────────────────────────────────────────────

  async function submitRename(id: string) {
    if (!renameValue.trim()) { setRenamingId(null); return; }
    try {
      const form = new FormData();
      form.append("title", renameValue.trim());
      const res = await fetch(API(`/api/v1/chatraze/conversations/${id}`), {
        method: "PATCH",
        headers: authHeaders(),
        body: form,
      });
      if (!res.ok) return;
      const json = await res.json();
      const updated: Conversation = json.data ?? json;
      setConversations((prev) => prev.map((c) => (c.id === id ? updated : c)));
    } catch {
      // silent
    } finally {
      setRenamingId(null);
    }
  }

  // ── Upload document ───────────────────────────────────────────────────────

  async function uploadDocument(file: File) {
    if (!activeConvId) return;
    setUploadingDoc(true);
    try {
      const form = new FormData();
      form.append("file", file);
      const res = await fetch(API(`/api/v1/chatraze/conversations/${activeConvId}/documents`), {
        method: "POST",
        headers: authHeaders(),
        body: form,
      });
      if (res.status === 401) { clearSessionAndRedirect(); return; }
      if (!res.ok) {
        showToastError(toastRef, "Error", "Document upload failed.");
        return;
      }
      const json = await res.json();
      const data = json.data ?? json;
      setDocumentName(data.filename);
      setPendingFile(null);
    } catch {
      showToastError(toastRef, "Error", "Upload failed.");
    } finally {
      setUploadingDoc(false);
    }
  }

  // ── Send message ──────────────────────────────────────────────────────────

  async function sendMessage(text?: string) {
    const messageText = (text ?? input).trim();
    if (!messageText || loading) return;

    // Create conversation if none active
    let convId = activeConvId;
    if (!convId) {
      try {
        const res = await fetch(API("/api/v1/chatraze/conversations"), {
          method: "POST",
          headers: authHeaders(),
        });
        if (res.status === 401) { clearSessionAndRedirect(); return; }
        const json = await res.json();
        const conv: Conversation = json.data ?? json;
        convId = conv.id;
        setConversations((prev) => [conv, ...prev]);
        setActiveConvId(conv.id);
      } catch {
        showToastError(toastRef, "Error", "Could not start chat.");
        return;
      }
    }

    // Upload pending document first
    if (pendingFile) {
      await uploadDocument(pendingFile);
    }

    // Optimistic user message
    const tempUserMsg: Message = {
      id: `temp-${Date.now()}`,
      role: "user",
      content: messageText,
      is_summary: false,
      created_at: new Date().toISOString(),
    };
    setMessages((prev) => [...prev, tempUserMsg]);
    setInput("");
    setLoading(true);
    setLimitExceeded(false);

    const form = new FormData();
    form.append("message", messageText);

    try {
      const res = await fetch(API(`/api/v1/chatraze/conversations/${convId}/chat`), {
        method: "POST",
        headers: authHeaders(),
        body: form,
      });

      if (res.status === 401) { clearSessionAndRedirect(); return; }

      if (!res.ok) {
        const errBody = await res.json().catch(() => null);
        const wrapper = errBody?.data ?? errBody?.detail ?? errBody;
        if (wrapper?.limit_exceeded) {
          setLimitExceeded(true);
          showToastError(toastRef, "Limit Reached", wrapper.message ?? "Daily limit reached.");
        } else {
          showToastError(toastRef, "Error", errBody?.message ?? wrapper?.message ?? "Request failed.");
        }
        setMessages((prev) => prev.filter((m) => m.id !== tempUserMsg.id));
        return;
      }

      if (!res.body) return;

      // Stream assistant response
      const assistantId = `stream-${Date.now()}`;
      setMessages((prev) => [
        ...prev,
        { id: assistantId, role: "assistant", content: "", is_summary: false, created_at: new Date().toISOString() },
      ]);

      const reader = res.body.getReader();
      const decoder = new TextDecoder();
      let buffer = "";

      outer: while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        buffer += decoder.decode(value, { stream: true });
        const lines = buffer.split("\n");
        buffer = lines.pop() ?? "";

        for (const line of lines) {
          if (!line.startsWith("data: ")) continue;
          try {
            const event = JSON.parse(line.slice(6));
            if (event.type === "token") {
              setMessages((prev) =>
                prev.map((m) =>
                  m.id === assistantId ? { ...m, content: m.content + event.content } : m
                )
              );
            } else if (event.type === "error") {
              showToastError(toastRef, "Error", event.content ?? "Something went wrong.");
              setMessages((prev) => prev.filter((m) => m.id !== assistantId));
            } else if (event.type === "compacted") {
              setIsCompacted(true);
            } else if (event.type === "done") {
              if (event.title) {
                setConversations((prev) =>
                  prev.map((c) =>
                    c.id === convId ? { ...c, title: event.title, updated_at: new Date().toISOString() } : c
                  )
                );
              }
              break outer;
            }
          } catch {
            // skip malformed
          }
        }
      }
    } catch (err: unknown) {
      const msg = (err as { message?: string })?.message ?? "Something went wrong.";
      showToastError(toastRef, "Error", msg);
    } finally {
      setLoading(false);
    }
  }

  function handleKeyDown(e: React.KeyboardEvent<HTMLTextAreaElement>) {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      sendMessage();
    }
  }

  function handleFileChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!file.name.toLowerCase().endsWith(".pdf")) {
      showToastError(toastRef, "Invalid file", "Only PDF files are supported.");
      return;
    }
    setPendingFile(file);
  }

  const groups = groupConversations(conversations);
  const activeConv = conversations.find((c) => c.id === activeConvId);
  const visibleMessages = messages.filter((m) => !(m.is_summary && m.role === "system"));

  // ── Sidebar ───────────────────────────────────────────────────────────────

  const sidebar = (
    <aside className={`
      fixed inset-y-0 left-0 z-40 flex w-64 flex-col
      border-r border-white/8 bg-black/60 backdrop-blur-xl
      transition-transform duration-300
      ${sidebarOpen ? "translate-x-0" : "-translate-x-full"}
      lg:relative lg:translate-x-0 lg:z-auto lg:flex
    `}>
      {/* Top */}
      <div className="flex items-center justify-between px-3 pt-4 pb-3">
        <span className="text-sm font-semibold text-white/80">Chatraze</span>
        <div className="flex items-center gap-1">
          <button
            onClick={newChat}
            title="New chat"
            className="flex h-8 w-8 items-center justify-center rounded-full text-white/50 transition hover:bg-white/10 hover:text-white"
          >
            <i className="pi pi-plus text-sm" />
          </button>
          <button
            onClick={() => setSidebarOpen(false)}
            className="flex h-8 w-8 items-center justify-center rounded-full text-white/50 transition hover:bg-white/10 hover:text-white lg:hidden"
          >
            <i className="pi pi-times text-sm" />
          </button>
        </div>
      </div>

      {/* Conversation list */}
      <div className="flex-1 overflow-y-auto px-2 pb-4 space-y-4">
        {conversations.length === 0 ? (
          <p className="px-2 text-xs text-white/30 mt-4">No conversations yet.</p>
        ) : (
          Object.entries(groups).map(([label, items]) =>
            items.length === 0 ? null : (
              <div key={label}>
                <p className="mb-1 px-2 text-[10px] font-semibold uppercase tracking-widest text-white/25">
                  {label}
                </p>
                {items.map((conv) => (
                  <div
                    key={conv.id}
                    onClick={() => selectConversation(conv.id)}
                    className={`group relative flex items-center gap-2 rounded-xl px-3 py-2 text-sm cursor-pointer transition ${
                      activeConvId === conv.id
                        ? "bg-white/10 text-white"
                        : "text-white/55 hover:bg-white/8 hover:text-white/80"
                    }`}
                  >
                    {renamingId === conv.id ? (
                      <input
                        autoFocus
                        value={renameValue}
                        onChange={(e) => setRenameValue(e.target.value)}
                        onBlur={() => submitRename(conv.id)}
                        onKeyDown={(e) => {
                          if (e.key === "Enter") submitRename(conv.id);
                          if (e.key === "Escape") setRenamingId(null);
                        }}
                        onClick={(e) => e.stopPropagation()}
                        className="flex-1 bg-transparent outline-none text-white text-sm border-b border-white/30"
                      />
                    ) : (
                      <span className="flex-1 truncate">{conv.title}</span>
                    )}

                    <div className="hidden group-hover:flex items-center gap-0.5 shrink-0">
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          setRenamingId(conv.id);
                          setRenameValue(conv.title);
                        }}
                        className="flex h-5 w-5 items-center justify-center rounded text-white/40 hover:text-white/80"
                        title="Rename"
                      >
                        <i className="pi pi-pencil text-[10px]" />
                      </button>
                      <button
                        onClick={(e) => deleteConversation(conv.id, e)}
                        className="flex h-5 w-5 items-center justify-center rounded text-white/40 hover:text-red-400"
                        title="Delete"
                      >
                        <i className="pi pi-trash text-[10px]" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )
          )
        )}
      </div>

      {/* Bottom: back to products */}
      <div className="border-t border-white/8 p-3">
        <button
          onClick={() => navigate(ROUTES.products)}
          className="flex w-full items-center gap-2 rounded-xl px-3 py-2 text-xs text-white/40 transition hover:bg-white/8 hover:text-white/60"
        >
          <i className="pi pi-th-large text-xs" />
          All Products
        </button>
      </div>
    </aside>
  );

  // ── Render ────────────────────────────────────────────────────────────────

  return (
    <div className="relative z-10 flex h-screen w-full overflow-hidden text-white">
      <Toast ref={toastRef} />

      {/* Mobile overlay */}
      {sidebarOpen && (
        <div
          className="fixed inset-0 z-30 bg-black/50 lg:hidden"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      {sidebar}

      {/* Main area */}
      <main className="flex flex-1 flex-col overflow-hidden">

        {/* Header */}
        <header className="flex h-14 shrink-0 items-center justify-between gap-2 border-b border-white/8 px-4 bg-black/30 backdrop-blur-md">
          {/* Left: hamburger / back + title */}
          <div className="flex min-w-0 flex-1 items-center gap-2">
            {/* Mobile: hamburger */}
            <button
              onClick={() => setSidebarOpen(true)}
              className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-white/50 transition hover:bg-white/10 hover:text-white lg:hidden"
            >
              <i className="pi pi-bars text-sm" />
            </button>
            {/* Desktop: back button */}
            <button
              onClick={() => navigate(ROUTES.products)}
              title="Back to Products"
              className="hidden lg:flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-white/40 transition hover:bg-white/10 hover:text-white"
            >
              <i className="pi pi-arrow-left text-sm" />
            </button>
            <div className="flex min-w-0 items-center gap-2">
              <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-xl bg-linear-to-br from-emerald-500 to-teal-600">
                <i className="pi pi-comments text-xs" />
              </div>
              <span className="truncate text-sm font-semibold text-white/80">
                {activeConv?.title ?? "Chatraze"}
              </span>
            </div>
          </div>

          {/* Right: doc badge + new chat */}
          <div className="flex shrink-0 items-center gap-2">
            {documentName && (
              <span className="hidden sm:flex items-center gap-1.5 rounded-full border border-emerald-500/30 bg-emerald-500/10 px-3 py-1 text-xs text-emerald-300">
                <i className="pi pi-file-pdf text-xs" />
                {documentName}
              </span>
            )}
            {/* Mobile: icon only — Desktop: icon + label */}
            <button
              onClick={newChat}
              className="flex h-8 w-8 items-center justify-center rounded-full border border-white/15 bg-white/5 text-white/60 transition hover:bg-white/10 hover:text-white sm:w-auto sm:gap-1.5 sm:px-3"
            >
              <i className="pi pi-plus text-xs" />
              <span className="hidden sm:inline text-xs">New chat</span>
            </button>
          </div>
        </header>

        {/* Messages */}
        <div className="flex-1 overflow-y-auto px-4 py-6">
          <div className="mx-auto max-w-5xl flex flex-col gap-6">

            {/* Compact banner */}
            {isCompacted && (
              <div className="flex items-center gap-2 rounded-xl border border-white/10 bg-white/5 px-4 py-2.5 text-xs text-white/40">
                <i className="pi pi-compress text-xs" />
                Earlier messages were summarised to keep the conversation focused.
              </div>
            )}

            {/* Empty state */}
            {!loadingConv && visibleMessages.length === 0 && (
              <div className="flex flex-col items-center gap-6 pt-12">
                <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-linear-to-br from-emerald-500 to-teal-600 shadow-[0_8px_30px_rgba(16,185,129,0.3)]">
                  <i className="pi pi-comments text-2xl" />
                </div>
                <div className="text-center">
                  <h2 className="text-xl font-semibold text-white/80">How can I help you?</h2>
                  <p className="mt-1 text-sm text-white/40">Start a conversation or upload a PDF to get started.</p>
                </div>
                <div className="grid w-full max-w-xl grid-cols-1 gap-2 sm:grid-cols-2">
                  {SUGGESTIONS.map((s) => (
                    <button
                      key={s.text}
                      onClick={() => sendMessage(s.text)}
                      className="flex items-center gap-3 rounded-xl border border-white/10 bg-white/5 px-4 py-3 text-left text-sm text-white/60 transition hover:bg-white/8 hover:text-white/80"
                    >
                      <i className={`pi ${s.icon} text-white/30 text-base shrink-0`} />
                      {s.text}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {loadingConv && (
              <div className="flex justify-center pt-20">
                <i className="pi pi-spin pi-spinner text-2xl text-white/30" />
              </div>
            )}

            {/* Message bubbles */}
            {visibleMessages.map((msg) => (
              <div
                key={msg.id}
                className={`flex gap-3 ${msg.role === "user" ? "justify-end" : "justify-start"}`}
              >
                {msg.role === "assistant" && (
                  <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-linear-to-br from-emerald-500 to-teal-600 mt-0.5">
                    <i className="pi pi-comments text-xs" />
                  </div>
                )}

                <div
                  className={`max-w-[80%] rounded-2xl px-4 py-3 text-sm leading-relaxed ${
                    msg.role === "user"
                      ? "bg-white/10 text-white border border-white/10"
                      : "bg-white/5 text-white/90 border border-white/8"
                  }`}
                >
                  {msg.role === "user" ? (
                    <p className="whitespace-pre-wrap">{msg.content}</p>
                  ) : (
                    <div className="prose prose-sm prose-invert max-w-none
                      [&>p]:leading-relaxed [&>p]:mb-3 [&>p:last-child]:mb-0
                      [&>ol]:pl-5 [&>ol]:space-y-1 [&>ul]:pl-5 [&>ul]:space-y-1
                      [&_li]:leading-relaxed [&_strong]:text-white [&_code]:text-emerald-300
                      [&_pre]:bg-white/5 [&_pre]:rounded-lg [&_pre]:p-3 [&_pre]:overflow-x-auto
                      [&_h1]:text-base [&_h2]:text-sm [&_h3]:text-sm">
                      <ReactMarkdown>{msg.content}</ReactMarkdown>
                      {loading && msg.id.startsWith("stream-") && msg.content === "" && (
                        <span className="inline-flex gap-1 mt-1">
                          <span className="h-1.5 w-1.5 rounded-full bg-emerald-400 animate-bounce [animation-delay:0ms]" />
                          <span className="h-1.5 w-1.5 rounded-full bg-emerald-400 animate-bounce [animation-delay:150ms]" />
                          <span className="h-1.5 w-1.5 rounded-full bg-emerald-400 animate-bounce [animation-delay:300ms]" />
                        </span>
                      )}
                    </div>
                  )}
                </div>

                {msg.role === "user" && (
                  <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-white/10 mt-0.5">
                    <i className="pi pi-user text-xs" />
                  </div>
                )}
              </div>
            ))}

            {/* Streaming typing indicator (when loading but no stream message yet) */}
            {loading && !messages.some((m) => m.id.startsWith("stream-")) && (
              <div className="flex gap-3 justify-start">
                <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-linear-to-br from-emerald-500 to-teal-600">
                  <i className="pi pi-comments text-xs" />
                </div>
                <div className="rounded-2xl border border-white/8 bg-white/5 px-4 py-3">
                  <span className="inline-flex gap-1">
                    <span className="h-1.5 w-1.5 rounded-full bg-emerald-400 animate-bounce [animation-delay:0ms]" />
                    <span className="h-1.5 w-1.5 rounded-full bg-emerald-400 animate-bounce [animation-delay:150ms]" />
                    <span className="h-1.5 w-1.5 rounded-full bg-emerald-400 animate-bounce [animation-delay:300ms]" />
                  </span>
                </div>
              </div>
            )}

            <div ref={bottomRef} />
          </div>
        </div>

        {/* Limit exceeded banner */}
        {limitExceeded && (
          <div className="px-4 pb-2">
            <div className="mx-auto max-w-5xl rounded-xl border border-amber-400/30 bg-amber-400/10 px-4 py-3 flex items-center justify-between gap-3">
              <div className="flex items-center gap-2 text-sm text-amber-300">
                <i className="pi pi-exclamation-triangle" />
                Daily message limit reached.
              </div>
              <button
                onClick={() => navigate(ROUTES.upgrade)}
                className="shrink-0 rounded-full bg-amber-400 px-4 py-1.5 text-xs font-semibold text-black transition hover:bg-amber-300"
              >
                Upgrade
              </button>
            </div>
          </div>
        )}

        {/* Input area */}
        <div className="border-t border-white/8 bg-black/30 backdrop-blur-md px-4 py-3">
          <div className="mx-auto max-w-5xl">
            <div className="flex flex-col rounded-2xl border border-white/25 bg-white/10 backdrop-blur-md focus-within:border-white/40 transition">

              {/* File badge — inside the box, top row */}
              {(pendingFile || documentName) && (
                <div className="flex items-center gap-2 px-4 pt-3 pb-1">
                  <span className="flex items-center gap-1.5 rounded-full border border-emerald-500/30 bg-emerald-500/10 px-3 py-1 text-xs text-emerald-300">
                    <i className="pi pi-file-pdf text-xs" />
                    <span className="max-w-50 truncate">
                      {uploadingDoc ? "Uploading…" : (pendingFile?.name ?? documentName)}
                    </span>
                    {!uploadingDoc && (
                      <button
                        onClick={() => {
                          setPendingFile(null);
                          setDocumentName(null);
                          if (fileInputRef.current) fileInputRef.current.value = "";
                        }}
                        className="ml-0.5 flex h-3.5 w-3.5 items-center justify-center rounded-full text-white/40 hover:text-white/80 transition"
                      >
                        <i className="pi pi-times text-[9px]" />
                      </button>
                    )}
                  </span>
                </div>
              )}

              {/* Input row */}
              <div className="flex items-end gap-2 px-4 py-3">
                {/* File upload */}
                <button
                  onClick={() => fileInputRef.current?.click()}
                  title="Attach PDF"
                  disabled={loading || uploadingDoc}
                  className="mb-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-white/40 transition hover:bg-white/10 hover:text-white disabled:opacity-30"
                >
                  <i className="pi pi-paperclip text-base" />
                </button>
                <input
                  ref={fileInputRef}
                  type="file"
                  accept=".pdf"
                  className="hidden"
                  onChange={handleFileChange}
                />

                {/* Textarea */}
                <textarea
                  ref={textareaRef}
                  value={input}
                  onChange={(e) => setInput(e.target.value)}
                  onKeyDown={handleKeyDown}
                  placeholder="Message Chatraze…"
                  rows={1}
                  disabled={loading}
                  className="flex-1 resize-none bg-transparent text-sm text-white placeholder:text-white/60 outline-none leading-relaxed max-h-50 overflow-y-auto"
                />

              {/* Send */}
              <button
                onClick={() => sendMessage()}
                disabled={loading || !input.trim()}
                className="mb-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-white text-black transition hover:bg-white/90 disabled:opacity-30 disabled:cursor-not-allowed"
              >
                {loading
                  ? <i className="pi pi-spin pi-spinner text-sm" />
                  : <i className="pi pi-send text-sm" />
                }
              </button>
              </div>{/* end input row */}
            </div>{/* end outer box */}

            <p className="mt-1.5 text-center text-[10px] text-white/20">
              Chatraze can make mistakes. Verify important information.
            </p>
          </div>
        </div>
      </main>
    </div>
  );
}

export default ChatrazePage;
