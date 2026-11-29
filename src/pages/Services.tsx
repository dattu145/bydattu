import { motion } from 'framer-motion';
import { Globe, ShoppingBag, Puzzle, Terminal, BrainCircuit, ArrowRight, Check, Phone } from 'lucide-react';
import { Link } from 'react-router-dom';
import { BRAND } from '../config/brand';

const services = [
    {
        icon: Globe,
        title: 'Website Development',
        desc: 'Next.js, WordPress, MERN, PHP, or plain HTML — any website, any stack, built fast and premium.',
        to: '/services/website-development',
    },
    {
        icon: ShoppingBag,
        title: 'Shopify Development',
        desc: 'Custom storefronts, theme builds, and migrations designed to convert visitors into customers.',
        to: '/services/shopify-development',
    },
    {
        icon: Puzzle,
        title: 'Custom Development',
        desc: "Bespoke websites and web apps for anything that doesn't fit a template.",
        to: '/services/custom-development',
    },
    {
        icon: Terminal,
        title: 'Software Development',
        desc: 'Internal tools, dashboards, APIs, and automation systems that run your operations for you.',
        to: '/services/software-development',
    },
    {
        icon: BrainCircuit,
        title: 'AI Solutions',
        desc: 'Voice receptionists, chatbots, email automation, and custom AI tools that work around the clock.',
        to: '/services/ai-solutions',
    },
];

