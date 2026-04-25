import { useNavigate } from "react-router-dom";
import { ROUTES } from "@/routes/routes";
import { TOKEN_KEYS } from "@/common/apiService";
import CardSwap, { Card } from "@/components/CardSwap";
import TextType from "@/components/TextType";

const TYPED_PHRASES = [
  "PDF documents.",
  "web articles.",
  "research papers.",
  "medical notes.",
  "any content.",
];

const STATS = [
  { icon: "pi-bolt", value: "Streaming", label: "Real-time AI answers" },
  { icon: "pi-shield", value: "Secure", label: "JWT-based auth" },
  { icon: "pi-star", value: "3 Plans", label: "Free · Premium · Elite" },
  { icon: "pi-credit-card", value: "Stripe", label: "Instant payments" },
];

const SERVICE_CARDS = [
  {
    gradient: "from-violet-600 via-indigo-600 to-blue-600",
    glow: "rgba(109,40,217,0.5)",
    icon: "pi-comments",
    title: "QueryNest",
    tag: "AI · Documents",
    desc: "Ask questions from any PDF or URL. Get streamed, cited answers instantly.",
    badge: null,
  },
  {
    gradient: "from-emerald-600 via-teal-600 to-cyan-600",
    glow: "rgba(16,185,129,0.5)",
    icon: "pi-comments",
    title: "Chatraze",
    tag: "AI · Chat",
    desc: "Persistent AI chat with memory. Pick up where you left off, anytime.",
    badge: "Coming Soon",
  },
  {
    gradient: "from-rose-600 via-pink-600 to-fuchsia-600",
    glow: "rgba(225,29,72,0.5)",
    icon: "pi-file-edit",
    title: "MediScript",
    tag: "AI · Health",
    desc: "Decode prescriptions and medical notes into plain English with alerts.",
    badge: "Coming Soon",
  },
];

