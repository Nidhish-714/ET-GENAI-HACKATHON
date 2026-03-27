import { Link } from 'react-router-dom';
import { LucideIcon, ArrowRight } from 'lucide-react';
import { cn } from '@/react-app/lib/utils';

interface ToolCardProps {
  title: string;
  description: string;
  icon: LucideIcon;
  href: string;
  gradient?: 'emerald' | 'navy' | 'amber' | 'purple';
  badge?: string;
}

const gradientClasses = {
  emerald: 'from-emerald/10 to-emerald/5 border-emerald/20 hover:border-emerald/40',
  navy: 'from-navy/10 to-navy/5 border-navy/20 hover:border-navy/40',
  amber: 'from-amber/10 to-amber/5 border-amber/20 hover:border-amber/40',
  purple: 'from-purple-500/10 to-purple-500/5 border-purple-500/20 hover:border-purple-500/40',
};

const iconBgClasses = {
  emerald: 'bg-emerald text-white',
  navy: 'bg-navy text-white',
  amber: 'bg-amber text-white',
  purple: 'bg-purple-500 text-white',
};

export default function ToolCard({
  title,
  description,
  icon: Icon,
  href,
  gradient = 'emerald',
  badge,
}: ToolCardProps) {
  return (
    <Link
      to={href}
      className={cn(
        "group block p-6 rounded-2xl border-2 bg-gradient-to-br transition-all duration-300",
        "hover:shadow-lg hover:scale-[1.02] hover:-translate-y-1",
        gradientClasses[gradient]
      )}
    >
      <div className="flex items-start justify-between mb-4">
        <div
          className={cn(
            "w-12 h-12 rounded-xl flex items-center justify-center shadow-md",
            iconBgClasses[gradient]
          )}
        >
          <Icon className="w-6 h-6" />
        </div>
        {badge && (
          <span className="px-2 py-1 text-xs font-medium rounded-full bg-emerald/10 text-emerald border border-emerald/20">
            {badge}
          </span>
        )}
      </div>
      
      <h3 className="text-lg font-semibold text-foreground mb-2 group-hover:text-primary transition-colors">
        {title}
      </h3>
      
      <p className="text-sm text-muted-foreground mb-4 leading-relaxed">
        {description}
      </p>
      
      <div className="flex items-center text-sm font-medium text-emerald group-hover:gap-2 transition-all">
        <span>Get Started</span>
        <ArrowRight className="w-4 h-4 ml-1 group-hover:translate-x-1 transition-transform" />
      </div>
    </Link>
  );
}
