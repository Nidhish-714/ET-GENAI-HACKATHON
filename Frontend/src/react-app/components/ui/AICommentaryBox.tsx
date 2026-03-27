import { Sparkles } from 'lucide-react';
import { cn } from '@/react-app/lib/utils';

interface AICommentaryBoxProps {
  commentary: string;
  className?: string;
  title?: string;
}

export default function AICommentaryBox({
  commentary,
  className,
  title = "AI Insight"
}: AICommentaryBoxProps) {
  return (
    <div
      className={cn(
        "relative overflow-hidden rounded-2xl border-2 border-emerald/20 bg-gradient-to-br from-emerald/5 to-transparent p-6",
        className
      )}
      role="status"
      aria-live="polite"
    >
      {/* Decorative background pattern */}
      <div className="absolute top-0 right-0 w-32 h-32 bg-emerald/5 rounded-full blur-3xl -translate-y-1/2 translate-x-1/2" />
      
      <div className="relative">
        <div className="flex items-center gap-2 mb-3">
          <div className="w-8 h-8 rounded-lg gradient-emerald flex items-center justify-center">
            <Sparkles className="w-4 h-4 text-white" />
          </div>
          <h4 className="font-semibold text-foreground">{title}</h4>
        </div>
        
        <p className="text-muted-foreground leading-relaxed whitespace-pre-line">
          {commentary}
        </p>
      </div>
    </div>
  );
}
