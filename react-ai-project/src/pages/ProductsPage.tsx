import { useState, useEffect, useRef } from "react";
import { useNavigate } from "react-router-dom";
import { ROUTES } from "@/routes/routes";

interface Service {
  id: string;
  title: string;
  description: string;
  route: string;
  gradient: string;
  glowColor: string;
  slides: { icon: string; label: string }[];
  tag: string;
  comingSoon?: boolean;
}

const SERVICES: Service[] = [
  {
    id: "query-nest",
    title: "QueryNest",
    description:
      "Upload PDFs or paste URLs and ask any question. Get instant AI-powered answers grounded in your documents.",
    route: ROUTES.queryNest,
    gradient: "from-violet-600 via-indigo-600 to-blue-600",
    glowColor: "rgba(109,40,217,0.35)",
    tag: "AI · Documents",
    slides: [
      { icon: "pi-file-pdf", label: "Upload PDFs" },
      { icon: "pi-link", label: "Paste URLs" },
      { icon: "pi-comments", label: "Ask Anything" },
    ],
  },
  {
    id: "chatraze",
    title: "Chatraze",
    description:
      "A persistent AI chat experience with memory. Ask follow-up questions, pick up past conversations, and get context-aware answers.",
    route: "#",
    gradient: "from-emerald-600 via-teal-600 to-cyan-600",
    glowColor: "rgba(16,185,129,0.35)",
    tag: "AI · Chat",
    comingSoon: true,
    slides: [
      { icon: "pi-comments", label: "Chat with Memory" },
      { icon: "pi-history", label: "Follow-up Questions" },
      { icon: "pi-sparkles", label: "Context-Aware AI" },
    ],
  },
  {
    id: "mediscript",
    title: "MediScript",
    description:
      "Paste your doctor's prescription or medical notes and get a clear, plain-English breakdown with dosage alerts and drug interactions.",
    route: "#",
    gradient: "from-rose-600 via-pink-600 to-fuchsia-600",
    glowColor: "rgba(225,29,72,0.35)",
    tag: "AI · Health",
    comingSoon: true,
    slides: [
      { icon: "pi-file-edit", label: "Submit Prescription" },
      { icon: "pi-shield", label: "Dosage & Alerts" },
      { icon: "pi-download", label: "PDF / HTML Report" },
    ],
  },
];

