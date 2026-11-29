import { motion } from 'framer-motion';
import Logo from './Logo';

const RouteLoader = () => {
  return (
    <div className="fixed inset-0 z-[100] flex flex-col items-center justify-center gap-6 bg-brand-bg">
      <motion.div
        animate={{ opacity: [0.4, 1, 0.4] }}
        transition={{ duration: 1.4, repeat: Infinity, ease: 'easeInOut' }}
      >
        <Logo className="text-2xl sm:text-3xl" />
      </motion.div>
      <div className="w-40 h-[2px] rounded-full bg-brand-border overflow-hidden">
        <motion.div
          className="h-full w-1/3 rounded-full bg-gradient-to-r from-accent-blue to-accent-purple"
          animate={{ x: ['-100%', '220%'] }}
          transition={{ duration: 1.1, repeat: Infinity, ease: 'easeInOut' }}
        />
      </div>
    </div>
  );
};

export default RouteLoader;
