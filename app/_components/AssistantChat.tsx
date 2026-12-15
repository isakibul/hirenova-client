"use client";

import { useAuth } from "@components/auth/AuthProvider";
import {
  playOpenSound,
  playReceiveSound,
  playSendSound,
  playTypingTick,
} from "@lib/assistantSounds";
import { requestJson } from "@lib/clientApi";
import { getApiMessage } from "@lib/ui";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import Icon from "./Icon";
import LoadingCircle from "./LoadingCircle";

const CHAT_STORAGE_KEY = "hirenova-novi-chat";
const SOUND_STORAGE_KEY = "hirenova-novi-sound";

function readSoundPreference() {
  if (typeof window === "undefined") {
    return true;
  }

  try {
    return window.localStorage.getItem(SOUND_STORAGE_KEY) !== "off";
  } catch {
    return true;
  }
}

function SoundIcon({ muted }) {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      className="h-4 w-4"
    >
      <path d="M11 5 6 9H2v6h4l5 4V5Z" />
      {muted ? (
        <>
          <path d="m22 9-6 6" />
          <path d="m16 9 6 6" />
        </>
      ) : (
        <>
          <path d="M15.5 8.5a5 5 0 0 1 0 7" />
          <path d="M18.5 5.5a9 9 0 0 1 0 13" />
        </>
      )}
    </svg>
  );
}

const welcomeMessage = {
  role: "assistant",
  content:
    "Hi, I'm Novi! Ask me about jobs, AI Smart Match, profile & resume tips, cover letters, interview prep, or admin workflows.",
};

const pageAssistantGuides = [
  {
    match: (path) => path === "/jobs",
    title: "Browse Jobs",
    actions: ["Search jobs", "Filter by role", "AI Smart Match"],
    prompts: ["Find remote jobs for me", "How does AI Smart Match work?"],
  },
  {
    match: (path) => /^\/jobs\/[^/]+$/.test(path),
    title: "Job Details",
    actions: ["Fit check", "Cover letter", "Interview prep"],
    prompts: [
      "Am I a good fit for this job?",
      "Draft a cover letter for this job",
      "Give me 5 interview questions for this role",
    ],
  },
  {
    match: (path) => path === "/profile",
    title: "Profile",
    actions: ["Preferred role", "Skills & resume", "Parse resume"],
    prompts: ["Review my profile readiness", "How do I parse my resume?"],
  },
  {
    match: (path) => path === "/dashboard",
    title: "Dashboard",
    actions: ["View metrics", "Quick shortcuts", "Pending reviews"],
    prompts: ["Any pending approvals?", "Summarize platform activity"],
  },
  {
    match: (path) => path === "/manage-jobs",
    title: "Manage Jobs",
    actions: [
      "Create job",
      "Edit job",
      "Review applicants",
      "Approve or decline",
      "View history",
    ],
    links: [
      { label: "Pending jobs", href: "/manage-jobs?approval_status=pending" },
      { label: "System monitor", href: "/system-monitor" },
    ],
    prompts: ["Draft a job description", "How do approvals work?"],
  },
  {
    match: (path) => /^\/manage-jobs\/[^/]+\/applications$/.test(path),
    title: "Job Applicants",
    actions: ["Review applicants", "Update application status"],
    prompts: ["How do I update an applicant?", "What do statuses mean?"],
  },
  {
    match: (path) => path === "/manage-users",
    title: "Manage Users",
    actions: ["Create user", "Change role", "Suspend or activate", "Delete user"],
    prompts: ["How do role changes work?", "Why is a user action disabled?"],
  },
  {
    match: (path) => path === "/candidates",
    title: "Candidates",
    actions: ["Search candidates", "Open profile", "Start conversation"],
    prompts: ["How do I contact a candidate?", "Who appears here?"],
  },
  {
    match: (path) => path === "/manage-newsletter",
    title: "Manage Newsletter",
    actions: ["Search subscribers", "Filter statuses", "Delete subscriber"],
    links: [{ label: "Email delivery", href: "/system-monitor" }],
    prompts: ["Where do subscribers come from?", "How do I remove a subscriber?"],
  },
  {
    match: (path) => path === "/system-monitor",
    title: "System Monitor",
    actions: ["Review alerts", "Filter audit logs", "Filter email events"],
    links: [
      { label: "Failed emails", href: "/system-monitor" },
      { label: "Audit logs", href: "/system-monitor" },
    ],
    prompts: ["Show me failed email events", "What should I check first?"],
  },
  {
    match: (path) => path === "/messages",
    title: "Messages",
    actions: ["Select conversation", "Send message", "Delete conversation"],
    prompts: ["How do conversations work?", "Why can I not send a message?"],
  },
  {
    match: (path) => path === "/settings",
    title: "Settings",
    actions: ["Change preferences", "Export data", "Deactivate account"],
    prompts: ["How do I export my data?", "How do I deactivate my account?"],
  },
];

