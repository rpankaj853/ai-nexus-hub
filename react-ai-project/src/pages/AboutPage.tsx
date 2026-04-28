import { useNavigate } from "react-router-dom";
import { ROUTES } from "@/routes/routes";

const FEATURES = [
  {
    icon: "pi-comments",
    gradient: "from-violet-500 to-indigo-600",
    glow: "rgba(109,40,217,0.3)",
    title: "QueryNest",
    tag: "AI · Documents",
    status: "live" as const,
    description:
      "Upload PDFs or paste any URL and ask questions in plain English. Our AI reads your documents and delivers accurate, grounded answers in real time — streamed token by token with source citations.",
    highlights: ["PDF & URL ingestion", "Streaming AI answers", "Page-level source citations", "Plan-based daily limits"],
    route: ROUTES.queryNest,
    cta: "Try QueryNest",
  },
  {
    icon: "pi-comments",
    gradient: "from-emerald-500 to-teal-600",
    glow: "rgba(16,185,129,0.3)",
    title: "Chatraze",
    tag: "AI · Chat",
    status: "live" as const,
    description:
      "A persistent AI chat with memory. All your conversations are saved, grouped by date, and ready to continue anytime. Attach PDFs to any chat and get context-aware answers — just like talking to an expert who remembers everything.",
    highlights: ["Persistent conversation history", "PDF upload per conversation", "Auto-compact long chats", "Rename & manage conversations"],
    route: ROUTES.chatraze,
    cta: "Open Chatraze",
  },
  {
    icon: "pi-file-edit",
    gradient: "from-rose-500 to-pink-600",
    glow: "rgba(225,29,72,0.3)",
    title: "MediScript",
    tag: "AI · Health",
    status: "soon" as const,
    description:
      "Paste your prescription or medical notes and get a clear, plain-English breakdown with dosage alerts, drug interaction warnings, and a downloadable report — no medical jargon.",
    highlights: ["Prescription decoder", "Dosage & interaction alerts", "Plain-English explanations", "PDF / HTML report export"],
    route: null,
    cta: "Coming Soon",
  },
];

const PLATFORM_FEATURES = [
  {
    icon: "pi-lock",
    title: "Secure Authentication",
    desc: "JWT-based login with access & refresh tokens. Sessions expire automatically and blacklisted tokens can never be reused.",
  },
  {
    icon: "pi-star",
    title: "Flexible Plans",
    desc: "Free (3/day), Premium (50/day), or Elite (100/day). Limits apply across all AI services — QueryNest and Chatraze share your daily quota.",
  },
  {
    icon: "pi-credit-card",
    title: "Stripe Payments",
    desc: "Secure hosted checkout via Stripe. Your plan upgrades instantly after payment is confirmed via webhook — no manual steps.",
  },
  {
    icon: "pi-database",
    title: "Persistent Memory",
    desc: "Chatraze stores every conversation in a database. Auto-compact summarises old messages when a chat gets too long, just like Claude does.",
  },
  {
    icon: "pi-bolt",
    title: "Streaming Responses",
    desc: "Every AI answer streams word by word using Server-Sent Events. You start reading before the full response is ready.",
  },
  {
    icon: "pi-file-pdf",
    title: "RAG Pipeline",
    desc: "Documents are chunked, embedded with HuggingFace, and stored in ChromaDB. The most relevant chunks are retrieved and injected into every AI response.",
  },
];

