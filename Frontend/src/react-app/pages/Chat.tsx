import { useMemo, useState } from "react";
import { Copy, Plus, Send, Trash2, Wrench } from "lucide-react";
import { Button } from "@/react-app/components/ui/button";
import { Textarea } from "@/react-app/components/ui/textarea";
import { useChat } from "@/react-app/hooks/useChat";
import { format } from "date-fns";

const suggestions = [
  "Help me retire by 45",
  "Should I choose old or new tax regime?",
  "Analyse my mutual fund portfolio",
  "How much life insurance do I need?",
];

export default function ChatPage() {
  const [message, setMessage] = useState("");
  const {
    sessions,
    activeSession,
    setSessionId,
    sendMessage,
    isLoading,
    newChat,
    reset,
    deleteSession,
  } = useChat();

  const charCount = message.length;
  const canSend = message.trim().length > 0 && charCount <= 1000;

  const handleSend = async () => {
    if (!canSend) return;
    await sendMessage(message.trim());
    setMessage("");
  };

  const sortedSessions = useMemo(() => [...sessions].sort((a, b) => b.date.localeCompare(a.date)), [sessions]);

  return (
    <div className="grid min-h-[70vh] gap-4 lg:grid-cols-[280px,1fr]">
      <aside className="hidden rounded-xl border bg-card lg:block">
        <div className="border-b p-3">
          <Button className="w-full" onClick={newChat}><Plus className="mr-2 h-4 w-4" />New Chat</Button>
        </div>
        <div className="space-y-1 p-2">
          {sortedSessions.map((session) => (
            <div key={session.session_id} className="flex items-start gap-2 rounded-lg border p-2">
              <button className="flex-1 text-left" onClick={() => setSessionId(session.session_id)}>
                <p className="truncate text-sm font-medium">{session.title || "New Chat"}</p>
                <p className="text-xs text-muted-foreground">{format(new Date(session.date), "dd MMM yyyy")}</p>
              </button>
              <button onClick={() => deleteSession(session.session_id)} aria-label="Delete session"><Trash2 className="h-4 w-4 text-muted-foreground" /></button>
            </div>
          ))}
        </div>
      </aside>

      <section className="flex min-h-[70vh] flex-col rounded-xl border bg-card">
        <div className="border-b p-3 flex items-center justify-between">
          <h1 className="font-semibold">AI Mentor Chat</h1>
          <Button variant="outline" onClick={reset}>Reset</Button>
        </div>

        <div className="flex-1 space-y-3 overflow-y-auto p-4">
          {activeSession.messages.length === 0 ? (
            <div className="space-y-3 rounded-lg border border-dashed p-4">
              <p className="text-sm text-muted-foreground">Try one of these prompts:</p>
              <div className="flex flex-wrap gap-2">
                {suggestions.map((suggestion) => (
                  <button key={suggestion} className="rounded-full border px-3 py-1 text-sm" onClick={() => setMessage(suggestion)}>{suggestion}</button>
                ))}
              </div>
            </div>
          ) : null}

          {activeSession.messages.map((msg) => (
            <div key={msg.id} className={`max-w-3xl ${msg.role === "user" ? "ml-auto" : ""}`}>
              {msg.role === "tool" ? (
                <details className="rounded-lg border bg-muted/20 p-3">
                  <summary className="cursor-pointer font-medium flex items-center gap-2"><Wrench className="h-4 w-4" /> {msg.tool_name || "Tool invocation"}</summary>
                  <pre className="mt-2 overflow-x-auto rounded bg-background p-2 text-xs">{JSON.stringify(msg.tool_inputs ?? {}, null, 2)}</pre>
                  {msg.tool_link ? <a className="mt-2 inline-block text-sm text-emerald" href={msg.tool_link}>View Full Result →</a> : null}
                </details>
              ) : (
                <div className={`rounded-xl p-3 text-sm ${msg.role === "user" ? "bg-navy text-white" : "border bg-white"}`}>
                  <p className="whitespace-pre-wrap">{msg.content}</p>
                  {msg.role === "assistant" ? (
                    <button className="mt-2 inline-flex items-center gap-1 text-xs text-muted-foreground" onClick={() => navigator.clipboard.writeText(msg.content)}>
                      <Copy className="h-3 w-3" /> Copy
                    </button>
                  ) : null}
                </div>
              )}
            </div>
          ))}

          {isLoading ? (
            <div className="max-w-md rounded-xl border bg-white p-3">
              <div className="flex gap-1">
                <span className="h-2 w-2 animate-bounce rounded-full bg-muted-foreground [animation-delay:-0.3s]" />
                <span className="h-2 w-2 animate-bounce rounded-full bg-muted-foreground [animation-delay:-0.15s]" />
                <span className="h-2 w-2 animate-bounce rounded-full bg-muted-foreground" />
              </div>
            </div>
          ) : null}
        </div>

        <div className="border-t p-3">
          <div className="rounded-xl border p-2">
            <Textarea
              value={message}
              onChange={(event) => {
                if (event.target.value.split("\n").length <= 4) setMessage(event.target.value);
              }}
              placeholder="Ask your financial question..."
              className="min-h-[64px] resize-none border-0 focus-visible:ring-0"
            />
            <div className="mt-2 flex items-center justify-between">
              <span className={`text-xs ${charCount > 1000 ? "text-red-500" : "text-muted-foreground"}`}>{charCount}/1000</span>
              <div className="flex gap-2">
                <Button variant="outline" disabled>Attach</Button>
                <Button onClick={handleSend} disabled={!canSend || isLoading}><Send className="mr-1 h-4 w-4" />Send</Button>
              </div>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
