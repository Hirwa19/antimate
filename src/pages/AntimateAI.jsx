/* =========================================================
   src/pages/AntimateAI.jsx
   v8 — animated multi-colour logo, hover-to-show-sidebar-icon
   ========================================================= */

import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import "./AntimateAI.css";

const API_URL =
  import.meta.env.VITE_API_URL ||
  "https://brooder-backend.onrender.com";

const THEME_KEY = "antimate.theme";

function readTheme() {
  if (typeof window === "undefined") return "light";
  try {
    return window.localStorage.getItem(THEME_KEY) === "dark"
      ? "dark"
      : "light";
  } catch {
    return "light";
  }
}

/* =========================================================
   ICONS
   ========================================================= */
const Icon = {
  Close: () => (
    <svg viewBox="0 0 24 24" width="16" height="16" fill="none"
      stroke="currentColor" strokeWidth="2" strokeLinecap="round">
      <path d="M6 6l12 12M18 6L6 18" />
    </svg>
  ),
  Menu: () => (
    <svg viewBox="0 0 24 24" width="18" height="18" fill="none"
      stroke="currentColor" strokeWidth="2" strokeLinecap="round">
      <path d="M4 7h16M4 12h16M4 17h16" />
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
   ANIMATED MULTI-COLOUR LOGO
   ---------------------------------
   Two behaviours:
   - Idle: circular ring with 5 coloured segments flowing around it
     (indigo, yellow, green, pink, blue). Clicking the ring does
     nothing on its own — hover reveals the sidebar icon.
   - Hover (or keyboard focus): ring fades, sidebar icon (☰) appears.
     Clicking the icon toggles the sidebar.
   ========================================================= */
function AnimatedLogo({ sidebarOpen, onToggleSidebar }) {
  const [hovered, setHovered] = useState(false);

  return (
    <div
      className={`antimate-logo ${hovered ? "hovered" : ""}`}
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
      onFocus={() => setHovered(true)}
      onBlur={() => setHovered(false)}
    >
      {/* Ring (idle state) */}
      <svg
        className="antimate-logo-ring"
        viewBox="0 0 40 40"
        width="34"
        height="34"
        aria-hidden="true"
      >
        <defs>
          {/* Indigo → yellow → green → pink → blue → back */}
          <linearGradient id="antimate-rainbow" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%"   stopColor="#6366f1" />
            <stop offset="25%"  stopColor="#fbbf24" />
            <stop offset="50%"  stopColor="#22c55e" />
            <stop offset="75%"  stopColor="#ec4899" />
            <stop offset="100%" stopColor="#3b82f6" />
          </linearGradient>
          <linearGradient id="antimate-rainbow-2" x1="1" y1="0" x2="0" y2="1">
            <stop offset="0%"   stopColor="#3b82f6" />
            <stop offset="50%"  stopColor="#ec4899" />
            <stop offset="100%" stopColor="#6366f1" />
          </linearGradient>
        </defs>
        <circle
          cx="20" cy="20" r="16"
          fill="none"
          stroke="url(#antimate-rainbow)"
          strokeWidth="3"
          strokeLinecap="round"
          strokeDasharray="20 80"
          className="antimate-ring-seg-1"
        />
        <circle
          cx="20" cy="20" r="16"
          fill="none"
          stroke="url(#antimate-rainbow-2)"
          strokeWidth="3"
          strokeLinecap="round"
          strokeDasharray="20 80"
          strokeDashoffset="50"
          className="antimate-ring-seg-2"
        />
        <circle
          cx="20" cy="20" r="16"
          fill="none"
          stroke="url(#antimate-rainbow)"
          strokeWidth="2"
          strokeLinecap="round"
          opacity="0.55"
          strokeDasharray="6 94"
          strokeDashoffset="25"
          className="antimate-ring-seg-3"
        />
      </svg>

      {/* Sidebar icon (hover state) */}
      <button
        type="button"
        className="antimate-logo-menu"
        aria-label={sidebarOpen ? "Close sidebar" : "Open sidebar"}
        aria-expanded={sidebarOpen}
        onClick={onToggleSidebar}
        tabIndex={hovered ? 0 : -1}
      >
        {sidebarOpen ? <Icon.Close /> : <Icon.Menu />}
      </button>
    </div>
  );
}

/* =========================================================
   MAIN
   ========================================================= */
export default function AntimateAI() {
  const [theme, setTheme] = useState(readTheme);
  const isDark = theme === "dark";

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

  const token = useMemo(() => {
    if (typeof window === "undefined") return "";
    try {
      return window.localStorage.getItem("token") || "";
    } catch {
      return "";
    }
  }, []);

  useEffect(() => {
    if (typeof window === "undefined") return;
    try { window.localStorage.setItem(THEME_KEY, theme); } catch {}
  }, [theme]);

  useEffect(() => {
    if (typeof window === "undefined") return;
    const onResize = () => {
      if (window.innerWidth < 820) setSidebarOpen(false);
    };
    window.addEventListener("resize", onResize);
    return () => window.removeEventListener("resize", onResize);
  }, []);

  useEffect(() => {
    if (!sidebarOpen) return;
    const onClick = (e) => {
      const aside = document.querySelector(".antimate-sidebar");
      const trigger = document.querySelector(".antimate-logo-menu");
      if (!aside) return;
      if (aside.contains(e.target)) return;
      if (trigger && trigger.contains(e.target)) return;
      setSidebarOpen(false);
    };
    document.addEventListener("mousedown", onClick);
    return () => document.removeEventListener("mousedown", onClick);
  }, [sidebarOpen]);

  useEffect(() => {
    if (typeof window === "undefined") return;
    document.body.style.overflow = lightbox ? "hidden" : "";
    return () => { document.body.style.overflow = ""; };
  }, [lightbox]);

  useEffect(() => {
    const el = textareaRef.current;
    if (!el) return;
    el.style.height = "auto";
    el.style.height = Math.min(el.scrollHeight, 200) + "px";
  }, [draft]);

  useEffect(() => {
    if (!sending) { setElapsed(0); return; }
    startedAtRef.current = Date.now();
    const id = setInterval(() => {
      setElapsed(Math.floor((Date.now() - startedAtRef.current) / 1000));
    }, 500);
    return () => clearInterval(id);
  }, [sending]);

  useEffect(() => {
    const el = scrollRef.current;
    if (!el) return;
    const nearBottom = el.scrollHeight - el.scrollTop - el.clientHeight < 160;
    if (nearBottom) el.scrollTop = el.scrollHeight;
  }, [messages]);

  const toggleMic = useCallback(() => {
    if (typeof window === "undefined") return;
    const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SR) { setError("Voice input is not available in this browser."); return; }
    if (micActive && recognitionRef.current) {
      try { recognitionRef.current.stop(); } catch {}
      setMicActive(false);
      return;
    }
    const rec = new SR();
    rec.continuous = false;
    rec.interimResults = true;
    rec.lang = language === "Kinyarwanda" ? "rw-RW" : "en-US";
    rec.onresult = (event) => {
      let t = "";
      for (let i = event.resultIndex; i < event.results.length; i++) {
        t += event.results[i][0].transcript;
      }
      setDraft((prev) => (prev ? prev + " " : "") + t.trim());
    };
    rec.onerror = () => setMicActive(false);
    rec.onend = () => setMicActive(false);
    recognitionRef.current = rec;
    try { rec.start(); setMicActive(true); } catch { setError("Could not start voice input."); }
  }, [micActive, language]);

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
      const res = await fetch(`${API_URL}/api/chat`, {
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
      if (!res.ok || !res.body) {
        const data = await res.json().catch(() => ({}));
        throw new Error(data.message || `Request failed (${res.status})`);
      }
      const reader = res.body.getReader();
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
          next[next.length - 1] = { ...last, pending: false, createdAt: new Date().toISOString() };
        }
        return next;
      });
    } catch (err) {
      if (err.name === "AbortError") {
        setMessages((prev) => {
          const next = [...prev];
          const last = next[next.length - 1];
          if (last && last.role === "assistant") {
            next[next.length - 1] = { ...last, pending: false, text: last.text || "Generation stopped." };
          }
          return next;
        });
      } else {
        setError(err.message || "Something went wrong.");
        setMessages((prev) => {
          const next = [...prev];
          const last = next[next.length - 1];
          if (last && last.role === "assistant" && !last.text) next.pop();
          return next;
        });
      }
    } finally {
      setSending(false);
      abortRef.current = null;
    }
  }, [draft, sending, activeId, token, deepThinking, language]);

  const stop = useCallback(() => abortRef.current?.abort(), []);

  const newChat = useCallback(() => {
    setActiveId(null); setMessages([]); setDraft(""); setError("");
    if (typeof window !== "undefined" && window.innerWidth < 820) setSidebarOpen(false);
  }, []);

  const openConversation = useCallback((id) => {
    setActiveId(id);
    if (typeof window !== "undefined" && window.innerWidth < 820) setSidebarOpen(false);
  }, []);

  const toggleLike = useCallback((id) => {
    setLikedIds((prev) => { const n = new Set(prev); n.has(id) ? n.delete(id) : n.add(id); return n; });
    setDislikedIds((prev) => { if (!prev.has(id)) return prev; const n = new Set(prev); n.delete(id); return n; });
  }, []);
  const toggleDislike = useCallback((id) => {
    setDislikedIds((prev) => { const n = new Set(prev); n.has(id) ? n.delete(id) : n.add(id); return n; });
    setLikedIds((prev) => { if (!prev.has(id)) return prev; const n = new Set(prev); n.delete(id); return n; });
  }, []);

  const copyMessage = useCallback(async (text) => {
    try { await navigator.clipboard.writeText(text); } catch {}
  }, []);

  const hasMessages = messages.length > 0;
  const activeConversation = conversations.find((c) => c.id === activeId) || null;

  return (
    <div className={`antimate-app ${isDark ? "dark" : "light"}`}>
      <div className="antimate-topbar">
        <div className="antimate-topbar-left">
          <div className="antimate-logo-wrap">
            <AnimatedLogo
              sidebarOpen={sidebarOpen}
              onToggleSidebar={() => setSidebarOpen((v) => !v)}
            />
            <span className="antimate-logo-text">ANTIMATE</span>
          </div>
        </div>

        <div className="antimate-topbar-center">
          {activeConversation && (
            <span className="antimate-convo-name">
              {activeConversation.title?.slice(0, 44) || ""}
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
          <button type="button" className="antimate-ghost-btn antimate-share" aria-label="Share conversation">
            <Icon.Share />
            <span>Share</span>
          </button>
        </div>
      </div>

      <div className="antimate-body">
        <aside
          className={`antimate-sidebar ${sidebarOpen ? "open" : "closed"}`}
          aria-hidden={!sidebarOpen}
        >
          <button type="button" className="antimate-new-chat" onClick={newChat} disabled={sending}>
            <Icon.Plus />
            New chat
          </button>

          <div className="antimate-convo-list">
            {conversations.length === 0 ? (
              <div className="antimate-convo-empty">No conversations yet</div>
            ) : (
              conversations.map((c) => (
                <div key={c.id} className={`antimate-convo-row ${c.id === activeId ? "active" : ""}`}>
                  {renamingId === c.id ? (
                    <form
                      className="antimate-rename"
                      onSubmit={(e) => {
                        e.preventDefault();
                        setConversations((prev) =>
                          prev.map((x) => x.id === c.id ? { ...x, title: renameValue || x.title } : x)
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
                      <button type="submit" aria-label="Confirm"><Icon.Check /></button>
                    </form>
                  ) : (
                    <>
                      <button
                        type="button"
                        className="antimate-convo-item"
                        onClick={() => openConversation(c.id)}
                        disabled={sending}
                      >
                        {c.pinned && <span className="antimate-pin"><Icon.Pin /></span>}
                        <span className="antimate-convo-title">{c.title?.slice(0, 26)}</span>
                      </button>
                      <div className="antimate-convo-menu-wrap">
                        <button
                          type="button"
                          className="antimate-convo-menu-btn"
                          onClick={() => setOpenMenuId((v) => (v === c.id ? null : c.id))}
                        >
                          <Icon.More />
                        </button>
                        {openMenuId === c.id && (
                          <div className="antimate-convo-menu" role="menu">
                            <button onClick={() => { setRenamingId(c.id); setRenameValue(c.title); setOpenMenuId(null); }}>
                              Rename
                            </button>
                            <button onClick={() => {
                              setConversations((prev) =>
                                prev.map((x) => x.id === c.id ? { ...x, pinned: !x.pinned } : x)
                              );
                              setOpenMenuId(null);
                            }}>
                              {c.pinned ? "Unpin" : "Pin"}
                            </button>
                            <button className="danger" onClick={() => {
                              setConversations((prev) => prev.filter((x) => x.id !== c.id));
                              if (activeId === c.id) newChat();
                              setOpenMenuId(null);
                            }}>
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

        <main className="antimate-main">
          <div className="antimate-scroll" ref={scrollRef}>
            {!hasMessages ? (
              <div className="antimate-welcome">
                <h1 className="antimate-welcome-title">Hello, I'm ANTIMATE</h1>
                <p className="antimate-welcome-sub">
                  Ask me anything. I can search the web, find images, read pages, calculate and more.
                </p>
              </div>
            ) : (
              <div className="antimate-stream">
                {messages.map((m) => (
                  <Turn
                    key={m.id}
                    message={m}
                    elapsed={elapsed}
                    liked={likedIds.has(m.id)}
                    disliked={dislikedIds.has(m.id)}
                    onLike={() => toggleLike(m.id)}
                    onDislike={() => toggleDislike(m.id)}
                    onCopy={() => copyMessage(m.text)}
                  />
                ))}
              </div>
            )}
          </div>

          <div className="antimate-composer-wrap">
            {error && (
              <div className="antimate-error" role="alert">
                <span>{error}</span>
                <button type="button" onClick={() => setError("")}><Icon.Close /></button>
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
                  className={`antimate-chip ${deepThinking ? "on" : ""}`}
                  onClick={() => setDeepThinking((v) => !v)}
                  disabled={sending}
                  aria-pressed={deepThinking}
                >
                  Deep thinking
                </button>

                <button
                  type="button"
                  className={`antimate-ghost-btn antimate-mic ${micActive ? "listening" : ""}`}
                  onClick={toggleMic}
                  aria-pressed={micActive}
                  aria-label="Voice input"
                  disabled={sending}
                >
                  <Icon.Mic />
                </button>

                <div className="antimate-composer-meta">
                  {sending && <span className="antimate-inline-status">Thinking · {elapsed}s</span>}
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
                  <button type="button" className="antimate-send antimate-stop" onClick={stop} aria-label="Stop">
                    <Icon.Stop />
                  </button>
                ) : (
                  <button type="button" className="antimate-send" onClick={send} disabled={!draft.trim()} aria-label="Send">
                    <Icon.Send />
                  </button>
                )}
              </div>
            </div>

            <div className="antimate-hint">ANTIMATE can make mistakes. Verify important information.</div>
          </div>
        </main>
      </div>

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
            onClick={(e) => { e.stopPropagation(); setLightbox(null); }}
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
   TURN
   ========================================================= */
function Turn({ message, elapsed, liked, disliked, onLike, onDislike, onCopy }) {
  if (message.role === "user") {
    return (
      <div className="antimate-turn user">
        <div className="antimate-user-row">
          <p className="antimate-user-text">{message.text}</p>
        </div>
      </div>
    );
  }
  return (
    <div className="antimate-turn assistant">
      <div className="antimate-answer">
        {message.pending && !message.text && (
          <div className="antimate-answer-meta">
            <span className="antimate-answer-status">
              <span className="antimate-dot" />
              Analyzing
              {elapsed > 0 && <span className="antimate-elapsed">· {elapsed}s</span>}
            </span>
          </div>
        )}

        {message.text && (
          <div className="antimate-assistant-text">
            <span className="antimate-text-segment">{message.text}</span>
            {message.pending && <span className="antimate-caret" />}
          </div>
        )}

        <div className="antimate-answer-footer">
          <div className="antimate-tool-left">
            {message.reasoning ? (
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
            <button type="button" className="antimate-ghost-btn" aria-label="Copy" onClick={onCopy}>
              <Icon.Copy />
            </button>
            <button type="button" className={`antimate-ghost-btn ${liked ? "liked" : ""}`} aria-label="Like" onClick={onLike}>
              <Icon.ThumbsUp />
            </button>
            <button type="button" className={`antimate-ghost-btn ${disliked ? "liked" : ""}`} aria-label="Dislike" onClick={onDislike}>
              <Icon.ThumbsDown />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}