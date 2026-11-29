import { motion } from 'framer-motion';
import { Link } from 'react-router-dom';
import { Phone, MessageSquare, Mail, BrainCircuit, Globe, ArrowRight, Check } from 'lucide-react';
import QuoteCTA from '../components/QuoteCTA';

const offerings = [
    {
        icon: MessageSquare,
        title: 'AI Chatbots',
        desc: "Custom-trained assistants that know your entire business and resolve 80% of support queries automatically — on your website, WhatsApp, or Instagram.",
    },
    {
        icon: Mail,
        title: 'AI Email Automation',
        desc: 'Instant, personalized replies to leads and support emails, with every inquiry tracked in your CRM and followed up automatically.',
    },
    {
        icon: Globe,
        title: 'AI-Run Social Media',
        desc: 'Brand-trained content generation, instant DM/comment replies, and smart scheduling that keeps your socials active without the daily grind.',
    },
    {
        icon: BrainCircuit,
        title: 'Custom AI Applications',
        desc: 'Bespoke internal AI tools and dashboards built directly on your proprietary data — full data ownership, tailored to your exact SOPs.',
    },
];

const AISolutionsHub = () => {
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
                        <span className="text-accent-blue text-[11px] font-black uppercase tracking-[0.25em]">AI Solutions</span>
                    </motion.div>
                    <motion.h1 initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.6, delay: 0.1 }} className="text-5xl md:text-7xl font-black mb-6 tracking-tighter leading-[0.95]">
                        AI That <span className="text-gradient">Works While You Sleep.</span>
                    </motion.h1>
                    <motion.p initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.3 }} className="text-lg sm:text-xl text-brand-text-muted mb-10 leading-relaxed max-w-2xl mx-auto">
                        From our proven AI voice receptionist to custom chatbots, email automation, and bespoke AI tools — we build AI systems that replace your most expensive manual work.
                    </motion.p>
                    <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.4 }}>
                        <Link to="/contact" className="btn-primary py-4 px-9 text-base inline-flex items-center gap-2">
                            Talk to Us <ArrowRight className="w-4 h-4" />
                        </Link>
                    </motion.div>
                </div>
            </section>

            {/* Flagship teaser */}
            <section className="py-16 sm:py-20 bg-brand-bg-alt border-y border-brand-border">
                <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8">
                    <motion.div initial={{ opacity: 0, y: 16 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }} className="glass-card flex flex-col sm:flex-row items-center gap-6 sm:gap-8 relative overflow-hidden">
                        <div className="absolute top-0 inset-x-0 h-0.5 bg-accent-blue" />
                        <div className="w-14 h-14 rounded-2xl bg-accent-blue/12 border border-accent-blue/25 flex items-center justify-center shrink-0">
                            <Phone className="w-6 h-6 text-accent-blue" />
                        </div>
                        <div className="flex-1 text-center sm:text-left">
                            <span className="inline-flex items-center gap-1.5 text-[10px] font-bold text-accent-blue border border-accent-blue/30 bg-accent-blue/8 rounded-full px-2.5 py-1 mb-2">
                                <span className="w-1.5 h-1.5 rounded-full bg-accent-blue animate-pulse" /> Proven & Live
                            </span>
                            <h2 className="text-xl sm:text-2xl font-black text-brand-text mb-1">AI Voice Receptionist</h2>
                            <p className="text-sm text-brand-text-muted">Answers every call, books appointments, captures leads — 24/7, on your existing phone line.</p>
                        </div>
                        <Link to="/services/ai-voice-receptionist" className="btn-secondary py-3 px-6 text-sm shrink-0 flex items-center gap-2 whitespace-nowrap">
                            See Full Details <ArrowRight className="w-4 h-4" />
                        </Link>
                    </motion.div>
                </div>
            </section>

            <section className="py-20 sm:py-24">
                <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
                    <motion.h2 initial={{ opacity: 0, y: 12 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }} className="text-3xl sm:text-4xl font-black tracking-tight mb-12 text-center">
                        Where else <span className="text-accent-blue">AI helps.</span>
                    </motion.h2>
                    <div className="grid sm:grid-cols-2 gap-6">
                        {offerings.map((o, i) => (
                            <motion.div key={o.title} initial={{ opacity: 0, y: 16 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }} transition={{ delay: i * 0.08 }} className="glass-card flex gap-4">
                                <div className="w-12 h-12 rounded-xl bg-accent-blue/10 border border-accent-blue/20 flex items-center justify-center shrink-0">
                                    <o.icon className="w-5 h-5 text-accent-blue" />
                                </div>
                                <div>
                                    <h3 className="font-bold text-brand-text mb-1.5">{o.title}</h3>
                                    <p className="text-sm text-brand-text-muted leading-relaxed">{o.desc}</p>
                                </div>
                            </motion.div>
                        ))}
                    </div>
                </div>
            </section>

            <section className="py-16 sm:py-20 bg-brand-bg-alt border-y border-brand-border">
                <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
                    <motion.div initial={{ opacity: 0, y: 16 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }} className="glass-card grid sm:grid-cols-2 gap-3">
                        {[
                            'Full data ownership — your data never leaves your environment',
                            'Tailored to your exact SOPs, not a generic off-the-shelf tool',
                            'Multi-language and multi-platform support',
                            'Scalable, cloud-native infrastructure',
                        ].map(b => (
                            <div key={b} className="flex items-start gap-2.5 text-sm text-brand-text-muted">
                                <Check className="w-4 h-4 text-accent-blue shrink-0 mt-0.5" />
                                {b}
                            </div>
                        ))}
                    </motion.div>
                </div>
            </section>

            <section className="py-20 sm:py-24">
                <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
                    <QuoteCTA
                        heading="Let's build your AI system."
                        subtext="Every setup is different — let's talk through what's eating your team's time and design something around it."
                    />
                </div>
            </section>
        </div>
    );
};

export default AISolutionsHub;
