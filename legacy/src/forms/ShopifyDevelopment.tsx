import { motion } from 'framer-motion';
import { Link } from 'react-router-dom';
import { ShoppingBag, Paintbrush, Puzzle, TrendingUp, ArrowRight, Check } from 'lucide-react';
import QuoteCTA from '../components/QuoteCTA';

const offerings = [
    { icon: Paintbrush, title: 'Theme Customization', desc: 'Turn a generic template into a storefront that actually looks like your brand.' },
    { icon: Puzzle, title: 'Custom Apps & Sections', desc: 'Build the exact functionality your store needs when off-the-shelf apps fall short.' },
    { icon: ShoppingBag, title: 'Platform Migrations', desc: 'Moving from WooCommerce, Wix, or a custom cart? We migrate your catalog and orders cleanly.' },
    { icon: TrendingUp, title: 'Conversion-Focused Builds', desc: 'Fast checkout flows, clear product pages, and layouts designed to sell — not just look nice.' },
];

const ShopifyDevelopment = () => {
    return (
        <div className="bg-brand-bg text-brand-text">
            <section className="relative overflow-hidden pt-32 pb-24">
                <div className="absolute inset-0 pointer-events-none">
                    <div className="absolute top-0 right-0 w-[600px] h-[600px] bg-accent-purple/5 rounded-full blur-[150px]" />
                    <div className="absolute bottom-0 left-0 w-96 h-96 bg-accent-blue/5 rounded-full blur-[100px]" />
                </div>
                <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 relative text-center">
                    <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.5 }} className="flex items-center justify-center gap-3 mb-8">
                        <div className="h-px w-10 bg-accent-purple" />
                        <span className="text-accent-purple text-[11px] font-black uppercase tracking-[0.25em]">Shopify Development</span>
                    </motion.div>
                    <motion.h1 initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.6, delay: 0.1 }} className="text-5xl md:text-7xl font-black mb-6 tracking-tighter leading-[0.95]">
                        Stores Built to <span className="text-gradient">Convert.</span>
                    </motion.h1>
                    <motion.p initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.3 }} className="text-lg sm:text-xl text-brand-text-muted mb-10 leading-relaxed max-w-2xl mx-auto">
                        From theme customization to full custom storefronts, we build Shopify stores that look premium and sell more — not just another default theme.
                    </motion.p>
                    <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.4 }}>
                        <Link to="/contact" className="btn-primary py-4 px-9 text-base inline-flex items-center gap-2">
                            Start Your Store <ArrowRight className="w-4 h-4" />
                        </Link>
                    </motion.div>
                </div>
            </section>

            <section className="py-20 sm:py-24 bg-brand-bg-alt border-y border-brand-border">
                <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 grid sm:grid-cols-2 gap-6">
                    {offerings.map((o, i) => (
                        <motion.div key={o.title} initial={{ opacity: 0, y: 16 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }} transition={{ delay: i * 0.08 }} className="glass-card flex gap-4">
                            <div className="w-12 h-12 rounded-xl bg-accent-purple/10 border border-accent-purple/20 flex items-center justify-center shrink-0">
                                <o.icon className="w-5 h-5 text-accent-purple" />
                            </div>
                            <div>
                                <h3 className="font-bold text-brand-text mb-1.5">{o.title}</h3>
                                <p className="text-sm text-brand-text-muted leading-relaxed">{o.desc}</p>
                            </div>
                        </motion.div>
                    ))}
                </div>
            </section>

            <section className="py-20 sm:py-24">
                <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
                    <motion.div initial={{ opacity: 0, y: 16 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }} className="glass-card grid sm:grid-cols-2 gap-3">
                        {[
                            'Custom theme design, not a stock template',
                            'Mobile-first checkout optimization',
                            'App integrations (reviews, subscriptions, upsells)',
                            'Clean migration from your existing platform',
                        ].map(b => (
                            <div key={b} className="flex items-start gap-2.5 text-sm text-brand-text-muted">
                                <Check className="w-4 h-4 text-accent-purple shrink-0 mt-0.5" />
                                {b}
                            </div>
                        ))}
                    </motion.div>
                </div>
            </section>

            <section className="py-20 sm:py-24 bg-brand-bg-alt border-t border-brand-border">
                <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
                    <QuoteCTA
                        heading="Let's build your store."
                        subtext="Every store is scoped and priced individually based on catalog size and features needed — let's talk about yours."
                    />
                </div>
            </section>
        </div>
    );
};

export default ShopifyDevelopment;
