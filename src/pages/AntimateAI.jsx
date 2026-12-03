/* =========================================================
   ANTIMATE AI — v5 (image pairing, lightbox, reasoning)
   FULL FIXED VERSION
   Fixes:
   1. Reasoning appears on the LEFT, actions on the RIGHT.
   2. Sidebar CLOSED by default on first load.
   3. Fully responsive down to 320px (phones, small phones, tablets).
   4. LIGHT mode is the default.
   ========================================================= */

import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import "./AntimateApp.css";

const API_URL =
  import.meta.env.VITE_API_URL ||
  "https://brooder-backend.onrender.com";

const STORAGE_KEYS = {
  THEME: "antimate.theme",
  TOKEN: "token",
};

const IS_BROWSER = typeof window !== "undefined";

function readStoredTheme() {
  if (!IS_BROWSER) return "light";
  try {
    const value = window.localStorage.getItem(STORAGE_KEYS.THEME);
    return value === "dark" ? "dark" : "light";
  } catch {
    return "light";
  }
}

function readStoredToken() {
  if (!IS_BROWSER) return "";
  try {
    return window.localStorage.getItem(STORAGE_KEYS.TOKEN) || "";
  } catch {
    return "";
  }
}

/* =========================================================
   ICONS (inline, no external deps)
   ========================================================= */
const Icon = {
  Menu: () => (
    <svg viewBox="0 0 24 24" width="16" height="16" fill="none"
      stroke="currentColor" strokeWidth="2" strokeLinecap="round">
      <path d="M4 6h16M4 12h16M4 18h16" />
    </svg>
  ),
  Close: () => (
    <svg viewBox="0 0 24 24" width="16" height="16" fill="none"
      stroke="currentColor" strokeWidth="2" strokeLinecap="round">
      <path d="M6 6l12 12M18 6L6 18" />
    </svg>
  ),
  Plus: () => (
    <svg viewBox="0 0 24 24" width="14" height="14" fill="none"
      stroke="currentColor" strokeWidth="2" strokeLinecap="round">
      <path d="M12 5v14M5 12h14" />
    </svg>
  ),
  Pin: () => (
    <svg viewBox="0 0 24 24" width="9" height="9" fill="currentColor">
      <path d="M12 2l2.5 6.5L21 9l-5 4.5L17.5 22 12 18l-5.5 4L8 13.5 3 9l6.5-.5z" />
    </svg>
  ),
  More: () => (
    <svg viewBox="0 0 24 24" width="14" height="14" fill="currentColor">
      <circle cx="5" cy="12" r="1.6" />
      <circle cx="12" cy="12" r="1.6" />
      <circle cx="19" cy="12" r="1.6" />
    </svg>
  ),
  Check: () => (
    <svg viewBox="0 0 24 24" width="12" height="12" fill="none"
      stroke="currentColor" strokeWidth="2.5" strokeLinecap="round"
      strokeLinejoin="round">
      <path d="M4 12l5 5L20 6" />
    </svg>
  ),
  Copy: () => (
    <svg viewBox="0 0 24 24" width="14" height="14" fill="none"
      stroke="currentColor" strokeWidth="2" strokeLinecap="round"
      strokeLinejoin="round">
      <rect x="9" y="9" width="12" height="12" rx="2" />
      <path d="M5 15V5a2 2 0 0 1 2-2h10" />
    </svg>
  ),
  ThumbsUp: () => (
    <svg viewBox="0 0 24 24" width="14" height="14" fill="none"
      stroke="currentColor" strokeWidth="2" strokeLinecap="round"
      strokeLinejoin="round">
      <path d="M7 10v10" />
      <path d="M15 5l-3 5h6l-2 10H7V10l3-5z" />
    </svg>
  ),
  ThumbsDown: () => (
    <svg viewBox="0 0 24 24" width="14" height="14" fill="none"
      stroke="currentColor" strokeWidth="2" strokeLinecap="round"
      strokeLinejoin="round">
      <path d="M17 14V4" />
      <path d="M9 19l3-5H6l2-10h9v10l-3 5z" />
    </svg>
  ),
  Edit: () => (
    <svg viewBox="0 0 24 24" width="14" height="14" fill="none"
      stroke="currentColor" strokeWidth="2" strokeLinecap="round"
      strokeLinejoin="round">
      <path d="M12 20h9" />
      <path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4 12.5-12.5z" />
    </svg>
  ),
  Send: () => (
    <svg viewBox="0 0 24 24" width="16" height="16" fill="none"
      stroke="currentColor" strokeWidth="2.2" strokeLinecap="round"
      strokeLinejoin="round">
      <path d="M22 2L11 13" />
      <path d="M22 2l-7 20-4-9-9-4 20-7z" />
    </svg>
  ),
  Stop: () => (
    <svg viewBox="0 0 24 24" width="14" height="14" fill="currentColor">
      <rect x="6" y="6" width="12" height="12" rx="2" />
    </svg>
  ),
  Mic: () => (
    <svg viewBox="0 0 24 24" width="14" height="14" fill="none"
      stroke="currentColor" strokeWidth="2" strokeLinecap="round"
      strokeLinejoin="round">
      <rect x="9" y="3" width="6" height="12" rx="3" />
      <path d="M5 11a7 7 0 0 0 14 0" />
      <path d="M12 18v3" />
    </svg>
  ),
  Share: () => (
    <svg viewBox="0 0 24 24" width="14" height="14" fill="none"
      stroke="currentColor" strokeWidth="2" strokeLinecap="round"
      strokeLinejoin="round">
      <circle cx="18" cy="5" r="3" />
      <circle cx="6" cy="12" r="3" />
      <circle cx="18" cy="19" r="3" />
      <path d="M8.6 13.5l6.8 4M15.4 6.5l-6.8 4" />
    </svg>
  ),
  Sun: () => (
    <svg viewBox="0 0 24 24" width="14" height="14" fill="none"
      stroke="currentColor" strokeWidth="2" strokeLinecap="round"
      strokeLinejoin="round">
      <circle cx="12" cy="12" r="4" />
      <path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4" />
    </svg>
  ),
  Moon: () => (
    <svg viewBox="0 0 24 24" width="14" height="14" fill="none"
      stroke="currentColor" strokeWidth="2" strokeLinecap="round"
      strokeLinejoin="round">
      <path d="M21 12.8A9 9 0 1 1 11.2 3a7 7 0 0 0 9.8 9.8z" />
    </svg>
  ),
};

