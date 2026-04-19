import { useNavigate } from "react-router-dom";
import { ROUTES } from "@/routes/routes";

const FEATURES = [
  {
    icon: "pi-comments",
    gradient: "from-violet-500 to-indigo-600",
    glow: "rgba(109,40,217,0.3)",
    title: "QueryNest",
    tag: "AI · Documents",
    description:
      "Upload PDFs or paste any URL and ask questions in plain English. Our AI reads your documents and delivers accurate, grounded answers in real time — streamed token by token.",
    highlights: ["PDF & URL ingestion", "Streaming AI answers", "Source citations"],
    route: ROUTES.queryNest,
    cta: "Try QueryNest",
  },
];

const PLATFORM_FEATURES = [
  {
    icon: "pi-lock",
    title: "Secure Authentication",
    desc: "JWT-based login and signup with access & refresh tokens. Sessions expire automatically to keep your account safe.",
  },
  {
    icon: "pi-star",
    title: "Flexible Plans",
    desc: "Choose from Free (3/day), Premium (50/day), or Elite (100/day) plans. Upgrade instantly via Stripe — no waiting.",
  },
  {
    icon: "pi-credit-card",
    title: "Stripe Payments",
    desc: "Secure hosted checkout powered by Stripe. Your plan updates automatically after payment via webhook.",
  },
  {
    icon: "pi-shield",
    title: "Rate Limiting",
    desc: "Each plan enforces a daily query limit. Clear messaging when you hit your limit with a direct path to upgrade.",
  },
  {
    icon: "pi-bolt",
    title: "Streaming Responses",
    desc: "Answers stream in word by word using Server-Sent Events, so you start reading before the full response is ready.",
  },
  {
    icon: "pi-user",
    title: "User Profiles",
    desc: "Your name, email, and current plan are always available and stay in sync after every login or plan change.",
  },
];

function AboutPage() {
  const navigate = useNavigate();

  return (
    <div className="relative z-10 flex min-h-screen flex-col items-center px-6 pt-6 sm:pt-28 pb-16 text-white">

      {/* Hero */}
      <div className="mb-16 max-w-2xl text-center">
        <span className="mb-4 inline-block rounded-full border border-white/15 bg-white/5 px-4 py-1 text-xs font-medium text-white/60">
          About PRfounder
        </span>
        <h1 className="text-4xl font-bold leading-tight tracking-tight sm:text-5xl">
          AI tools built for <br />
          <span className="bg-gradient-to-r from-violet-400 to-indigo-400 bg-clip-text text-transparent">
            real productivity
          </span>
        </h1>
        <p className="mt-4 text-base leading-relaxed text-white/55">
          PRfounder is a suite of AI-powered services designed to help you extract knowledge,
          get answers, and move faster — without switching between a dozen tools.
        </p>
      </div>

      {/* Services */}
      <div className="mb-20 w-full max-w-4xl">
        <p className="mb-6 text-center text-xs font-semibold uppercase tracking-widest text-white/30">
          Services
        </p>
        <div className="flex flex-wrap justify-center gap-6">
          {FEATURES.map((f) => (
            <div
              key={f.title}
              className="flex w-full max-w-sm flex-col overflow-hidden rounded-3xl border border-white/10 bg-white/5 backdrop-blur-md"
            >
              {/* Gradient header */}
              <div
                className={`flex h-36 items-center justify-center bg-gradient-to-br ${f.gradient}`}
                style={{ boxShadow: `inset 0 -20px 40px ${f.glow}` }}
              >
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
                  onClick={() => navigate(f.route)}
                  className="mt-2 h-10 w-full rounded-full bg-white text-sm font-semibold text-black transition hover:bg-white/90"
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
        <div className="flex gap-3">
          <button
            onClick={() => navigate(ROUTES.home)}
            className="h-11 rounded-full bg-white px-7 text-sm font-semibold text-black transition hover:bg-white/90"
          >
            Go to Home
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
