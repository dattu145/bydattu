import { useEffect, useRef, useState } from 'react';
import {
    Phone, ShieldCheck, Zap,
    ArrowRight, MessageSquare, Bot, Clock,
    Check, Calendar, Target, X as XIcon,
    Lock, Eye, RefreshCw, Globe, Star
} from 'lucide-react';
import { motion, AnimatePresence, useScroll, useTransform, useInView } from 'framer-motion';
import { Link } from 'react-router-dom';
import FAQItem from '../components/FAQItem';
import QuoteCTA from '../components/QuoteCTA';

const comparisonRows = [
    { label: "Availability", traditional: "9am – 6pm, weekdays only", maikus: "24/7/365, including holidays" },
    { label: "Simultaneous Calls", traditional: "One caller at a time, rest go to voicemail", maikus: "Unlimited concurrent calls" },
    { label: "Monthly Cost", traditional: "₹25,000+ salary, plus benefits", maikus: "Flat, predictable subscription" },
    { label: "Response Time", traditional: "Hold music, missed calls, callbacks", maikus: "Answers instantly, every time" },
    { label: "Sick Days & Turnover", traditional: "Frequent, needs retraining", maikus: "Never — always on, always trained" },
    { label: "Languages", traditional: "Usually one", maikus: "English, Hindi & regional languages" },
];

// Theme-aware input/select styles
const inputClass =
    'w-full bg-brand-glass border border-brand-border hover:border-accent-blue/40 rounded-xl px-4 py-3.5 text-brand-text placeholder:text-brand-text-muted/50 focus:outline-none focus:ring-2 focus:ring-accent-blue/30 focus:border-accent-blue/50 transition-all';

const selectClass =
    'w-full bg-brand-glass border border-brand-border hover:border-accent-blue/40 rounded-xl px-4 py-3.5 text-brand-text focus:outline-none focus:ring-2 focus:ring-accent-blue/30 focus:border-accent-blue/50 transition-all appearance-none cursor-pointer';

// FAQ moved from Home page
const faqs = [
    { q: "Will it sound robotic to my customers?", a: "No. Devlio uses hyper-realistic voice synthesis with natural pauses, tone, and empathy — most callers can't tell they're speaking with an AI." },
    { q: "What languages does it support?", a: "Our AI receptionist is fluent in English, Hindi, and several regional Indian languages, with more being added regularly." },
    { q: "How does appointment booking work?", a: "We connect directly to your existing calendar (Google Calendar, Calendly, or practice management software) so the AI books, reschedules, and cancels appointments in real time." },
    { q: "Is my customer data secure?", a: "Yes. All conversations are processed through encrypted, HIPAA-compliant infrastructure, and call data is never shared with third parties." },
    { q: "Can it handle multiple calls at once?", a: "Absolutely. Unlike a human receptionist, it can handle unlimited simultaneous calls without ever putting anyone on hold." },
    { q: "How long does setup take?", a: "Most businesses are fully live within 3–5 business days. We handle the entire setup, integration, and training process for you." },
];

const smoothScroll = (id: string) => {
    document.getElementById(id)?.scrollIntoView({ behavior: 'smooth' });
};

const AnimatedWaveform = () => (
    <div className="flex items-center gap-1 h-10">
        {[...Array(9)].map((_, i) => (
            <motion.div
                key={i}
                className="w-1.5 bg-accent-blue rounded-full"
                animate={{ height: ['20%', '100%', '20%'] }}
                transition={{ duration: 1.5, repeat: Infinity, ease: "easeInOut", delay: i * 0.1 }}
            />
        ))}
    </div>
);

