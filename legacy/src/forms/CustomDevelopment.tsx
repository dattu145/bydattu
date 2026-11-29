import { motion } from 'framer-motion';
import { Link } from 'react-router-dom';
import { Sparkles, Puzzle, Wrench, Boxes, ArrowRight } from 'lucide-react';
import QuoteCTA from '../components/QuoteCTA';

const useCases = [
    { icon: Puzzle, title: "Doesn't Fit a Template", desc: "Unusual requirements, niche workflows, or a product idea that no off-the-shelf tool covers." },
    { icon: Wrench, title: 'Internal Tools & Dashboards', desc: 'Purpose-built internal apps that match your exact processes — not a generic SaaS you have to work around.' },
    { icon: Boxes, title: 'Multi-System Integrations', desc: 'Connect your existing tools, databases, and APIs into one coherent, working system.' },
    { icon: Sparkles, title: 'From Scratch or From a Sketch', desc: 'Bring a rough idea, a Figma file, or nothing at all — we help shape it into something real.' },
];

const CustomDevelopment = () => {
    return (
        <div className="bg-brand-bg text-brand-text">
            <section className="relative overflow-hidden pt-32 pb-24">
                <div className="absolute inset-0 pointer-events-none">
                    <div className="absolute top-0 left-1/2 -translate-x-1/2 w-[700px] h-[500px] bg-accent-blue/5 rounded-full blur-[150px]" />
                </div>
                <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 relative text-center">
                    <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.5 }} className="flex items-center justify-center gap-3 mb-8">
                        <div className="h-px w-10 bg-accent-blue" />
                        <span className="text-accent-blue text-[11px] font-black uppercase tracking-[0.25em]">Custom Development</span>
                    </motion.div>
                    <motion.h1 initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.6, delay: 0.1 }} className="text-5xl md:text-7xl font-black mb-6 tracking-tighter leading-[0.95]">
                        If It's Unusual, <span className="text-gradient">We Build It.</span>
                    </motion.h1>
                    <motion.p initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.3 }} className="text-lg sm:text-xl text-brand-text-muted mb-10 leading-relaxed max-w-2xl mx-auto">
                        Not every project fits a neat category. When you need something bespoke — a website, a web app, or an internal tool built entirely around how your business actually works — that's what we do.
                    </motion.p>
                    <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.4 }}>
                        <Link to="/contact" className="btn-primary py-4 px-9 text-base inline-flex items-center gap-2">
                            Tell Us What You Need <ArrowRight className="w-4 h-4" />
                        </Link>
                    </motion.div>
                </div>
            </section>

            <section className="py-20 sm:py-24 bg-brand-bg-alt border-y border-brand-border">
                <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 grid sm:grid-cols-2 gap-6">
                    {useCases.map((u, i) => (
                        <motion.div key={u.title} initial={{ opacity: 0, y: 16 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }} transition={{ delay: i * 0.08 }} className="glass-card flex gap-4">
                            <div className="w-12 h-12 rounded-xl bg-accent-blue/10 border border-accent-blue/20 flex items-center justify-center shrink-0">
                                <u.icon className="w-5 h-5 text-accent-blue" />
                            </div>
                            <div>
                                <h3 className="font-bold text-brand-text mb-1.5">{u.title}</h3>
                                <p className="text-sm text-brand-text-muted leading-relaxed">{u.desc}</p>
                            </div>
                        </motion.div>
                    ))}
                </div>
            </section>

            <section className="py-20 sm:py-24 bg-brand-bg-alt border-t border-brand-border">
                <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
                    <QuoteCTA
                        heading="Describe it. We'll build it."
                        subtext="No two custom projects are priced the same — let's talk through what you need and scope it properly."
                    />
                </div>
            </section>
        </div>
    );
};

export default CustomDevelopment;
