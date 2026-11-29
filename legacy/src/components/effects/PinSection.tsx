import { useEffect, useRef, type ReactNode } from 'react';
import { ScrollTrigger } from '../../lib/gsapConfig';

interface PinSectionProps {
  children: ReactNode;
  pinSpacing?: boolean;
  className?: string;
}

const PinSection = ({ children, pinSpacing = true, className = '' }: PinSectionProps) => {
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;

    const trigger = ScrollTrigger.create({
      trigger: el,
      start: 'top top',
      end: '+=100%',
      pin: true,
      pinSpacing,
    });

    return () => {
      trigger.kill();
    };
  }, [pinSpacing]);

  return (
    <div ref={ref} className={className}>
      {children}
    </div>
  );
};

export default PinSection;