function getPageAssistantGuide(pathname) {
  return pageAssistantGuides.find((guide) => guide.match(pathname)) ?? null;
}

function renderAssistantContent(content) {
  const tokenRegex =
    /(\[[^\]]+\]\(\/[a-z0-9][^\s)]*\)|\*\*[^*]+\*\*|(?:^|\s)\/[a-z0-9][^\s,.)]*)/gi;
  const parts = String(content).split(tokenRegex);

  return parts.map((part, index) => {
    if (!part) {
      return null;
    }

    const mdLink = part.match(/^\[([^\]]+)\]\((\/[a-z0-9][^\s)]*)\)$/i);
    if (mdLink) {
      return (
        <Link
          key={`link-${index}`}
          href={mdLink[2]}
          className="site-accent font-semibold underline-offset-4 hover:underline"
        >
          {mdLink[1]}
        </Link>
      );
    }

    const boldMatch = part.match(/^\*\*([^*]+)\*\*$/);
    if (boldMatch) {
      return (
        <strong key={`bold-${index}`} className="font-semibold">
          {boldMatch[1]}
        </strong>
      );
    }

    const trimmed = part.trim();
    if (trimmed.startsWith("/")) {
      const leadingSpace = part.startsWith(" ") ? " " : "";
      return (
        <span key={`path-${index}`}>
          {leadingSpace}
          <Link
            href={trimmed}
            className="site-accent font-semibold underline-offset-4 hover:underline"
          >
            {trimmed}
          </Link>
        </span>
      );
    }

    return part;
  });
}

function ChatBubble({ message }) {
  const isUser = message.role === "user";

  return (
    <div className={`flex ${isUser ? "justify-end" : "justify-start"}`}>
      <div
        className={`max-w-[85%] whitespace-pre-wrap break-words rounded-lg px-3 py-2 text-sm leading-6 ${
          isUser
            ? "site-button"
            : "site-border site-panel border text-[var(--site-fg)]"
        }`}
      >
        {isUser ? message.content : renderAssistantContent(message.content)}
      </div>
    </div>
  );
}

function readStoredMessages() {
  if (typeof window === "undefined") {
    return null;
  }

  try {
    const raw = window.sessionStorage.getItem(CHAT_STORAGE_KEY);
    if (!raw) {
      return null;
    }

    const parsed = JSON.parse(raw);
    if (Array.isArray(parsed) && parsed.length > 0) {
      return parsed.filter(
        (item) =>
          item &&
          (item.role === "user" || item.role === "assistant") &&
          typeof item.content === "string",
      );
    }
  } catch {
    // Ignore storage read failures
  }

  return null;
}

