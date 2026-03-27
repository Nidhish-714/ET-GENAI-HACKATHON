import { useMemo, useState } from "react";
import { useMutation } from "@tanstack/react-query";
import { post } from "@/react-app/api/client";
import type { ChatMessage, ChatRequest, ChatResponse } from "@/shared/types";

const SESSION_KEY = "chat:sessionId";
const HISTORY_KEY = "chat:sessions";

export interface ChatSession {
  session_id: string;
  title: string;
  date: string;
  messages: ChatMessage[];
}

const uid = () => `${Date.now()}-${Math.random().toString(36).slice(2)}`;

function loadSessions(): ChatSession[] {
  try {
    return JSON.parse(localStorage.getItem(HISTORY_KEY) || "[]") as ChatSession[];
  } catch {
    return [];
  }
}

function saveSessions(sessions: ChatSession[]) {
  localStorage.setItem(HISTORY_KEY, JSON.stringify(sessions.slice(0, 10).map((s) => ({ ...s, messages: s.messages.slice(-50) }))));
}

export function useChat() {
  const [sessions, setSessions] = useState<ChatSession[]>(() => loadSessions());
  const [sessionId, setSessionId] = useState(() => localStorage.getItem(SESSION_KEY) || uid());
  const activeSession = useMemo(
    () => sessions.find((s) => s.session_id === sessionId) || { session_id: sessionId, title: "New Chat", date: new Date().toISOString(), messages: [] },
    [sessions, sessionId]
  );

  const mutation = useMutation({
    mutationFn: (payload: ChatRequest) => post<ChatResponse>("/api/chat", payload),
    onSuccess: (response) => {
      setSessions((prev) => {
        const next = [...prev];
        const idx = next.findIndex((s) => s.session_id === response.session_id);
        if (idx === -1) {
          next.unshift({
            session_id: response.session_id,
            title: response.message.content.slice(0, 32),
            date: new Date().toISOString(),
            messages: [response.message],
          });
        } else {
          next[idx] = {
            ...next[idx],
            messages: [...next[idx].messages, response.message].slice(-50),
            date: new Date().toISOString(),
          };
        }
        saveSessions(next);
        return next;
      });
    },
  });

  const sendMessage = async (content: string) => {
    const userMessage: ChatMessage = {
      id: uid(),
      role: "user",
      content,
      timestamp: new Date().toISOString(),
    };

    setSessions((prev) => {
      const next = [...prev];
      const idx = next.findIndex((s) => s.session_id === sessionId);
      if (idx === -1) {
        next.unshift({
          session_id: sessionId,
          title: content.slice(0, 32),
          date: new Date().toISOString(),
          messages: [userMessage],
        });
      } else {
        next[idx] = {
          ...next[idx],
          messages: [...next[idx].messages, userMessage].slice(-50),
          date: new Date().toISOString(),
        };
      }
      saveSessions(next);
      return next;
    });

    await mutation.mutateAsync({ session_id: sessionId, message: content });
  };

  const newChat = () => {
    const id = uid();
    setSessionId(id);
    localStorage.setItem(SESSION_KEY, id);
  };

  const reset = () => {
    void post<{ message: string }>(`/api/reset/${sessionId}`).catch(() => undefined);
    localStorage.removeItem(SESSION_KEY);
    localStorage.removeItem(HISTORY_KEY);
    const id = uid();
    setSessionId(id);
    setSessions([]);
  };

  const deleteSession = (id: string) => {
    setSessions((prev) => {
      const next = prev.filter((s) => s.session_id !== id);
      saveSessions(next);
      return next;
    });
    if (id === sessionId) {
      newChat();
    }
  };

  return {
    sessionId,
    setSessionId,
    sessions,
    activeSession,
    sendMessage,
    isLoading: mutation.isPending,
    newChat,
    reset,
    deleteSession,
  };
}
