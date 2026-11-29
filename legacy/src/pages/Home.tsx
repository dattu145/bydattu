import { useEffect, useRef, useState } from 'react';
import { motion, AnimatePresence, useScroll, useTransform, useInView } from 'framer-motion';
import {
    ArrowRight, Phone, Clock, Calendar, Globe,
    Bot, Zap, ShieldCheck, Star, Check,
    ShoppingBag, Puzzle, Terminal, BrainCircuit, Rocket
} from 'lucide-react';
import { Link, useNavigate } from 'react-router-dom';
import QuoteCTA from '../components/QuoteCTA';
import RevealOnScroll from '../components/effects/RevealOnScroll';
import ParallaxSection from '../components/effects/ParallaxSection';
import FrameScrubber from '../components/effects/FrameScrubber';
import tImg1 from '../assets/TestinomialsImgs/testimonial-girl.jpg';
import tImg2 from '../assets/TestinomialsImgs/testimonial-boy.jpg';
import tImg3 from '../assets/TestinomialsImgs/testimonial-girl2.jpg';
import tImg4 from '../assets/TestinomialsImgs/testimonial-boy2.jpg';
import tImg5 from '../assets/TestinomialsImgs/testimonial-boy3.jpg';
import tImg6 from '../assets/TestinomialsImgs/testimonial-girl3.jpg';

const services = [
    {
        icon: Globe,
        title: 'Website Development',
        desc: 'Next.js, WordPress, MERN, PHP — any stack, built fast and premium.',
        to: '/services/website-development',
    },
    {
        icon: ShoppingBag,
        title: 'Shopify Development',
        desc: 'Custom storefronts and migrations designed to convert.',
        to: '/services/shopify-development',
    },
    {
        icon: Puzzle,
        title: 'Custom Development',
        desc: "Bespoke builds for anything that doesn't fit a template.",
        to: '/services/custom-development',
    },
    {
        icon: Terminal,
        title: 'Software Development',
        desc: 'Internal tools, dashboards, and systems that run your operations.',
        to: '/services/software-development',
    },
    {
        icon: BrainCircuit,
        title: 'AI Solutions',
        desc: 'Voice receptionists, chatbots, and custom AI tools that work around the clock.',
        to: '/services/ai-solutions',
    },
];

const NumberCounter = ({ from = 0, to, duration = 2, prefix = "", suffix = "" }: { from?: number, to: number, duration?: number, prefix?: string, suffix?: string }) => {
    const [count, setCount] = useState(from);
    const ref = useRef<HTMLSpanElement>(null);
    const isInView = useInView(ref, { once: true, margin: "-5%" });

    useEffect(() => {
        if (!isInView) return;
        let startTime: number | null = null;
        const id = requestAnimationFrame(function tick(t) {
            if (!startTime) startTime = t;
            const p = Math.min((t - startTime) / (duration * 1000), 1);
            setCount(Math.floor(from + (to - from) * p));
            if (p < 1) requestAnimationFrame(tick);
            else setCount(to);
        });
        return () => cancelAnimationFrame(id);
    }, [from, to, duration, isInView]);

    return <span ref={ref}>{prefix}{count.toLocaleString()}{suffix}</span>;
}

const testimonials = [
    { img: tImg1, name: "Dr. Priya Sharma", role: "Owner, SmileCare Dental", quote: "Our new website tripled online booking requests within the first month." },
    { img: tImg2, name: "Rohan Mehta", role: "Founder, UrbanCuts Salon", quote: "The AI receptionist means we never miss a client call again — even after close." },
    { img: tImg3, name: "Anjali Verma", role: "Director, Vista Realty", quote: "They rebuilt our internal CRM from scratch. It just works, finally." },
    { img: tImg4, name: "Dr. Kiran Patel", role: "Director, Patel Multi-Spec.", quote: "Our Shopify store finally converts the way it should have from day one." },
    { img: tImg5, name: "Suresh Iyer", role: "Managing Partner, Iyer Law", quote: "Custom automation cut our admin workload in half within weeks." },
    { img: tImg6, name: "Meena Kapoor", role: "Owner, Bliss Wellness Spa", quote: "After-hours calls are now handled automatically. Genuine game changer." },
];

