import { useNavigate } from "react-router-dom";
import { ROUTES } from "@/routes/routes";

const SECTIONS = [
  {
    icon: "pi-info-circle",
    title: "1. Information We Collect",
    content:
      "We collect information you provide directly: your name, email address, and username during registration. We also collect usage data such as the number of queries made, subscription plan, and timestamps of activity. Documents or URLs you submit to QueryNest are processed in memory and are not permanently stored on our servers.",
  },
  {
    icon: "pi-cog",
    title: "2. How We Use Your Information",
    content:
      "We use your information to provide and improve our services, manage your account and subscription, enforce daily usage limits based on your plan, communicate important service updates, and process payments securely through Razorpay.",
  },
  {
    icon: "pi-share-alt",
    title: "3. Data Sharing",
    content:
      "We do not sell your personal data. We share data only with trusted third-party services required to operate PRNexus: Razorpay for payment processing, and Railway for cloud hosting. These providers have their own privacy policies and handle data securely.",
  },
  {
    icon: "pi-file-pdf",
    title: "4. Document & URL Processing",
    content:
      "Files and URLs you submit to QueryNest are used solely to answer your questions. They are processed in-memory during your session and are not permanently stored, indexed, or shared with any third party. We do not train AI models on your documents.",
  },
  {
    icon: "pi-lock",
    title: "5. Data Security",
    content:
      "We use industry-standard security practices including JWT authentication with access and refresh tokens, HTTPS encryption for all data in transit, and secure password hashing. While we take reasonable measures to protect your data, no system is 100% secure.",
  },
  {
    icon: "pi-database",
    title: "6. Data Retention",
    content:
      "We retain your account information (name, email, plan) for as long as your account is active. You may request deletion of your account and associated data at any time by contacting us. Payment records are retained as required by law.",
  },
  {
    icon: "pi-user",
    title: "7. Your Rights",
    content:
      "You have the right to access the personal data we hold about you, request correction of inaccurate data, request deletion of your account, and opt out of non-essential communications. To exercise these rights, contact us at prfounder43@gmail.com.",
  },
  {
    icon: "pi-shopping-cart",
    title: "8. Razorpay & Payments",
    content:
      "Payment processing is handled entirely by Razorpay. We do not store your card or UPI details on our servers. Razorpay's privacy policy governs how your payment data is handled. You can review it at razorpay.com/privacy.",
  },
  {
    icon: "pi-globe",
    title: "9. Cookies",
    content:
      "PRNexus uses localStorage to store authentication tokens (access and refresh tokens) for session management. We do not use third-party tracking cookies or advertising cookies.",
  },
  {
    icon: "pi-refresh",
    title: "10. Changes to This Policy",
    content:
      "We may update this Privacy Policy from time to time. We will notify users of significant changes by updating the date at the top of this page. Continued use of PRNexus after changes constitutes acceptance of the updated policy.",
  },
  {
    icon: "pi-envelope",
    title: "11. Contact Us",
    content:
      "If you have any questions about this Privacy Policy or how we handle your data, please contact us at prfounder43@gmail.com.",
  },
];

function PrivacyPage() {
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
        <h1 className="text-3xl font-bold sm:text-4xl">Privacy Policy</h1>
        <p className="mt-2 text-sm text-white/40">Last updated: April 25, 2026</p>
        <p className="mt-4 text-sm leading-relaxed text-white/55">
          At PRNexus, your privacy is important to us. This policy explains what data we collect, how we use it, and your rights regarding your personal information.
        </p>
      </div>

      {/* Sections */}
      <div className="w-full max-w-3xl flex flex-col gap-4">
        {SECTIONS.map((section) => (
          <div
            key={section.title}
            className="rounded-2xl border border-white/10 bg-white/5 p-6 backdrop-blur-md"
          >
            <div className="flex items-center gap-3 mb-2">
              <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-white/10 shrink-0">
                <i className={`pi ${section.icon} text-xs`} />
              </div>
              <h2 className="text-sm font-semibold text-white">{section.title}</h2>
            </div>
            <p className="text-sm leading-relaxed text-white/55 pl-11">{section.content}</p>
          </div>
        ))}
      </div>

      {/* Footer note */}
      <div className="mt-10 w-full max-w-3xl rounded-2xl border border-violet-400/20 bg-violet-400/5 p-5 text-center">
        <p className="text-sm text-white/50">
          We are committed to protecting your privacy and handling your data with transparency and care.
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

export default PrivacyPage;
