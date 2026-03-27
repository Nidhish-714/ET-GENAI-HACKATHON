import { Construction, ArrowLeft } from 'lucide-react';
import { Link, useLocation } from 'react-router-dom';
import { Button } from '@/react-app/components/ui/button';

const pageNames: Record<string, string> = {
  '/fire-planner': 'FIRE Planner',
  '/health-score': 'Money Health Score',
  '/tax-wizard': 'Tax Wizard',
  '/mf-xray': 'MF Portfolio X-Ray',
  '/life-events': 'Life Event Advisor',
  '/couples': "Couple's Planner",
  '/chat': 'AI Mentor Chat',
};

export default function ComingSoon() {
  const location = useLocation();
  const pageName = pageNames[location.pathname] || 'This Feature';

  return (
    <div className="max-w-2xl mx-auto py-16 text-center">
      <div className="w-20 h-20 mx-auto mb-6 rounded-2xl bg-amber/10 flex items-center justify-center">
        <Construction className="w-10 h-10 text-amber" />
      </div>
      
      <h1 className="text-3xl font-bold text-foreground mb-3">
        {pageName} Coming Soon
      </h1>
      
      <p className="text-lg text-muted-foreground mb-8">
        We're working hard to bring you this feature. Check back soon for AI-powered 
        financial planning tools built specifically for India.
      </p>
      
      <Link to="/">
        <Button variant="outline" className="gap-2">
          <ArrowLeft className="w-4 h-4" />
          Back to Dashboard
        </Button>
      </Link>
    </div>
  );
}
