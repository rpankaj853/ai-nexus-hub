import { NavLink } from "react-router-dom";
import { ROUTES } from "@/routes/routes";

const SOCIAL_LINKS = [
  { icon: "pi-globe", label: "Portfolio", href: "https://pankajrana.netlify.app/" },
  { icon: "pi-github", label: "GitHub", href: "https://github.com/rpankaj853" },
  { icon: "pi-linkedin", label: "LinkedIn", href: "https://www.linkedin.com/in/pankaj-rana-a09276141/" },
  { icon: "pi-envelope", label: "Gmail", href: "mailto:prfounder43@gmail.com" },
];

export default function Footer() {
  return (
    <footer className="relative z-10 border-t border-white/10 bg-white/3 backdrop-blur-md mt-auto">
      <div className="mx-auto max-w-5xl px-6 py-10">
        <div className="grid grid-cols-1 gap-6 min-[480px]:grid-cols-2 sm:grid-cols-4">

          {/* Contact */}
          <div className="flex flex-col gap-3">
            <p className="text-xs font-semibold uppercase tracking-widest text-white/30">Contact</p>
            <a
              href="mailto:prfounder43@gmail.com"
              className="flex items-start gap-2 text-sm text-white/55 transition hover:text-white break-all"
            >
              <i className="pi pi-envelope text-xs mt-0.5 shrink-0" />
              prfounder43@gmail.com
            </a>
            <a
              href="https://pankajrana.netlify.app/"
              target="_blank"
              rel="noopener noreferrer"
              className="flex items-start gap-2 text-sm text-white/55 transition hover:text-white break-all"
            >
              <i className="pi pi-globe text-xs mt-0.5 shrink-0" />
              pankajrana.netlify.app
            </a>
          </div>

          {/* Legal */}
          <div className="flex flex-col gap-3">
            <p className="text-xs font-semibold uppercase tracking-widest text-white/30">Legal</p>
            <NavLink to={ROUTES.terms} className="text-sm text-white/55 transition hover:text-white">Terms of Service</NavLink>
            <NavLink to={ROUTES.privacy} className="text-sm text-white/55 transition hover:text-white">Privacy Policy</NavLink>
          </div>

          {/* Product */}
          <div className="flex flex-col gap-3">
            <p className="text-xs font-semibold uppercase tracking-widest text-white/30">Product</p>
            <NavLink to={ROUTES.products} className="text-sm text-white/55 transition hover:text-white">Products</NavLink>
            <NavLink to={ROUTES.upgrade} className="text-sm text-white/55 transition hover:text-white">Pricing</NavLink>
            <NavLink to={ROUTES.about} className="text-sm text-white/55 transition hover:text-white">About</NavLink>
            <NavLink to={ROUTES.queryNest} className="text-sm text-white/55 transition hover:text-white">QueryNest</NavLink>
          </div>

          {/* Social */}
          <div className="flex flex-col gap-3">
            <p className="text-xs font-semibold uppercase tracking-widest text-white/30">Social</p>
            {SOCIAL_LINKS.map(({ icon, label, href }) => (
              <a
                key={label}
                href={href}
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center gap-2 text-sm text-white/55 transition hover:text-white"
              >
                <i className={`pi ${icon} text-xs`} />
                {label}
              </a>
            ))}
          </div>
        </div>

        <div className="mt-8 flex flex-col items-center gap-1 border-t border-white/10 pt-6 text-center">
          <p className="text-xs text-white/30">
            © 2026 PRNexus · Built by{" "}
            <a
              href="https://pankajrana.netlify.app/"
              target="_blank"
              rel="noopener noreferrer"
              className="text-white/50 transition hover:text-white"
            >
              Pankaj Rana
            </a>
          </p>
          <p className="text-xs text-white/20">All rights reserved.</p>
        </div>
      </div>
    </footer>
  );
}
