import { motion } from 'framer-motion';
import { Link } from 'react-router-dom';
import { Code2, Gauge, Search, Smartphone, Layers, ArrowRight } from 'lucide-react';
import QuoteCTA from '../components/QuoteCTA';

const stacks = [
    { name: 'Next.js', desc: 'Fast, SEO-friendly React apps for products and marketing sites.' },
    { name: 'WordPress', desc: 'Flexible, easy-to-manage sites your team can update without a developer.' },
    { name: 'MERN Stack', desc: 'MongoDB, Express, React, Node — full custom web applications.' },
    { name: 'PHP', desc: 'Reliable, battle-tested backends for content-heavy or legacy-friendly builds.' },
    { name: 'Static / HTML', desc: 'Lightning-fast landing pages and brochure sites, zero bloat.' },
];

const features = [
    { icon: Gauge, title: 'Built for Speed', desc: 'Sub-second loads, optimized assets, and code-splitting — every site is engineered to feel instant.' },
    { icon: Search, title: 'SEO-Ready from Day One', desc: 'Clean markup, structured data, and proper meta tags so search engines find you fast.' },
    { icon: Smartphone, title: 'Responsive by Default', desc: 'Looks and works flawlessly on phones, tablets, and desktops — no compromises.' },
    { icon: Layers, title: 'No Stack Lock-In', desc: "We pick the right technology for your project, not the one we're most comfortable with." },
];

const WebsiteDevelopment = () => {
    return (
        <div className="bg-brand-bg text-brand-text">
            <section className="relative overflow-hidden pt-32 pb-24">
                <div className="absolute inset-0 pointer-events-none">
                    <div className="absolute top-0 left-0 w-[600px] h-[600px] bg-accent-blue/5 rounded-full blur-[150px]" />
                    <div className="absolute bottom-0 right-0 w-96 h-96 bg-accent-purple/5 rounded-full blur-[100px]" />
                </div>
                <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 relative text-center">
                    <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.5 }} className="flex items-center justify-center gap-3 mb-8">
                        <div className="h-px w-10 bg-accent-blue" />
                        <span className="text-accent-blue text-[11px] font-black uppercase tracking-[0.25em]">Website Development</span>
                    </motion.div>
                    <motion.h1 initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.6, delay: 0.1 }} className="text-5xl md:text-7xl font-black mb-6 tracking-tighter leading-[0.95]">
                        Any Website. <span className="text-gradient">Any Stack.</span>
                    </motion.h1>
                    <motion.p initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.3 }} className="text-lg sm:text-xl text-brand-text-muted mb-10 leading-relaxed max-w-2xl mx-auto">
                        Next.js, WordPress, MERN, PHP, or plain HTML — we build whatever fits your business best, not whatever we're selling. Fast, premium, and built to grow.
                    </motion.p>
                    <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.4 }}>
                        <Link to="/contact" className="btn-primary py-4 px-9 text-base inline-flex items-center gap-2">
                            Start Your Project <ArrowRight className="w-4 h-4" />
                        </Link>
                    </motion.div>
                </div>
            </section>

            <section className="py-20 sm:py-24 bg-brand-bg-alt border-y border-brand-border">
                <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
                    <motion.h2 initial={{ opacity: 0, y: 12 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }} className="text-3xl sm:text-4xl font-black tracking-tight mb-12 text-center">
                        We work in <span className="text-accent-blue">every stack.</span>
                    </motion.h2>
                    <div className="grid sm:grid-cols-2 lg:grid-cols-5 gap-5">
                        {stacks.map((s, i) => (
                            <motion.div key={s.name} initial={{ opacity: 0, y: 16 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }} transition={{ delay: i * 0.06 }} className="glass-card flex flex-col gap-3">
                                <Code2 className="w-6 h-6 text-accent-blue" />
                                <h3 className="font-bold text-brand-text">{s.name}</h3>
                                <p className="text-sm text-brand-text-muted leading-relaxed">{s.desc}</p>
                            </motion.div>
                        ))}
                    </div>
                </div>
            </section>

            <section className="py-20 sm:py-24">
                <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 grid sm:grid-cols-2 gap-6">
                    {features.map((f, i) => (
                        <motion.div key={f.title} initial={{ opacity: 0, y: 16 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }} transition={{ delay: i * 0.08 }} className="glass-card flex gap-4">
                            <div className="w-12 h-12 rounded-xl bg-accent-blue/10 border border-accent-blue/20 flex items-center justify-center shrink-0">
                                <f.icon className="w-5 h-5 text-accent-blue" />
                            </div>
                            <div>
                                <h3 className="font-bold text-brand-text mb-1.5">{f.title}</h3>
                                <p className="text-sm text-brand-text-muted leading-relaxed">{f.desc}</p>
                            </div>
                        </motion.div>
                    ))}
                </div>
            </section>

            <section className="py-20 sm:py-24 bg-brand-bg-alt border-t border-brand-border">
                <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
                    <QuoteCTA
                        heading="Let's build your website."
                        subtext="Every project is scoped and priced individually — tell us what you need and we'll put together a plan that fits."
                    />
                </div>
            </section>
        </div>
    );
};

export default WebsiteDevelopment;
