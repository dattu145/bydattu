import { lazy, Suspense, useEffect, useState } from 'react';
import { BrowserRouter as Router, Routes, Route, useLocation } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import Navbar from './components/Navbar';
import Footer from './components/Footer';
import RouteLoader from './components/RouteLoader';
import { SmoothScrollProvider, useLenis } from './providers/SmoothScrollProvider';
import { BRAND } from './config/brand';

const Home = lazy(() => import('./pages/Home'));
const Services = lazy(() => import('./pages/Services'));
const About = lazy(() => import('./pages/About'));
const Contact = lazy(() => import('./pages/Contact'));
const Blog = lazy(() => import('./pages/Blog'));
const AIVoiceReceptionist = lazy(() => import('./forms/AIVoiceReceptionist'));
const AISolutionsHub = lazy(() => import('./forms/AISolutionsHub'));
const WebsiteDevelopment = lazy(() => import('./forms/WebsiteDevelopment'));
const ShopifyDevelopment = lazy(() => import('./forms/ShopifyDevelopment'));
const CustomDevelopment = lazy(() => import('./forms/CustomDevelopment'));
const SoftwareDevelopment = lazy(() => import('./forms/SoftwareDevelopment'));
const Privacy = lazy(() => import('./pages/Privacy'));
const Terms = lazy(() => import('./pages/Terms'));
const BlogPost = lazy(() => import('./pages/BlogPost'));

function ScrollToTop() {
  const { pathname } = useLocation();
  const lenis = useLenis();

  useEffect(() => {
    if (lenis) {
      lenis.scrollTo(0, { immediate: true });
    } else {
      window.scrollTo(0, 0);
    }
  }, [pathname, lenis]);

  return null;
}

const PageTransition = ({ children }: { children: React.ReactNode }) => {
  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -10 }}
      transition={{ duration: 0.3 }}
      className="w-full flex-grow"
    >
      {children}
    </motion.div>
  );
};

function AnimatedRoutes() {
  const location = useLocation();

  return (
    <Suspense fallback={<RouteLoader />}>
      <AnimatePresence mode="wait">
        <Routes location={location} key={location.pathname}>
          <Route path="/" element={<PageTransition><Home /></PageTransition>} />
          <Route path="/services" element={<PageTransition><Services /></PageTransition>} />
          <Route path="/about" element={<PageTransition><About /></PageTransition>} />
          <Route path="/contact" element={<PageTransition><Contact /></PageTransition>} />
          <Route path="/blog"      element={<PageTransition><Blog /></PageTransition>} />
          <Route path="/blog/:slug" element={<PageTransition><BlogPost /></PageTransition>} />
          <Route path="/services/ai-voice-receptionist" element={<PageTransition><AIVoiceReceptionist /></PageTransition>} />
          <Route path="/services/ai-solutions" element={<PageTransition><AISolutionsHub /></PageTransition>} />
          <Route path="/services/website-development" element={<PageTransition><WebsiteDevelopment /></PageTransition>} />
          <Route path="/services/shopify-development" element={<PageTransition><ShopifyDevelopment /></PageTransition>} />
          <Route path="/services/custom-development" element={<PageTransition><CustomDevelopment /></PageTransition>} />
          <Route path="/services/software-development" element={<PageTransition><SoftwareDevelopment /></PageTransition>} />
          <Route path="/privacy" element={<PageTransition><Privacy /></PageTransition>} />
          <Route path="/terms"   element={<PageTransition><Terms /></PageTransition>} />
        </Routes>
      </AnimatePresence>
    </Suspense>
  );
}

function App() {
  // Default: light. Restore user's last choice from localStorage if present.
  const [theme, setTheme] = useState<string>(
    () => localStorage.getItem(BRAND.themeStorageKey) ?? 'light'
  );

  useEffect(() => {
    if (theme === 'light') {
      document.documentElement.classList.add('light');
      document.documentElement.classList.remove('dark');
    } else {
      document.documentElement.classList.remove('light');
      document.documentElement.classList.add('dark');
    }
    localStorage.setItem(BRAND.themeStorageKey, theme);
  }, [theme]);

  const toggleTheme = () => {
    setTheme(prev => prev === 'dark' ? 'light' : 'dark');
  };

  return (
    <Router>
      <SmoothScrollProvider>
        <ScrollToTop />
        <div className="flex flex-col min-h-screen selection:bg-accent-blue/30 bg-brand-bg text-brand-text">
          <Navbar theme={theme} toggleTheme={toggleTheme} />
          <main className="flex-grow flex flex-col">
            <AnimatedRoutes />
          </main>
          <Footer />
        </div>
      </SmoothScrollProvider>
    </Router>
  );
}

export default App;