function ServiceCard({ service }: { service: Service }) {
  const navigate = useNavigate();
  const [slide, setSlide] = useState(0);
  const [paused, setPaused] = useState(false);
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);

  useEffect(() => {
    if (paused) return;
    timerRef.current = setInterval(() => {
      setSlide((s) => (s + 1) % service.slides.length);
    }, 2500);
    return () => { if (timerRef.current) clearInterval(timerRef.current); };
  }, [paused, service.slides.length]);

  return (
    <div className={`flex w-full max-w-xs flex-col overflow-hidden rounded-3xl border backdrop-blur-md shadow-[0_18px_50px_rgba(0,0,0,0.3)] text-white transition-transform hover:-translate-y-1 ${service.comingSoon ? "border-white/8 bg-white/3 opacity-80" : "border-white/10 bg-white/5"}`}>
      <div
        className={`relative flex h-44 flex-col items-center justify-center gap-2 bg-gradient-to-br ${service.gradient} ${service.comingSoon ? "opacity-60" : ""}`}
        style={{ boxShadow: `inset 0 -20px 40px ${service.glowColor}` }}
        onMouseEnter={() => setPaused(true)}
        onMouseLeave={() => setPaused(false)}
      >
        {service.comingSoon && (
          <span className="absolute top-3 right-3 rounded-full bg-white/15 border border-white/20 px-2.5 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-white/80 backdrop-blur-sm">
            Coming Soon
          </span>
        )}
        <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-white/15 backdrop-blur-sm">
          <i className={`pi ${service.slides[slide].icon} text-2xl`} />
        </div>
        <p className="text-sm font-medium text-white/90">{service.slides[slide].label}</p>
        <div className="absolute bottom-3 flex gap-1.5">
          {service.slides.map((_, i) => (
            <button key={i} onClick={() => !service.comingSoon && setSlide(i)}
              className={`h-1.5 rounded-full transition-all ${i === slide ? "w-5 bg-white" : "w-1.5 bg-white/40"}`} />
          ))}
        </div>
        <button onClick={() => !service.comingSoon && setSlide((s) => (s - 1 + service.slides.length) % service.slides.length)}
          className="absolute left-3 top-1/2 -translate-y-1/2 flex h-7 w-7 items-center justify-center rounded-full bg-white/10 hover:bg-white/20 transition">
          <i className="pi pi-chevron-left text-xs" />
        </button>
        <button onClick={() => !service.comingSoon && setSlide((s) => (s + 1) % service.slides.length)}
          className="absolute right-3 top-1/2 -translate-y-1/2 flex h-7 w-7 items-center justify-center rounded-full bg-white/10 hover:bg-white/20 transition">
          <i className="pi pi-chevron-right text-xs" />
        </button>
      </div>

      <div className="flex flex-1 flex-col gap-3 p-5">
        <div className="flex items-start justify-between gap-2">
          <h3 className="text-lg font-bold">{service.title}</h3>
          <span className="shrink-0 rounded-full border border-white/15 bg-white/5 px-2.5 py-0.5 text-[10px] font-medium text-white/60">
            {service.tag}
          </span>
        </div>
        <p className="text-sm leading-relaxed text-white/55">{service.description}</p>
        {service.comingSoon ? (
          <div className="mt-auto flex h-10 w-full items-center justify-center gap-2 rounded-full border border-white/10 text-sm text-white/30">
            <i className="pi pi-clock text-xs" />
            In Development
          </div>
        ) : (
          <button onClick={() => navigate(service.route)}
            className="mt-auto h-10 w-full rounded-full bg-white text-sm font-semibold text-black transition hover:bg-white/90">
            Launch
          </button>
        )}
      </div>
    </div>
  );
}

function ProductsPage() {
  const navigate = useNavigate();

  return (
    <div className="relative z-10 flex min-h-screen flex-col items-center px-6 pt-6 sm:pt-28 pb-16 text-white">

      {/* Back button */}
      <div className="mb-6 w-full max-w-4xl">
        <button
          onClick={() => navigate(-1)}
          className="flex items-center gap-2 rounded-full border border-white/15 bg-white/5 px-4 py-2 text-sm text-white/60 transition hover:bg-white/10 hover:text-white"
        >
          <i className="pi pi-arrow-left text-xs" />
          Back
        </button>
      </div>

      {/* Header */}
      <div className="mb-12 text-center">
        <span className="mb-4 inline-block rounded-full border border-white/15 bg-white/5 px-4 py-1 text-xs font-medium text-white/60">
          All Products
        </span>
        <h1 className="text-4xl font-bold tracking-tight sm:text-5xl">
          Our AI{" "}
          <span className="bg-gradient-to-r from-violet-400 to-indigo-400 bg-clip-text text-transparent">
            Services
          </span>
        </h1>
        <p className="mt-3 max-w-md text-sm text-white/50">
          A growing suite of AI-powered tools to help you work smarter. More coming soon.
        </p>
      </div>

      {/* Cards */}
      <div className="flex flex-wrap justify-center gap-6">
        {SERVICES.map((s) => (
          <ServiceCard key={s.id} service={s} />
        ))}
      </div>

      {/* Bottom CTA */}
      <div className="mt-16 flex flex-col items-center gap-3 text-center">
        <p className="text-sm text-white/40">Want unlimited access?</p>
        <button
          onClick={() => navigate(ROUTES.upgrade)}
          className="h-11 rounded-full bg-white px-8 text-sm font-semibold text-black transition hover:bg-white/90"
        >
          View Pricing Plans
        </button>
      </div>
    </div>
  );
}

export default ProductsPage;
