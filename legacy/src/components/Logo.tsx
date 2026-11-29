const Logo = ({ className = "" }: { className?: string }) => {
  return (
    <span
      className={`tracking-wide text-brand-text ${className}`}
      style={{ fontFamily: "'Red Hat Display', sans-serif", fontWeight: 800 }}
    >
      dev<span className="text-gradient">lio</span>
    </span>
  );
};

export default Logo;