const AIVoiceReceptionist = () => {
    const [quickCall, setQuickCall] = useState(false);

    const [demoPhone, setDemoPhone] = useState('');
    const [demoState, setDemoState] = useState<'idle' | 'calling' | 'connected'>('idle');

    const handleDemoCall = (e: React.FormEvent) => {
        e.preventDefault();
        if (!demoPhone) return;
        setDemoState('calling');
        setTimeout(() => setDemoState('connected'), 3000);
    };

    // Solution bento section — background parallax
    const solutionRef = useRef<HTMLDivElement>(null);
    const { scrollYProgress: solutionProgress } = useScroll({ target: solutionRef, offset: ["start end", "end start"] });
    const solutionBgY = useTransform(solutionProgress, [0, 1], ["-15%", "15%"]);

    // Interactive revenue calculator
    const [dailyCalls, setDailyCalls] = useState(60);
    const [missedRate, setMissedRate] = useState(20);
    const [clientValue, setClientValue] = useState(3000);
    const revenueLost = dailyCalls * (missedRate / 100) * clientValue * 30;

    const [displayRevenue, setDisplayRevenue] = useState(0);
    const problemRef = useRef<HTMLDivElement>(null);
    const problemInView = useInView(problemRef, { once: true, margin: "-10%" });
    const hasCountedRef = useRef(false);

    // Call-flow steps — cards drop from top, staggered
    const howRef = useRef<HTMLDivElement>(null);
    const { scrollYProgress: howProgress } = useScroll({
        target: howRef,
        offset: ["start end", "end start"],
    });
    const howCard1Y  = useTransform(howProgress, [0.00, 0.30], [-240, 0]);
    const howCard2Y  = useTransform(howProgress, [0.10, 0.40], [-240, 0]);
    const howCard3Y  = useTransform(howProgress, [0.20, 0.50], [-240, 0]);
    const howCard1Op = useTransform(howProgress, [0.00, 0.25], [0, 1]);
    const howCard2Op = useTransform(howProgress, [0.10, 0.35], [0, 1]);
    const howCard3Op = useTransform(howProgress, [0.20, 0.45], [0, 1]);

    useEffect(() => {
        if (!problemInView || hasCountedRef.current) return;
        hasCountedRef.current = true;
        const target = revenueLost;
        let startTime: number | null = null;
        const id = requestAnimationFrame(function tick(t) {
            if (!startTime) startTime = t;
            const p = Math.min((t - startTime) / 2000, 1);
            setDisplayRevenue(Math.floor(target * p));
            if (p < 1) requestAnimationFrame(tick);
            else setDisplayRevenue(target);
        });
        return () => cancelAnimationFrame(id);
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [problemInView]);

    useEffect(() => {
        if (hasCountedRef.current) setDisplayRevenue(revenueLost);
    }, [revenueLost]);

    return (
        <div className="bg-brand-bg text-brand-text">

            {/* ─── HERO & LIVE DEMO ─── */}
            <section id="live-demo" className="relative min-h-[92vh] flex flex-col justify-center overflow-hidden border-b border-brand-border pt-32 pb-20">

                {/* Background */}
                <div className="absolute inset-0 pointer-events-none">
                    <div className="absolute inset-0" style={{ background: "radial-gradient(ellipse 70% 60% at 50% 0%, rgba(var(--theme-primary-rgb),0.07) 0%, transparent 65%)" }} />
                    <div className="absolute inset-0" style={{ backgroundImage: 'radial-gradient(circle, rgba(var(--theme-primary-rgb),0.13) 1px, transparent 1px)', backgroundSize: '34px 34px', opacity: 0.045 }} />
                    <div className="absolute bottom-0 left-1/4 w-96 h-96 bg-accent-purple/4 rounded-full blur-[100px]" />
                    <div className="absolute top-1/3 right-0 w-80 h-80 bg-accent-blue/4 rounded-full blur-[80px]" />
                </div>

                {/* Decorative background waveform */}
                <div className="absolute bottom-0 inset-x-0 flex items-end justify-center gap-0.5 h-24 pointer-events-none overflow-hidden opacity-[0.06]">
                    {[4,8,14,6,20,10,18,7,24,12,19,8,28,14,22,9,26,13,20,10,24,8,18,12,22,7,16,11,20,6,14,9,18,12,8,16,10,14,6,12].map((h, i) => (
                        <motion.span key={i} className="w-2 bg-accent-blue rounded-t-sm flex-shrink-0"
                            animate={{ height: [`${h * 0.4}px`, `${h}px`, `${h * 0.4}px`] }}
                            transition={{ duration: 1.2 + i * 0.03, repeat: Infinity, delay: i * 0.05, ease: "easeInOut" }} />
                    ))}
                </div>

                {/* Two-column content */}
                <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-12 relative z-10">
                    <div className="grid lg:grid-cols-[1fr_420px] gap-12 lg:gap-20 items-center">

                        {/* ── Left: Headline + form ── */}
                        <div>
                            {/* Editorial label */}
                            <motion.div initial={{ opacity: 0, x: -16 }} animate={{ opacity: 1, x: 0 }} transition={{ duration: 0.6 }}
                                className="flex items-center gap-3 mb-8">
                                <div className="h-px w-10 bg-accent-blue" />
                                <span className="text-accent-blue text-[11px] font-black uppercase tracking-[0.25em] flex items-center gap-2">
                                    <span className="relative flex h-2 w-2">
                                        <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-accent-blue opacity-75" />
                                        <span className="relative inline-flex rounded-full h-2 w-2 bg-accent-blue" />
                                    </span>
                                    Live AI Receptionist
                                </span>
                            </motion.div>

                            {/* Giant headline */}
                            <div className="overflow-hidden mb-6">
                                {["Every Call.", "Answered."].map((line, i) => (
                                    <motion.h1 key={line}
                                        initial={{ y: "100%", opacity: 0 }}
                                        animate={{ y: 0, opacity: 1 }}
                                        transition={{ duration: 0.75, delay: i * 0.1 + 0.1, ease: [0.22, 1, 0.36, 1] }}
                                        className={`block font-black leading-[0.88] tracking-tighter text-6xl sm:text-7xl md:text-8xl lg:text-[96px] ${i === 1 ? 'text-accent-blue' : 'text-brand-text'}`}>
                                        {line}
                                    </motion.h1>
                                ))}
                            </div>

                            <motion.p initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.4 }}
                                className="text-brand-text-muted text-base sm:text-lg mb-8 max-w-md leading-relaxed">
                                Enter your number. Our AI calls you back instantly — sounds completely human, books appointments, captures leads.
                            </motion.p>

                            {/* Form */}
                            <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.5 }} className="mb-7">
                                <AnimatePresence mode="wait">
                                    {demoState === 'idle' && (
                                        <motion.form key="form" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
                                            onSubmit={handleDemoCall} className="flex flex-col sm:flex-row gap-3 max-w-lg">
                                            <input type="tel" value={demoPhone} onChange={e => setDemoPhone(e.target.value)}
                                                placeholder="+91 98765 43210" className={`${inputClass} flex-1`} required />
                                            <button type="submit" className="btn-primary py-3.5 px-7 text-sm shrink-0 flex items-center gap-2"
                                                style={{ boxShadow: `0 0 22px rgba(var(--theme-primary-rgb),0.3)` }}>
                                                <Phone className="w-4 h-4" /> Call Me Now
                                            </button>
                                        </motion.form>
                                    )}
                                    {demoState === 'calling' && (
                                        <motion.div key="calling" initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }}
                                            className="flex items-center gap-4 py-4">
                                            <div className="w-12 h-12 rounded-full flex items-center justify-center animate-pulse shrink-0"
                                                style={{ background: `rgba(var(--theme-primary-rgb),0.15)` }}>
                                                <Phone className="w-5 h-5 text-accent-blue animate-bounce" />
                                            </div>
                                            <div>
                                                <p className="font-bold text-brand-text">Connecting…</p>
                                                <p className="text-brand-text-muted text-sm">You'll receive a call in just a moment.</p>
                                            </div>
                                        </motion.div>
                                    )}
                                    {demoState === 'connected' && (
                                        <motion.div key="connected" initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }}
                                            className="flex flex-col gap-3 py-2">
                                            <AnimatedWaveform />
                                            <p className="font-bold text-brand-text">Call in Progress — Speak naturally.</p>
                            <div className="flex items-center gap-2 text-accent-blue text-xs font-bold border border-accent-blue/20 bg-accent-blue/8 px-4 py-2 rounded-full self-start">
                                                <ShieldCheck className="w-3.5 h-3.5 shrink-0" />
                                                Fully encrypted & privately processed.
                                            </div>
                                            <button onClick={() => setDemoState('idle')} className="btn-secondary py-2 px-5 text-sm flex items-center gap-2 self-start">
                                                <Phone className="w-3.5 h-3.5" /> End Simulation
                                            </button>
                                        </motion.div>
                                    )}
                                </AnimatePresence>
                            </motion.div>

                            {/* Trust pills */}
                            <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.65 }}
                                className="flex flex-wrap gap-2">
                                {[
                                    { icon: Bot,         text: "Human-Like Voice" },
                                    { icon: Clock,       text: "Answers in < 1s"  },
                                    { icon: ShieldCheck, text: "HIPAA Compliant"  },
                                    { icon: Calendar,    text: "Books in Real Time"},
                                ].map(({ icon: Icon, text }) => (
                                    <span key={text} className="inline-flex items-center gap-1.5 text-xs font-semibold text-brand-text-muted border border-brand-border bg-brand-glass rounded-full px-3 py-1.5">
                                        <Icon className="w-3.5 h-3.5 text-accent-blue" /> {text}
                                    </span>
                                ))}
                            </motion.div>
                        </div>

                        {/* ── Right: Live dashboard panel ── */}
                        <motion.div initial={{ opacity: 0, x: 28 }} animate={{ opacity: 1, x: 0 }}
                            transition={{ duration: 0.75, delay: 0.25, ease: [0.22, 1, 0.36, 1] }}>
                            <div className="rounded-3xl border border-brand-border overflow-hidden"
                                style={{ background: "rgba(var(--theme-bg-card-rgb),0.55)", backdropFilter: "blur(24px)" }}>

                                {/* Panel header */}
                                <div className="px-6 py-4 border-b border-brand-border/60 flex items-center justify-between"
                                    style={{ background: `rgba(var(--theme-primary-rgb),0.04)` }}>
                                    <div className="flex items-center gap-2">
                                        <span className="w-2 h-2 rounded-full bg-accent-blue animate-pulse" />
                                        <span className="text-[11px] font-black uppercase tracking-[0.2em] text-brand-text-muted">System Live</span>
                                    </div>
                                    <span className="text-[10px] font-bold text-accent-blue/60 uppercase tracking-wider">Devlio · v2.4</span>
                                </div>

                                {/* Big stat */}
                                <div className="px-6 py-7 border-b border-brand-border/40">
                                    <p className="text-[10px] font-black uppercase tracking-widest text-brand-text-muted/50 mb-2">Calls Handled This Month</p>
                                    <p className="text-5xl font-black text-brand-text tabular-nums leading-none mb-1">10,000+</p>
                                    <div className="flex items-center gap-1.5 mt-2">
                                        <span className="w-1.5 h-1.5 rounded-full bg-accent-blue animate-pulse" />
                                        <span className="text-[11px] text-accent-blue font-semibold">+23% vs last month</span>
                                    </div>
                                </div>

                                {/* Stats list */}
                                <div className="divide-y divide-brand-border/30">
                                    {[
                                        { label: "Avg. Response Time",   value: "< 1s",   note: "instant pickup"        },
                                        { label: "Caller Satisfaction",  value: "98%",    note: "post-call surveys"     },
                                        { label: "Availability",         value: "24 / 7", note: "including holidays"    },
                                        { label: "Setup Time",           value: "5 days", note: "from sign-up to live"  },
                                    ].map(({ label, value, note }) => (
                                        <div key={label} className="px-6 py-3.5 flex items-center justify-between group hover:bg-accent-blue/3 transition-colors duration-200">
                                            <div>
                                                <p className="text-xs font-bold text-brand-text group-hover:text-accent-blue transition-colors duration-200">{label}</p>
                                                <p className="text-[10px] text-brand-text-muted/50">{note}</p>
                                            </div>
                                            <span className="text-base font-black text-accent-blue tabular-nums">{value}</span>
                                        </div>
                                    ))}
                                </div>

                                {/* Waveform footer */}
                                <div className="px-6 py-5 border-t border-brand-border/40" style={{ background: `rgba(var(--theme-primary-rgb),0.03)` }}>
                                    <p className="text-[10px] font-black uppercase tracking-widest text-brand-text-muted/40 mb-3">Live Transcript Sample</p>
                                    <p className="text-xs text-brand-text leading-relaxed mb-2">
                                        "You're all set — booked for Thursday at 2:00 PM. I'll send a confirmation text shortly."
                                    </p>
                                    <div className="flex items-center justify-between">
                                        <div className="flex items-center gap-1.5 text-accent-blue text-[11px] font-bold">
                                            <Check className="w-3.5 h-3.5" /> Appointment Confirmed · SMS Sent
                                        </div>
                                        <div className="flex items-end gap-0.5 h-5">
                                            {[3,7,11,5,9,13,4,10,6].map((h, i) => (
                                                <motion.span key={i} className="w-0.5 bg-accent-blue/50 rounded-full"
                                                    animate={{ height: [`${h*0.4}px`, `${h}px`, `${h*0.4}px`] }}
                                                    transition={{ duration: 0.8, repeat: Infinity, delay: i * 0.1, ease: "easeInOut" }} />
                                            ))}
                                        </div>
                                    </div>
                                </div>
                            </div>
                        </motion.div>
                    </div>
                </div>
            </section>

            {/* ─── PROBLEM — Interactive Revenue Calculator ─── */}
            <section className="relative border-b border-brand-border overflow-hidden">
                <div
                    className="absolute inset-0"
                    style={{
                        backgroundImage: `url('/src/assets/tokyo-alley.jpg')`,
                        backgroundSize: 'cover',
                        backgroundPosition: 'center',
                        backgroundAttachment: 'fixed',
                    }}
                />
                <div className="absolute inset-0 bg-brand-bg/82 pointer-events-none" />
                <div className="absolute inset-0 bg-[radial-gradient(ellipse_60%_50%_at_50%_100%,rgba(0,240,255,0.07)_0%,transparent_70%)] pointer-events-none" />

                <div ref={problemRef} className="relative z-10 py-20 sm:py-28">
                <div className="container mx-auto px-4 sm:px-6 lg:px-12">

                    <motion.div
                        initial={{ opacity: 0, y: 20 }}
                        whileInView={{ opacity: 1, y: 0 }}
                        viewport={{ once: true }}
                        transition={{ duration: 0.6 }}
                        className="text-center mb-10 sm:mb-12"
                    >
                        <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full border border-accent-blue/25 bg-accent-blue/8 text-accent-blue text-xs font-bold uppercase tracking-widest mb-5">
                            <Target className="w-3.5 h-3.5" />
                            Revenue Calculator
                        </div>
                        <h2 className="text-4xl sm:text-5xl md:text-6xl lg:text-7xl font-black tracking-tight leading-[0.95] mb-5">
                            Every Missed Call Is{" "}
                            <span className="text-black bg-white px-3 py-0.5">Lost Revenue</span>
                        </h2>
                        <p className="text-brand-text-muted text-sm sm:text-base max-w-lg mx-auto">
                            Adjust the sliders to see exactly how much your business loses each month from unanswered calls.
                        </p>
                    </motion.div>

                    <div className="max-w-5xl mx-auto grid md:grid-cols-2 gap-5 items-stretch">

                        <motion.div
                            initial={{ opacity: 0 }}
                            whileInView={{ opacity: 1 }}
                            viewport={{ once: true }}
                            transition={{ duration: 0.7, delay: 0.1 }}
                            className="glass-card !p-5 sm:!p-6 flex flex-col gap-5 hover:border-brand-border"
                        >
                            <div className="flex items-center gap-2.5">
                                <div className="w-8 h-8 rounded-lg bg-accent-blue/10 border border-accent-blue/20 flex items-center justify-center shrink-0">
                                    <Phone className="w-3.5 h-3.5 text-accent-blue" />
                                </div>
                                <h3 className="text-xs font-bold uppercase tracking-widest text-brand-text-muted">Your Business Numbers</h3>
                            </div>

                            <div className="space-y-2">
                                <div className="flex justify-between items-center">
                                    <label className="text-xs sm:text-sm text-brand-text-muted font-medium">Daily calls received</label>
                                    <span className="text-base sm:text-lg font-black text-brand-text tabular-nums">{dailyCalls}</span>
                                </div>
                                <input
                                    type="range" min={10} max={200} step={5}
                                    value={dailyCalls}
                                    onChange={e => setDailyCalls(Number(e.target.value))}
                                    className="calc-slider"
                                    style={{ background: `linear-gradient(to right, var(--theme-accent-blue) ${((dailyCalls - 10) / 190) * 100}%, var(--theme-border) ${((dailyCalls - 10) / 190) * 100}%)` }}
                                />
                                <div className="flex justify-between text-[10px] text-brand-text-muted/40">
                                    <span>10</span><span>200</span>
                                </div>
                            </div>

                            <div className="h-px bg-brand-border/60" />

                            <div className="space-y-2">
                                <div className="flex justify-between items-center">
                                    <label className="text-xs sm:text-sm text-brand-text-muted font-medium">Missed call rate</label>
                                    <span className="text-base sm:text-lg font-black text-accent-blue tabular-nums">{missedRate}%</span>
                                </div>
                                <input
                                    type="range" min={5} max={60} step={1}
                                    value={missedRate}
                                    onChange={e => setMissedRate(Number(e.target.value))}
                                    className="calc-slider"
                                    style={{ background: `linear-gradient(to right, var(--theme-accent-blue) ${((missedRate - 5) / 55) * 100}%, var(--theme-border) ${((missedRate - 5) / 55) * 100}%)` }}
                                />
                                <div className="flex justify-between text-[10px] text-brand-text-muted/40">
                                    <span>5%</span><span>60%</span>
                                </div>
                            </div>

                            <div className="h-px bg-brand-border/60" />

                            <div className="space-y-2">
                                <div className="flex justify-between items-center">
                                    <label className="text-xs sm:text-sm text-brand-text-muted font-medium">Avg. value per client</label>
                                    <span className="text-base sm:text-lg font-black text-brand-text tabular-nums">₹{clientValue.toLocaleString()}</span>
                                </div>
                                <input
                                    type="range" min={500} max={15000} step={100}
                                    value={clientValue}
                                    onChange={e => setClientValue(Number(e.target.value))}
                                    className="calc-slider"
                                    style={{ background: `linear-gradient(to right, var(--theme-accent-blue) ${((clientValue - 500) / 14500) * 100}%, var(--theme-border) ${((clientValue - 500) / 14500) * 100}%)` }}
                                />
                                <div className="flex justify-between text-[10px] text-brand-text-muted/40">
                                    <span>₹500</span><span>₹15,000</span>
                                </div>
                            </div>

                            <div className="mt-auto flex items-center justify-between rounded-xl bg-accent-blue/8 border border-accent-blue/15 px-4 py-3">
                                <div className="flex items-center gap-2">
                                    <XIcon className="w-3.5 h-3.5 text-accent-blue" />
                                    <span className="text-xs sm:text-sm text-brand-text-muted">Missed calls / day</span>
                                </div>
                                <span className="font-black text-accent-blue text-sm sm:text-base tabular-nums">
                                    {Math.round(dailyCalls * missedRate / 100)} calls
                                </span>
                            </div>
                        </motion.div>

                        <motion.div
                            initial={{ opacity: 0 }}
                            whileInView={{ opacity: 1 }}
                            viewport={{ once: true }}
                            transition={{ duration: 0.7, delay: 0.2 }}
                            className="glass-card !p-5 sm:!p-6 flex flex-col justify-between border-accent-purple/20 hover:border-accent-purple/20"
                        >
                            <div className="flex-1">
                                <div className="flex items-center gap-2 mb-4">
                                    <span className="w-2 h-2 rounded-full bg-accent-purple animate-pulse shrink-0" />
                                    <h3 className="text-xs font-bold uppercase tracking-widest text-brand-text-muted">Monthly Revenue Loss</h3>
                                </div>

                                <div className="mb-1">
                                    <div className="text-3xl sm:text-4xl font-black text-brand-text leading-none tabular-nums">
                                        ₹{displayRevenue.toLocaleString()}
                                    </div>
                                    <p className="text-[10px] text-brand-text-muted/50 mt-1 uppercase tracking-widest">per month</p>
                                </div>

                                <div className="flex items-center gap-2 mt-3 mb-5 px-3 py-2.5 rounded-lg border border-white/8 bg-white/3">
                                    <ArrowRight className="w-3.5 h-3.5 text-brand-text-muted/50 shrink-0" />
                                    <span className="text-xs text-brand-text-muted">That's</span>
                                    <span className="text-sm font-bold text-brand-text tabular-nums">₹{(displayRevenue * 12).toLocaleString()}</span>
                                    <span className="text-xs text-brand-text-muted">lost every year</span>
                                </div>

                                <div className="rounded-xl bg-accent-blue/8 border border-accent-blue/20 p-4 space-y-3">
                                    <div className="flex items-center gap-2">
                                        <span className="w-1.5 h-1.5 rounded-full bg-accent-blue animate-pulse" />
                                        <p className="text-[10px] font-bold uppercase tracking-widest text-accent-blue">With Devlio</p>
                                    </div>
                                    <p className="text-xl font-black text-accent-blue">₹0 Lost</p>
                                    <div className="space-y-2">
                                        {[
                                            "Every call answered instantly, 24/7",
                                            "Appointments booked in real time",
                                            "Zero hold music, zero voicemail",
                                        ].map((item) => (
                                            <div key={item} className="flex items-center gap-2 text-xs sm:text-sm text-brand-text-muted">
                                                <Check className="w-3.5 h-3.5 text-accent-blue shrink-0" />
                                                {item}
                                            </div>
                                        ))}
                                    </div>
                                </div>
                            </div>

                            <button
                                onClick={() => smoothScroll('live-demo')}
                                className="btn-primary mt-5 w-full py-3 text-sm justify-center shadow-[0_0_24px_rgba(0,240,255,0.18)]"
                            >
                                Stop Losing Revenue — Try Free
                                <ArrowRight className="ml-2 w-4 h-4" />
                            </button>
                        </motion.div>
                    </div>
                </div>
                </div>
            </section>

            {/* ─── SOLUTION — Feature bento grid ─── */}
            <section ref={solutionRef} className="py-20 sm:py-28 relative bg-brand-bg overflow-hidden">
                <motion.div
                    style={{ y: solutionBgY }}
                    className="absolute inset-0 bg-[radial-gradient(ellipse_at_top_right,_var(--tw-gradient-stops))] from-accent-blue/8 via-transparent to-transparent -z-10"
                />
                <div className="absolute inset-0 pointer-events-none" style={{ backgroundImage: 'radial-gradient(circle, rgba(0,240,255,0.15) 1px, transparent 1px)', backgroundSize: '34px 34px', opacity: 0.045 }} />

                <div className="container mx-auto px-4 sm:px-6 lg:px-12">

                    <motion.div
                        initial={{ opacity: 0, y: 20 }}
                        whileInView={{ opacity: 1, y: 0 }}
                        viewport={{ once: true }}
                        className="text-center mb-10 sm:mb-14"
                    >
                        <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full border border-accent-blue/25 bg-accent-blue/8 text-accent-blue text-xs font-bold uppercase tracking-widest mb-5">
                            <Bot className="w-3.5 h-3.5" />
                            AI Receptionist Features
                        </div>
                        <h2 className="text-4xl sm:text-5xl md:text-6xl lg:text-7xl font-black tracking-tight leading-[0.95] mb-5">
                            Meet Your <span className="text-accent-blue">AI Voice Receptionist</span>
                        </h2>
                        <p className="text-brand-text-muted text-sm sm:text-base max-w-xl mx-auto">
                            A hyper-realistic voice agent that handles your front desk 24 hours a day, every day.
                        </p>
                    </motion.div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-5 max-w-6xl mx-auto">

                        <motion.div
                            className="lg:row-span-2"
                            initial={{ opacity: 0, y: 24 }}
                            whileInView={{ opacity: 1, y: 0 }}
                            viewport={{ once: true, margin: "-40px" }}
                            transition={{ duration: 0.6, ease: [0.22, 1, 0.36, 1] }}
                        >
                            <div className="group glass-card h-full min-h-[300px] lg:min-h-0 flex flex-col gap-4 hover:border-accent-blue/50 hover:shadow-[0_0_50px_rgba(0,240,255,0.10)] transition-all duration-300 relative overflow-hidden">
                                <div className="inline-flex items-center gap-1.5 self-start rounded-full px-3 py-1 bg-accent-blue/10 border border-accent-blue/20">
                                    <span className="w-1.5 h-1.5 rounded-full bg-accent-blue animate-pulse" />
                                    <span className="text-[10px] font-bold uppercase tracking-widest text-accent-blue">Live Now</span>
                                </div>

                                <div className="w-12 h-12 rounded-2xl bg-accent-blue/12 border border-accent-blue/25 flex items-center justify-center group-hover:scale-110 group-hover:bg-accent-blue/22 transition-all duration-300">
                                    <Phone className="w-6 h-6 text-accent-blue" />
                                </div>

                                <div>
                                    <p className="text-5xl lg:text-6xl font-black text-brand-text leading-none tabular-nums">&lt;&nbsp;1s</p>
                                    <p className="text-[10px] text-brand-text-muted/50 uppercase tracking-widest mt-1.5">Avg. response time</p>
                                </div>

                                <div className="flex-1">
                                    <h3 className="text-base sm:text-lg font-bold mb-2 transition-colors leading-snug">
                                        Answers on First Ring
                                    </h3>
                                    <p className="text-brand-text-muted text-sm leading-relaxed">
                                        No hold music, no voicemail. AI picks up instantly on every single call, any time of day or night.
                                    </p>
                                </div>

                                <div className="flex items-end gap-0.5 h-9 mt-1">
                                    {[4,10,18,7,24,13,20,8,26,16,10,22,6,19,12,28,9,16,7,22,14].map((h, i) => (
                                        <motion.span
                                            key={i}
                                            className="flex-1 min-w-0 bg-gradient-to-t from-accent-blue/25 to-accent-blue rounded-sm"
                                            animate={{ height: [`${Math.max(3, h * 0.28)}px`, `${h}px`, `${Math.max(3, h * 0.28)}px`] }}
                                            transition={{ duration: 0.75 + i * 0.04, repeat: Infinity, delay: i * 0.07, ease: "easeInOut" }}
                                        />
                                    ))}
                                </div>

                                <span className="self-start text-[10px] font-bold uppercase tracking-wide text-accent-blue bg-accent-blue/8 border border-accent-blue/20 rounded-full px-2.5 py-1">
                                    Always First Ring
                                </span>

                                <div className="absolute inset-0 bg-gradient-to-br from-accent-blue/5 via-transparent to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-400 pointer-events-none rounded-2xl" />
                            </div>
                        </motion.div>

                        <motion.div
                            initial={{ opacity: 0, y: 24 }}
                            whileInView={{ opacity: 1, y: 0 }}
                            viewport={{ once: true, margin: "-40px" }}
                            transition={{ delay: 0.08, duration: 0.55, ease: [0.22, 1, 0.36, 1] }}
                        >
                            <div className="group glass-card h-full flex flex-col gap-3 hover:border-accent-purple/40 hover:shadow-[0_0_30px_rgba(151,112,230,0.08)] transition-all duration-300 relative overflow-hidden">
                                <div className="flex items-start justify-between">
                                    <div className="w-10 h-10 rounded-xl bg-accent-purple/12 border border-accent-purple/25 flex items-center justify-center group-hover:scale-110 group-hover:bg-accent-purple/22 transition-all duration-300">
                                        <Calendar className="w-5 h-5 text-accent-purple" />
                                    </div>
                                    <span className="text-accent-purple font-black text-base opacity-50 tabular-nums">24/7</span>
                                </div>
                                <div className="flex-1">
                                    <h3 className="text-sm sm:text-base font-bold mb-1.5 transition-colors leading-snug">Books Appointments</h3>
                                    <p className="text-brand-text-muted text-xs sm:text-sm leading-relaxed">Integrates with your live calendar to schedule, reschedule or cancel in real time.</p>
                                </div>
                                <span className="self-start text-[10px] font-bold uppercase tracking-wide text-accent-purple bg-accent-purple/8 border border-accent-purple/20 rounded-full px-2.5 py-1">Real-Time Booking</span>
                                <div className="absolute inset-0 bg-gradient-to-br from-accent-purple/4 via-transparent to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-400 pointer-events-none rounded-2xl" />
                            </div>
                        </motion.div>

                        <motion.div
                            initial={{ opacity: 0, y: 24 }}
                            whileInView={{ opacity: 1, y: 0 }}
                            viewport={{ once: true, margin: "-40px" }}
                            transition={{ delay: 0.16, duration: 0.55, ease: [0.22, 1, 0.36, 1] }}
                        >
                            <div className="group glass-card h-full flex flex-col gap-3 hover:border-accent-blue/45 hover:shadow-[0_0_30px_rgba(0,240,255,0.08)] transition-all duration-300 relative overflow-hidden">
                                <div className="flex items-start justify-between">
                                    <div className="w-10 h-10 rounded-xl bg-accent-blue/12 border border-accent-blue/25 flex items-center justify-center group-hover:scale-110 group-hover:bg-accent-blue/22 transition-all duration-300">
                                        <Clock className="w-5 h-5 text-accent-blue" />
                                    </div>
                                    <span className="text-accent-blue font-black text-base opacity-50 tabular-nums">365</span>
                                </div>
                                <div className="flex-1">
                                    <h3 className="text-sm sm:text-base font-bold mb-1.5 transition-colors leading-snug">Works 24/7/365</h3>
                                    <p className="text-brand-text-muted text-xs sm:text-sm leading-relaxed">No breaks, no sick days, no holidays — fully operational around the clock, forever.</p>
                                </div>
                                <span className="self-start text-[10px] font-bold uppercase tracking-wide text-accent-blue bg-accent-blue/8 border border-accent-blue/20 rounded-full px-2.5 py-1">Zero Downtime</span>
                                <div className="absolute inset-0 bg-gradient-to-br from-accent-blue/4 via-transparent to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-400 pointer-events-none rounded-2xl" />
                            </div>
                        </motion.div>

                        <motion.div
                            initial={{ opacity: 0, y: 24 }}
                            whileInView={{ opacity: 1, y: 0 }}
                            viewport={{ once: true, margin: "-40px" }}
                            transition={{ delay: 0.24, duration: 0.55, ease: [0.22, 1, 0.36, 1] }}
                        >
                            <div className="group glass-card h-full flex flex-col gap-3 hover:border-accent-purple/40 hover:shadow-[0_0_30px_rgba(151,112,230,0.08)] transition-all duration-300 relative overflow-hidden">
                                <div className="flex items-start justify-between">
                                    <div className="w-10 h-10 rounded-xl bg-accent-purple/12 border border-accent-purple/25 flex items-center justify-center group-hover:scale-110 group-hover:bg-accent-purple/22 transition-all duration-300">
                                        <Globe className="w-5 h-5 text-accent-purple" />
                                    </div>
                                    <span className="text-accent-purple font-black text-base opacity-50 tabular-nums">10+</span>
                                </div>
                                <div className="flex-1">
                                    <h3 className="text-sm sm:text-base font-bold mb-1.5 transition-colors leading-snug">Speaks 10+ Languages</h3>
                                    <p className="text-brand-text-muted text-xs sm:text-sm leading-relaxed">Fluent in English, Hindi, and regional Indian languages for every caller.</p>
                                </div>
                                <span className="self-start text-[10px] font-bold uppercase tracking-wide text-accent-purple bg-accent-purple/8 border border-accent-purple/20 rounded-full px-2.5 py-1">Multilingual</span>
                                <div className="absolute inset-0 bg-gradient-to-br from-accent-purple/4 via-transparent to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-400 pointer-events-none rounded-2xl" />
                            </div>
                        </motion.div>

                        <motion.div
                            initial={{ opacity: 0, y: 24 }}
                            whileInView={{ opacity: 1, y: 0 }}
                            viewport={{ once: true, margin: "-40px" }}
                            transition={{ delay: 0.32, duration: 0.55, ease: [0.22, 1, 0.36, 1] }}
                        >
                            <div className="group glass-card h-full flex flex-col gap-3 hover:border-accent-blue/45 hover:shadow-[0_0_30px_rgba(0,240,255,0.08)] transition-all duration-300 relative overflow-hidden">
                                <div className="flex items-start justify-between">
                                    <div className="w-10 h-10 rounded-xl bg-accent-blue/12 border border-accent-blue/25 flex items-center justify-center group-hover:scale-110 group-hover:bg-accent-blue/22 transition-all duration-300">
                                        <Target className="w-5 h-5 text-accent-blue" />
                                    </div>
                                    <span className="text-accent-blue font-black text-base opacity-50 tabular-nums">100%</span>
                                </div>
                                <div className="flex-1">
                                    <h3 className="text-sm sm:text-base font-bold mb-1.5 transition-colors leading-snug">Captures Every Lead</h3>
                                    <p className="text-brand-text-muted text-xs sm:text-sm leading-relaxed">Records caller details instantly and texts follow-up info before the caller hangs up.</p>
                                </div>
                                <span className="self-start text-[10px] font-bold uppercase tracking-wide text-accent-blue bg-accent-blue/8 border border-accent-blue/20 rounded-full px-2.5 py-1">Zero Miss Rate</span>
                                <div className="absolute inset-0 bg-gradient-to-br from-accent-blue/4 via-transparent to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-400 pointer-events-none rounded-2xl" />
                            </div>
                        </motion.div>

                        <motion.div
                            className="sm:col-span-2 lg:col-span-2"
                            initial={{ opacity: 0, y: 24 }}
                            whileInView={{ opacity: 1, y: 0 }}
                            viewport={{ once: true, margin: "-40px" }}
                            transition={{ delay: 0.4, duration: 0.6, ease: [0.22, 1, 0.36, 1] }}
                        >
                            <div className="group glass-card h-full flex flex-col sm:flex-row items-stretch gap-5 hover:border-accent-blue/45 hover:shadow-[0_0_50px_rgba(0,240,255,0.09)] transition-all duration-300 relative overflow-hidden">

                                <div className="flex-1 flex flex-col gap-3">
                                    <div className="flex items-start justify-between">
                                        <div className="w-10 h-10 rounded-xl bg-accent-blue/12 border border-accent-blue/25 flex items-center justify-center group-hover:scale-110 group-hover:bg-accent-blue/22 transition-all duration-300">
                                            <Bot className="w-5 h-5 text-accent-blue" />
                                        </div>
                                        <span className="text-accent-blue font-black text-base opacity-50">HD</span>
                                    </div>
                                    <div className="flex-1">
                                        <h3 className="text-sm sm:text-base font-bold mb-1.5 transition-colors leading-snug">Truly Human-Like Voice</h3>
                                        <p className="text-brand-text-muted text-xs sm:text-sm leading-relaxed">Natural pauses, tone, and empathy — most callers genuinely cannot tell it's AI.</p>
                                    </div>
                                    <div className="flex items-center gap-1">
                                        {[1,2,3,4,5].map(i => <Star key={i} className="w-3 h-3 fill-accent-blue text-accent-blue" />)}
                                        <span className="text-[10px] text-brand-text-muted ml-2">Rated 4.9/5 by callers</span>
                                    </div>
                                    <span className="self-start text-[10px] font-bold uppercase tracking-wide text-accent-blue bg-accent-blue/8 border border-accent-blue/20 rounded-full px-2.5 py-1">Neural Voice</span>
                                </div>

                                <div className="hidden sm:block w-px bg-brand-border/60 self-stretch" />

                                <div className="hidden sm:flex flex-col items-center justify-center gap-3 px-4 shrink-0 w-48">
                                    <div className="flex items-center gap-0.5 h-12">
                                        {[5,12,22,9,18,30,14,24,7,20,28,11,22,7,16,26,9,20,5,13,22].map((h, i) => (
                                            <motion.span
                                                key={i}
                                                className="w-1 bg-gradient-to-t from-accent-blue/20 to-accent-blue rounded-sm"
                                                animate={{ height: [`${Math.max(3, h * 0.28)}px`, `${h}px`, `${Math.max(3, h * 0.28)}px`] }}
                                                transition={{ duration: 1.0 + i * 0.05, repeat: Infinity, delay: i * 0.065, ease: "easeInOut" }}
                                            />
                                        ))}
                                    </div>
                                    <div className="text-center">
                                        <p className="text-xs font-bold text-accent-blue">Neural TTS Engine</p>
                                        <p className="text-[10px] text-brand-text-muted/50 mt-0.5">48 kHz · HD Quality</p>
                                    </div>
                                </div>

                                <div className="absolute inset-0 bg-gradient-to-r from-accent-blue/4 via-transparent to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-400 pointer-events-none rounded-2xl" />
                            </div>
                        </motion.div>

                    </div>
                </div>
            </section>

            {/* ─── HOW EVERY CALL IS HANDLED ─── */}
            <section ref={howRef} className="relative overflow-hidden border-y border-brand-border" style={{ minHeight: "860px" }}>

                <div className="absolute inset-0 pointer-events-none">
                    <div className="absolute top-1/4 left-1/3 w-[500px] h-[500px] bg-accent-blue/10 rounded-full blur-[140px]" />
                    <div className="absolute bottom-1/4 right-1/3 w-[400px] h-[400px] bg-accent-purple/8 rounded-full blur-[120px]" />
                </div>

                <div className="absolute inset-0 bg-brand-bg/72" />

                <div className="relative z-10 py-24 lg:py-32 container mx-auto px-6 lg:px-12">

                    <motion.div
                        initial={{ opacity: 0, y: 28 }}
                        whileInView={{ opacity: 1, y: 0 }}
                        viewport={{ once: true }}
                        transition={{ duration: 0.65 }}
                        className="text-center mb-20"
                    >
                        <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full border border-accent-blue/25 bg-accent-blue/8 text-accent-blue text-xs font-bold uppercase tracking-widest mb-5">
                            <Zap className="w-3.5 h-3.5" />
                            How It Works
                        </div>
                        <h2 className="text-4xl sm:text-5xl md:text-6xl lg:text-7xl font-black tracking-tight leading-[0.95] mb-5">
                            From Ring to{" "}
                            <span className="text-accent-blue">Booked Appointment</span>
                        </h2>
                        <p className="text-brand-text-muted text-base md:text-lg max-w-xl mx-auto leading-relaxed">
                            No technical knowledge needed. Here's exactly what happens on every single call.
                        </p>
                    </motion.div>

                    <div className="max-w-5xl mx-auto relative">
                        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-5 lg:gap-8">
                            {([
                                {
                                    step: "01",
                                    icon: Phone,
                                    title: "Customer calls your number",
                                    desc: "A patient or client dials your existing business number. Works with any phone line — no porting required.",
                                    detail: "No number porting required",
                                    tags: ["Existing number", "First ring"],
                                    y: howCard1Y, op: howCard1Op,
                                },
                                {
                                    step: "02",
                                    icon: Bot,
                                    title: "AI answers on the first ring",
                                    desc: "Maikus AI greets them naturally, answers FAQs, qualifies the lead, and handles the full conversation.",
                                    detail: "Sounds human — callers rarely know it's AI",
                                    tags: ["Natural voice", "Zero hold"],
                                    y: howCard2Y, op: howCard2Op,
                                },
                                {
                                    step: "03",
                                    icon: Calendar,
                                    title: "Appointment confirmed instantly",
                                    desc: "AI checks your live calendar, locks in the slot, fires an SMS confirmation, and logs the lead to your CRM.",
                                    detail: "Google Calendar, Calendly & more",
                                    tags: ["SMS sent", "CRM updated"],
                                    y: howCard3Y, op: howCard3Op,
                                },
                            ] as const).map((item, idx) => (
                                <motion.div
                                    key={idx}
                                    style={{ y: item.y, opacity: item.op }}
                                    className="group"
                                >
                                    <div className="relative h-full glass-card flex flex-col gap-4 hover:border-accent-blue/45 transition-all duration-300 overflow-hidden">

                                        <span className="text-[60px] sm:text-[68px] font-black leading-none tracking-tighter select-none text-accent-blue">
                                            {item.step}
                                        </span>

                                        <div className="w-11 h-11 rounded-2xl bg-accent-blue/12 border border-accent-blue/30 flex items-center justify-center group-hover:scale-110 group-hover:bg-accent-blue/22 transition-all duration-300 shrink-0">
                                            <item.icon className="w-5 h-5 text-accent-blue" />
                                        </div>

                                        <div className="flex-1">
                                            <h3 className="text-sm sm:text-base font-bold mb-2 group-hover:text-accent-blue transition-colors duration-200 leading-snug text-brand-text">
                                                {item.title}
                                            </h3>
                                            <p className="text-brand-text-muted text-xs sm:text-sm leading-relaxed">
                                                {item.desc}
                                            </p>
                                        </div>

                                        <div className="flex flex-wrap gap-1.5">
                                            {item.tags.map(tag => (
                                                <span key={tag} className="text-[9px] sm:text-[10px] font-bold uppercase tracking-wide text-accent-blue bg-accent-blue/10 border border-accent-blue/22 rounded-full px-2 sm:px-2.5 py-1">
                                                    {tag}
                                                </span>
                                            ))}
                                        </div>

                                        <div className="flex items-center gap-2 text-xs text-brand-text-muted border-t border-brand-border pt-3">
                                            <Check className="w-3 h-3 sm:w-3.5 sm:h-3.5 text-accent-blue shrink-0" />
                                            <span className="text-[11px] sm:text-xs">{item.detail}</span>
                                        </div>

                                        <div className="absolute inset-0 bg-gradient-to-br from-accent-blue/3 via-transparent to-accent-purple/3 opacity-0 group-hover:opacity-100 transition-opacity duration-500 pointer-events-none rounded-2xl" />
                                    </div>
                                </motion.div>
                            ))}
                        </div>
                    </div>

                    <motion.div
                        initial={{ opacity: 0, y: 24 }}
                        whileInView={{ opacity: 1, y: 0 }}
                        viewport={{ once: true }}
                        transition={{ duration: 0.6, delay: 0.55 }}
                        className="mt-16 max-w-3xl mx-auto grid grid-cols-3 gap-px rounded-2xl overflow-hidden border border-brand-border bg-brand-border"
                    >
                        {[
                            { value: "< 1s", label: "Response time" },
                            { value: "3–5 days", label: "Go-live setup" },
                            { value: "24/7", label: "Always answering" },
                        ].map(s => (
                            <div key={s.label} className="bg-brand-bg/90 backdrop-blur-sm px-4 sm:px-6 py-5 text-center">
                                <div className="text-xl sm:text-2xl font-extrabold text-accent-blue mb-1">{s.value}</div>
                                <div className="text-[10px] sm:text-xs text-brand-text-muted uppercase tracking-widest font-bold">{s.label}</div>
                            </div>
                        ))}
                    </motion.div>
                </div>
            </section>

            {/* ─── COMPARISON — Old Way vs Devlio Way ─── */}
            <section className="py-20 sm:py-28 relative bg-brand-bg-alt border-y border-brand-border overflow-hidden">
                <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_bottom_left,_var(--tw-gradient-stops))] from-accent-blue/6 via-transparent to-transparent pointer-events-none" />

                <div className="container mx-auto px-4 sm:px-6 lg:px-12 relative z-10">

                    <motion.div
                        initial={{ opacity: 0, y: 16 }}
                        whileInView={{ opacity: 1, y: 0 }}
                        viewport={{ once: true }}
                        className="flex flex-col sm:flex-row sm:items-end justify-between gap-6 mb-10 sm:mb-14 pb-6 border-b border-brand-border/40"
                    >
                        <div>
                            <div className="flex items-center gap-4 mb-3">
                                <div className="h-px w-10 bg-accent-blue" />
                                <span className="text-accent-blue text-[11px] font-black uppercase tracking-[0.25em]">Why Switch</span>
                            </div>
                            <h2 className="text-4xl sm:text-5xl md:text-6xl lg:text-7xl font-black text-brand-text tracking-tight leading-[0.95]">
                                Old Way <span className="text-brand-text-muted/40 font-light italic text-2xl sm:text-3xl">vs.</span>{" "}
                                <span className="text-accent-blue">Devlio Way</span>
                            </h2>
                        </div>
                        <p className="text-brand-text-muted text-sm max-w-xs leading-relaxed sm:text-right">
                            See exactly what changes when AI takes over your front desk.
                        </p>
                    </motion.div>

                    {/* MOBILE: stacked before/after cards */}
                    <div className="md:hidden space-y-3 max-w-lg mx-auto">
                        {comparisonRows.map((row, idx) => (
                            <motion.div
                                key={idx}
                                initial={{ opacity: 0, y: 12 }}
                                whileInView={{ opacity: 1, y: 0 }}
                                viewport={{ once: true }}
                                transition={{ delay: idx * 0.06 }}
                                className="rounded-2xl border border-brand-border overflow-hidden"
                                style={{ background: "rgba(255,255,255,0.03)" }}
                            >
                                <div className="px-4 pt-3 pb-2 border-b border-brand-border">
                                    <span className="text-xs font-black uppercase tracking-widest text-accent-blue">{row.label}</span>
                                </div>
                                <div className="flex items-start gap-3 px-4 py-3 border-b border-brand-border/50">
                                    <XIcon className="w-4 h-4 text-accent-blue shrink-0 mt-0.5" />
                                    <div>
                                        <span className="text-[10px] font-bold uppercase tracking-widest text-brand-text-muted/50 block mb-0.5">Traditional</span>
                                        <span className="text-sm text-brand-text-muted">{row.traditional}</span>
                                    </div>
                                </div>
                                <div className="flex items-start gap-3 px-4 py-3 bg-accent-blue/6">
                                    <Check className="w-4 h-4 text-accent-blue shrink-0 mt-0.5" />
                                    <div>
                                        <span className="text-[10px] font-bold uppercase tracking-widest text-accent-blue/70 block mb-0.5">Devlio AI</span>
                                        <span className="text-sm text-accent-blue font-semibold">{row.maikus}</span>
                                    </div>
                                </div>
                            </motion.div>
                        ))}
                    </div>

                    {/* DESKTOP: highlighted table */}
                    <div className="hidden md:block max-w-5xl mx-auto">
                        <div className="grid grid-cols-3 mb-3 px-1">
                            <div className="px-5 text-xs font-bold uppercase tracking-widest text-brand-text-muted/40">
                                Feature
                            </div>
                            <div className="text-center text-xs font-bold uppercase tracking-widest text-brand-text-muted/60">
                                Traditional Receptionist
                            </div>
                            <div className="flex justify-center">
                                <span className="text-xs font-bold uppercase tracking-widest text-accent-blue bg-accent-blue/10 border border-accent-blue/25 rounded-full px-4 py-1.5">
                                    Devlio AI ✦
                                </span>
                            </div>
                        </div>

                        <div className="rounded-2xl border border-brand-border divide-y divide-brand-border">
                            {comparisonRows.map((row, idx) => (
                                <motion.div
                                    key={idx}
                                    initial={{ opacity: 0, y: 8 }}
                                    whileInView={{ opacity: 1, y: 0 }}
                                    viewport={{ once: true }}
                                    transition={{ delay: idx * 0.06 }}
                                    className="grid grid-cols-3 items-stretch"
                                    style={{ background: idx === 0 ? "rgba(var(--theme-primary-rgb),0.03)" : idx % 2 === 0 ? "var(--theme-glass)" : "transparent" }}
                                >
                                    <div className="px-5 py-4 font-bold text-sm text-brand-text flex items-center border-r border-brand-border/40">
                                        {row.label}
                                    </div>
                                    <div className="px-5 py-4 flex items-start gap-2.5 border-r border-brand-border/40">
                                        <XIcon className="w-4 h-4 text-accent-blue shrink-0 mt-0.5" />
                                        <span className="text-sm text-brand-text-muted">{row.traditional}</span>
                                    </div>
                                    <div className="px-5 py-4 flex items-start gap-2.5 bg-accent-blue/5 border-l border-accent-blue/10">
                                        <Check className="w-4 h-4 text-accent-blue shrink-0 mt-0.5" />
                                        <span className="text-sm text-accent-blue font-semibold">{row.maikus}</span>
                                    </div>
                                </motion.div>
                            ))}
                        </div>
                    </div>

                    <motion.div
                        initial={{ opacity: 0, y: 16 }}
                        whileInView={{ opacity: 1, y: 0 }}
                        viewport={{ once: true }}
                        transition={{ delay: 0.4 }}
                        className="mt-10 sm:mt-14 flex flex-col sm:flex-row items-center justify-between gap-4 max-w-5xl mx-auto glass-card border-accent-blue/20 !py-5 !px-6"
                    >
                        <p className="text-sm sm:text-base font-semibold text-center sm:text-left">
                            Ready to stop losing calls?{" "}
                            <span className="text-accent-blue">Switch in 3–5 business days.</span>
                        </p>
                        <button
                            onClick={() => smoothScroll('intake-form')}
                            className="btn-primary shrink-0 py-3 px-7 text-sm shadow-[0_0_20px_rgba(0,240,255,0.2)] whitespace-nowrap"
                        >
                            Try Free Demo <ArrowRight className="ml-1.5 w-4 h-4" />
                        </button>
                    </motion.div>
                </div>
            </section>

            {/* ─── REAL CONVERSATION — HIPAA ─── */}
            <section className="py-20 sm:py-28 relative bg-brand-bg overflow-hidden border-y border-brand-border">
                <div className="absolute inset-0 bg-[radial-gradient(ellipse_70%_50%_at_50%_100%,rgba(0,240,255,0.05)_0%,transparent_70%)] pointer-events-none" />
                <div className="absolute top-0 left-0 w-80 h-80 bg-accent-purple/5 rounded-full blur-[100px] pointer-events-none" />
                <div className="absolute bottom-0 right-0 w-96 h-96 bg-accent-blue/4 rounded-full blur-[120px] pointer-events-none" />

                <div className="container mx-auto px-4 sm:px-6 lg:px-12 relative z-10">
                    <motion.div
                        initial={{ opacity: 0, y: 20 }}
                        whileInView={{ opacity: 1, y: 0 }}
                        viewport={{ once: true }}
                        className="text-center mb-14 sm:mb-18"
                    >
                        <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-accent-blue/10 border border-accent-blue/20 text-accent-blue text-xs font-bold uppercase tracking-widest mb-6 shadow-[0_0_20px_rgba(0,240,255,0.12)]">
                            <ShieldCheck className="w-3.5 h-3.5" /> HIPAA-Compliant · End-to-End Encrypted
                        </div>
                        <h2 className="text-4xl sm:text-5xl md:text-6xl lg:text-7xl font-black tracking-tight leading-[0.95] mb-5">
                            Protected by{" "}
                            <span className="text-black bg-white px-4 py-1">HIPAA-compliant</span>
                        </h2>
                        <p className="text-brand-text-muted text-sm sm:text-base md:text-lg max-w-xl mx-auto">
                            Every call processed through certified, encrypted infrastructure — patient identity never stored.
                        </p>
                    </motion.div>

                    <div className="max-w-6xl mx-auto flex flex-col lg:flex-row gap-10 lg:gap-14 items-start">

                        <motion.div
                            initial={{ opacity: 0, x: -28 }}
                            whileInView={{ opacity: 1, x: 0 }}
                            viewport={{ once: true }}
                            transition={{ duration: 0.65, ease: [0.22, 1, 0.36, 1] }}
                            className="w-full lg:w-[42%] lg:sticky lg:top-28 lg:self-start"
                        >
                            <h3 className="text-xl sm:text-2xl font-bold mb-3 leading-snug">
                                Every word,<br className="hidden sm:block" /> locked by default.
                            </h3>
                            <p className="text-brand-text-muted text-sm leading-relaxed mb-8">
                                Devlio processes calls through HIPAA-compliant infrastructure. Transcripts are fully decoupled from caller identity — no PII is ever linked, stored, or shared.
                            </p>

                            <div className="space-y-4 mb-8">
                                {[
                                    { icon: ShieldCheck, title: "HIPAA-Compliant Infrastructure", desc: "All data processed via audited, certified channels." },
                                    { icon: Lock,        title: "256-bit AES Encryption",          desc: "Every conversation encrypted in transit and at rest." },
                                    { icon: Eye,         title: "Identity Decoupled",              desc: "Transcripts are never linked to caller identity." },
                                    { icon: RefreshCw,   title: "Auto-purge after 30 Days",        desc: "Retention policies comply with HIPAA standards." },
                                ].map(({ icon: Icon, title, desc }) => (
                                    <div key={title} className="flex items-start gap-3 group">
                                        <div className="w-9 h-9 rounded-xl bg-accent-blue/10 border border-accent-blue/20 flex items-center justify-center shrink-0 group-hover:bg-accent-blue/20 transition-all duration-200">
                                            <Icon className="w-4 h-4 text-accent-blue" />
                                        </div>
                                        <div>
                                            <p className="text-sm font-bold text-white leading-snug">{title}</p>
                                            <p className="text-xs text-brand-text-muted mt-0.5">{desc}</p>
                                        </div>
                                    </div>
                                ))}
                            </div>

                            <div className="flex flex-wrap gap-2">
                                {["HIPAA", "256-bit AES", "SOC 2 Ready", "Zero PII", "GDPR"].map(b => (
                                    <span key={b} className="text-[10px] font-bold uppercase tracking-wider text-accent-blue border border-accent-blue/25 bg-accent-blue/8 rounded-full px-3 py-1">
                                        {b}
                                    </span>
                                ))}
                            </div>
                        </motion.div>

                        <motion.div
                            initial={{ opacity: 0, x: 28 }}
                            whileInView={{ opacity: 1, x: 0 }}
                            viewport={{ once: true }}
                            transition={{ duration: 0.65, delay: 0.1, ease: [0.22, 1, 0.36, 1] }}
                            className="w-full lg:w-[58%]"
                        >
                            <div className="rounded-3xl border border-brand-border overflow-hidden" style={{ background: "rgba(var(--theme-bg-card-rgb),0.92)", backdropFilter: "blur(24px)" }}>

                                <div className="flex items-center gap-3 px-5 py-4 border-b border-white/8" style={{ background: "rgba(255,255,255,0.03)" }}>
                                    <div className="w-9 h-9 rounded-full bg-accent-blue flex items-center justify-center shrink-0">
                                        <Bot style={{ width: 18, height: 18, color: "var(--theme-bg)" }} />
                                    </div>
                                    <div>
                                        <p className="text-xs font-bold text-white leading-none mb-0.5">Devlio Receptionist</p>
                                        <div className="flex items-center gap-1.5 text-[10px] text-accent-blue font-semibold">
                                            <span className="w-1.5 h-1.5 rounded-full bg-accent-blue animate-pulse" />
                                            Live Call · 0:42
                                        </div>
                                    </div>
                                    <div className="ml-auto flex items-center gap-1.5 bg-accent-blue/10 border border-accent-blue/25 rounded-full px-3 py-1">
                                        <ShieldCheck className="w-3 h-3 text-accent-blue" />
                                        <span className="text-[10px] font-bold text-accent-blue">Encrypted</span>
                                    </div>
                                </div>

                                <div className="p-5 sm:p-6 space-y-5">

                                    <motion.div
                                        initial={{ opacity: 0, y: 12 }}
                                        whileInView={{ opacity: 1, y: 0 }}
                                        viewport={{ once: true }}
                                        transition={{ delay: 0.1 }}
                                        className="flex gap-3 items-end"
                                    >
                                        <div className="w-8 h-8 rounded-full bg-white/8 border border-brand-border flex items-center justify-center text-xs font-bold text-brand-text-muted shrink-0">R</div>
                                        <div className="max-w-[80%]">
                                            <p className="text-[10px] text-brand-text-muted font-bold uppercase tracking-widest mb-1.5">Rahul · Caller</p>
                                            <div className="rounded-2xl rounded-bl-sm bg-white/8 border border-white/8 px-4 py-3">
                                                <p className="text-sm sm:text-base text-brand-text leading-relaxed">"Hi, I'd like to book a dental cleaning if possible."</p>
                                            </div>
                                            <p className="text-[10px] text-brand-text-muted/40 mt-1 ml-1">2:41 PM</p>
                                        </div>
                                    </motion.div>

                                    <motion.div
                                        initial={{ opacity: 0, y: 12 }}
                                        whileInView={{ opacity: 1, y: 0 }}
                                        viewport={{ once: true }}
                                        transition={{ delay: 0.35 }}
                                        className="flex gap-3 items-end flex-row-reverse"
                                    >
                                        <div className="w-8 h-8 rounded-full bg-accent-blue flex items-center justify-center shrink-0">
                                            <Bot style={{ width: 15, height: 15, color: "var(--theme-bg)" }} />
                                        </div>
                                        <div className="max-w-[80%] text-right">
                                            <div className="flex items-center justify-end gap-1.5 mb-1.5">
                                                <p className="text-[10px] text-accent-blue font-bold uppercase tracking-widest">Devlio AI</p>
                                                <span className="w-1.5 h-1.5 rounded-full bg-accent-blue animate-pulse" />
                                            </div>
                                            <div className="rounded-2xl rounded-br-sm px-4 py-3 text-left" style={{ background: "linear-gradient(135deg,rgba(var(--theme-primary-rgb),0.14) 0%,rgba(var(--theme-primary-rgb),0.07) 100%)", border: "1px solid rgba(var(--theme-primary-rgb),0.22)" }}>
                                                <div className="text-sm sm:text-base font-semibold text-gradient">
                                                    I'd be happy to help! Are you an existing patient?
                                                </div>
                                            </div>
                                            <p className="text-[10px] text-brand-text-muted/40 mt-1 mr-1">2:41 PM</p>
                                        </div>
                                    </motion.div>

                                    <motion.div
                                        initial={{ opacity: 0, y: 12 }}
                                        whileInView={{ opacity: 1, y: 0 }}
                                        viewport={{ once: true }}
                                        transition={{ delay: 0.6 }}
                                        className="flex gap-3 items-end"
                                    >
                                        <div className="w-8 h-8 rounded-full bg-white/8 border border-brand-border flex items-center justify-center text-xs font-bold text-brand-text-muted shrink-0">R</div>
                                        <div className="max-w-[80%]">
                                            <div className="rounded-2xl rounded-bl-sm bg-white/8 border border-white/8 px-4 py-3">
                                                <p className="text-sm sm:text-base text-brand-text leading-relaxed">"I'm a new patient. My name is Rahul."</p>
                                            </div>
                                            <p className="text-[10px] text-brand-text-muted/40 mt-1 ml-1">2:42 PM</p>
                                        </div>
                                    </motion.div>

                                    <motion.div
                                        initial={{ opacity: 0, y: 12 }}
                                        whileInView={{ opacity: 1, y: 0 }}
                                        viewport={{ once: true }}
                                        transition={{ delay: 0.85 }}
                                        className="flex gap-3 items-end flex-row-reverse"
                                    >
                                        <div className="w-8 h-8 rounded-full bg-accent-blue flex items-center justify-center shrink-0">
                                            <Bot style={{ width: 15, height: 15, color: "var(--theme-bg)" }} />
                                        </div>
                                        <div className="max-w-[85%] text-right">
                                            <div className="flex items-center justify-end gap-1.5 mb-1.5">
                                                <p className="text-[10px] text-accent-blue font-bold uppercase tracking-widest">Devlio AI</p>
                                                <span className="w-1.5 h-1.5 rounded-full bg-accent-blue animate-pulse" />
                                            </div>
                                            <div className="rounded-2xl rounded-br-sm px-4 py-3 text-left" style={{ background: "linear-gradient(135deg,rgba(var(--theme-primary-rgb),0.14) 0%,rgba(var(--theme-primary-rgb),0.07) 100%)", border: "1px solid rgba(var(--theme-primary-rgb),0.22)" }}>
                                                <div className="text-sm sm:text-base font-semibold text-gradient">
                                                    Nice to meet you, Rahul! I have a slot this Thursday at 2:00 PM. Shall I book it?
                                                </div>
                                            </div>
                                            <p className="text-[10px] text-brand-text-muted/40 mt-1 mr-1">2:42 PM</p>
                                        </div>
                                    </motion.div>

                                    <motion.div
                                        initial={{ opacity: 0, scale: 0.95 }}
                                        whileInView={{ opacity: 1, scale: 1 }}
                                        viewport={{ once: true }}
                                        transition={{ delay: 1.1, duration: 0.4 }}
                                        className="mx-auto max-w-xs rounded-2xl border border-accent-blue/30 p-4 text-center"
                                        style={{ background: "linear-gradient(135deg,rgba(var(--theme-primary-rgb),0.1) 0%,rgba(var(--theme-primary-rgb),0.04) 100%)" }}
                                    >
                                        <div className="w-10 h-10 rounded-full bg-accent-blue/20 border border-accent-blue/30 flex items-center justify-center mx-auto mb-2">
                                            <Check className="w-5 h-5 text-accent-blue" />
                                        </div>
                                        <p className="font-bold text-brand-text text-sm mb-0.5">Appointment Confirmed</p>
                                        <p className="text-accent-blue text-xs font-semibold">Thursday, 2:00 PM · Dental Cleaning</p>
                                        <p className="text-brand-text-muted text-[10px] mt-1.5">SMS confirmation sent · Calendar updated</p>
                                    </motion.div>
                                </div>

                                <div className="px-5 py-3 border-t border-white/8 flex items-center justify-between" style={{ background: "rgba(255,255,255,0.02)" }}>
                                    <div className="flex items-center gap-3">
                                        <div className="flex items-end gap-0.5 h-5">
                                            {[3, 8, 13, 5, 10, 15, 4, 11, 7, 12].map((h, i) => (
                                                <motion.span
                                                    key={i}
                                                    className="w-0.5 bg-accent-blue/60 rounded-full"
                                                    animate={{ height: [`${h * 0.4}px`, `${h}px`, `${h * 0.4}px`] }}
                                                    transition={{ duration: 0.8, repeat: Infinity, delay: i * 0.09, ease: "easeInOut" }}
                                                />
                                            ))}
                                        </div>
                                        <span className="text-[10px] text-brand-text-muted">AI Speaking</span>
                                    </div>
                                    <span className="text-[10px] text-brand-text-muted/50 flex items-center gap-1">
                                        <Lock className="w-3 h-3" /> End-to-end encrypted
                                    </span>
                                </div>
                            </div>
                        </motion.div>
                    </div>
                </div>
            </section>

            {/* ─── SETUP PROCESS ─── */}
            <section className="py-20 sm:py-28 bg-brand-bg-alt border-b border-brand-border">
                <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-12">

                    {/* Editorial label row */}
                    <motion.div
                        initial={{ opacity: 0, y: 16 }}
                        whileInView={{ opacity: 1, y: 0 }}
                        viewport={{ once: true }}
                        className="flex items-center justify-between mb-16 pb-6 border-b border-brand-border/40"
                    >
                        <div>
                            <div className="flex items-center gap-4 mb-2">
                                <div className="h-px w-10 bg-accent-blue" />
                                <span className="text-accent-blue text-[11px] font-black uppercase tracking-[0.25em]">Setup Process</span>
                            </div>
                            <h2 className="text-3xl sm:text-4xl md:text-5xl font-black text-brand-text tracking-tight leading-none">
                                Live in <span className="text-accent-blue">5 Days</span>
                            </h2>
                        </div>
                        <p className="hidden md:block text-brand-text-muted text-sm max-w-xs text-right leading-relaxed">
                            We handle every step. You simply review the result before we switch it on.
                        </p>
                    </motion.div>

                    {/* Full-width horizontal step rows */}
                    <div className="space-y-0">
                        {[
                            { num: "01", icon: Phone,    title: "Free Demo",           desc: "We build a tailored demo for your specific practice, walk you through every interaction, and let you hear exactly how it sounds — before you commit to anything." },
                            { num: "02", icon: Bot,      title: "Onboarding",          desc: "We configure your receptionist's script, personality, and voice. We connect it to your existing phone number — no porting, no hardware, no technical effort from you." },
                            { num: "03", icon: Calendar, title: "Go Live",             desc: "Your AI receptionist is switched on. From this moment, every inbound call is answered automatically, every appointment booked, every lead captured." },
                            { num: "04", icon: Target,   title: "Ongoing Management",  desc: "We monitor performance, fine-tune scripts, and handle updates every month. You receive a simple usage report — that's the only thing you need to look at." },
                        ].map(({ num, icon: Icon, title, desc }, idx) => (
                            <motion.div
                                key={num}
                                initial={{ opacity: 0, x: -20 }}
                                whileInView={{ opacity: 1, x: 0 }}
                                viewport={{ once: true }}
                                transition={{ delay: idx * 0.09, duration: 0.55, ease: [0.22, 1, 0.36, 1] }}
                                className="group grid grid-cols-1 sm:grid-cols-[72px_1fr_1fr] lg:grid-cols-[100px_280px_1fr] items-center gap-5 lg:gap-10 py-8 border-b border-brand-border/30 hover:bg-accent-blue/2 transition-colors duration-300 -mx-4 px-4 sm:-mx-6 sm:px-6 lg:-mx-12 lg:px-12"
                            >
                                {/* Step number */}
                                <span className="text-5xl sm:text-6xl lg:text-7xl font-black tabular-nums text-brand-border/25 group-hover:text-accent-blue/20 transition-colors duration-300 leading-none select-none">
                                    {num}
                                </span>

                                {/* Icon + title */}
                                <div className="flex items-center gap-4">
                                    <div className="w-12 h-12 rounded-2xl border border-accent-blue/20 bg-accent-blue/10 flex items-center justify-center shrink-0 group-hover:bg-accent-blue/18 group-hover:border-accent-blue/35 transition-all duration-300">
                                        <Icon className="w-5 h-5 text-accent-blue" />
                                    </div>
                                    <h3 className="text-lg sm:text-xl lg:text-2xl font-black text-brand-text group-hover:text-accent-blue transition-colors duration-300 leading-tight">
                                        {title}
                                    </h3>
                                </div>

                                {/* Description */}
                                <p className="text-brand-text-muted text-sm leading-relaxed">
                                    {desc}
                                </p>
                            </motion.div>
                        ))}
                    </div>

                    {/* Bottom CTA strip */}
                    <motion.div
                        initial={{ opacity: 0, y: 16 }}
                        whileInView={{ opacity: 1, y: 0 }}
                        viewport={{ once: true }}
                        transition={{ delay: 0.45 }}
                        className="mt-12 flex flex-col sm:flex-row items-center justify-between gap-4 pt-8 border-t border-brand-border/40"
                    >
                        <p className="text-brand-text-muted text-sm">
                            From signing up to taking your first AI call —{" "}
                            <span className="text-brand-text font-semibold">5 business days, guaranteed.</span>
                        </p>
                        <button
                            onClick={() => smoothScroll('intake-form')}
                            className="btn-primary py-3 px-7 text-sm shrink-0"
                            style={{ boxShadow: `0 0 20px rgba(var(--theme-primary-rgb),0.22)` }}
                        >
                            Get Started <Zap className="ml-1.5 w-4 h-4" />
                        </button>
                    </motion.div>
                </div>
            </section>

            {/* ─── INTAKE FORM ─── */}
            <section id="intake-form" className="py-20 sm:py-28 bg-brand-bg border-b border-brand-border relative">
                <div className="absolute inset-0 bg-[radial-gradient(ellipse_50%_40%_at_50%_100%,rgba(var(--theme-primary-rgb),0.04)_0%,transparent_70%)] pointer-events-none" />

                <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-12 relative z-10">

                    {/* Editorial header */}
                    <motion.div
                        initial={{ opacity: 0, y: 16 }}
                        whileInView={{ opacity: 1, y: 0 }}
                        viewport={{ once: true }}
                        className="flex items-center justify-between mb-16 pb-6 border-b border-brand-border/40"
                    >
                        <div>
                            <div className="flex items-center gap-4 mb-2">
                                <div className="h-px w-10 bg-accent-blue" />
                                <span className="text-accent-blue text-[11px] font-black uppercase tracking-[0.25em]">Get Started</span>
                            </div>
                            <h2 className="text-3xl sm:text-4xl md:text-5xl font-black text-brand-text tracking-tight leading-none">
                                Request Your <span className="text-accent-blue">Free Demo</span>
                            </h2>
                        </div>
                        <p className="hidden md:block text-brand-text-muted text-sm max-w-xs text-right leading-relaxed">
                            We review every submission and contact you within 24 hours with a demo built for your practice.
                        </p>
                    </motion.div>

                    {/* Split layout: left context + right form */}
                    <div className="grid lg:grid-cols-[360px_1fr] gap-14 lg:gap-20 items-start">

                        {/* ── Left: Context sidebar (sticky) ── */}
                        <motion.div
                            initial={{ opacity: 0, x: -24 }}
                            whileInView={{ opacity: 1, x: 0 }}
                            viewport={{ once: true }}
                            transition={{ duration: 0.6, ease: [0.22, 1, 0.36, 1] }}
                            className="lg:sticky lg:top-28 space-y-8"
                        >
                            {/* I'm in a hurry toggle */}
                            <div className="glass-card !p-5">
                                <div className="flex items-center gap-4">
                                    <button
                                        type="button"
                                        onClick={() => setQuickCall(!quickCall)}
                                        className={`w-14 h-7 rounded-full transition-all relative outline-none focus:ring-2 focus:ring-accent-blue/40 shrink-0 ${quickCall ? 'bg-accent-blue' : 'bg-brand-text-muted/20 border border-brand-text-muted/30'}`}
                                    >
                                        <div className={`w-5 h-5 rounded-full bg-white absolute top-1/2 -translate-y-1/2 transition-all shadow-sm ${quickCall ? 'left-[calc(100%-1.5rem)]' : 'left-0.5'}`} />
                                    </button>
                                    <div>
                                        <p className="font-bold text-brand-text text-sm leading-tight mb-0.5">I'm in a hurry</p>
                                        <p className="text-xs text-brand-text-muted">Just take my number and call me back.</p>
                                    </div>
                                </div>
                            </div>

                            {/* What to expect */}
                            <div>
                                <p className="text-[10px] font-black uppercase tracking-widest text-brand-text-muted/50 mb-4">What happens next</p>
                                <div className="space-y-4">
                                    {[
                                        { num: "1", text: "We review your submission within a few hours." },
                                        { num: "2", text: "We build a custom demo tailored to your practice." },
                                        { num: "3", text: "We call you to walk through how it sounds live." },
                                        { num: "4", text: "If you love it, we go live within 5 business days." },
                                    ].map(({ num, text }) => (
                                        <div key={num} className="flex items-start gap-3">
                                            <span className="w-5 h-5 rounded-full bg-accent-blue/10 border border-accent-blue/25 text-accent-blue text-[10px] font-black flex items-center justify-center shrink-0 mt-0.5">{num}</span>
                                            <p className="text-sm text-brand-text-muted leading-snug">{text}</p>
                                        </div>
                                    ))}
                                </div>
                            </div>

                            {/* Trust signals */}
                            <div className="space-y-2.5 pt-6 border-t border-brand-border/40">
                                {[
                                    "No commitment required",
                                    "HIPAA-compliant infrastructure",
                                    "Free custom demo built for you",
                                    "Live in 5 business days",
                                ].map(item => (
                                    <div key={item} className="flex items-center gap-2 text-xs text-brand-text-muted">
                                        <Check className="w-3.5 h-3.5 text-accent-blue shrink-0" />
                                        {item}
                                    </div>
                                ))}
                            </div>
                        </motion.div>

                        {/* ── Right: Form ── */}
                        <motion.div
                            initial={{ opacity: 0, x: 24 }}
                            whileInView={{ opacity: 1, x: 0 }}
                            viewport={{ once: true }}
                            transition={{ duration: 0.6, delay: 0.1, ease: [0.22, 1, 0.36, 1] }}
                        >
                            <form
                                className="space-y-10"
                                onSubmit={e => { e.preventDefault(); alert("Request submitted! We'll contact you within 24 hours."); }}
                            >
                                {quickCall ? (
                                    <div className="space-y-5">
                                        <div className="h-px bg-brand-border/40" />
                                        {[
                                            { label: "Your Name", placeholder: "Dr. John Smith", type: "text" },
                                            { label: "Phone / WhatsApp", placeholder: "+91 98765 43210", type: "tel" },
                                        ].map(f => (
                                            <div key={f.label}>
                                                <label className="block text-xs font-black uppercase tracking-widest text-brand-text-muted/60 mb-2">{f.label}</label>
                                                <input type={f.type} required className={inputClass} placeholder={f.placeholder} />
                                            </div>
                                        ))}
                                    </div>
                                ) : (
                                    <>
                                        {/* Section 1 */}
                                        <div className="space-y-5">
                                            <div className="flex items-center gap-4 pb-4 border-b border-brand-border/40">
                                                <span className="text-4xl font-black tabular-nums text-brand-border/25 leading-none select-none">01</span>
                                                <h3 className="text-lg font-black text-brand-text">Your Practice</h3>
                                            </div>
                                            <div className="grid sm:grid-cols-2 gap-5">
                                                {[
                                                    { label: "Practice / Business Name", placeholder: "Dr. Smith's Dental Clinic", type: "text" },
                                                    { label: "Contact Name",             placeholder: "Dr. John Smith",            type: "text"  },
                                                    { label: "Email",                    placeholder: "john@clinic.com",           type: "email" },
                                                    { label: "Phone / WhatsApp",         placeholder: "+91 98765 43210",           type: "tel"   },
                                                ].map(f => (
                                                    <div key={f.label}>
                                                        <label className="block text-xs font-black uppercase tracking-widest text-brand-text-muted/60 mb-2">{f.label}</label>
                                                        <input type={f.type} required className={inputClass} placeholder={f.placeholder} />
                                                    </div>
                                                ))}
                                            </div>
                                        </div>

                                        {/* Section 2 */}
                                        <div className="space-y-5">
                                            <div className="flex items-center gap-4 pb-4 border-b border-brand-border/40">
                                                <span className="text-4xl font-black tabular-nums text-brand-border/25 leading-none select-none">02</span>
                                                <h3 className="text-lg font-black text-brand-text">About Your Calls</h3>
                                            </div>
                                            <div className="grid sm:grid-cols-2 gap-5">
                                                {[
                                                    { label: "Industry / Specialty",           options: [["","Select industry..."],["Dental","Dental Clinic"],["Medical","Medical / GP"],["Real Estate","Real Estate"],["Law Firm","Law Firm"],["Salon/Spa","Salon / Spa"],["Other","Other"]] },
                                                    { label: "Primary Goal",                   options: [["","Select goal..."],["Book appointments","Book Appointments"],["Answer FAQs","Answer FAQs & Hours"],["Capture leads","Capture New Leads"],["All","All of the above"]] },
                                                    { label: "Inbound Calls / Month",          options: [["","Select volume..."],["0–50","0 – 50 calls"],["50–200","50 – 200 calls"],["200–500","200 – 500 calls"],["500+","500+ calls"]] },
                                                    { label: "Current Setup",                  options: [["","Select current setup..."],["Human only","Human Receptionist Only"],["Voicemail","Mostly Voicemail"],["Answering service","Answering Service"],["Nothing","Nothing Yet"]] },
                                                ].map(s => (
                                                    <div key={s.label}>
                                                        <label className="block text-xs font-black uppercase tracking-widest text-brand-text-muted/60 mb-2">{s.label}</label>
                                                        <select required className={selectClass}>
                                                            {s.options.map(([v, l]) => (
                                                                <option key={v} value={v} className="bg-brand-bg text-brand-text">{l}</option>
                                                            ))}
                                                        </select>
                                                    </div>
                                                ))}
                                            </div>
                                        </div>

                                        {/* Section 3 — Pricing */}
                                        <div className="space-y-4">
                                            <div className="flex items-center gap-4 pb-4 border-b border-brand-border/40">
                                                <span className="text-4xl font-black tabular-nums text-brand-border/25 leading-none select-none">03</span>
                                                <h3 className="text-lg font-black text-brand-text">Pricing</h3>
                                            </div>
                                            <p className="text-sm text-brand-text-muted leading-relaxed">
                                                Every setup is different, so we don't publish flat plans — submit this form and we'll recommend a fair, custom price based on your call volume and needs.
                                            </p>
                                        </div>
                                    </>
                                )}

                                {/* Submit */}
                                <div className="pt-2">
                                    <button type="submit" className="w-full btn-primary text-base py-4 justify-center"
                                        style={{ boxShadow: `0 0 28px rgba(var(--theme-primary-rgb),0.22)` }}>
                                        {quickCall ? 'Request Quick Call' : 'Request My Free Demo'}
                                        <ArrowRight className="ml-2 w-4 h-4" />
                                    </button>
                                    <p className="text-center text-xs text-brand-text-muted/60 mt-4">
                                        Free · No commitment · We reply within 24 hours
                                    </p>
                                </div>
                            </form>
                        </motion.div>
                    </div>
                </div>
            </section>

            {/* ─── Quote CTA ─── */}
            <section className="py-16 sm:py-20 bg-brand-bg-alt border-b border-brand-border">
                <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-12">
                    <QuoteCTA
                        heading="Ready to get started?"
                        subtext="Every setup is different — let's talk pricing based on exactly what you need."
                    />
                </div>
            </section>

            {/* ─── FAQ — moved from Home page ─── */}
            <section className="py-20 sm:py-28 relative bg-brand-bg overflow-hidden">
                <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[700px] h-[500px] bg-accent-blue/4 rounded-full blur-[130px] pointer-events-none" />
                <div className="absolute bottom-0 right-0 w-96 h-96 bg-accent-purple/4 rounded-full blur-[100px] pointer-events-none" />

                <div className="container mx-auto px-4 sm:px-6 lg:px-12 relative z-10">
                    <div className="flex flex-col lg:flex-row gap-14 lg:gap-20 max-w-6xl mx-auto">

                        {/* Left: sticky panel */}
                        <motion.div
                            initial={{ opacity: 0, x: -28 }}
                            whileInView={{ opacity: 1, x: 0 }}
                            viewport={{ once: true }}
                            transition={{ duration: 0.65, ease: [0.22, 1, 0.36, 1] }}
                            className="lg:w-[38%] lg:sticky lg:top-28 lg:self-start"
                        >
                            <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full border border-accent-blue/25 bg-accent-blue/8 text-accent-blue text-xs font-bold uppercase tracking-widest mb-6">
                                <MessageSquare className="w-3.5 h-3.5" />
                                FAQ
                            </div>
                            <h2 className="text-3xl sm:text-4xl md:text-5xl font-bold mb-5 leading-tight">
                                Got <span className="text-accent-blue">Questions?</span>
                            </h2>
                            <p className="text-brand-text-muted text-sm sm:text-base leading-relaxed mb-10 max-w-sm">
                                Everything you need to know before getting started. Can't find an answer? Talk to us directly.
                            </p>

                            <div className="space-y-4 mb-10">
                                {[
                                    { stat: "3–5 days", label: "Average go-live time" },
                                    { stat: "24 / 7",   label: "Support availability"  },
                                    { stat: "100%",     label: "Setup handled by us"   },
                                ].map(({ stat, label }) => (
                                    <div key={label} className="flex items-center gap-4">
                                        <span className="text-accent-blue font-black text-lg whitespace-nowrap tabular-nums shrink-0 leading-none">{stat}</span>
                                        <span className="h-px flex-1 bg-brand-border" />
                                        <span className="text-brand-text-muted text-sm">{label}</span>
                                    </div>
                                ))}
                            </div>

                            <Link to="/contact" className="btn-secondary inline-flex items-center gap-2 text-sm py-3 px-6">
                                Ask Us Anything <ArrowRight className="w-4 h-4" />
                            </Link>
                        </motion.div>

                        {/* Right: accordion */}
                        <div className="lg:w-[62%] space-y-3">
                            {faqs.map((faq, idx) => (
                                <motion.div
                                    key={idx}
                                    initial={{ opacity: 0, y: 16 }}
                                    whileInView={{ opacity: 1, y: 0 }}
                                    viewport={{ once: true }}
                                    transition={{ delay: idx * 0.07, duration: 0.5, ease: [0.22, 1, 0.36, 1] }}
                                >
                                    <FAQItem question={faq.q} answer={faq.a} index={idx} />
                                </motion.div>
                            ))}

                            {/* CTA card */}
                            <motion.div
                                initial={{ opacity: 0, y: 16 }}
                                whileInView={{ opacity: 1, y: 0 }}
                                viewport={{ once: true }}
                                transition={{ delay: faqs.length * 0.07 + 0.1, duration: 0.5 }}
                                className="mt-6 rounded-2xl border border-accent-blue/20 bg-accent-blue/5 p-6 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4"
                                style={{ backdropFilter: 'blur(12px)' }}
                            >
                                <div>
                                    <p className="font-bold text-brand-text text-sm mb-1">Still have a question?</p>
                                    <p className="text-brand-text-muted text-xs">Our team replies within a few hours.</p>
                                </div>
                                <Link
                                    to="/contact"
                                    className="btn-primary shrink-0 py-2.5 px-6 text-sm whitespace-nowrap flex items-center gap-1.5"
                                    style={{ boxShadow: 'none' }}
                                >
                                    Contact Us <ArrowRight className="w-3.5 h-3.5" />
                                </Link>
                            </motion.div>
                        </div>
                    </div>
                </div>
            </section>

            {/* ─── Security Notice ─── */}
            <div className="py-8 border-t border-brand-border bg-brand-bg-alt">
                <div className="container mx-auto px-6 text-center flex items-center justify-center">
                    <div className="inline-flex items-center gap-2 text-accent-blue text-sm font-bold border border-accent-blue/20 bg-accent-blue/8 px-6 py-3 rounded-full">
                        <ShieldCheck className="w-5 h-5 shrink-0" />
                        HIPAA-Compliant: All patient data is encrypted locally and completely safe.
                    </div>
                </div>
            </div>

            {/* ─── Floating CTA ─── */}
            <Link
                to="/contact"
                className="fixed bottom-6 right-6 z-30 flex items-center gap-3 bg-brand-glass backdrop-blur-lg border border-accent-purple/50 px-5 py-3.5 rounded-full hover:-translate-y-1 transition-all shadow-xl"
            >
                <Phone className="w-5 h-5 text-accent-purple" />
                <span className="font-semibold text-brand-text text-sm">Doubt? Let's talk!</span>
            </Link>
        </div>
    );
};

export default AIVoiceReceptionist;
