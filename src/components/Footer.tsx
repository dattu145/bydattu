import { Link } from "react-router-dom";
import { motion } from "framer-motion";
import { LucideTwitter, LucideLinkedin, LucideGithub, Mail, Phone, ArrowRight } from "lucide-react";
import Logo from "./Logo";
import { BRAND } from "../config/brand";

const Footer = () => {
  return (
    <footer className="bg-brand-bg relative border-t border-brand-border overflow-hidden">
      {/* Ambient glows */}
      <div className="absolute bottom-0 left-1/4 w-96 h-96 bg-accent-blue/4 rounded-full blur-[120px] pointer-events-none" />
      <div className="absolute top-0 right-1/4 w-80 h-80 bg-accent-purple/4 rounded-full blur-[100px] pointer-events-none" />

      <div className="container mx-auto px-6 lg:px-12 relative z-10 pt-16 pb-10">

        {/* Top CTA strip */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          className="flex flex-col sm:flex-row items-center justify-between gap-5 mb-16 p-6 sm:p-8 rounded-2xl border border-accent-blue/20 bg-accent-blue/5"
          style={{ backdropFilter: "blur(12px)" }}
        >
          <div>
            <p className="text-base sm:text-lg font-bold text-brand-text mb-1">Have a project in mind?</p>
            <p className="text-brand-text-muted text-sm">Let's talk about what you're building — no pricing menus, just a real conversation.</p>
          </div>
          <Link
            to="/contact"
            className="btn-primary shrink-0 py-3 px-7 text-sm shadow-[0_0_20px_rgba(0,240,255,0.2)] flex items-center gap-2 whitespace-nowrap w-full sm:w-auto justify-center"
          >
            Book a Call <ArrowRight className="w-4 h-4" />
          </Link>
        </motion.div>

        {/* Main grid */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-8 md:gap-10 mb-14">

          {/* Brand column */}
          <div className="col-span-2">
            <Link to="/" className="flex items-center gap-2 group mb-5">
              <motion.div whileHover={{ scale: 1.03 }} transition={{ duration: 0.4 }}>
                <Logo className="text-xl" />
              </motion.div>
            </Link>

            <p className="text-brand-text-muted text-sm max-w-xs mb-6 leading-relaxed">
              {BRAND.tagline}
            </p>

            <div className="space-y-2 mb-6">
              <a
                href="mailto:maikusai@gmail.com"
                className="flex items-center gap-2 text-sm text-brand-text-muted hover:text-accent-blue transition-colors group"
              >
                <Mail className="w-3.5 h-3.5 shrink-0" />
                maikusai@gmail.com
              </a>
              <a
                href="tel:+918008998312"
                className="flex items-center gap-2 text-sm text-brand-text-muted hover:text-accent-blue transition-colors"
              >
                <Phone className="w-3.5 h-3.5 shrink-0" />
                +91 800 899 8312
              </a>
            </div>

            <div className="flex items-center gap-3">
              {[{ icon: LucideTwitter, href: "#" }, { icon: LucideLinkedin, href: "#" }, { icon: LucideGithub, href: "#" }].map(({ icon: Icon, href }, i) => (
                <motion.a
                  key={i}
                  href={href}
                  whileHover={{ scale: 1.15 }}
                  className="w-9 h-9 rounded-full border border-brand-border flex items-center justify-center text-brand-text-muted hover:text-accent-blue hover:border-accent-blue/50 hover:bg-accent-blue/8 transition-all"
                >
                  <Icon className="w-4 h-4" />
                </motion.a>
              ))}
            </div>
          </div>

          {/* Company */}
          <div>
            <h4 className="text-xs font-bold uppercase tracking-widest mb-5 text-accent-blue">Company</h4>
            <ul className="flex flex-col gap-3">
              {[
                { label: "About Us", to: "/about" },
                { label: "All Services", to: "/services" },
                { label: "Blog", to: "/blog" },
              ].map(({ label, to }) => (
                <li key={label}>
                  <Link to={to} className="text-sm text-brand-text-muted hover:text-accent-blue transition-colors hover:translate-x-1 inline-block duration-200">
                    {label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          {/* Contact */}
          <div>
            <h4 className="text-xs font-bold uppercase tracking-widest mb-5 text-accent-blue">Contact</h4>
            <ul className="flex flex-col gap-3">
              {[
                { label: "Book a Call", to: "/contact" },
                { label: "Privacy Policy", to: "/privacy" },
                { label: "Terms of Service", to: "/terms" },
              ].map(({ label, to }) => (
                <li key={label}>
                  <Link to={to} className="text-sm text-brand-text-muted hover:text-accent-blue transition-colors hover:translate-x-1 inline-block duration-200">
                    {label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        </div>

        {/* Bottom bar */}
        <div className="border-t border-brand-border pt-7 flex flex-col sm:flex-row justify-between items-center gap-3">
          <p className="text-brand-text-muted text-xs">
            &copy; {new Date().getFullYear()} {BRAND.name}. All rights reserved.
          </p>
          <p className="text-brand-text-muted/40 text-xs">Built with ❤️ for Indian businesses</p>
        </div>
      </div>
    </footer>
  );
};

export default Footer;