const Services = () => {
    return (
        <div className="bg-brand-bg text-brand-text">

            {/* ─── HERO ─── */}
            <section className="relative min-h-[85vh] flex items-center overflow-hidden border-b border-brand-border pt-32 pb-16">
                <div className="absolute inset-0 pointer-events-none">
                    <div className="absolute inset-0" style={{ backgroundImage: 'radial-gradient(circle, rgba(var(--theme-primary-rgb),0.12) 1px, transparent 1px)', backgroundSize: '36px 36px', opacity: 0.05 }} />
                    <div className="absolute top-0 left-0 w-[600px] h-[600px] bg-accent-blue/4 rounded-full blur-[150px]" />
                    <div className="absolute bottom-0 right-0 w-96 h-96 bg-accent-purple/4 rounded-full blur-[100px]" />
                </div>

                <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-12 relative z-10 w-full text-center">
                    <motion.div
                        initial={{ opacity: 0, x: -16 }}
                        animate={{ opacity: 1, x: 0 }}
                        transition={{ duration: 0.5 }}
                        className="flex items-center justify-center gap-3 mb-10"
                    >
                        <div className="h-px w-10 bg-accent-blue" />
                        <span className="text-accent-blue text-[11px] font-black uppercase tracking-[0.25em]">What We Build</span>
                        <div className="h-px w-10 bg-accent-blue" />
                    </motion.div>

                    <div className="overflow-hidden mb-8">
                        {[
                            { text: "A Full-Service", accent: false },
                            { text: "Dev Studio,",   accent: false },
                            { text: "Not a Product.", accent: true },
                        ].map(({ text, accent }, i) => (
                            <motion.h1
                                key={text}
                                initial={{ y: '105%', opacity: 0 }}
                                animate={{ y: 0, opacity: 1 }}
                                transition={{ duration: 0.75, delay: i * 0.1 + 0.1, ease: [0.22, 1, 0.36, 1] }}
                                className={`block font-black leading-[0.88] tracking-tighter select-none
                                    text-5xl sm:text-6xl md:text-7xl lg:text-8xl
                                    ${accent ? 'text-accent-blue' : 'text-brand-text'}`}
                            >
                                {text}
                            </motion.h1>
                        ))}
                    </div>

                    <motion.p
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        transition={{ delay: 0.5 }}
                        className="text-brand-text-muted text-base sm:text-lg mb-10 max-w-xl mx-auto leading-relaxed"
                    >
                        Websites, Shopify stores, custom builds, software, and AI — {BRAND.name} builds whatever your business actually needs, priced around your project, not a fixed tier.
                    </motion.p>

                    <motion.div
                        initial={{ opacity: 0, y: 12 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ delay: 0.65 }}
                        className="flex flex-wrap justify-center gap-4"
                    >
                        <Link to="/contact"
                            className="btn-primary py-4 px-9 text-base flex items-center gap-2"
                            style={{ boxShadow: `0 0 32px rgba(var(--theme-primary-rgb),0.3)` }}>
                            {BRAND.contact.ctaPrimary} <ArrowRight className="w-4 h-4" />
                        </Link>
                        <Link to="/services/ai-voice-receptionist" className="btn-secondary py-4 px-9 text-base">
                            Try the AI Receptionist Demo
                        </Link>
                    </motion.div>
                </div>
            </section>

            {/* ─── SERVICES GRID ─── */}
            <section className="py-20 sm:py-28 bg-brand-bg-alt border-b border-brand-border">
                <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-12">
                    <motion.div
                        initial={{ opacity: 0, y: 16 }}
                        whileInView={{ opacity: 1, y: 0 }}
                        viewport={{ once: true }}
                        className="mb-16 pb-6 border-b border-brand-border/40"
                    >
                        <div className="flex items-center gap-4 mb-3">
                            <div className="h-px w-10 bg-accent-blue" />
                            <span className="text-accent-blue text-[11px] font-black uppercase tracking-[0.25em]">Our Services</span>
                        </div>
                        <h2 className="text-3xl sm:text-4xl md:text-5xl font-black text-brand-text tracking-tight leading-none">
                            Five ways we can <span className="text-accent-blue">help.</span>
                        </h2>
                    </motion.div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
                        {services.map(({ icon: Icon, title, desc, to }, idx) => (
                            <motion.div
                                key={title}
                                initial={{ opacity: 0, y: 20 }}
                                whileInView={{ opacity: 1, y: 0 }}
                                viewport={{ once: true }}
                                transition={{ delay: idx * 0.08, duration: 0.5 }}
                                className="glass-card flex flex-col gap-4 relative overflow-hidden group"
                            >
                                <div className="w-11 h-11 rounded-xl flex items-center justify-center border shrink-0 bg-accent-blue/12 border-accent-blue/25">
                                    <Icon className="w-5 h-5 text-accent-blue" />
                                </div>
                                <div>
                                    <h3 className="text-base sm:text-lg font-black mb-1.5 leading-snug text-brand-text">{title}</h3>
                                    <p className="text-sm text-brand-text-muted leading-relaxed">{desc}</p>
                                </div>
                                <Link
                                    to={to}
                                    className="mt-auto inline-flex items-center gap-1.5 text-xs font-bold text-accent-blue group-hover:gap-2.5 transition-all duration-200"
                                >
                                    Learn more <ArrowRight className="w-3.5 h-3.5" />
                                </Link>
                            </motion.div>
                        ))}
                    </div>
                </div>
            </section>

            {/* ─── CASE STUDY — AI Voice Receptionist ─── */}
            <section className="py-20 sm:py-28 bg-brand-bg border-b border-brand-border relative overflow-hidden">
                <div className="absolute inset-0 bg-[radial-gradient(ellipse_60%_50%_at_50%_0%,rgba(var(--theme-primary-rgb),0.05)_0%,transparent_70%)] pointer-events-none" />

                <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-12 relative z-10">

                    <motion.div
                        initial={{ opacity: 0, y: 16 }}
                        whileInView={{ opacity: 1, y: 0 }}
                        viewport={{ once: true }}
                        className="mb-14 pb-6 border-b border-brand-border/40 flex items-end justify-between gap-6"
                    >
                        <div>
                            <div className="flex items-center gap-4 mb-3">
                                <div className="h-px w-10 bg-accent-blue" />
                                <span className="text-accent-blue text-[11px] font-black uppercase tracking-[0.25em]">Case Study · Proven Results</span>
                            </div>
                            <h2 className="text-3xl sm:text-4xl md:text-5xl font-black text-brand-text tracking-tight leading-none">
                                AI Voice <span className="text-accent-blue">Receptionist</span>
                            </h2>
                        </div>
                        <Link to="/services/ai-voice-receptionist"
                            className="hidden sm:flex btn-primary py-3 px-7 text-sm items-center gap-2 shrink-0"
                            style={{ boxShadow: `0 0 24px rgba(var(--theme-primary-rgb),0.25)` }}>
                            Try It Now <ArrowRight className="w-4 h-4" />
                        </Link>
                    </motion.div>

                    <div className="grid grid-cols-1 lg:grid-cols-[1fr_380px] gap-8">

                        <div className="space-y-4">
                            {[
                                {
                                    label: "The Problem",
                                    labelColor: "text-accent-purple",
                                    borderColor: "border-accent-purple/40",
                                    bg: "rgba(var(--theme-purple-rgb),0.04)",
                                    text: "Your front desk misses calls after hours, loses leads to voicemail, and costs you a full-time salary every month.",
                                },
                                {
                                    label: "Our Solution",
                                    labelColor: "text-accent-blue",
                                    borderColor: "border-accent-blue/40",
                                    bg: "rgba(var(--theme-primary-rgb),0.04)",
                                    text: "We deploy a 24/7 HIPAA-ready AI receptionist on your existing phone line. It books appointments, answers FAQs, and captures every lead — automatically.",
                                },
                            ].map(({ label, labelColor, borderColor, bg, text }) => (
                                <motion.div
                                    key={label}
                                    initial={{ opacity: 0, x: -20 }}
                                    whileInView={{ opacity: 1, x: 0 }}
                                    viewport={{ once: true }}
                                    className={`rounded-2xl border ${borderColor} p-6`}
                                    style={{ background: bg }}
                                >
                                    <p className={`text-[10px] font-black uppercase tracking-widest mb-3 ${labelColor}`}>{label}</p>
                                    <p className="text-brand-text-muted text-sm sm:text-base leading-relaxed">{text}</p>
                                </motion.div>
                            ))}

                            <motion.div
                                initial={{ opacity: 0 }}
                                whileInView={{ opacity: 1 }}
                                viewport={{ once: true }}
                                transition={{ delay: 0.2 }}
                                className="glass-card grid grid-cols-1 sm:grid-cols-2 gap-3"
                            >
                                {[
                                    "Never miss an inbound call — even at 2 AM",
                                    "HIPAA-compliant infrastructure from day one",
                                    "Flat monthly subscription, zero hidden fees",
                                    "Live within 5 business days, fully managed",
                                ].map(b => (
                                    <div key={b} className="flex items-start gap-2.5 text-sm text-brand-text-muted">
                                        <Check className="w-4 h-4 text-accent-blue shrink-0 mt-0.5" />
                                        {b}
                                    </div>
                                ))}
                            </motion.div>

                            <Link to="/services/ai-voice-receptionist"
                                className="sm:hidden btn-primary py-4 px-8 text-sm flex items-center gap-2 justify-center w-full"
                                style={{ boxShadow: `0 0 24px rgba(var(--theme-primary-rgb),0.25)` }}>
                                Try Live Demo <ArrowRight className="w-4 h-4" />
                            </Link>
                        </div>

                        <div className="flex flex-col gap-4">
                            <motion.div
                                initial={{ opacity: 0, x: 20 }}
                                whileInView={{ opacity: 1, x: 0 }}
                                viewport={{ once: true }}
                                className="glass-card text-center py-8"
                            >
                                <p className="text-[10px] font-black uppercase tracking-widest text-brand-text-muted/50 mb-3">A dental clinic reported</p>
                                <p className="text-6xl sm:text-7xl font-black text-brand-text tabular-nums leading-none mb-2">+22</p>
                                <p className="text-accent-blue text-sm font-bold">extra bookings month one · zero extra staff</p>
                            </motion.div>

                            <div className="grid grid-cols-2 gap-3">
                                {[
                                    { value: "10K+", label: "Monthly Calls",    note: "and growing"       },
                                    { value: "< 1s", label: "Response Time",    note: "every single call" },
                                    { value: "98%",  label: "Satisfaction",     note: "post-call surveys" },
                                    { value: "5",    label: "Days to Go Live",  note: "fully managed"     },
                                ].map(({ value, label, note }, idx) => (
                                    <motion.div
                                        key={label}
                                        initial={{ opacity: 0, y: 12 }}
                                        whileInView={{ opacity: 1, y: 0 }}
                                        viewport={{ once: true }}
                                        transition={{ delay: idx * 0.07 }}
                                        className="glass-card !p-4 text-center"
                                    >
                                        <p className="text-xl sm:text-2xl font-black text-brand-text tabular-nums leading-none mb-0.5">{value}</p>
                                        <p className="text-[9px] font-black uppercase tracking-widest text-brand-text-muted/50 mb-0.5">{label}</p>
                                        <p className="text-[10px] text-brand-text-muted/35 italic">{note}</p>
                                    </motion.div>
                                ))}
                            </div>

                            <motion.div
                                initial={{ opacity: 0 }}
                                whileInView={{ opacity: 1 }}
                                viewport={{ once: true }}
                                className="glass-card border-accent-blue/20"
                                style={{ background: `rgba(var(--theme-primary-rgb),0.04)` }}
                            >
                                <p className="text-[10px] font-black uppercase tracking-widest text-accent-blue/60 mb-3">Capabilities</p>
                                <div className="flex flex-wrap gap-1.5">
                                    {["24/7 Answering", "Booking", "SMS Confirmations", "Lead Capture", "10+ Languages", "HIPAA", "Calendar Sync", "Unlimited Calls"].map(f => (
                                        <span key={f} className="inline-flex items-center gap-1 text-[11px] font-semibold text-accent-blue border border-accent-blue/20 bg-accent-blue/6 rounded-full px-2.5 py-1">
                                            <Check className="w-3 h-3 shrink-0" /> {f}
                                        </span>
                                    ))}
                                </div>
                            </motion.div>
                        </div>
                    </div>
                </div>
            </section>

            {/* ─── CTA ─── */}
            <section className="py-20 sm:py-28 bg-brand-bg relative overflow-hidden">
                <div className="absolute inset-0 bg-gradient-to-t from-accent-blue/5 via-transparent to-transparent pointer-events-none" />

                <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-12 relative z-10">
                    <motion.div
                        initial={{ opacity: 0, y: 24 }}
                        whileInView={{ opacity: 1, y: 0 }}
                        viewport={{ once: true }}
                        className="flex flex-col lg:flex-row items-start lg:items-center justify-between gap-10 py-14 px-8 sm:px-12 glass-card relative overflow-hidden"
                    >
                        <div className="absolute top-0 inset-x-0 h-0.5 bg-accent-blue" />

                        <div className="flex-1 max-w-xl">
                            <div className="flex items-center gap-4 mb-5">
                                <div className="h-px w-10 bg-accent-blue" />
                                <span className="text-accent-blue text-[11px] font-black uppercase tracking-[0.25em]">Start Today</span>
                            </div>
                            <h2 className="text-3xl sm:text-4xl md:text-5xl font-black text-brand-text leading-[0.9] tracking-tight mb-5">
                                Got a Project<br /><span className="text-accent-blue">In Mind?</span>
                            </h2>
                            <p className="text-brand-text-muted text-sm sm:text-base leading-relaxed">
                                Tell us what you're building — website, store, software, or AI — and we'll put together a plan and a fair price. No commitment, 24h reply.
                            </p>
                        </div>

                        <div className="flex flex-col gap-3 shrink-0 w-full sm:w-auto">
                            <Link to="/contact"
                                className="btn-primary py-4 px-10 text-base justify-center flex items-center"
                                style={{ boxShadow: `0 0 30px rgba(var(--theme-primary-rgb),0.28)` }}>
                                {BRAND.contact.ctaPrimary} <ArrowRight className="ml-2 w-4 h-4" />
                            </Link>
                            <Link to="/services/ai-voice-receptionist" className="btn-secondary py-4 px-10 text-base justify-center flex items-center gap-2">
                                <Phone className="w-4 h-4" /> Try the AI Demo
                            </Link>
                            <p className="text-center text-[10px] text-brand-text-muted/50">Free consult · No commitment · 24h reply</p>
                        </div>
                    </motion.div>
                </div>
            </section>

        </div>
    );
};

export default Services;