export default function AssistantChat() {
  const pathname = usePathname();
  const { isAuthenticated, user } = useAuth();
  const [isOpen, setIsOpen] = useState(false);
  const [soundEnabled, setSoundEnabled] = useState(() => readSoundPreference());
  const soundEnabledRef = useRef(soundEnabled);
  const [messages, setMessages] = useState(
    () => readStoredMessages() ?? [welcomeMessage],
  );
  const [typingReply, setTypingReply] = useState(null);
  const [input, setInput] = useState("");
  const [error, setError] = useState("");
  const [isSending, setIsSending] = useState(false);
  const messagesEndRef = useRef(null);
  const typingTimerRef = useRef(null);
  const isTyping = isSending || Boolean(typingReply);
  const isMessagesPage = pathname === "/messages";
  const pageGuide = getPageAssistantGuide(pathname);
  const userHasSkills = Array.isArray(user?.skills) && user.skills.length > 0;
  const quickPrompts = (() => {
    const base = pageGuide?.prompts ? [...pageGuide.prompts] : [];
    if (isAuthenticated && !userHasSkills && pathname === "/jobs") {
      return ["How do I unlock AI Match?", ...base.slice(0, 1)];
    }
    return base;
  })();

  useEffect(() => {
    if (typeof window === "undefined") {
      return;
    }

    try {
      window.sessionStorage.setItem(
        CHAT_STORAGE_KEY,
        JSON.stringify(messages.slice(-20)),
      );
    } catch {
      // Ignore storage write failures
    }
  }, [messages]);

  useEffect(() => {
    soundEnabledRef.current = soundEnabled;
    if (typeof window === "undefined") {
      return;
    }

    try {
      window.localStorage.setItem(
        SOUND_STORAGE_KEY,
        soundEnabled ? "on" : "off",
      );
    } catch {
      // Ignore storage write failures
    }
  }, [soundEnabled]);

  useEffect(() => {
    return () => {
      if (typingTimerRef.current) {
        window.clearInterval(typingTimerRef.current);
      }
    };
  }, []);

  useEffect(() => {
    if (!isOpen) {
      return;
    }

    messagesEndRef.current?.scrollIntoView({ block: "end" });
  }, [isOpen, messages, typingReply, isSending]);

  function startTypewriterReply(fullText) {
    if (typingTimerRef.current) {
      window.clearInterval(typingTimerRef.current);
      typingTimerRef.current = null;
    }

    const safeText = fullText || "I could not generate an answer right now.";
    const step = safeText.length > 260 ? 5 : safeText.length > 120 ? 3 : 2;
    let cursor = 0;
    let lastTickAt = 0;

    setTypingReply("");

    typingTimerRef.current = window.setInterval(() => {
      cursor = Math.min(safeText.length, cursor + step);
      setTypingReply(safeText.slice(0, cursor));

      const now = Date.now();
      if (soundEnabledRef.current && now - lastTickAt >= 85) {
        playTypingTick();
        lastTickAt = now;
      }

      if (cursor >= safeText.length) {
        if (typingTimerRef.current) {
          window.clearInterval(typingTimerRef.current);
          typingTimerRef.current = null;
        }
        setTypingReply(null);
        setMessages((current) => [
          ...current,
          {
            role: "assistant",
            content: safeText,
          },
        ]);
        if (soundEnabledRef.current) {
          playReceiveSound();
        }
      }
    }, 20);
  }

  if (isMessagesPage) {
    return null;
  }

  async function handleSubmit(event) {
    event.preventDefault();

    const nextInput = input.trim();

    if (!nextInput || isTyping) {
      return;
    }

    if (soundEnabledRef.current) {
      playSendSound();
    }

    const nextMessages = [
      ...messages,
      {
        role: "user",
        content: nextInput,
      },
    ];

    setMessages(nextMessages);
    setInput("");
    setError("");
    setIsSending(true);

    try {
      const body = await requestJson(
        "/assistant/chat",
        {
          method: "POST",
          body: JSON.stringify({
            messages: nextMessages
              .filter(
                (message, idx) =>
                  !(idx === 0 && message.content === welcomeMessage.content),
              )
              .slice(-8),
            context: {
              path: pathname,
              pageTitle: pageGuide?.title ?? "",
              visibleActions: pageGuide?.actions ?? [],
              visibleLinks: pageGuide?.links ?? [],
              role: user?.role ?? "",
              isAuthenticated,
            },
          }),
        },
        "Unable to reach Novi right now.",
      );
      const answer = body.data?.answer ?? getApiMessage(body, "");
      startTypewriterReply(answer);
    } catch (caughtError) {
      setError(
        caughtError instanceof Error
          ? caughtError.message
          : "Unable to reach Novi right now.",
      );
    } finally {
      setIsSending(false);
    }
  }

  return (
    <div className="fixed bottom-5 right-5 z-30">
      {isOpen ? (
        <section className="site-border site-card mb-3 flex h-[min(36rem,calc(100vh-7rem))] w-[min(24rem,calc(100vw-2rem))] flex-col overflow-hidden rounded-lg border">
          <div className="site-panel flex items-start justify-between gap-3 border-b border-[var(--site-border)] px-4 py-3">
            <div className="flex items-center gap-2.5">
              <span className="site-badge inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg">
                <Icon name="sparkles" />
              </span>
              <div>
                <div className="flex items-center gap-1.5">
                  <p className="text-sm font-semibold">Novi</p>
                  <span
                    className={`inline-block h-2 w-2 rounded-full bg-(--site-accent) ${
                      isTyping ? "animate-ping" : ""
                    }`}
                  />
                </div>
                <p className="site-muted text-xs">
                  {isTyping ? "Typing..." : "Your HireNova AI companion"}
                </p>
              </div>
            </div>
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => setSoundEnabled((current) => !current)}
                className="site-border site-field inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-md border"
                aria-label={soundEnabled ? "Mute assistant sounds" : "Unmute assistant sounds"}
                title={soundEnabled ? "Sound on" : "Sound muted"}
              >
                <SoundIcon muted={!soundEnabled} />
              </button>
              <button
                type="button"
                onClick={() => setIsOpen(false)}
                className="site-border site-field inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-md border"
                aria-label="Close assistant"
              >
                <Icon name="x" />
              </button>
            </div>
          </div>

          <div className="min-h-0 flex-1 space-y-3 overflow-y-auto p-4">
            {pageGuide ? (
              <div className="site-border site-panel rounded-lg border p-3">
                <p className="text-xs font-semibold">{pageGuide.title}</p>
                <div className="mt-2 flex flex-wrap gap-1.5">
                  {pageGuide.actions.slice(0, 5).map((action) => (
                    <span
                      key={action}
                      className="site-badge rounded px-2 py-1 text-[11px] font-semibold"
                    >
                      {action}
                    </span>
                  ))}
                </div>
                {pageGuide.links?.length ? (
                  <div className="mt-3 flex flex-wrap gap-1.5">
                    {pageGuide.links.map((link) => (
                      <Link
                        key={link.href}
                        href={link.href}
                        className="site-border site-field rounded px-2 py-1 text-[11px] font-semibold"
                      >
                        {link.label}
                      </Link>
                    ))}
                  </div>
                ) : null}
              </div>
            ) : null}
            {messages.map((message, index) => (
              <ChatBubble key={`${message.role}-${index}`} message={message} />
            ))}
            {typingReply !== null ? (
              <div className="flex justify-start">
                <div className="site-border site-panel max-w-[85%] whitespace-pre-wrap break-words rounded-lg border px-3 py-2 text-sm leading-6 text-[var(--site-fg)]">
                  {renderAssistantContent(typingReply)}
                  <span
                    aria-hidden="true"
                    className="ml-0.5 inline-block h-3.5 w-1.5 animate-pulse bg-(--site-accent) align-middle"
                  />
                </div>
              </div>
            ) : isSending ? (
              <div className="flex justify-start">
                <div
                  className="site-border site-panel flex items-center gap-2 rounded-lg border px-3 py-2.5 text-xs font-medium"
                  aria-live="polite"
                >
                  <span className="site-muted">Novi is typing</span>
                  <span className="inline-flex items-center gap-1" aria-hidden="true">
                    <span className="h-1.5 w-1.5 animate-bounce rounded-full bg-(--site-accent) [animation-delay:0ms]" />
                    <span className="h-1.5 w-1.5 animate-bounce rounded-full bg-(--site-accent) [animation-delay:150ms]" />
                    <span className="h-1.5 w-1.5 animate-bounce rounded-full bg-(--site-accent) [animation-delay:300ms]" />
                  </span>
                </div>
              </div>
            ) : null}
            <div ref={messagesEndRef} />
          </div>

          {error ? (
            <p className="site-danger mx-4 mb-3 rounded-md border px-3 py-2 text-xs">
              {error}
            </p>
          ) : null}

          <form
            onSubmit={handleSubmit}
            className="border-t border-[var(--site-border)] p-3"
          >
            {quickPrompts.length ? (
              <div className="mb-2 flex gap-2 overflow-x-auto pb-1">
                {quickPrompts.map((prompt) => (
                  <button
                    key={prompt}
                    type="button"
                    onClick={() => setInput(prompt)}
                    className="site-border site-field shrink-0 rounded-full border px-3 py-1.5 text-xs font-semibold"
                  >
                    {prompt}
                  </button>
                ))}
              </div>
            ) : null}
            <label htmlFor="assistant-message" className="sr-only">
              Ask Novi
            </label>
            <div className="flex gap-2">
              <input
                id="assistant-message"
                value={input}
                onChange={(event) => setInput(event.target.value)}
                className="site-field min-h-10 flex-1 rounded-md border px-3 text-sm focus:outline-none"
                placeholder="Ask Novi anything..."
                maxLength={900}
              />
              <button
                type="submit"
                disabled={isTyping || !input.trim()}
                className="site-button inline-flex min-h-10 min-w-16 items-center justify-center gap-2 rounded-md px-4 text-sm font-semibold disabled:opacity-70"
              >
                {isSending ? (
                  <LoadingCircle className="h-3.5 w-3.5" label="Sending" />
                ) : null}
                {isSending ? "Sending" : "Send"}
              </button>
            </div>
          </form>
        </section>
      ) : null}

      <button
        type="button"
        onClick={() => {
          setIsOpen((current) => {
            if (!current && soundEnabledRef.current) {
              playOpenSound();
            }
            return !current;
          });
        }}
        className="site-button inline-flex h-12 w-12 items-center justify-center rounded-full shadow-lg transition hover:-translate-y-0.5 active:translate-y-0"
        aria-expanded={isOpen}
        aria-label={isOpen ? "Close Novi" : "Chat with Novi"}
        title={isOpen ? "Close Novi" : "Ask Novi"}
      >
        <Icon name={isOpen ? "x" : "sparkles"} />
      </button>
    </div>
  );
}
