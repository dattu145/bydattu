import { motion } from 'framer-motion';
import { Link } from 'react-router-dom';
import { Terminal, Cpu, Database, Zap, Target, ArrowRight, Check } from 'lucide-react';
import QuoteCTA from '../components/QuoteCTA';

const capabilities = [
    { icon: Cpu, title: 'Internal Tools & SaaS', desc: 'Dashboards, admin panels, and full products — built to match your exact workflow, not a generic template.' },
    { icon: Database, title: 'APIs & Backends', desc: 'Reliable, well-structured backends that power your apps, integrations, and data pipelines.' },
    { icon: Zap, title: 'Workflow Automation', desc: 'Connect your tools and eliminate manual data entry — most teams recover 20+ hours a week doing this.' },
    { icon: Target, title: 'Lead & Funnel Systems', desc: 'Intelligent systems that qualify prospects automatically and route hot leads straight to your team.' },
];

const SoftwareDevelopment = () => {
    return (
        <div className="bg-brand-bg text-brand-text">
            <section className="relative overflow-hidden pt-32 pb-24">
                <div className="absolute inset-0 pointer-events-none">
                    <div className="absolute top-0 right-1/4 w-[600px] h-[500px] bg-accent-purple/5 rounded-full blur-[150px]" />
                </div>
                <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 relative text-center">
                    <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.5 }} className="flex items-center justify-center gap-3 mb-8">
                        <div className="h-px w-10 bg-accent-purple" />
                        <span className="text-accent-purple text-[11px] font-black uppercase tracking-[0.25em]">Software Development</span>
                    </motion.div>
                    <motion.h1 initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.6, delay: 0.1 }} className="text-5xl md:text-7xl font-black mb-6 tracking-tighter leading-[0.95]">
                        Beyond Websites. <span className="text-gradient">Real Software.</span>
                    </motion.h1>
                    <motion.p initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.3 }} className="text-lg sm:text-xl text-brand-text-muted mb-10 leading-relaxed max-w-2xl mx-auto">
                        Internal tools, dashboards, APIs, and automation systems that eliminate manual work and run your operations in the background.
                    </motion.p>
                    <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.4 }}>
                        <Link to="/contact" className="btn-primary py-4 px-9 text-base inline-flex items-center gap-2">
                            Start a Build <ArrowRight className="w-4 h-4" />
                        </Link>
                    </motion.div>
                </div>
            </section>

            <section className="py-20 sm:py-24 bg-brand-bg-alt border-y border-brand-border">
                <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 grid sm:grid-cols-2 gap-6">
                    {capabilities.map((c, i) => (
                        <motion.div key={c.title} initial={{ opacity: 0, y: 16 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }} transition={{ delay: i * 0.08 }} className="glass-card flex gap-4">
                            <div className="w-12 h-12 rounded-xl bg-accent-purple/10 border border-accent-purple/20 flex items-center justify-center shrink-0">
                                <c.icon className="w-5 h-5 text-accent-purple" />
                            </div>
                            <div>
                                <h3 className="font-bold text-brand-text mb-1.5">{c.title}</h3>
                                <p className="text-sm text-brand-text-muted leading-relaxed">{c.desc}</p>
                            </div>
                        </motion.div>
                    ))}
                </div>
            </section>

            <section className="py-20 sm:py-24">
                <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8">
                    <motion.h2 initial={{ opacity: 0, y: 12 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }} className="text-3xl sm:text-4xl font-black tracking-tight mb-8 text-center flex items-center justify-center gap-3">
                        <Terminal className="w-7 h-7 text-accent-blue" /> Systems we build
                    </motion.h2>
                    <motion.div initial={{ opacity: 0, y: 16 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }} className="glass-card grid sm:grid-cols-2 gap-3">
                        {[
                            'Lead qualification funnels that route hot prospects straight to your calendar',
                            'CRM-connected lead capture with automatic enrichment',
                            'Cross-app automations (Make/Zapier-style) that eliminate copy-paste work',
                            'Invoice generation, payment reminders, and task assignment on autopilot',
                            'Data pipelines that sync spreadsheets, CRMs, and WhatsApp into one source of truth',
                            'Custom dashboards built on your own proprietary data',
                        ].map(b => (
                            <div key={b} className="flex items-start gap-2.5 text-sm text-brand-text-muted">
                                <Check className="w-4 h-4 text-accent-blue shrink-0 mt-0.5" />
                                {b}
                            </div>
                        ))}
                    </motion.div>
                </div>
            </section>

            <section className="py-20 sm:py-24 bg-brand-bg-alt border-t border-brand-border">
                <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
                    <QuoteCTA
                        heading="Let's scope your system."
                        subtext="Every build is priced around what you actually need — tell us what's manual today and we'll show you what automating it looks like."
                    />
                </div>
            </section>
        </div>
    );
};

export default SoftwareDevelopment;