/* =========================================================
   HELPERS
   ========================================================= */
function relativeTime(value) {
  if (!value) return "";
  const then = new Date(value).getTime();
  if (!Number.isFinite(then)) return "";
  const diff = Math.max(0, Date.now() - then);
  const minutes = Math.floor(diff / 60000);
  if (minutes < 1) return "just now";
  if (minutes < 60) return `${minutes}m ago`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours}h ago`;
  const days = Math.floor(hours / 24);
  return `${days}d ago`;
}

function truncate(value, max = 32) {
  const text = String(value ?? "").trim();
  if (text.length <= max) return text;
  return text.slice(0, max - 1) + "…";
}

/* =========================================================
   MAIN COMPONENT
   ========================================================= */
export default function AntimateApp() {
  // 4. LIGHT mode is the default. Only `dark` overrides it.
  const [theme, setTheme] = useState(() => readStoredTheme());
  const isDark = theme === "dark";

  // 2. Sidebar starts CLOSED. No effect opens it.
  const [sidebarOpen, setSidebarOpen] = useState(false);

  const [conversations, setConversations] = useState([]);
  const [activeId, setActiveId] = useState(null);
  const [messages, setMessages] = useState([]);
  const [draft, setDraft] = useState("");
  const [sending, setSending] = useState(false);
  const [error, setError] = useState("");
  const [deepThinking, setDeepThinking] = useState(false);
  const [language, setLanguage] = useState("English");
  const [lightbox, setLightbox] = useState(null);
  const [elapsed, setElapsed] = useState(0);
  const [openMenuId, setOpenMenuId] = useState(null);
  const [renamingId, setRenamingId] = useState(null);
  const [renameValue, setRenameValue] = useState("");
  const [likedIds, setLikedIds] = useState(() => new Set());
  const [dislikedIds, setDislikedIds] = useState(() => new Set());
  const [micActive, setMicActive] = useState(false);

  const scrollRef = useRef(null);
  const textareaRef = useRef(null);
  const abortRef = useRef(null);
  const recognitionRef = useRef(null);
  const startedAtRef = useRef(0);

  const token = useMemo(() => readStoredToken(), []);

  /* -------- theme persistence -------- */
  useEffect(() => {
    if (!IS_BROWSER) return;
    try {
      window.localStorage.setItem(STORAGE_KEYS.THEME, theme);
    } catch {
      /* ignore */
    }
  }, [theme]);

  /* -------- close sidebar on route/mobile reflow -------- */
  useEffect(() => {
    if (!IS_BROWSER) return;
    const onResize = () => {
      if (window.innerWidth < 820) {
        setSidebarOpen(false);
      }
    };
    window.addEventListener("resize", onResize);
    return () => window.removeEventListener("resize", onResize);
  }, []);

  /* -------- lock body scroll behind lightbox -------- */
  useEffect(() => {
    if (!IS_BROWSER) return;
    document.body.style.overflow = lightbox ? "hidden" : "";
    return () => {
      document.body.style.overflow = "";
    };
  }, [lightbox]);

  /* -------- autosize textarea -------- */
  useEffect(() => {
    const el = textareaRef.current;
    if (!el) return;
    el.style.height = "auto";
    el.style.height = Math.min(el.scrollHeight, 200) + "px";
  }, [draft]);

  /* -------- elapsed timer while sending -------- */
  useEffect(() => {
    if (!sending) {
      setElapsed(0);
      return;
    }
    startedAtRef.current = Date.now();
    const id = setInterval(() => {
      setElapsed(Math.floor((Date.now() - startedAtRef.current) / 1000));
    }, 500);
    return () => clearInterval(id);
  }, [sending]);

  /* -------- auto-scroll on new content -------- */
  useEffect(() => {
    const el = scrollRef.current;
    if (!el) return;
    const nearBottom = el.scrollHeight - el.scrollTop - el.clientHeight < 160;
    if (nearBottom) {
      el.scrollTop = el.scrollHeight;
    }
  }, [messages]);

  /* -------- voice input (Web Speech API) -------- */
  const toggleMic = useCallback(() => {
    if (!IS_BROWSER) return;
    const SpeechRecognition =
      window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SpeechRecognition) {
      setError("Voice input is not available in this browser.");
      return;
    }
    if (micActive && recognitionRef.current) {
      try {
        recognitionRef.current.stop();
      } catch {
        /* ignore */
      }
      setMicActive(false);
      return;
    }
    const recognition = new SpeechRecognition();
    recognition.continuous = false;
    recognition.interimResults = true;
    recognition.lang =
      language === "Kinyarwanda" ? "rw-RW" : "en-US";

    recognition.onresult = (event) => {
      let transcript = "";
      for (let i = event.resultIndex; i < event.results.length; i++) {
        transcript += event.results[i][0].transcript;
      }
      setDraft((prev) => (prev ? prev + " " : "") + transcript.trim());
    };
    recognition.onerror = () => setMicActive(false);
    recognition.onend = () => setMicActive(false);

    recognitionRef.current = recognition;
    try {
      recognition.start();
      setMicActive(true);
    } catch {
      setError("Could not start voice input.");
    }
  }, [micActive, language]);

  /* -------- send message -------- */
  const send = useCallback(async () => {
    const text = draft.trim();
    if (!text || sending) return;

    setError("");
    setDraft("");
    setSending(true);
    setMessages((prev) => [
      ...prev,
      { id: `u-${Date.now()}`, role: "user", text, createdAt: new Date().toISOString() },
      { id: `a-${Date.now()}`, role: "assistant", text: "", createdAt: new Date().toISOString(), pending: true },
    ]);

    const controller = new AbortController();
    abortRef.current = controller;

    try {
      const response = await fetch(`${API_URL}/api/chat`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
        body: JSON.stringify({
          message: text,
          deep_thinking: deepThinking,
          language,
          memory_key: activeId || undefined,
        }),
        signal: controller.signal,
      });

      if (!response.ok || !response.body) {
        const data = await response.json().catch(() => ({}));
        throw new Error(data.message || `Request failed (${response.status})`);
      }

      const reader = response.body.getReader();
      const decoder = new TextDecoder();
      let buffer = "";

      while (true) {
        const { value, done } = await reader.read();
        if (done) break;
        buffer += decoder.decode(value, { stream: true });
        setMessages((prev) => {
          const next = [...prev];
          const last = next[next.length - 1];
          if (last && last.role === "assistant") {
            next[next.length - 1] = { ...last, text: buffer };
          }
          return next;
        });
      }

      setMessages((prev) => {
        const next = [...prev];
        const last = next[next.length - 1];
        if (last && last.role === "assistant") {
          next[next.length - 1] = {
            ...last,
            pending: false,
            createdAt: new Date().toISOString(),
          };
        }
        return next;
      });
    } catch (err) {
      if (err.name === "AbortError") {
        setMessages((prev) => {
          const next = [...prev];
          const last = next[next.length - 1];
          if (last && last.role === "assistant") {
            next[next.length - 1] = {
              ...last,
              pending: false,
              text: last.text || "Generation stopped.",
            };
          }
          return next;
        });
      } else {
        setError(err.message || "Something went wrong.");
        setMessages((prev) => {
          const next = [...prev];
          const last = next[next.length - 1];
          if (last && last.role === "assistant" && !last.text) {
            next.pop();
          }
          return next;
        });
      }
    } finally {
      setSending(false);
      abortRef.current = null;
    }
  }, [draft, sending, activeId, token, deepThinking, language]);

  const stop = useCallback(() => {
    abortRef.current?.abort();
  }, []);

  /* -------- conversation helpers -------- */
  const newChat = useCallback(() => {
    setActiveId(null);
    setMessages([]);
    setDraft("");
    setError("");
    if (IS_BROWSER && window.innerWidth < 820) setSidebarOpen(false);
  }, []);

  const openConversation = useCallback((id) => {
    setActiveId(id);
    if (IS_BROWSER && window.innerWidth < 820) setSidebarOpen(false);
  }, []);

  const toggleLike = useCallback((id) => {
    setLikedIds((prev) => {
      const next = new Set(prev);
      next.has(id) ? next.delete(id) : next.add(id);
      return next;
    });
    setDislikedIds((prev) => {
      if (!prev.has(id)) return prev;
      const next = new Set(prev);
      next.delete(id);
      return next;
    });
  }, []);

  const toggleDislike = useCallback((id) => {
    setDislikedIds((prev) => {
      const next = new Set(prev);
      next.has(id) ? next.delete(id) : next.add(id);
      return next;
    });
    setLikedIds((prev) => {
      if (!prev.has(id)) return prev;
      const next = new Set(prev);
      next.delete(id);
      return next;
    });
  }, []);

  const copyMessage = useCallback(async (text) => {
    try {
      await navigator.clipboard.writeText(text);
    } catch {
      /* ignore */
    }
  }, []);

  /* -------- derived -------- */
  const hasMessages = messages.length > 0;
  const activeConversation =
    conversations.find((c) => c.id === activeId) || null;

  /* =========================================================
     RENDER
     ========================================================= */
  return (
    <div className={`antimate-app ${isDark ? "dark" : "light"}`}>
      {/* TOPBAR */}
      <div className="antimate-topbar">
        <div className="antimate-topbar-left">
          <button
            type="button"
            className="antimate-ghost-btn"
            aria-label={sidebarOpen ? "Close sidebar" : "Open sidebar"}
            aria-expanded={sidebarOpen}
            onClick={() => setSidebarOpen((v) => !v)}
          >
            {sidebarOpen ? <Icon.Close /> : <Icon.Menu />}
          </button>
          <div className="antimate-logo">
            <div className="antimate-logo-mark">A</div>
            <span className="antimate-logo-text">ANTIMATE</span>
          </div>
        </div>

        <div className="antimate-topbar-center">
          {activeConversation && (
            <span className="antimate-convo-name">
              {truncate(activeConversation.title, 44)}
            </span>
          )}
        </div>

        <div className="antimate-topbar-right">
          <button
            type="button"
            className="antimate-ghost-btn"
            aria-label={isDark ? "Switch to light mode" : "Switch to dark mode"}
            onClick={() => setTheme(isDark ? "light" : "dark")}
          >
            {isDark ? <Icon.Sun /> : <Icon.Moon />}
          </button>
          <button
            type="button"
            className="antimate-ghost-btn antimate-share"
            aria-label="Share conversation"
          >
            <Icon.Share />
            <span>Share</span>
          </button>
        </div>
      </div>

      {/* BODY */}
      <div className="antimate-body">
        {/* SIDEBAR */}
        <aside
          className={`antimate-sidebar ${sidebarOpen ? "open" : "closed"}`}
          aria-hidden={!sidebarOpen}
        >
          <button
            type="button"
            className="antimate-new-chat"
            onClick={newChat}
            disabled={sending}
          >
            <Icon.Plus />
            New chat
          </button>

          <div className="antimate-convo-list">
            {conversations.length === 0 ? (
              <div className="antimate-convo-empty">No conversations yet</div>
            ) : (
              conversations.map((c) => (
                <div
                  key={c.id}
                  className={`antimate-convo-row ${
                    c.id === activeId ? "active" : ""
                  }`}
                >
                  {renamingId === c.id ? (
                    <form
                      className="antimate-rename"
                      onSubmit={(e) => {
                        e.preventDefault();
                        setConversations((prev) =>
                          prev.map((x) =>
                            x.id === c.id
                              ? { ...x, title: renameValue || x.title }
                              : x
                          )
                        );
                        setRenamingId(null);
                        setRenameValue("");
                      }}
                    >
                      <input
                        autoFocus
                        value={renameValue}
                        onChange={(e) => setRenameValue(e.target.value)}
                        onBlur={() => setRenamingId(null)}
                      />
                      <button type="submit" aria-label="Confirm">
                        <Icon.Check />
                      </button>
                    </form>
                  ) : (
                    <>
                      <button
                        type="button"
                        className="antimate-convo-item"
                        onClick={() => openConversation(c.id)}
                        disabled={sending}
                      >
                        {c.pinned && (
                          <span className="antimate-pin">
                            <Icon.Pin />
                          </span>
                        )}
                        <span className="antimate-convo-title">
                          {truncate(c.title, 26)}
                        </span>
                      </button>
                      <div className="antimate-convo-menu-wrap">
                        <button
                          type="button"
                          className="antimate-convo-menu-btn"
                          aria-haspopup="true"
                          aria-expanded={openMenuId === c.id}
                          onClick={() =>
                            setOpenMenuId((v) => (v === c.id ? null : c.id))
                          }
                        >
                          <Icon.More />
                        </button>
                        {openMenuId === c.id && (
                          <div className="antimate-convo-menu" role="menu">
                            <button
                              type="button"
                              onClick={() => {
                                setRenamingId(c.id);
                                setRenameValue(c.title);
                                setOpenMenuId(null);
                              }}
                            >
                              Rename
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                setConversations((prev) =>
                                  prev.map((x) =>
                                    x.id === c.id
                                      ? { ...x, pinned: !x.pinned }
                                      : x
                                  )
                                );
                                setOpenMenuId(null);
                              }}
                            >
                              {c.pinned ? "Unpin" : "Pin"}
                            </button>
                            <button
                              type="button"
                              className="danger"
                              onClick={() => {
                                setConversations((prev) =>
                                  prev.filter((x) => x.id !== c.id)
                                );
                                if (activeId === c.id) newChat();
                                setOpenMenuId(null);
                              }}
                            >
                              Delete
                            </button>
                          </div>
                        )}
                      </div>
                    </>
                  )}
                </div>
              ))
            )}
          </div>

          <div className="antimate-sidebar-foot">
            <div className="antimate-user">
              <div className="antimate-user-avatar">A</div>
              <span className="antimate-user-label">Guest</span>
            </div>
          </div>
        </aside>

        {/* MAIN */}
        <main className="antimate-main">
          <div className="antimate-scroll" ref={scrollRef}>
            {!hasMessages ? (
              <div className="antimate-welcome">
                <h1 className="antimate-welcome-title">Hello, I'm ANTIMATE</h1>
                <p className="antimate-welcome-sub">
                  Ask me anything. I can search the web, find images, read pages,
                  calculate and more.
                </p>
              </div>
            ) : (
              <div className="antimate-stream">
                {messages.map((m) => (
                  <Turn
                    key={m.id}
                    message={m}
                    isDark={isDark}
                    sending={sending}
                    elapsed={elapsed}
                    liked={likedIds.has(m.id)}
                    disliked={dislikedIds.has(m.id)}
                    onLike={() => toggleLike(m.id)}
                    onDislike={() => toggleDislike(m.id)}
                    onCopy={() => copyMessage(m.text)}
                    onLightbox={setLightbox}
                  />
                ))}
              </div>
            )}
          </div>

          <div className="antimate-composer-wrap">
            {error && (
              <div className="antimate-error" role="alert">
                <span>{error}</span>
                <button type="button" onClick={() => setError("")}>
                  <Icon.Close />
                </button>
              </div>
            )}

            <div className="antimate-composer">
              <textarea
                ref={textareaRef}
                value={draft}
                onChange={(e) => setDraft(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter" && !e.shiftKey) {
                    e.preventDefault();
                    send();
                  }
                }}
                placeholder="Message ANTIMATE…"
                rows={1}
                disabled={sending}
              />

              <div className="antimate-composer-row">
                <button
                  type="button"
                  className={`antimate-chip ${
                    deepThinking ? "on" : ""
                  }`}
                  onClick={() => setDeepThinking((v) => !v)}
                  disabled={sending}
                  aria-pressed={deepThinking}
                >
                  Deep thinking
                </button>

                <button
                  type="button"
                  className={`antimate-ghost-btn antimate-mic ${
                    micActive ? "listening" : ""
                  }`}
                  onClick={toggleMic}
                  aria-pressed={micActive}
                  aria-label="Voice input"
                  disabled={sending}
                >
                  <Icon.Mic />
                </button>

                <div className="antimate-composer-meta">
                  {sending && (
                    <span className="antimate-inline-status">
                      Thinking · {elapsed}s
                    </span>
                  )}
                  <select
                    className="antimate-select"
                    value={language}
                    onChange={(e) => setLanguage(e.target.value)}
                    disabled={sending}
                  >
                    <option value="English">English</option>
                    <option value="Kinyarwanda">Kinyarwanda</option>
                  </select>
                </div>

                {sending ? (
                  <button
                    type="button"
                    className="antimate-send antimate-stop"
                    onClick={stop}
                    aria-label="Stop generation"
                  >
                    <Icon.Stop />
                  </button>
                ) : (
                  <button
                    type="button"
                    className="antimate-send"
                    onClick={send}
                    disabled={!draft.trim()}
                    aria-label="Send message"
                  >
                    <Icon.Send />
                  </button>
                )}
              </div>
            </div>

            <div className="antimate-hint">
              ANTIMATE can make mistakes. Verify important information.
            </div>
          </div>
        </main>
      </div>

      {/* LIGHTBOX */}
      {lightbox && (
        <div
          className="antimate-image-lightbox"
          role="dialog"
          aria-modal="true"
          onClick={() => setLightbox(null)}
        >
          <button
            type="button"
            className="antimate-image-lightbox-close"
            aria-label="Close image"
            onClick={(e) => {
              e.stopPropagation();
              setLightbox(null);
            }}
          >
            ×
          </button>
          <img src={lightbox} alt="" onClick={(e) => e.stopPropagation()} />
        </div>
      )}
    </div>
  );
}

/* =========================================================
   TURN (one user/assistant pair row)
   ========================================================= */
function Turn({
  message,
  sending,
  elapsed,
  liked,
  disliked,
  onLike,
  onDislike,
  onCopy,
  onLightbox,
}) {
  if (message.role === "user") {
    return (
      <div className="antimate-turn user">
        <div className="antimate-user-row">
          <p className="antimate-user-text">{message.text}</p>
        </div>
      </div>
    );
  }

  const showReasoning = Boolean(message.reasoning);

  return (
    <div className="antimate-turn assistant">
      <div className="antimate-answer">
        {message.pending && !message.text && (
          <div className="antimate-answer-meta">
            <span className="antimate-answer-status">
              <span className="antimate-dot" />
              Analyzing
              {elapsed > 0 && (
                <span className="antimate-elapsed">· {elapsed}s</span>
              )}
            </span>
          </div>
        )}

        {message.text && (
          <div className="antimate-assistant-text">
            <span className="antimate-text-segment">{message.text}</span>
            {message.pending && <span className="antimate-caret" />}
          </div>
        )}

        {/* 1. REASONING ON THE LEFT, ACTIONS ON THE RIGHT */}
        <div className="antimate-answer-footer">
          <div className="antimate-tool-left">
            {showReasoning ? (
              <details className="antimate-tool-text">
                <summary>Reasoning</summary>
                <pre>{message.reasoning}</pre>
              </details>
            ) : (
              <details className="antimate-tool-text antimate-details">
                <summary>Tool activity</summary>
                <p>No tools were executed for this response.</p>
              </details>
            )}
          </div>

          <div className="antimate-answer-actions">
            <button
              type="button"
              className="antimate-ghost-btn"
              aria-label="Copy"
              onClick={onCopy}
            >
              <Icon.Copy />
            </button>
            <button
              type="button"
              className={`antimate-ghost-btn ${liked ? "liked" : ""}`}
              aria-label="Like"
              onClick={onLike}
            >
              <Icon.ThumbsUp />
            </button>
            <button
              type="button"
              className={`antimate-ghost-btn ${disliked ? "liked" : ""}`}
              aria-label="Dislike"
              onClick={onDislike}
            >
              <Icon.ThumbsDown />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}