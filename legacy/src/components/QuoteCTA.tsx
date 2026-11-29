import { Link } from "react-router-dom";
import { ArrowRight } from "lucide-react";

const QuoteCTA = ({
  heading,
  subtext,
  buttonLabel = "Book a call",
}: {
  heading: string;
  subtext?: string;
  buttonLabel?: string;
}) => {
  return (
    <div className="glass-card flex flex-col items-center text-center gap-4 py-12 px-6 sm:px-10">
      <h3 className="text-2xl sm:text-3xl font-bold text-brand-text">{heading}</h3>
      {subtext && (
        <p className="text-brand-text-muted max-w-xl text-sm sm:text-base">{subtext}</p>
      )}
      <Link
        to="/contact"
        className="btn-primary mt-2 flex items-center gap-2 whitespace-nowrap"
      >
        {buttonLabel} <ArrowRight className="w-4 h-4" />
      </Link>
    </div>
  );
};

export default QuoteCTA;
