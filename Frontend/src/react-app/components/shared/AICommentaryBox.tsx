import { useEffect, useMemo, useState } from "react";
import { Bot, Copy, Sparkles } from "lucide-react";
import { Button } from "@/react-app/components/ui/button";

interface AICommentaryBoxProps {
  commentary: string;
  isLoading: boolean;
}

export default function AICommentaryBox({ commentary, isLoading }: AICommentaryBoxProps) {
  const [display, setDisplay] = useState("");

  useEffect(() => {
    if (isLoading) {
      setDisplay("");
      return;
    }
    let index = 0;
    const timer = setInterval(() => {
      index += 3;
      setDisplay(commentary.slice(0, index));
      if (index >= commentary.length) clearInterval(timer);
    }, 16);
    return () => clearInterval(timer);
  }, [commentary, isLoading]);

  const content = useMemo(() => (isLoading ? "Generating commentary..." : display), [display, isLoading]);

  return (
    <div className="rounded-2xl bg-gradient-to-r from-navy to-teal-900 p-5 text-white">
      <div className="mb-3 flex items-center justify-between">
        <div className="flex items-center gap-2">
          <div className="rounded-full bg-white/15 p-2">
            <Bot className="h-4 w-4" />
          </div>
          <p className="font-semibold">AI Commentary</p>
          <Sparkles className="h-4 w-4" />
        </div>
        <Button
          size="sm"
          variant="outline"
          className="border-white/20 bg-transparent text-white hover:bg-white/10"
          onClick={() => navigator.clipboard.writeText(commentary)}
        >
          <Copy className="mr-1 h-3.5 w-3.5" />
          Copy
        </Button>
      </div>
      <p className="whitespace-pre-line text-sm leading-relaxed text-white/90">{content}</p>
    </div>
  );
}