function AboutPage() {
  const navigate = useNavigate();

  return (
    <div className="relative z-10 flex min-h-screen flex-col items-center px-6 pt-6 sm:pt-28 pb-16 text-white">

      {/* Hero */}
      <div className="mb-16 max-w-2xl text-center">
        <span className="mb-4 inline-block rounded-full border border-white/15 bg-white/5 px-4 py-1 text-xs font-medium text-white/60">
          About PRNexus
        </span>
        <h1 className="text-4xl font-bold leading-tight tracking-tight sm:text-5xl">
          AI tools built for <br />
          <span className="bg-linear-to-r from-violet-400 to-indigo-400 bg-clip-text text-transparent">
            real productivity
          </span>
        </h1>
        <p className="mt-4 text-base leading-relaxed text-white/55">
          PRNexus is a growing suite of AI-powered services that help you extract knowledge,
          hold intelligent conversations, and automate repetitive tasks — all in one place.
        </p>
      </div>

      {/* Services */}
      <div className="mb-20 w-full max-w-5xl">
        <p className="mb-6 text-center text-xs font-semibold uppercase tracking-widest text-white/30">
          Our Services
        </p>
        <div className="flex flex-wrap justify-center gap-6">
          {FEATURES.map((f) => (
            <div
              key={f.title}
              className={`flex w-full max-w-sm flex-col overflow-hidden rounded-3xl border backdrop-blur-md ${
                f.status === "soon" ? "border-white/8 bg-white/3 opacity-80" : "border-white/10 bg-white/5"
              }`}
            >
              {/* Gradient header */}
              <div
                className={`relative flex h-36 items-center justify-center bg-linear-to-br ${f.gradient} ${f.status === "soon" ? "opacity-70" : ""}`}
                style={{ boxShadow: `inset 0 -20px 40px ${f.glow}` }}
              >
                {f.status === "live" && (
                  <span className="absolute top-3 left-3 flex items-center gap-1.5 rounded-full bg-white/15 border border-white/20 px-2.5 py-0.5 text-[10px] font-semibold text-white/90 backdrop-blur-sm">
                    <span className="h-1.5 w-1.5 rounded-full bg-emerald-400 animate-pulse" />
                    Live
                  </span>
                )}
                {f.status === "soon" && (
                  <span className="absolute top-3 right-3 rounded-full bg-white/15 border border-white/20 px-2.5 py-0.5 text-[10px] font-semibold text-white/80 backdrop-blur-sm">
                    Coming Soon
                  </span>
                )}
                <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-white/15 backdrop-blur-sm">
                  <i className={`pi ${f.icon} text-2xl`} />
                </div>
              </div>

              <div className="flex flex-1 flex-col gap-3 p-6">
                <div className="flex items-center justify-between">
                  <h3 className="text-lg font-bold">{f.title}</h3>
                  <span className="rounded-full border border-white/15 bg-white/5 px-2.5 py-0.5 text-[10px] font-medium text-white/50">
                    {f.tag}
                  </span>
                </div>
                <p className="text-sm leading-relaxed text-white/55">{f.description}</p>
                <ul className="flex flex-col gap-1.5">
                  {f.highlights.map((h) => (
                    <li key={h} className="flex items-center gap-2 text-xs text-white/50">
                      <i className="pi pi-check text-[10px] text-white/30" />
                      {h}
                    </li>
                  ))}
                </ul>
                <button
                  onClick={() => f.route && navigate(f.route)}
                  disabled={f.status === "soon"}
                  className={`mt-2 h-10 w-full rounded-full text-sm font-semibold transition ${
                    f.status === "soon"
                      ? "border border-white/10 text-white/30 cursor-not-allowed"
                      : "bg-white text-black hover:bg-white/90"
                  }`}
                >
                  {f.cta}
                </button>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Platform features grid */}
      <div className="w-full max-w-4xl">
        <p className="mb-6 text-center text-xs font-semibold uppercase tracking-widest text-white/30">
          Platform
        </p>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {PLATFORM_FEATURES.map((f) => (
            <div
              key={f.title}
              className="flex flex-col gap-3 rounded-2xl border border-white/10 bg-white/5 p-5 backdrop-blur-md"
            >
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-white/10">
                <i className={`pi ${f.icon} text-base`} />
              </div>
              <div>
                <p className="text-sm font-semibold">{f.title}</p>
                <p className="mt-1 text-xs leading-relaxed text-white/50">{f.desc}</p>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* CTA */}
      <div className="mt-16 flex flex-col items-center gap-3 text-center">
        <p className="text-sm text-white/40">Ready to get started?</p>
        <div className="flex flex-wrap justify-center gap-3">
          <button
            onClick={() => navigate(ROUTES.queryNest)}
            className="h-11 rounded-full bg-white px-7 text-sm font-semibold text-black transition hover:bg-white/90"
          >
            Try QueryNest
          </button>
          <button
            onClick={() => navigate(ROUTES.chatraze)}
            className="h-11 rounded-full border border-emerald-400/30 bg-emerald-400/10 px-7 text-sm font-semibold text-emerald-300 transition hover:bg-emerald-400/20"
          >
            Open Chatraze
          </button>
          <button
            onClick={() => navigate(ROUTES.upgrade)}
            className="h-11 rounded-full border border-white/20 px-7 text-sm font-medium text-white/70 transition hover:bg-white/10"
          >
            View Plans
          </button>
        </div>
      </div>
    </div>
  );
}

export default AboutPage;
