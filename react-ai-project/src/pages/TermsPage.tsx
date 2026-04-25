import { useNavigate } from "react-router-dom";
import { ROUTES } from "@/routes/routes";

const SECTIONS = [
  {
    title: "1. Acceptance of Terms",
    content:
      "By accessing or using PRNexus (prnexus.site), you agree to be bound by these Terms of Service. If you do not agree to these terms, please do not use our services.",
  },
  {
    title: "2. Description of Service",
    content:
      "PRNexus provides AI-powered tools including document querying (QueryNest) that allows users to upload PDFs or provide URLs and ask questions. We offer Free, Premium, and Elite subscription plans with varying daily usage limits.",
  },
  {
    title: "3. User Accounts",
    content:
      "You must create an account to access our services. You are responsible for maintaining the confidentiality of your account credentials. You agree to provide accurate and complete information during registration. We reserve the right to terminate accounts that violate these terms.",
  },
  {
    title: "4. Subscription Plans & Payments",
    content:
      "PRNexus offers paid subscription plans (Premium and Elite) processed through Stripe. Payments are billed at the time of purchase. Plans are non-refundable once activated. Daily usage limits reset every 24 hours. We reserve the right to modify pricing with prior notice.",
  },
  {
    title: "5. Acceptable Use",
    content:
      "You agree not to use PRNexus to upload illegal, harmful, or copyrighted content without permission. You must not attempt to reverse-engineer, scrape, or abuse our API. You must not use the service to generate harmful, misleading, or illegal content. Violation of these rules may result in immediate account termination.",
  },
  {
    title: "6. Intellectual Property",
    content:
      "All content, branding, and code on PRNexus is owned by Pankaj Rana. The AI-generated answers are provided for informational purposes only. You retain ownership of documents you upload — we do not claim any rights to your content.",
  },
  {
    title: "7. Limitation of Liability",
    content:
      "PRNexus is provided 'as is' without warranties of any kind. We are not liable for any inaccuracies in AI-generated responses. We are not responsible for any data loss, service interruptions, or damages arising from use of the platform. Use AI-generated content at your own discretion.",
  },
  {
    title: "8. Service Availability",
    content:
      "We strive to maintain high availability but do not guarantee uninterrupted service. We reserve the right to modify, suspend, or discontinue any part of the service at any time. Planned maintenance will be communicated when possible.",
  },
  {
    title: "9. Changes to Terms",
    content:
      "We may update these Terms of Service at any time. Continued use of PRNexus after changes constitutes acceptance of the new terms. We will make reasonable efforts to notify users of significant changes.",
  },
  {
    title: "10. Contact",
    content:
      "For questions about these Terms of Service, contact us at prfounder43@gmail.com.",
  },
];

function TermsPage() {
  const navigate = useNavigate();

  return (
    <div className="relative z-10 flex min-h-screen flex-col items-center px-6 pt-6 sm:pt-28 pb-16 text-white">

      {/* Back button */}
      <div className="mb-6 w-full max-w-3xl">
        <button
          onClick={() => navigate(-1)}
          className="flex items-center gap-2 rounded-full border border-white/15 bg-white/5 px-4 py-2 text-sm text-white/60 transition hover:bg-white/10 hover:text-white"
        >
          <i className="pi pi-arrow-left text-xs" />
          Back
        </button>
      </div>

      {/* Header */}
      <div className="mb-10 w-full max-w-3xl">
        <span className="mb-4 inline-block rounded-full border border-white/15 bg-white/5 px-4 py-1 text-xs font-medium text-white/60">
          Legal
        </span>
        <h1 className="text-3xl font-bold sm:text-4xl">Terms of Service</h1>
        <p className="mt-2 text-sm text-white/40">Last updated: April 25, 2026</p>
        <p className="mt-4 text-sm leading-relaxed text-white/55">
          Please read these terms carefully before using PRNexus. These terms govern your use of our platform and services.
        </p>
      </div>

      {/* Sections */}
      <div className="w-full max-w-3xl flex flex-col gap-4">
        {SECTIONS.map((section) => (
          <div
            key={section.title}
            className="rounded-2xl border border-white/10 bg-white/5 p-6 backdrop-blur-md"
          >
            <h2 className="mb-2 text-sm font-semibold text-white">{section.title}</h2>
            <p className="text-sm leading-relaxed text-white/55">{section.content}</p>
          </div>
        ))}
      </div>

      {/* Footer note */}
      <div className="mt-10 w-full max-w-3xl rounded-2xl border border-violet-400/20 bg-violet-400/5 p-5 text-center">
        <p className="text-sm text-white/50">
          By using PRNexus, you acknowledge that you have read and understood these Terms of Service.
        </p>
        <button
          onClick={() => navigate(ROUTES.login)}
          className="mt-4 h-10 rounded-full bg-white px-6 text-sm font-semibold text-black transition hover:bg-white/90"
        >
          Get Started
        </button>
      </div>
    </div>
  );
}

export default TermsPage;