const Home = () => {
    const navigate = useNavigate();

    // Hero — rotating service showcase
    const [activeService, setActiveService] = useState(0);
    useEffect(() => {
        const id = setInterval(() => setActiveService(i => (i + 1) % services.length), 3200);
        return () => clearInterval(id);
    }, []);

    const heroRef = useRef<HTMLDivElement>(null);
    const { scrollYProgress: heroProgress } = useScroll({ target: heroRef, offset: ["start start", "end start"] });
    const heroGlowY = useTransform(heroProgress, [0, 1], ["0%", "30%"]);

    const statsRef = useRef<HTMLDivElement>(null);
    const { scrollYProgress: statsProgress } = useScroll({ target: statsRef, offset: ["start end", "end start"] });
    const statsBgY = useTransform(statsProgress, [0, 1], ["-10%", "10%"]);

    // Big statement — frame-scrubbed footage synced to scroll.
    // The footage: hands empty (0–0.15) -> a small hologram globe forms between
    // them (0.15–0.42) -> it bursts into a spread of orbiting data-nodes (0.42–0.58)
    // -> the network holds wide with the hand pointing into the core (0.58–1.0),
    // where the footage's own floating word-labels (CYBER, DATA…) start to appear.
    // Each word below is pinned to a moment/position in that motion instead of
    // showing one static sentence the whole time.
    const [scrubProgress, setScrubProgress] = useState(0);

    const scrubBeats = [
        { text: "Websites.", start: 0.08, end: 0.30, top: '62%', left: '14%', align: 'left' as const, size: 'text-4xl sm:text-5xl md:text-6xl' },
        { text: "Stores.",   start: 0.30, end: 0.48, top: '68%', left: '50%', align: 'center' as const, size: 'text-4xl sm:text-5xl md:text-6xl' },
        { text: "Software.", start: 0.46, end: 0.66, top: '20%', left: '84%', align: 'right' as const, size: 'text-4xl sm:text-5xl md:text-6xl' },
        { text: "AI.", start: 0.68, end: 1.00, top: '52%', left: '50%', align: 'center' as const, size: 'text-7xl sm:text-8xl md:text-9xl', accent: true },
    ];

    const beatOpacity = (start: number, end: number) => {
        const span = Math.max(0.01, end - start);
        const fade = Math.min(0.08, span * 0.3);
        let opacity = 0;
        if (scrubProgress >= start - fade && scrubProgress <= end + fade) {
            if (scrubProgress < start) opacity = Math.max(0, (scrubProgress - (start - fade)) / fade);
            else if (scrubProgress > end) opacity = Math.max(0, ((end + fade) - scrubProgress) / fade);
            else opacity = 1;
        }
        return opacity;
    };

    const handleReceptionistDemo = (e: React.MouseEvent) => {
        e.preventDefault();
        navigate('/services/ai-voice-receptionist');
        setTimeout(() => {
            document.getElementById('live-demo')?.scrollIntoView({ behavior: 'smooth' });
        }, 100);
    };

    return (
        <div className="flex flex-col w-full bg-brand-bg text-brand-text overflow-hidden">

            {/* HERO SECTION */}
            <section ref={heroRef} className="relative pt-32 pb-6 lg:pt-44 lg:pb-4 overflow-hidden">
                {/* Ambient hero glow — hidden in light mode */}
                <motion.div style={{ y: heroGlowY }} className="absolute inset-0 pointer-events-none hide-in-light">
                    <div className="absolute top-0 right-0 w-[600px] h-[600px] bg-accent-blue/10 rounded-full blur-[160px]" />
                    <div className="absolute bottom-0 left-1/4 w-[500px] h-[500px] bg-accent-purple/8 rounded-full blur-[140px]" />
                </motion.div>
                <div className="absolute inset-0 bg-gradient-to-r from-brand-bg/95 via-brand-bg/55 to-brand-bg/10 pointer-events-none hide-in-light" />

                <div className="relative z-10 container mx-auto px-6 lg:px-28">
                    <div className="grid lg:grid-cols-2 gap-12 lg:gap-16 items-center">

                        {/* Left: Text content */}
                        <div className="text-center lg:text-left">

                            <motion.div
                                initial={{ opacity: 0, x: -16 }}
                                animate={{ opacity: 1, x: 0 }}
                                transition={{ duration: 0.55 }}
                                className="flex items-center gap-3 mb-8 justify-center lg:justify-start"
                            >
                                <div className="h-px w-8 bg-accent-blue" />
                                <span className="text-accent-blue text-[11px] font-black uppercase tracking-[0.25em] flex items-center gap-2">
                                    <span className="relative flex h-2 w-2">
                                        <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-accent-blue opacity-75" />
                                        <span className="relative inline-flex rounded-full h-2 w-2 bg-accent-blue" />
                                    </span>
                                    One Team. Every Build.
                                </span>
                            </motion.div>

                            <div className="overflow-hidden mb-7">
                                {[
                                    { text: "Websites. Stores.", accent: false },
                                    { text: "Software.", accent: false },
                                    { text: "All Built Right.", accent: true },
                                ].map(({ text, accent }, i) => (
                                    <motion.h1
                                        key={text}
                                        initial={{ y: "105%", opacity: 0 }}
                                        animate={{ y: 0, opacity: 1 }}
                                        transition={{ duration: 0.75, delay: i * 0.1 + 0.05, ease: [0.22, 1, 0.36, 1] }}
                                        className={`block font-black leading-[0.9] tracking-tighter select-none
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
                                className="text-sm sm:text-base md:text-lg text-brand-text-muted mb-10 max-w-md mx-auto lg:mx-0 leading-relaxed"
                            >
                                From your first landing page to a full AI-powered platform — websites, Shopify stores, custom software, and AI systems that run around the clock.
                            </motion.p>

                            <motion.div
                                initial={{ opacity: 0, y: 12 }}
                                animate={{ opacity: 1, y: 0 }}
                                transition={{ delay: 0.6 }}
                                className="flex flex-col sm:flex-row items-center lg:items-start justify-center lg:justify-start gap-4"
                            >
                                <Link to="/contact" className="btn-primary w-full sm:w-auto py-4 px-9 text-base"
                                    style={{ boxShadow: `0 0 32px rgba(var(--theme-primary-rgb),0.35)` }}>
                                    Start Your Project
                                </Link>
                                <Link to="/services" className="btn-secondary w-full sm:w-auto py-4 px-9 gap-2 group text-base">
                                    Explore All Services <ArrowRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" />
                                </Link>
                            </motion.div>

                            {/* Trust row */}
                            <motion.div
                                initial={{ opacity: 0 }}
                                animate={{ opacity: 1 }}
                                transition={{ delay: 0.75 }}
                                className="mt-10 flex flex-wrap items-center justify-center lg:justify-start gap-2"
                            >
                                {[
                                    { icon: Rocket,      text: "150+ Projects Shipped" },
                                    { icon: ShieldCheck, text: "Full-Stack Team"        },
                                    { icon: Zap,         text: "Fast, Premium Builds"   },
                                ].map(({ icon: Icon, text }) => (
                                    <span key={text} className="inline-flex items-center gap-1.5 text-xs font-semibold text-brand-text-muted border border-brand-border bg-brand-glass rounded-full px-3 py-1.5">
                                        <Icon className="w-3.5 h-3.5 text-accent-blue shrink-0" />
                                        {text}
                                    </span>
                                ))}
                            </motion.div>
                        </div>

                        {/* Right: Rotating service showcase panel */}
                        <motion.div
                            initial={{ opacity: 0, y: 24 }}
                            animate={{ opacity: 1, y: 0 }}
                            transition={{ duration: 0.7, delay: 0.15 }}
                            className="relative"
                        >
                            <div className="relative mx-auto max-w-sm lg:max-w-md">
                                <div className="relative rounded-3xl overflow-hidden" style={{ aspectRatio: "4/5", background: "rgba(5,8,18,0.92)", border: "1px solid rgba(255,255,255,0.12)", backdropFilter: "blur(20px)" }}>
                                    <div
                                        className="absolute inset-0"
                                        style={{ background: `radial-gradient(circle at 50% 45%, rgba(var(--theme-primary-rgb),0.28) 0%, transparent 65%)` }}
                                    />
                                    <div className="absolute inset-0 bg-gradient-to-t from-brand-bg/80 via-transparent to-transparent" />

                                    {/* Service dots */}
                                    <div className="absolute top-5 inset-x-5 flex items-center justify-center gap-2 z-10">
                                        {services.map((s, i) => (
                                            <button
                                                key={s.title}
                                                onClick={() => setActiveService(i)}
                                                aria-label={s.title}
                                                className={`h-1.5 rounded-full transition-all duration-300 ${i === activeService ? 'w-6 bg-accent-blue' : 'w-1.5 bg-white/20'}`}
                                            />
                                        ))}
                                    </div>

                                    {/* Rotating card content */}
                                    <div className="absolute inset-0 flex items-center justify-center px-8">
                                        <AnimatePresence mode="wait">
                                            <motion.div
                                                key={activeService}
                                                initial={{ opacity: 0, y: 16, scale: 0.96 }}
                                                animate={{ opacity: 1, y: 0, scale: 1 }}
                                                exit={{ opacity: 0, y: -16, scale: 0.96 }}
                                                transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
                                                className="text-center"
                                            >
                                                <div className="w-16 h-16 mx-auto mb-5 rounded-2xl bg-accent-blue/12 border border-accent-blue/30 flex items-center justify-center">
                                                    {(() => { const Icon = services[activeService].icon; return <Icon className="w-8 h-8 text-accent-blue" />; })()}
                                                </div>
                                                <h3 className="text-lg font-bold text-white mb-2 leading-snug">
                                                    {services[activeService].title}
                                                </h3>
                                                <p className="text-sm text-white/60 leading-relaxed max-w-xs mx-auto">
                                                    {services[activeService].desc}
                                                </p>
                                                <Link
                                                    to={services[activeService].to}
                                                    className="inline-flex items-center gap-1.5 mt-5 text-xs font-bold text-accent-blue hover:gap-2.5 transition-all"
                                                >
                                                    Learn more <ArrowRight className="w-3.5 h-3.5" />
                                                </Link>
                                            </motion.div>
                                        </AnimatePresence>
                                    </div>

                                    {/* Bottom label */}
                                    <div className="absolute inset-x-5 bottom-5 glass-card !rounded-2xl !p-3.5 flex items-center justify-center gap-2">
                                        <span className="w-1.5 h-1.5 rounded-full bg-accent-blue animate-pulse" />
                                        <span className="text-[10px] font-bold uppercase tracking-widest text-brand-text-muted">5 Services · 1 Team</span>
                                    </div>
                                </div>
                            </div>
                        </motion.div>
                    </div>
                </div>
            </section>

            {/* STATS SECTION */}
            <section ref={statsRef} className="relative bg-brand-bg pt-4 pb-16 sm:pb-20 overflow-hidden">
                <motion.div style={{ y: statsBgY }} className="absolute inset-0 bg-gradient-to-b from-transparent via-transparent to-brand-bg/60 pointer-events-none" />

                <div className="container mx-auto px-4 sm:px-6 lg:px-12 relative z-10">

                    <motion.div
                        initial={{ opacity: 0, y: 12 }}
                        whileInView={{ opacity: 1, y: 0 }}
                        viewport={{ once: true }}
                        className="flex items-center justify-center gap-2 mb-5"
                    >
                        <span className="w-1.5 h-1.5 rounded-full bg-accent-blue animate-pulse" />
                        <span className="text-[10px] font-bold uppercase tracking-widest text-brand-text-muted/60">Track record</span>
                        <span className="w-1.5 h-1.5 rounded-full bg-accent-blue animate-pulse" />
                    </motion.div>

                    <motion.div
                        initial={{ opacity: 0, y: 20 }}
                        whileInView={{ opacity: 1, y: 0 }}
                        viewport={{ once: true }}
                        transition={{ duration: 0.6 }}
                        className="max-w-5xl mx-auto grid grid-cols-2 md:grid-cols-4 divide-y-2 md:divide-y-0 md:divide-x divide-brand-border/60 border border-brand-border/60 rounded-2xl overflow-hidden"
                        style={{ background: "var(--theme-glass)", backdropFilter: "blur(16px)" }}
                    >
                        {([
                            { icon: Rocket, value: 150,  prefix: "",  suffix: "+",  label: "Projects Delivered", note: "Across 5 service lines" },
                            { icon: Star,   value: 98,   prefix: "",  suffix: "%",  label: "Client Satisfaction", note: "Based on post-project reviews" },
                            { icon: Clock,  value: 24,   prefix: "",  suffix: "/7", label: "Support Availability", note: "Always reachable, always on" },
                            { icon: Zap,    value: 5,    prefix: "<", suffix: " days", label: "Avg. Time To Launch", note: "From kickoff to go-live" },
                        ] as const).map((stat, idx) => (
                            <motion.div
                                key={idx}
                                initial={{ opacity: 0 }}
                                whileInView={{ opacity: 1 }}
                                viewport={{ once: true }}
                                transition={{ delay: idx * 0.1, duration: 0.5 }}
                                className="group flex flex-col items-center text-center px-5 py-7 relative hover:bg-accent-blue/4 transition-colors duration-300"
                            >
                                <div className="w-9 h-9 rounded-xl bg-accent-blue/8 border border-accent-blue/15 flex items-center justify-center mb-3 group-hover:bg-accent-blue/15 group-hover:border-accent-blue/30 transition-all duration-300">
                                    <stat.icon className="w-4 h-4 text-accent-blue" />
                                </div>

                                <div className="text-4xl sm:text-5xl md:text-6xl font-black text-brand-text mb-1 tabular-nums leading-none tracking-tight">
                                    <NumberCounter from={0} to={stat.value} prefix={stat.prefix ?? ""} suffix={stat.suffix} />
                                </div>

                                <p className="text-brand-text-muted text-[9px] sm:text-[10px] uppercase tracking-widest font-bold mb-2">
                                    {stat.label}
                                </p>

                                <p className="text-[10px] text-accent-blue/70 opacity-0 group-hover:opacity-100 transition-opacity duration-300 leading-tight">
                                    {stat.note}
                                </p>
                            </motion.div>
                        ))}
                    </motion.div>

                    <div className="mt-14 flex items-center gap-4 max-w-5xl mx-auto">
                        <div className="flex-1 h-px bg-gradient-to-r from-transparent via-brand-border to-transparent" />
                        <span className="text-[10px] font-bold uppercase tracking-widest text-brand-text-muted/30">Scroll to explore</span>
                        <div className="flex-1 h-px bg-gradient-to-r from-transparent via-brand-border to-transparent" />
                    </div>
                </div>
            </section>

            {/* BIG STATEMENT — scroll-scrubbed frame sequence */}
            <FrameScrubber
                frameCount={270}
                basePath="/frames/hero-scrubber"
                scrollLengths={2.6}
                onProgress={setScrubProgress}
                className="border-t border-b border-brand-border"
            >
                {scrubBeats.map((beat) => {
                    const opacity = beatOpacity(beat.start, beat.end);
                    const slide = 10 * (1 - opacity);
                    const baseTransform = beat.align === 'center' ? 'translate(-50%, calc(-50% + var(--slide)))' : 'translateY(calc(-50% + var(--slide)))';
                    return (
                    <div
                        key={beat.text}
                        className={`absolute px-6 ${beat.align === 'center' ? 'text-center' : beat.align === 'right' ? 'text-right' : 'text-left'}`}
                        style={{
                            top: beat.top,
                            left: beat.align === 'right' ? 'auto' : beat.left,
                            right: beat.align === 'right' ? `${100 - parseFloat(beat.left)}%` : 'auto',
                            transform: baseTransform,
                            '--slide': `${slide}px`,
                            maxWidth: beat.align === 'center' ? '90vw' : '60vw',
                            opacity,
                        } as React.CSSProperties}
                    >
                        <span
                            className={`inline-block font-black tracking-tighter leading-[0.9] ${beat.size} ${beat.accent ? '' : 'text-white'}`}
                            style={{
                                color: beat.accent ? 'rgb(var(--theme-primary-rgb))' : undefined,
                                textShadow: '0 4px 40px rgba(0,0,0,0.85), 0 2px 10px rgba(0,0,0,0.7)',
                            }}
                        >
                            {beat.text}
                        </span>
                    </div>
                    );
                })}
            </FrameScrubber>

            {/* FEATURED SERVICE — AI Voice Receptionist spotlight */}
            <section className="relative py-20 sm:py-28 bg-brand-bg-alt border-b border-brand-border overflow-hidden">
                <ParallaxSection speed={0.18} className="absolute -top-20 right-[-6%] w-96 h-96 pointer-events-none">
                    <div className="w-96 h-96 bg-accent-blue/8 rounded-full blur-[130px]" />
                </ParallaxSection>

                <div className="container mx-auto px-4 sm:px-6 lg:px-12 relative z-10">
                    <div className="max-w-5xl mx-auto glass-card !p-8 sm:!p-12 flex flex-col lg:flex-row items-center gap-10 lg:gap-14 border-accent-blue/20">

                        <div className="flex-1">
                            <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full border border-accent-blue/25 bg-accent-blue/8 text-accent-blue text-xs font-bold uppercase tracking-widest mb-5">
                                <Bot className="w-3.5 h-3.5" />
                                Featured Service
                            </div>
                            <h2 className="text-3xl sm:text-4xl md:text-5xl font-black tracking-tight leading-[0.98] mb-4">
                                Meet Your <span className="text-accent-blue">AI Voice Receptionist</span>
                            </h2>
                            <p className="text-brand-text-muted text-sm sm:text-base leading-relaxed mb-6 max-w-lg">
                                Answers every call, books appointments, and captures leads — 24 hours a day, 7 days a week. Our most requested AI build, live in as little as 5 days.
                            </p>

                            <div className="flex flex-wrap gap-2 mb-7">
                                {[
                                    { icon: Phone,    text: "< 1s Response" },
                                    { icon: Calendar, text: "Real-Time Booking" },
                                    { icon: ShieldCheck, text: "HIPAA-Compliant" },
                                ].map(({ icon: Icon, text }) => (
                                    <span key={text} className="inline-flex items-center gap-1.5 text-xs font-semibold text-brand-text-muted border border-brand-border bg-brand-glass rounded-full px-3 py-1.5">
                                        <Icon className="w-3.5 h-3.5 text-accent-blue shrink-0" /> {text}
                                    </span>
                                ))}
                            </div>

                            <button
                                onClick={handleReceptionistDemo}
                                className="btn-primary py-3.5 px-8 text-sm"
                                style={{ boxShadow: `0 0 28px rgba(var(--theme-primary-rgb),0.25)` }}
                            >
                                Try the Live Demo <ArrowRight className="ml-2 w-4 h-4" />
                            </button>
                        </div>

                        <div className="w-full lg:w-[300px] shrink-0">
                            <div className="rounded-2xl border border-brand-border p-5" style={{ background: "rgba(5,8,18,0.5)" }}>
                                <div className="flex items-center gap-3 mb-4">
                                    <div className="w-9 h-9 rounded-full bg-accent-blue flex items-center justify-center shrink-0">
                                        <Bot className="w-[18px] h-[18px] text-white" />
                                    </div>
                                    <div>
                                        <p className="font-bold text-sm leading-none mb-0.5">Devlio</p>
                                        <p className="text-xs text-brand-text-muted">Active Call · 0:42</p>
                                    </div>
                                </div>
                                <div className="flex items-end gap-0.5 h-8 mb-4">
                                    {[5, 12, 18, 8, 14, 6, 16, 9, 20, 11, 15, 7].map((h, i) => (
                                        <motion.span
                                            key={i}
                                            className="flex-1 bg-accent-blue rounded-full"
                                            animate={{ height: [`${h * 0.5}px`, `${h}px`, `${h * 0.5}px`] }}
                                            transition={{ duration: 0.9, repeat: Infinity, delay: i * 0.1, ease: "easeInOut" }}
                                        />
                                    ))}
                                </div>
                                <div className="flex items-center gap-1.5 text-accent-blue text-xs font-bold">
                                    <Check className="w-3.5 h-3.5" /> Appointment Confirmed
                                </div>
                            </div>
                        </div>
                    </div>
                </div>
            </section>

            {/* WHAT WE BUILD */}
            <section className="py-20 sm:py-28 relative bg-brand-bg border-t border-brand-border overflow-hidden">
                <div className="absolute inset-0 bg-[radial-gradient(ellipse_60%_40%_at_50%_0%,rgba(151,112,230,0.06)_0%,transparent_65%)] pointer-events-none" />
                <ParallaxSection speed={-0.2} className="absolute bottom-0 left-0 w-96 h-96 pointer-events-none">
                    <div className="w-96 h-96 bg-accent-blue/4 rounded-full blur-[120px]" />
                </ParallaxSection>

                <div className="container mx-auto px-4 sm:px-6 lg:px-12 relative z-10">

                    <RevealOnScroll className="text-center mb-12 sm:mb-16">
                        <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full border border-accent-purple/25 bg-accent-purple/8 text-accent-purple text-xs font-bold uppercase tracking-widest mb-5">
                            <Globe className="w-3.5 h-3.5" />
                            What We Build
                        </div>
                        <h2 className="text-4xl sm:text-5xl md:text-6xl lg:text-7xl font-black tracking-tight leading-[0.95] mb-5">
                            One Team.{" "}
                            <span className="inline-block bg-white text-black px-4 py-0.5">Every Build.</span>
                        </h2>
                        <p className="text-brand-text-muted text-sm sm:text-base md:text-lg max-w-2xl mx-auto">
                            From your first landing page to a full AI-powered platform — we build the whole thing.
                        </p>
                    </RevealOnScroll>

                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5 sm:gap-6 max-w-6xl mx-auto">
                        {services.map(({ icon: Icon, title, desc, to }, idx) => (
                            <Link to={to} key={title}>
                                <motion.div
                                    initial={{ opacity: 0, y: 24 }}
                                    whileInView={{ opacity: 1, y: 0 }}
                                    viewport={{ once: true }}
                                    whileHover={{ y: -6, scale: 1.015 }}
                                    transition={{ delay: idx * 0.07, duration: 0.55, ease: [0.22, 1, 0.36, 1] }}
                                    className="glass-card h-full flex flex-col gap-4 hover:border-accent-blue/40 hover:shadow-[0_0_40px_rgba(var(--theme-primary-rgb),0.1)] transition-all duration-300"
                                >
                                    <div className="w-11 h-11 rounded-xl flex items-center justify-center border bg-accent-blue/10 border-accent-blue/20 shrink-0">
                                        <Icon className="w-5 h-5 text-accent-blue" />
                                    </div>
                                    <div className="flex-1">
                                        <h3 className="font-bold text-brand-text text-base sm:text-lg mb-2 leading-snug">
                                            {title}
                                        </h3>
                                        <p className="text-brand-text-muted text-sm leading-relaxed">
                                            {desc}
                                        </p>
                                    </div>
                                    <span className="text-xs font-bold text-accent-blue inline-flex items-center gap-1.5 pt-2 border-t border-brand-border/40">
                                        Learn more <ArrowRight className="w-3.5 h-3.5" />
                                    </span>
                                </motion.div>
                            </Link>
                        ))}
                    </div>

                    <motion.p
                        initial={{ opacity: 0 }}
                        whileInView={{ opacity: 1 }}
                        viewport={{ once: true }}
                        transition={{ delay: 0.5 }}
                        className="text-center text-brand-text-muted/50 text-xs mt-10"
                    >
                        <Link to="/services" className="text-accent-blue hover:underline">See all services →</Link>
                    </motion.p>
                </div>
            </section>

            {/* TESTIMONIALS */}
            <section className="relative bg-brand-bg border-t border-brand-border overflow-hidden">
                <RevealOnScroll className="text-center pt-20 pb-4 px-6 relative z-10">
                    <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full border border-accent-blue/25 bg-accent-blue/8 text-accent-blue text-xs font-bold uppercase tracking-widest mb-5">
                        <Star className="w-3.5 h-3.5 fill-accent-blue" />
                        Customer Stories
                    </div>
                    <h2 className="text-3xl sm:text-4xl md:text-5xl lg:text-6xl font-black tracking-tight leading-[0.95] mb-4">
                        Loved By{" "}
                        <span className="inline-block bg-white text-black px-4 py-0.5">Real Businesses</span>
                    </h2>
                    <p className="text-brand-text-muted text-sm sm:text-base max-w-xl mx-auto">
                        Real stories from businesses already working with Devlio, across every service we offer.
                    </p>
                </RevealOnScroll>

                <div className="px-5 sm:px-8 lg:px-12 pb-16 pt-10 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 max-w-6xl mx-auto">
                    {testimonials.map((t, idx) => (
                        <motion.div
                            key={idx}
                            initial={{ opacity: 0, y: 16 }}
                            whileInView={{ opacity: 1, y: 0 }}
                            viewport={{ once: true }}
                            whileHover={{ y: -4 }}
                            transition={{ delay: idx * 0.07, duration: 0.5 }}
                            className="glass-card !p-5 flex items-start gap-4"
                        >
                            <img src={t.img} alt={t.name}
                                className="w-12 h-12 rounded-full object-cover shrink-0 border-2 border-accent-blue/20 grayscale" />
                            <div className="flex-1 min-w-0">
                                <div className="flex gap-0.5 mb-2">
                                    {[...Array(5)].map((_, i) => (
                                        <Star key={i} className="w-3 h-3 fill-accent-blue text-accent-blue" />
                                    ))}
                                </div>
                                <p className="text-sm text-brand-text leading-relaxed mb-2">"{t.quote}"</p>
                                <p className="text-xs font-bold text-brand-text">{t.name}</p>
                                <p className="text-[11px] text-brand-text-muted">{t.role}</p>
                            </div>
                        </motion.div>
                    ))}
                </div>
            </section>

            {/* CLOSING CTA */}
            <section className="py-20 sm:py-28 bg-brand-bg border-t border-brand-border">
                <div className="container mx-auto px-4 sm:px-6 lg:px-12 max-w-3xl">
                    <QuoteCTA
                        heading="Have a project in mind?"
                        subtext="Tell us what you're building — we'll tell you how, and what it costs."
                    />
                </div>
            </section>

        </div>
    );
};

export default Home;