function HomePage() {
  const navigate = useNavigate();
  const isLoggedIn = !!localStorage.getItem(TOKEN_KEYS.access);
  const goProtected = (route: string) => navigate(isLoggedIn ? route : ROUTES.login);

  return (
    <div className="relative z-10 flex min-h-screen flex-col text-white overflow-hidden">

      {/* ── Hero ── */}
      <section className="relative flex min-h-screen w-full items-center px-6 sm:px-12 lg:px-20 pt-24 sm:pt-32 pb-16">

        {/* Left — text */}
        <div className="relative z-10 flex max-w-xl flex-col gap-6 lg:max-w-2xl">
          <span className="inline-flex w-fit items-center gap-2 rounded-full border border-white/15 bg-white/5 px-4 py-1.5 text-xs font-medium text-white/60 backdrop-blur-md">
            <span className="h-1.5 w-1.5 rounded-full bg-emerald-400 animate-pulse" />
            AI-Powered Platform · Now Live
          </span>

          <h1 className="text-5xl font-bold leading-tight tracking-tight sm:text-6xl lg:text-7xl">
            The smarter way
            <br />
            to work with
          </h1>

          <div className="text-4xl font-bold sm:text-5xl lg:text-6xl">
            <span className="bg-linear-to-r from-violet-400 via-indigo-400 to-blue-400 bg-clip-text text-transparent">
              <TextType
                text={TYPED_PHRASES}
                typingSpeed={55}
                deletingSpeed={35}
                pauseDuration={2200}
                loop
                showCursor
                cursorCharacter="|"
                cursorClassName="text-violet-400 ml-0.5"
              />
            </span>
          </div>

          <p className="max-w-md text-base leading-relaxed text-white/55">
            PRNexus is a suite of AI tools that lets you extract knowledge, get answers, and automate repetitive tasks — all in one place.
          </p>

          <div className="flex flex-wrap gap-3">
            <button
              onClick={() => goProtected(ROUTES.queryNest)}
              className="flex h-12 items-center gap-2 rounded-full bg-white px-7 text-sm font-semibold text-black shadow-[0_8px_30px_rgba(255,255,255,0.2)] transition hover:bg-white/90 hover:shadow-[0_8px_40px_rgba(255,255,255,0.3)]"
            >
              <i className="pi pi-play-circle text-base" />
              Try for Free
            </button>
            <button
              onClick={() => goProtected(ROUTES.products)}
              className="flex h-12 items-center gap-2 rounded-full border border-white/20 bg-white/5 px-7 text-sm font-semibold text-white backdrop-blur-md transition hover:bg-white/10"
            >
              <i className="pi pi-th-large text-base" />
              All Products
            </button>
            <button
              onClick={() => navigate(ROUTES.upgrade)}
              className="flex h-12 items-center gap-2 rounded-full border border-violet-400/30 bg-violet-400/10 px-7 text-sm font-semibold text-violet-300 backdrop-blur-md transition hover:bg-violet-400/20"
            >
              <i className="pi pi-star text-base" />
              View Pricing
            </button>
          </div>
        </div>

        {/* Right — CardSwap */}
        <div className="hidden lg:block absolute right-0 top-0 bottom-0 w-[55%] pointer-events-none">
          <div className="relative w-full h-full pointer-events-auto">
            <CardSwap
              width={360}
              height={240}
              cardDistance={55}
              verticalDistance={65}
              delay={3500}
              pauseOnHover
              skewAmount={5}
              easing="elastic"
            >
              {SERVICE_CARDS.map((card) => (
                <Card
                  key={card.title}
                  customClass="overflow-hidden border-white/20 shadow-[0_20px_60px_rgba(0,0,0,0.5)]"
                  style={{ background: "rgba(10,10,20,0.85)", backdropFilter: "blur(20px)" }}
                >
                  <div
                    className={`flex h-24 items-center justify-center bg-linear-to-br ${card.gradient}`}
                    style={{ boxShadow: `inset 0 -15px 30px ${card.glow}` }}
                  >
                    {card.badge && (
                      <span className="absolute top-3 right-3 rounded-full bg-white/15 border border-white/20 px-2 py-0.5 text-[9px] font-semibold uppercase tracking-wide text-white/80">
                        {card.badge}
                      </span>
                    )}
                    <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-white/15 backdrop-blur-sm">
                      <i className={`pi ${card.icon} text-xl text-white`} />
                    </div>
                  </div>
                  <div className="flex flex-col gap-1.5 p-4">
                    <div className="flex items-center justify-between">
                      <p className="text-sm font-bold text-white">{card.title}</p>
                      <span className="rounded-full border border-white/15 bg-white/5 px-2 py-0.5 text-[9px] text-white/50">
                        {card.tag}
                      </span>
                    </div>
                    <p className="text-xs leading-relaxed text-white/50">{card.desc}</p>
                  </div>
                </Card>
              ))}
            </CardSwap>
          </div>
        </div>
      </section>

      {/* ── Stats bar ── */}
      <section className="relative z-10 border-y border-white/8 bg-white/3 backdrop-blur-md px-6 py-8">
        <div className="mx-auto grid max-w-4xl grid-cols-2 gap-6 sm:grid-cols-4">
          {STATS.map((s) => (
            <div key={s.label} className="flex flex-col items-center gap-1.5 text-center">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-white/10">
                <i className={`pi ${s.icon} text-base`} />
              </div>
              <p className="text-sm font-bold text-white">{s.value}</p>
              <p className="text-xs text-white/40">{s.label}</p>
            </div>
          ))}
        </div>
      </section>

      {/* ── Featured service ── */}
      <section className="relative z-10 flex flex-col items-center px-6 py-20">
        <p className="mb-3 text-xs font-semibold uppercase tracking-widest text-white/30">Live Now</p>
        <h2 className="mb-10 text-center text-3xl font-bold sm:text-4xl">
          Start with{" "}
          <span className="bg-linear-to-r from-violet-400 to-indigo-400 bg-clip-text text-transparent">
            QueryNest
          </span>
        </h2>

        <div className="grid w-full max-w-4xl grid-cols-1 gap-4 sm:grid-cols-3">
          {[
            { icon: "pi-upload", title: "Upload or Link", desc: "Drop a PDF or paste any URL — QueryNest reads it instantly." },
            { icon: "pi-send", title: "Ask Anything", desc: "Type your question in plain English. No prompting skills needed." },
            { icon: "pi-comments", title: "Get Cited Answers", desc: "Receive streamed AI answers with page-level source citations." },
          ].map((step, i) => (
            <div key={step.title} className="relative flex flex-col gap-3 rounded-2xl border border-white/10 bg-white/5 p-6 backdrop-blur-md">
              <span className="absolute top-4 right-4 text-xs font-bold text-white/15">0{i + 1}</span>
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-violet-500/20">
                <i className={`pi ${step.icon} text-violet-400 text-base`} />
              </div>
              <p className="text-sm font-semibold text-white">{step.title}</p>
              <p className="text-xs leading-relaxed text-white/50">{step.desc}</p>
            </div>
          ))}
        </div>

        <div className="mt-10 flex flex-wrap justify-center gap-3">
          <button
            onClick={() => goProtected(ROUTES.queryNest)}
            className="h-11 rounded-full bg-white px-8 text-sm font-semibold text-black transition hover:bg-white/90"
          >
            Try QueryNest Free
          </button>
          <button
            onClick={() => goProtected(ROUTES.products)}
            className="h-11 rounded-full border border-white/20 px-8 text-sm font-medium text-white/70 transition hover:bg-white/10 hover:text-white"
          >
            See All Products
          </button>
        </div>
      </section>

      {/* ── Coming soon teaser ── */}
      <section className="relative z-10 flex flex-col items-center px-6 pb-20">
        <p className="mb-3 text-xs font-semibold uppercase tracking-widest text-white/30">Coming Soon</p>
        <h2 className="mb-8 text-center text-2xl font-bold sm:text-3xl">More tools in the pipeline</h2>
        <div className="grid w-full max-w-2xl grid-cols-1 gap-4 sm:grid-cols-2">
          {[
            { icon: "pi-comments", gradient: "from-emerald-500 to-teal-500", title: "Chatraze", desc: "AI chat with persistent memory across sessions." },
            { icon: "pi-file-edit", gradient: "from-rose-500 to-pink-500", title: "MediScript", desc: "Prescription decoder with dosage alerts and reports." },
          ].map((t) => (
            <div key={t.title} className="flex items-center gap-4 rounded-2xl border border-white/10 bg-white/5 p-5 backdrop-blur-md">
              <div className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-linear-to-br ${t.gradient}`}>
                <i className={`pi ${t.icon} text-white text-lg`} />
              </div>
              <div>
                <p className="text-sm font-semibold text-white">{t.title}</p>
                <p className="text-xs text-white/45">{t.desc}</p>
              </div>
              <span className="ml-auto shrink-0 rounded-full border border-white/15 bg-white/5 px-2.5 py-0.5 text-[9px] font-semibold uppercase tracking-wide text-white/40">
                Soon
              </span>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}

export default HomePage;
