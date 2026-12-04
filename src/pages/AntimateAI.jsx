
/*
=========================================================
src/pages/AntimateAI.jsx
ANTIMATE AI — COMPLETE UPDATED VERSION
Preserved backend API contract and SSE streaming.
=========================================================
*/

import {
  useCallback,
  useEffect,
  useRef,
  useState,
} from "react";

import "./AntimateAI.css";

/* =========================================================
   1. API CONFIGURATION
========================================================= */

const API_URL = (
  import.meta.env.VITE_API_URL ||
  "https://brooder-backend.onrender.com"
).replace(/\/+$/, "");

const CHAT_STREAM_URL = `${API_URL}/api/antimate/chat/stream`;
const CHAT_STOP_URL = `${API_URL}/api/antimate/chat/stop`;

const THEME_KEY = "antimate.theme";
const HISTORY_KEY = "antimate.chat.history.v1";

const MAX_MESSAGE_LENGTH = 12000;
const CHAT_HISTORY_LIMIT = 60;

/* =========================================================
   2. HELPERS
========================================================= */

function createId() {
  return (
    globalThis.crypto?.randomUUID?.() ||
    `chat-${Date.now()}-${Math.random().toString(36).slice(2)}`
  );
}

function getToken() {
  try {
    return localStorage.getItem("token") || "";
  } catch {
    return "";
  }
}

function getAuthHeaders() {
  const token = getToken();

  return {
    "Content-Type": "application/json",
    Accept: "text/event-stream",
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
  };
}

function getErrorMessage(data, fallback) {
  return data?.message || data?.error || fallback;
}

function formatStatus(status) {
  if (!status) return "";

  if (typeof status === "string") {
    return status.replace(/[_-]/g, " ");
  }

  if (typeof status === "object") {
    return (
      status.status ||
      status.message ||
      status.label ||
      "Processing"
    );
  }

  return String(status);
}

function readTheme() {
  try {
    return localStorage.getItem(THEME_KEY) === "dark"
      ? "dark"
      : "light";
  } catch {
    return "light";
  }
}

function readConversations() {
  try {
    const stored = localStorage.getItem(HISTORY_KEY);
    const parsed = stored ? JSON.parse(stored) : [];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

/* =========================================================
   3. IMAGE NORMALIZER
========================================================= */

function normalizeImages(images) {
  if (!Array.isArray(images)) return [];

  const seen = new Set();

  return images
    .map((item) => {
      if (typeof item === "string") {
        item = {
          image: item,
          title: "Image result",
          source: item,
        };
      }

      if (!item || typeof item !== "object") return null;

      const image =
        item.image ||
        item.thumbnail ||
        item.image_url ||
        item.thumbnail_url ||
        "";

      if (
        typeof image !== "string" ||
        !/^https?:\/\//i.test(image)
      ) {
        return null;
      }

      if (seen.has(image)) return null;
      seen.add(image);

      const source =
        item.source ||
        item.url ||
        item.page_url ||
        image;

      return {
        image,
        title: item.title || item.name || "Image result",
        source:
          typeof source === "string" &&
          /^https?:\/\//i.test(source)
            ? source
            : image,
      };
    })
    .filter(Boolean);
}

/* =========================================================
   4. SERVER SENT EVENTS PARSER
========================================================= */

function parseSSEBlock(block) {
  if (!block || !block.trim()) return null;

  let event = "message";
  const dataLines = [];

  for (const line of block.split(/\r?\n/)) {
    if (line.startsWith(":")) continue;

    if (line.startsWith("event:")) {
      event = line.slice(6).trim();
    }

    if (line.startsWith("data:")) {
      dataLines.push(line.slice(5).trim());
    }
  }

  if (!dataLines.length) return null;

  const rawData = dataLines.join("\n");

  if (!rawData || rawData === "[DONE]") return null;

  let data;

  try {
    data = JSON.parse(rawData);
  } catch {
    data = rawData;
  }

  return { event, data };
}

async function readSSEStream(response, onEvent) {
  if (!response.body) {
    throw new Error("Streaming response body is unavailable.");
  }

  const reader = response.body.getReader();
  const decoder = new TextDecoder();

  let buffer = "";

  try {
    while (true) {
      const { value, done } = await reader.read();

      if (done) break;

      buffer += decoder.decode(value, { stream: true });

      let match;

      while ((match = /\r?\n\r?\n/.exec(buffer))) {
        const block = buffer.slice(0, match.index);

        buffer = buffer.slice(
          match.index + match[0].length
        );

        const parsed = parseSSEBlock(block);

        if (parsed) onEvent(parsed);
      }
    }

    buffer += decoder.decode();

    if (buffer.trim()) {
      const parsed = parseSSEBlock(buffer);
      if (parsed) onEvent(parsed);
    }
  } finally {
    try {
      reader.releaseLock();
    } catch {
      // Reader already released.
    }
  }
}

/* =========================================================
   5. ICONS
========================================================= */

const Icon = {
  Close: () => (
    <svg viewBox="0 0 24 24" width="16" height="16"
      fill="none" stroke="currentColor" strokeWidth="2"
      strokeLinecap="round">
      <path d="M6 6l12 12M18 6L6 18" />
    </svg>
  ),

  Menu: () => (
    <svg viewBox="0 0 24 24" width="18" height="18"
      fill="none" stroke="currentColor" strokeWidth="2"
      strokeLinecap="round">
      <path d="M4 7h16M4 12h16M4 17h16" />
    </svg>
  ),

  Plus: () => (
    <svg viewBox="0 0 24 24" width="14" height="14"
      fill="none" stroke="currentColor" strokeWidth="2"
      strokeLinecap="round">
      <path d="M12 5v14M5 12h14" />
    </svg>
  ),

  Pin: () => (
    <svg viewBox="0 0 24 24" width="9" height="9"
      fill="currentColor">
      <path d="M12 2l2.5 6.5L21 9l-5 4.5L17.5 22 12 18l-5.5 4L8 13.5 3 9l6.5-.5z" />
    </svg>
  ),

  More: () => (
    <svg viewBox="0 0 24 24" width="14" height="14"
      fill="currentColor">
      <circle cx="5" cy="12" r="1.6" />
      <circle cx="12" cy="12" r="1.6" />
      <circle cx="19" cy="12" r="1.6" />
    </svg>
  ),

  Check: () => (
    <svg viewBox="0 0 24 24" width="12" height="12"
      fill="none" stroke="currentColor" strokeWidth="2.5"
      strokeLinecap="round" strokeLinejoin="round">
      <path d="M4 12l5 5L20 6" />
    </svg>
  ),

  Copy: () => (
    <svg viewBox="0 0 24 24" width="14" height="14"
      fill="none" stroke="currentColor" strokeWidth="2"
      strokeLinecap="round" strokeLinejoin="round">
      <rect x="9" y="9" width="12" height="12" rx="2" />
      <path d="M5 15V5a2 2 0 0 1 2-2h10" />
    </svg>
  ),

  Edit: () => (
    <svg viewBox="0 0 24 24" width="14" height="14"
      fill="none" stroke="currentColor" strokeWidth="2"
      strokeLinecap="round" strokeLinejoin="round">
      <path d="M12 20h9" />
      <path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L8 18l-4 1 1-4Z" />
    </svg>
  ),

  Volume: () => (
    <svg viewBox="0 0 24 24" width="14" height="14"
      fill="none" stroke="currentColor" strokeWidth="2"
      strokeLinecap="round" strokeLinejoin="round">
      <path d="M11 5 6 9H3v6h3l5 4z" />
      <path d="M15.5 8.5a5 5 0 0 1 0 7" />
      <path d="M19 5a10 10 0 0 1 0 14" />
    </svg>
  ),

  VolumeOff: () => (
    <svg viewBox="0 0 24 24" width="14" height="14"
      fill="none" stroke="currentColor" strokeWidth="2"
      strokeLinecap="round" strokeLinejoin="round">
      <path d="M11 5 6 9H3v6h3l5 4z" />
      <path d="m16 9 5 6m0-6-5 6" />
    </svg>
  ),

  ThumbsUp: () => (
    <svg viewBox="0 0 24 24" width="14" height="14"
      fill="none" stroke="currentColor" strokeWidth="2"
      strokeLinecap="round" strokeLinejoin="round">
      <path d="M7 10v10" />
      <path d="M15 5l-3 5h6l-2 10H7V10l3-5z" />
    </svg>
  ),

  ThumbsDown: () => (
    <svg viewBox="0 0 24 24" width="14" height="14"
      fill="none" stroke="currentColor" strokeWidth="2"
      strokeLinecap="round" strokeLinejoin="round">
      <path d="M17 14V4" />
      <path d="M9 19l3-5H6l2-10h9v10l-3 5z" />
    </svg>
  ),

  Send: () => (
    <svg viewBox="0 0 24 24" width="16" height="16"
      fill="none" stroke="currentColor" strokeWidth="2.2"
      strokeLinecap="round" strokeLinejoin="round">
      <path d="M22 2L11 13" />
      <path d="M22 2l-7 20-4-9-9-4 20-7z" />
    </svg>
  ),

  Stop: () => (
    <svg viewBox="0 0 24 24" width="14" height="14"
      fill="currentColor">
      <rect x="6" y="6" width="12" height="12" rx="2" />
    </svg>
  ),

  Mic: () => (
    <svg viewBox="0 0 24 24" width="14" height="14"
      fill="none" stroke="currentColor" strokeWidth="2"
      strokeLinecap="round" strokeLinejoin="round">
      <rect x="9" y="3" width="6" height="12" rx="3" />
      <path d="M5 11a7 7 0 0 0 14 0" />
      <path d="M12 18v3" />
    </svg>
  ),

  Share: () => (
    <svg viewBox="0 0 24 24" width="14" height="14"
      fill="none" stroke="currentColor" strokeWidth="2"
      strokeLinecap="round" strokeLinejoin="round">
      <circle cx="18" cy="5" r="3" />
      <circle cx="6" cy="12" r="3" />
      <circle cx="18" cy="19" r="3" />
      <path d="M8.6 13.5l6.8 4M15.4 6.5l-6.8 4" />
    </svg>
  ),

  Sun: () => (
    <svg viewBox="0 0 24 24" width="14" height="14"
      fill="none" stroke="currentColor" strokeWidth="2"
      strokeLinecap="round" strokeLinejoin="round">
      <circle cx="12" cy="12" r="4" />
      <path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4" />
    </svg>
  ),

  Moon: () => (
    <svg viewBox="0 0 24 24" width="14" height="14"
      fill="none" stroke="currentColor" strokeWidth="2"
      strokeLinecap="round" strokeLinejoin="round">
      <path d="M21 12.8A9 9 0 1 1 11.2 3a7 7 0 0 0 9.8 9.8z" />
    </svg>
  ),

    Settings: () => (
    <svg viewBox="0 0 24 24" width="15" height="15"
      fill="none" stroke="currentColor" strokeWidth="2"
      strokeLinecap="round" strokeLinejoin="round">
      <circle cx="12" cy="12" r="3" />
      <path d="M19.4 15a1.7 1.7 0 0 0 .34 1.88l.06.06-1.7 2.94-.08-.02a1.7 1.7 0 0 0-1.72.5l-.06.06h-3.4l-.02-.08a1.7 1.7 0 0 0-1.2-1.2l-.08-.02-1.7-2.94.06-.06A1.7 1.7 0 0 0 9.6 15l-.08-.02v-3.4l.08-.02a1.7 1.7 0 0 0 1.2-1.2l.02-.08 2.94-1.7.06.06a1.7 1.7 0 0 0 1.88.34l.06-.06h3.4l.02.08a1.7 1.7 0 0 0 1.2 1.2l.08.02v3.4l-.08.02a1.7 1.7 0 0 0-.96 1.36z" />
    </svg>
  ),

  Back: () => (
    <svg viewBox="0 0 24 24" width="15" height="15"
      fill="none" stroke="currentColor" strokeWidth="2"
      strokeLinecap="round" strokeLinejoin="round">
      <path d="M19 12H5M12 19l-7-7 7-7" />
    </svg>
  ),

  Logout: () => (
    <svg viewBox="0 0 24 24" width="15" height="15"
      fill="none" stroke="currentColor" strokeWidth="2"
      strokeLinecap="round" strokeLinejoin="round">
      <path d="M10 17l5-5-5-5" />
      <path d="M15 12H3" />
      <path d="M12 3h6a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2h-6" />
    </svg>
  ),
};

/* =========================================================
   6. ANIMATED LOGO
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
      <svg className="antimate-logo-ring"
        viewBox="0 0 40 40" width="34" height="34"
        aria-hidden="true">
        <defs>
          <linearGradient id="antimate-rainbow"
            x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#6366f1" />
            <stop offset="25%" stopColor="#fbbf24" />
            <stop offset="50%" stopColor="#22c55e" />
            <stop offset="75%" stopColor="#ec4899" />
            <stop offset="100%" stopColor="#3b82f6" />
          </linearGradient>

          <linearGradient id="antimate-rainbow-2"
            x1="1" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#3b82f6" />
            <stop offset="50%" stopColor="#ec4899" />
            <stop offset="100%" stopColor="#6366f1" />
          </linearGradient>
        </defs>

        <circle cx="20" cy="20" r="16"
          fill="none" stroke="url(#antimate-rainbow)"
          strokeWidth="3" strokeLinecap="round"
          strokeDasharray="20 80"
          className="antimate-ring-seg-1" />

        <circle cx="20" cy="20" r="16"
          fill="none" stroke="url(#antimate-rainbow-2)"
          strokeWidth="3" strokeLinecap="round"
          strokeDasharray="20 80" strokeDashoffset="50"
          className="antimate-ring-seg-2" />

        <circle cx="20" cy="20" r="16"
          fill="none" stroke="url(#antimate-rainbow)"
          strokeWidth="2" strokeLinecap="round"
          opacity="0.55" strokeDasharray="6 94"
          strokeDashoffset="25"
          className="antimate-ring-seg-3" />
      </svg>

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
   7. MAIN COMPONENT
========================================================= */

export default function AntimateAI() {
  const [theme, setTheme] = useState(readTheme);
  const isDark = theme === "dark";

  const [sidebarOpen, setSidebarOpen] = useState(false);

  const [conversations, setConversations] = useState(
    readConversations
  );

  const [activeId, setActiveId] = useState(null);
  const [messages, setMessages] = useState([]);
  const [draft, setDraft] = useState("");

  const [sending, setSending] = useState(false);
  const [stopRequested, setStopRequested] = useState(false);

  const [error, setError] = useState("");
  const [agentStatus, setAgentStatus] = useState("");

  const [deepThinking, setDeepThinking] = useState(false);
  const [language, setLanguage] = useState("English");

  const [lightbox, setLightbox] = useState(null);
  const [elapsed, setElapsed] = useState(0);

  const [openMenuId, setOpenMenuId] = useState(null);
  const [profileMenuOpen, setProfileMenuOpen] = useState(false);
const profileMenuRef = useRef(null);
  const [renamingId, setRenamingId] = useState(null);
  const [renameValue, setRenameValue] = useState("");

  const [likedIds, setLikedIds] = useState(new Set());
  const [dislikedIds, setDislikedIds] = useState(new Set());

  const [micActive, setMicActive] = useState(false);
  const [speakingId, setSpeakingId] = useState(null);

  const scrollRef = useRef(null);
  const textareaRef = useRef(null);

  const abortRef = useRef(null);
  const recognitionRef = useRef(null);
  const speechRef = useRef(null);

  const stopRequestedRef = useRef(false);
  const startedAtRef = useRef(0);

  const conversationIdRef = useRef(activeId);

  useEffect(() => {
    conversationIdRef.current = activeId;
  }, [activeId]);

  /* =======================================================
     THEME PERSISTENCE
  ======================================================= */

  useEffect(() => {
    try {
      localStorage.setItem(THEME_KEY, theme);
    } catch {
      // Storage unavailable.
    }
  }, [theme]);

  /* =======================================================
     CONVERSATION PERSISTENCE
  ======================================================= */

  useEffect(() => {
    try {
      localStorage.setItem(
        HISTORY_KEY,
        JSON.stringify(conversations.slice(0, CHAT_HISTORY_LIMIT))
      );
    } catch (storageError) {
      console.warn(
        "[ANTIMATE AI] Could not save conversations:",
        storageError
      );
    }
  }, [conversations]);

  useEffect(() => {
    if (!messages.length || !activeId) return;

    const firstUserMessage = messages.find(
      (message) => message.role === "user"
    );

    const title = (
      firstUserMessage?.text || "New conversation"
    )
      .replace(/\s+/g, " ")
      .trim()
      .slice(0, 56);

    setConversations((previous) => {
      const existing = previous.find(
        (item) => item.id === activeId
      );

      const updated = {
        id: activeId,
        title: existing?.title || title,
        messages,
        updatedAt: Date.now(),
        pinned: Boolean(existing?.pinned),
      };

      return [
        updated,
        ...previous.filter((item) => item.id !== activeId),
      ]
        .sort(
          (a, b) =>
            Number(Boolean(b.pinned)) -
              Number(Boolean(a.pinned)) ||
            (b.updatedAt || 0) - (a.updatedAt || 0)
        )
        .slice(0, CHAT_HISTORY_LIMIT);
    });
  }, [messages, activeId]);

  /* =======================================================
     RESPONSIVE SIDEBAR
  ======================================================= */

  useEffect(() => {
    const onResize = () => {
      if (window.innerWidth < 820) setSidebarOpen(false);
    };

    window.addEventListener("resize", onResize);

    return () => window.removeEventListener("resize", onResize);
  }, []);

  useEffect(() => {
    if (!sidebarOpen) return;

    const onClick = (event) => {
      const aside = document.querySelector(".antimate-sidebar");
      const trigger = document.querySelector(".antimate-logo-menu");

      if (!aside) return;
      if (aside.contains(event.target)) return;
      if (trigger?.contains(event.target)) return;

      setSidebarOpen(false);
    };

    document.addEventListener("mousedown", onClick);

    return () => document.removeEventListener("mousedown", onClick);
  }, [sidebarOpen]);

    /* =======================================================
     USER PROFILE MENU
  ======================================================= */

  useEffect(() => {
    if (!profileMenuOpen) return;

    const handleOutsideClick = (event) => {
      if (
        profileMenuRef.current &&
        !profileMenuRef.current.contains(event.target)
      ) {
        setProfileMenuOpen(false);
      }
    };

    const handleEscape = (event) => {
      if (event.key === "Escape") {
        setProfileMenuOpen(false);
      }
    };

    document.addEventListener("mousedown", handleOutsideClick);
    document.addEventListener("keydown", handleEscape);

    return () => {
      document.removeEventListener("mousedown", handleOutsideClick);
      document.removeEventListener("keydown", handleEscape);
    };
  }, [profileMenuOpen]);

  const handleBack = useCallback(() => {
    setProfileMenuOpen(false);

    if (window.history.length > 1) {
      window.history.back();
    }
  }, []);


  
  /* =======================================================
     LIGHTBOX
  ======================================================= */

  useEffect(() => {
    document.body.style.overflow = lightbox ? "hidden" : "";

    return () => {
      document.body.style.overflow = "";
    };
  }, [lightbox]);

  /* =======================================================
     TEXTAREA AUTO RESIZE
  ======================================================= */

  useEffect(() => {
    const element = textareaRef.current;
    if (!element) return;

    element.style.height = "auto";
    element.style.height =
      Math.min(element.scrollHeight, 200) + "px";
  }, [draft]);

  /* =======================================================
     ELAPSED TIME
  ======================================================= */

  useEffect(() => {
    if (!sending) {
      setElapsed(0);
      return;
    }

    startedAtRef.current = Date.now();

    const timer = setInterval(() => {
      setElapsed(
        Math.floor((Date.now() - startedAtRef.current) / 1000)
      );
    }, 500);

    return () => clearInterval(timer);
  }, [sending]);

  /* =======================================================
     SCROLL MANAGEMENT
  ======================================================= */

  useEffect(() => {
    const element = scrollRef.current;
    if (!element) return;

    const nearBottom =
      element.scrollHeight -
        element.scrollTop -
        element.clientHeight <
      160;

    if (nearBottom) element.scrollTop = element.scrollHeight;
  }, [messages]);

  /* =======================================================
   SPEECH STOP
======================================================= */

const stopSpeech = useCallback(() => {
  if ("speechSynthesis" in window) {
    window.speechSynthesis.cancel();
  }

  speechRef.current = null;
  setSpeakingId(null);
}, []);

/* =======================================================
   SIGN OUT
======================================================= */

const handleSignOut = useCallback(() => {
  setProfileMenuOpen(false);

  try {
    localStorage.removeItem("token");
    sessionStorage.removeItem("token");
  } catch (storageError) {
    console.warn(
      "[ANTIMATE AI] Could not clear authentication token:",
      storageError
    );
  }

  stopSpeech();

  try {
    recognitionRef.current?.stop();
  } catch {
    // Recognition may already be stopped.
  }

  abortRef.current?.abort();

  window.location.assign("/login");
}, [stopSpeech]);

  /* =======================================================
     CLEANUP
  ======================================================= */

  useEffect(() => {
    return () => {
      abortRef.current?.abort();

      try {
        recognitionRef.current?.stop();
      } catch {
        // Recognition may already be stopped.
      }

      if ("speechSynthesis" in window) {
        window.speechSynthesis.cancel();
      }
    };
  }, []);

  /* =======================================================
     MESSAGE UPDATE HELPER
  ======================================================= */

  const updateAssistantMessage = useCallback(
    (messageId, updates) => {
      setMessages((previous) =>
        previous.map((message) =>
          message.id === messageId
            ? { ...message, ...updates }
            : message
        )
      );
    },
    []
  );

  /* =======================================================
     TEXT TO SPEECH
  ======================================================= */

  const toggleSpeech = useCallback(
    (message) => {
      if (!("speechSynthesis" in window)) {
        setError(
          "Text-to-speech is not supported in this browser."
        );
        return;
      }

      if (speakingId === message.id) {
        stopSpeech();
        return;
      }

      if (!message.text?.trim()) return;

      window.speechSynthesis.cancel();

      const utterance = new SpeechSynthesisUtterance(
        message.text
      );

      utterance.lang =
        language === "Kinyarwanda" ? "rw-RW" : "en-US";

      utterance.onstart = () => {
        setSpeakingId(message.id);
      };

      utterance.onend = () => {
        setSpeakingId(null);
        speechRef.current = null;
      };

      utterance.onerror = () => {
        setSpeakingId(null);
        speechRef.current = null;
      };

      speechRef.current = utterance;
      window.speechSynthesis.speak(utterance);
    },
    [speakingId, language, stopSpeech]
  );

  /* =======================================================
     VOICE INPUT
  ======================================================= */

  const toggleMic = useCallback(() => {
    const SR =
      window.SpeechRecognition ||
      window.webkitSpeechRecognition;

    if (!SR) {
      setError(
        language === "Kinyarwanda"
          ? "Iyi browser ntishyigikira gufata amajwi. Ushobora kwandika ubutumwa."
          : "Voice input is not available in this browser."
      );
      return;
    }

    if (micActive && recognitionRef.current) {
      try {
        recognitionRef.current.stop();
      } catch {
        // Already stopped.
      }

      setMicActive(false);
      return;
    }

    const recognition = new SR();

    recognition.continuous = false;
    recognition.interimResults = true;

    recognition.lang =
      language === "Kinyarwanda" ? "rw-RW" : "en-US";

    recognition.onresult = (event) => {
      let transcript = "";

      for (
        let i = event.resultIndex;
        i < event.results.length;
        i++
      ) {
        transcript += event.results[i][0].transcript;
      }

      const result = transcript.trim();

      if (result) {
        setDraft((previous) =>
          (previous ? previous + " " : "") + result
        );
      }
    };

    recognition.onerror = (event) => {
      setMicActive(false);

      if (event.error === "not-allowed") {
        setError(
          "Microphone permission was denied. Allow microphone access in your browser."
        );
      } else if (event.error !== "no-speech" &&
                 event.error !== "aborted") {
        setError(
          language === "Kinyarwanda"
            ? "Kunanirwa kumva ijwi. Gerageza kongera."
            : `Voice recognition failed: ${event.error}`
        );
      }
    };

    recognition.onend = () => setMicActive(false);

    recognitionRef.current = recognition;

    try {
      recognition.start();
      setMicActive(true);
      setError("");
    } catch {
      setMicActive(false);
      setError("Could not start voice input.");
    }
  }, [micActive, language]);

  /* =======================================================
     EDIT USER MESSAGE
  ======================================================= */

  const editUserMessage = useCallback(
    (message) => {
      if (sending || !message || message.role !== "user") return;

      const index = messages.findIndex(
        (item) => item.id === message.id
      );

      if (index < 0) return;

      stopSpeech();

      setMessages((previous) => previous.slice(0, index));

      setDraft(message.text || "");
      setError("");

      requestAnimationFrame(() => {
        textareaRef.current?.focus();
      });
    },
    [sending, messages, stopSpeech]
  );

  /* =======================================================
     CONVERSATION MANAGEMENT
  ======================================================= */

  const newChat = useCallback(() => {
    if (sending) return;

    stopSpeech();

    const id = createId();

    setActiveId(id);
    conversationIdRef.current = id;

    setMessages([]);
    setDraft("");
    setError("");
    setAgentStatus("");

    setStopRequested(false);
    stopRequestedRef.current = false;

    setOpenMenuId(null);

    if (window.innerWidth < 820) setSidebarOpen(false);

    textareaRef.current?.focus();
  }, [sending, stopSpeech]);

  const openConversation = useCallback(
    (conversation) => {
      if (sending || !conversation) return;

      stopSpeech();

      setActiveId(conversation.id);
      conversationIdRef.current = conversation.id;

      setMessages(
        Array.isArray(conversation.messages)
          ? conversation.messages
          : []
      );

      setDraft("");
      setError("");
      setAgentStatus("");

      setOpenMenuId(null);

      if (window.innerWidth < 820) setSidebarOpen(false);
    },
    [sending, stopSpeech]
  );

  const togglePin = useCallback(
    (id) => {
      if (sending) return;

      setConversations((previous) =>
        previous
          .map((item) =>
            item.id === id
              ? { ...item, pinned: !item.pinned }
              : item
          )
          .sort(
            (a, b) =>
              Number(Boolean(b.pinned)) -
                Number(Boolean(a.pinned)) ||
              (b.updatedAt || 0) - (a.updatedAt || 0)
          )
      );

      setOpenMenuId(null);
    },
    [sending]
  );

  const deleteConversation = useCallback(
    (id) => {
      if (sending) return;

      if (!window.confirm("Delete this conversation from this browser?")) {
        return;
      }

      setConversations((previous) =>
        previous.filter((item) => item.id !== id)
      );

      setOpenMenuId(null);

      if (activeId === id) {
        const newId = createId();

        setActiveId(newId);
        conversationIdRef.current = newId;

        setMessages([]);
        setDraft("");
        setError("");
      }
    },
    [sending, activeId]
  );

  const saveRename = useCallback(
    (id) => {
      const title = renameValue.trim().slice(0, 80);
      if (!title) return;

      setConversations((previous) =>
        previous.map((item) =>
          item.id === id ? { ...item, title } : item
        )
      );

      setRenamingId(null);
      setRenameValue("");
    },
    [renameValue]
  );

  /* =======================================================
     REACTIONS
  ======================================================= */

  const toggleLike = useCallback((id) => {
    setLikedIds((previous) => {
      const next = new Set(previous);
      next.has(id) ? next.delete(id) : next.add(id);
      return next;
    });

    setDislikedIds((previous) => {
      const next = new Set(previous);
      next.delete(id);
      return next;
    });
  }, []);

  const toggleDislike = useCallback((id) => {
    setDislikedIds((previous) => {
      const next = new Set(previous);
      next.has(id) ? next.delete(id) : next.add(id);
      return next;
    });

    setLikedIds((previous) => {
      const next = new Set(previous);
      next.delete(id);
      return next;
    });
  }, []);

  const copyMessage = useCallback(async (text) => {
    try {
      await navigator.clipboard.writeText(text || "");
    } catch {
      setError("Could not copy the message.");
    }
  }, []);

  /* =======================================================
     8. SEND MESSAGE — ORIGINAL BACKEND CONTRACT
  ======================================================= */

  const send = useCallback(async () => {
    const cleanText = draft.trim();

    if (!cleanText || sending) return;

    const token = getToken();

    if (!token) {
      setError(
        language === "Kinyarwanda"
          ? "Ugomba kubanza kwinjira muri konti."
          : "Please sign in before sending a message."
      );
      return;
    }

    if (cleanText.length > MAX_MESSAGE_LENGTH) {
      setError("Message exceeds the maximum allowed length.");
      return;
    }

    let currentConversationId = conversationIdRef.current;

    if (!currentConversationId) {
      currentConversationId = createId();
      conversationIdRef.current = currentConversationId;
      setActiveId(currentConversationId);
    }

    const history = messages
      .filter((item) => item.text)
      .map((item) => ({
        role: item.role,
        content: item.text,
      }));

    const userMessage = {
      id: createId(),
      role: "user",
      text: cleanText,
      createdAt: new Date().toISOString(),
    };

    const assistantMessageId = createId();

    const assistantMessage = {
      id: assistantMessageId,
      role: "assistant",
      text: "",
      images: [],
      reasoning: null,
      toolView: null,
      status: "thinking",
      pending: true,
      createdAt: new Date().toISOString(),
    };

    setMessages((previous) => [
      ...previous,
      userMessage,
      assistantMessage,
    ]);

    setDraft("");
    setError("");

    setSending(true);
    setStopRequested(false);

    stopRequestedRef.current = false;
    setAgentStatus("thinking");

    const controller = new AbortController();
    abortRef.current = controller;

    let streamCompleted = false;
    let streamStopped = false;
    let streamError = null;

    try {
      const response = await fetch(CHAT_STREAM_URL, {
        method: "POST",
        headers: getAuthHeaders(),
        signal: controller.signal,
        body: JSON.stringify({
          message: cleanText,
          history,
          language: language === "Kinyarwanda" ? "rw" : "en",
          conversation_id: currentConversationId,
          thinking_enabled: deepThinking,
        }),
      });

      if (!response.ok) {
        const data = await response.json().catch(() => ({}));

        const requestError = new Error(
          getErrorMessage(
            data,
            `ANTIMATE request failed (${response.status}).`
          )
        );

        requestError.status = response.status;
        throw requestError;
      }

      const contentType =
        response.headers.get("content-type") || "";

      if (!contentType.includes("text/event-stream")) {
        const data = await response.json().catch(() => ({}));

        throw new Error(
          getErrorMessage(
            data,
            "Backend did not return an SSE stream."
          )
        );
      }

      await readSSEStream(response, ({ event, data }) => {
        if (!data || typeof data !== "object") return;

        switch (event) {
          case "meta": {
            if (data.conversation_id) {
              conversationIdRef.current = data.conversation_id;
              setActiveId(data.conversation_id);
            }

            setAgentStatus("thinking");
            break;
          }

          case "status": {
            const status = formatStatus(
              data.status || data.message
            );

            setAgentStatus(status);

            updateAssistantMessage(assistantMessageId, {
              status,
            });

            break;
          }

          case "update": {
            const updates = {
              status: formatStatus(
                data.agent_status || "generating"
              ),
            };

            if (typeof data.answer === "string") {
              updates.text = data.answer;
            }

            if (data.reasoning_summary !== undefined) {
              updates.reasoning = data.reasoning_summary;
            }

            if (data.tool_view !== undefined) {
              updates.toolView = data.tool_view;
            }

            const incomingImages =
              data.images ??
              data.image_results ??
              data.gallery ??
              data.tool_result?.results ??
              data.tool_results?.images;

            if (incomingImages !== undefined) {
              updates.images = normalizeImages(incomingImages);
            }

            updateAssistantMessage(assistantMessageId, updates);

            setAgentStatus(updates.status || "generating");

            if (data.conversation_id) {
              conversationIdRef.current = data.conversation_id;
              setActiveId(data.conversation_id);
            }

            break;
          }

          case "complete": {
            streamCompleted = true;

            const answer = String(
              data.answer ||
              data.answer_rw ||
              data.answer_kinyarwanda ||
              data.answer_english ||
              ""
            ).trim();

            const finalImages =
              data.images ??
              data.image_results ??
              data.gallery ??
              data.tool_result?.results ??
              [];

            updateAssistantMessage(assistantMessageId, {
              text: answer,
              images: normalizeImages(finalImages),
              reasoning:
                data.reasoning_summary ??
                data.reasoning ??
                null,
              toolView: data.tool_view || null,
              status: "completed",
              pending: false,
              processingMode: data.processing_mode || null,
              createdAt: new Date().toISOString(),
            });

            if (data.conversation_id) {
              conversationIdRef.current = data.conversation_id;
              setActiveId(data.conversation_id);
            }

            setAgentStatus("completed");
            break;
          }

          case "error": {
            streamError = new Error(
              getErrorMessage(
                data,
                "ANTIMATE AI encountered an error."
              )
            );
            break;
          }

          case "stopped": {
            streamStopped = true;

            updateAssistantMessage(assistantMessageId, {
              status: "stopped",
              pending: false,
            });

            setAgentStatus("stopped");
            break;
          }

          default:
            break;
        }
      });

      if (streamError) throw streamError;

      if (streamStopped || stopRequestedRef.current) {
        updateAssistantMessage(assistantMessageId, {
          status: "stopped",
          pending: false,
        });

        setAgentStatus("stopped");
      } else if (!streamCompleted) {
        throw new Error(
          "ANTIMATE stream ended without a complete event."
        );
      }

      if (streamCompleted) {
        updateAssistantMessage(assistantMessageId, {
          pending: false,
          status: "completed",
        });
      }
    } catch (requestError) {
      if (requestError.name === "AbortError") {
        if (stopRequestedRef.current) {
          updateAssistantMessage(assistantMessageId, {
            status: "stopped",
            pending: false,
          });

          setAgentStatus("stopped");
        }
      } else {
        console.error(
          "[ANTIMATE AI] Frontend stream error:",
          requestError
        );

        setError(
          requestError.status === 401
            ? "Ugomba kubanza kwinjira muri konti."
            : requestError.message ||
              "Habaye ikibazo mu guhuza na ANTIMATE AI."
        );

        updateAssistantMessage(assistantMessageId, {
          status: "failed",
          pending: false,
        });

        setAgentStatus("failed");
      }
    } finally {
      setSending(false);
      setStopRequested(false);

      stopRequestedRef.current = false;
      abortRef.current = null;

      textareaRef.current?.focus();
    }
  }, [
    draft,
    sending,
    messages,
    deepThinking,
    language,
    updateAssistantMessage,
  ]);

  /* =======================================================
     9. STOP GENERATION — ORIGINAL BACKEND ENDPOINT
  ======================================================= */

  const stop = useCallback(async () => {
    if (!sending || stopRequestedRef.current) return;

    const conversationId = conversationIdRef.current;
    if (!conversationId) return;

    stopRequestedRef.current = true;

    setStopRequested(true);
    setAgentStatus("stopping");

    try {
      const response = await fetch(CHAT_STOP_URL, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          ...(getToken()
            ? { Authorization: `Bearer ${getToken()}` }
            : {}),
        },
        body: JSON.stringify({
          conversation_id: conversationId,
        }),
      });

      const data = await response.json().catch(() => ({}));

      if (!response.ok || data.success === false) {
        throw new Error(
          getErrorMessage(data, "Unable to stop generation.")
        );
      }

      setAgentStatus(
        data.status === "no_active_request"
          ? "completed"
          : "stopping"
      );
    } catch (stopError) {
      console.error(
        "[ANTIMATE AI] Stop request failed:",
        stopError
      );

      stopRequestedRef.current = false;
      setStopRequested(false);

      setError(
        stopError.message ||
          "Ntibyashobotse guhagarika generation."
      );
    }
  }, [sending]);

  /* =======================================================
     10. FORM SUBMISSION
  ======================================================= */

  const handleKeyDown = (event) => {
    if (
      event.key === "Enter" &&
      !event.shiftKey &&
      !event.nativeEvent.isComposing
    ) {
      event.preventDefault();
      send();
    }
  };

  const hasMessages = messages.length > 0;

  const activeConversation = conversations.find(
    (conversation) => conversation.id === activeId
  ) || null;

  /* =======================================================
     11. RENDER
  ======================================================= */

  return (
    <div className={`antimate-app ${isDark ? "dark" : "light"}`}>
      {/* TOPBAR */}

      <div className="antimate-topbar">
        <div className="antimate-topbar-left">
          <div className="antimate-logo-wrap">
            <AnimatedLogo
              sidebarOpen={sidebarOpen}
              onToggleSidebar={() =>
                setSidebarOpen((value) => !value)
              }
            />

            <span className="antimate-logo-text">
              ANTIMATE
            </span>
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
            aria-label={
              isDark ? "Switch to light mode" : "Switch to dark mode"
            }
            onClick={() => setTheme(isDark ? "light" : "dark")}
          >
            {isDark ? <Icon.Sun /> : <Icon.Moon />}
          </button>

          <button
            type="button"
            className="antimate-ghost-btn antimate-share"
            aria-label="Share conversation"
            onClick={() => {
              const text = messages
                .map(
                  (message) =>
                    `${message.role}: ${message.text || ""}`
                )
                .join("\n\n");

              if (text) {
                navigator.clipboard
                  .writeText(text)
                  .catch(() =>
                    setError("Could not copy conversation.")
                  );
              }
            }}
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
          className={`antimate-sidebar ${
            sidebarOpen ? "open" : "closed"
          }`}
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
              <div className="antimate-convo-empty">
                No conversations yet
              </div>
            ) : (
              [...conversations]
                .sort(
                  (a, b) =>
                    Number(Boolean(b.pinned)) -
                      Number(Boolean(a.pinned)) ||
                    (b.updatedAt || 0) -
                      (a.updatedAt || 0)
                )
                .map((conversation) => (
                  <div
                    key={conversation.id}
                    className={`antimate-convo-row ${
                      conversation.id === activeId ? "active" : ""
                    }`}
                  >
                    {renamingId === conversation.id ? (
                      <form
                        className="antimate-rename"
                        onSubmit={(event) => {
                          event.preventDefault();
                          saveRename(conversation.id);
                        }}
                      >
                        <input
                          autoFocus
                          value={renameValue}
                          maxLength={80}
                          onChange={(event) =>
                            setRenameValue(event.target.value)
                          }
                          onKeyDown={(event) => {
                            if (event.key === "Escape") {
                              setRenamingId(null);
                            }
                          }}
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
                          onClick={() => openConversation(conversation)}
                          disabled={sending}
                          title={conversation.title}
                        >
                          {conversation.pinned && (
                            <span className="antimate-pin">
                              <Icon.Pin />
                            </span>
                          )}

                          <span className="antimate-convo-title">
                            {conversation.title?.slice(0, 56)}
                          </span>
                        </button>

                        <div className="antimate-convo-menu-wrap">
                          <button
                            type="button"
                            className="antimate-convo-menu-btn"
                            onClick={() =>
                              setOpenMenuId((value) =>
                                value === conversation.id
                                  ? null
                                  : conversation.id
                              )
                            }
                            disabled={sending}
                            aria-label="Conversation options"
                          >
                            <Icon.More />
                          </button>

                          {openMenuId === conversation.id && (
                            <div className="antimate-convo-menu" role="menu">
                              <button
                                type="button"
                                onClick={() => {
                                  setRenamingId(conversation.id);
                                  setRenameValue(conversation.title || "");
                                  setOpenMenuId(null);
                                }}
                              >
                                Rename
                              </button>

                              <button
                                type="button"
                                onClick={() => togglePin(conversation.id)}
                              >
                                {conversation.pinned ? "Unpin" : "Pin"}
                              </button>

                              <button
                                type="button"
                                className="danger"
                                onClick={() =>
                                  deleteConversation(conversation.id)
                                }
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
  <div className="antimate-user-profile-row" ref={profileMenuRef}>
    <div className="antimate-user">
      <div className="antimate-user-avatar">
        {getToken() ? "U" : "G"}
      </div>

      <span className="antimate-user-label">
        {getToken() ? "Account" : "Guest"}
      </span>
    </div>

    <button
      type="button"
      className={`antimate-profile-more ${
        profileMenuOpen ? "active" : ""
      }`}
      aria-label="User options"
      aria-haspopup="menu"
      aria-expanded={profileMenuOpen}
      title="User options"
      onClick={() =>
        setProfileMenuOpen((previous) => !previous)
      }
    >
      <Icon.More />
    </button>

    {profileMenuOpen && (
      <div
  className={`antimate-profile-menu ${
    isDark ? "dark" : "light"
  }`}
  role="menu"
>

        <button
          type="button"
          role="menuitem"
          onClick={() => {
            setTheme((previous) =>
              previous === "dark" ? "light" : "dark"
            );
            setProfileMenuOpen(false);
          }}
        >
          {isDark ? <Icon.Sun /> : <Icon.Moon />}

          <span>
            {isDark ? "Light mode" : "Dark mode"}
          </span>
        </button>

        <button
          type="button"
          role="menuitem"
          disabled
          title="Settings page will be connected later"
        >
          <Icon.Settings />
          <span>Settings</span>
          <span className="antimate-menu-soon">Soon</span>
        </button>

        <button
          type="button"
          role="menuitem"
          onClick={handleBack}
        >
          <Icon.Back />
          <span>Back</span>
        </button>

        {getToken() && (
          <>
            <div className="antimate-profile-menu-divider" />

            <button
              type="button"
              role="menuitem"
              className="antimate-profile-signout"
              onClick={handleSignOut}
            >
              <Icon.Logout />
              <span>Sign out</span>
            </button>
          </>
        )}
      </div>
    )}
  </div>
</div>
        </aside>

        {/* MAIN */}

        <main className="antimate-main">
          <div className="antimate-scroll" ref={scrollRef}>
            {!hasMessages ? (
              <div className="antimate-welcome">
                <h1 className="antimate-welcome-title">
                  Hello, I'm ANTIMATE
                </h1>

                <p className="antimate-welcome-sub">
                  Ask me anything. I can search the web,
                  find images, read pages, calculate and more.
                </p>
              </div>
            ) : (
              <div className="antimate-stream">
                {messages.map((message) => (
                  <Turn
  key={message.id}
  message={message}
  language={language}
  elapsed={elapsed}
  liked={likedIds.has(message.id)}
  disliked={dislikedIds.has(message.id)}
  speaking={speakingId === message.id}
  onSpeak={() => toggleSpeech(message)}
  onEdit={() => editUserMessage(message)}
  onLike={() => toggleLike(message.id)}
  onDislike={() => toggleDislike(message.id)}
  onCopy={() => copyMessage(message.text)}
  onImageClick={(image) => setLightbox(image)}
/>
                ))}
              </div>
            )}
          </div>

          {/* COMPOSER */}

          <div className="antimate-composer-wrap">
            {error && (
              <div className="antimate-error" role="alert">
                <span>{error}</span>

                <button
                  type="button"
                  onClick={() => setError("")}
                  aria-label="Dismiss error"
                >
                  <Icon.Close />
                </button>
              </div>
            )}

            {sending && (
              <div className="antimate-inline-status">
                <span className="antimate-dot" />

                {stopRequested
                  ? "Stopping generation..."
                  : `${formatStatus(agentStatus) || "ANTIMATE is working"} · ${elapsed}s`}
              </div>
            )}

            <div className="antimate-composer">
              <textarea
                ref={textareaRef}
                value={draft}
                onChange={(event) => setDraft(event.target.value)}
                onKeyDown={handleKeyDown}
                placeholder={
                  language === "Kinyarwanda"
                    ? "Andika ubutumwa..."
                    : "Message ANTIMATE…"
                }
                rows={1}
                maxLength={MAX_MESSAGE_LENGTH}
                disabled={sending}
              />

              <div className="antimate-composer-row">
                <button
                  type="button"
                  className={`antimate-chip ${deepThinking ? "on" : ""}`}
                  onClick={() =>
                    setDeepThinking((value) => !value)
                  }
                  disabled={sending}
                  aria-pressed={deepThinking}
                >
                  Deep thinking
                </button>

                {/* MICROPHONE — ENGLISH ONLY */}

{language === "English" && (
  <button
    type="button"
    className={`antimate-ghost-btn antimate-mic ${
      micActive ? "listening" : ""
    }`}
    onClick={toggleMic}
    aria-pressed={micActive}
    aria-label={
      micActive
        ? "Stop voice recording"
        : "Start voice recording"
    }
    title="Voice input"
    disabled={sending}
  >
    <Icon.Mic />
  </button>
)}
                <div className="antimate-composer-meta">
                  <span className="antimate-character-count">
                    {draft.length}/{MAX_MESSAGE_LENGTH}
                  </span>

                  <select
                    className="antimate-select"
                    value={language}
                    onChange={(event) => {
                      if (micActive) {
                        try {
                          recognitionRef.current?.stop();
                        } catch {
                          // Already stopped.
                        }
                        setMicActive(false);
                      }

                      stopSpeech();
                      setLanguage(event.target.value);
                    }}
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
                    disabled={stopRequested}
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
                    aria-label="Send"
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

      {/* IMAGE LIGHTBOX */}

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
            onClick={(event) => {
              event.stopPropagation();
              setLightbox(null);
            }}
          >
            ×
          </button>

          <img
            src={lightbox}
            alt=""
            onClick={(event) => event.stopPropagation()}
          />
        </div>
      )}
    </div>
  );
}

/* =========================================================
   12. TURN COMPONENT
========================================================= */

function Turn({
  message,
  language,
  elapsed,
  liked,
  disliked,
  speaking,
  onSpeak,
  onEdit,
  onLike,
  onDislike,
  onCopy,
  onImageClick,
}) {
  /* USER MESSAGE */

  if (message.role === "user") {
    return (
      <div className="antimate-turn user">
        <div className="antimate-user-row">
          <p className="antimate-user-text">
            {message.text}
          </p>

          <button
            type="button"
            className="antimate-ghost-btn antimate-edit-message"
            aria-label="Edit question"
            title="Edit question"
            onClick={onEdit}
          >
            <Icon.Edit />
          </button>
        </div>
      </div>
    );
  }

  /* ASSISTANT MESSAGE */

  return (
    <div className="antimate-turn assistant">
      <div className="antimate-answer">

        {/* STATUS */}

        {message.pending && (
          <div className="antimate-answer-meta">
            <span className="antimate-answer-status">
              <span className="antimate-dot" />

              {formatStatus(message.status) || "Analyzing"}

              {elapsed > 0 && (
                <span className="antimate-elapsed">
                  · {elapsed}s
                </span>
              )}
            </span>
          </div>
        )}

        {/* REASONING — ONE POSITION, LEFT SIDE */}

        {message.reasoning && (
          <div className="antimate-reasoning">
            <details className="antimate-tool-text">
              <summary>Thinking summary</summary>
              <pre>{message.reasoning}</pre>
            </details>
          </div>
        )}

        
        {/* ANSWER */}

        {message.text && (
          <div className="antimate-assistant-text">
            <span className="antimate-text-segment">
              {message.text}
            </span>

            {message.pending && (
              <span className="antimate-caret" />
            )}
          </div>
        )}

        {/* IMAGES */}

        {message.images?.length > 0 && (
          <div className="antimate-image-gallery">
            {message.images.map((image, index) => (
              <a
                key={`${message.id}-image-${index}`}
                className="antimate-image-item"
                href={image.source}
                target="_blank"
                rel="noopener noreferrer"
                title={image.title}
                onClick={(event) => {
                  event.preventDefault();
                  onImageClick(image.image);
                }}
              >
                <img
                  src={image.image}
                  alt={image.title}
                  loading="lazy"
                  onError={(event) => {
                    event.currentTarget.classList.add(
                      "image-load-failed"
                    );
                  }}
                />

                <span className="antimate-image-title">
                  {image.title}
                </span>
              </a>
            ))}
          </div>
        )}

        {/* SINGLE FOOTER: LEFT INFORMATION + RIGHT ACTIONS */}

        {(
          message.reasoning ||
          message.toolView ||
          (!message.pending &&
            (message.text || message.images?.length > 0))
        ) && (
          <div className="antimate-answer-footer">

            {/* LEFT SIDE */}

            <div className="antimate-tool-left">

              {message.reasoning && (
                <details className="antimate-tool-text">
                  <summary>Thinking summary</summary>
                  <pre>{message.reasoning}</pre>
                </details>
              )}

              {message.toolView && (
                <details className="antimate-tool-text antimate-details">
                  <summary>Tool activity</summary>
                  <pre>
                    {typeof message.toolView === "string"
                      ? message.toolView
                      : JSON.stringify(message.toolView, null, 2)}
                  </pre>
                </details>
              )}

            </div>

            {/* RIGHT SIDE */}

            {!message.pending &&
              (message.text || message.images?.length > 0) && (
                <div className="antimate-answer-actions">

                 {message.text && language === "English" && (
  <button
    type="button"
    className={`antimate-ghost-btn ${
      speaking ? "speaking" : ""
    }`}
    aria-label={
      speaking
        ? "Stop speaking"
        : "Read response aloud"
    }
    title={
      speaking
        ? "Stop speaking"
        : "Read response aloud"
    }
    onClick={onSpeak}
  >
    {speaking
      ? <Icon.VolumeOff />
      : <Icon.Volume />}
  </button>
)}
                  <button
                    type="button"
                    className="antimate-ghost-btn"
                    aria-label="Copy"
                    title="Copy response"
                    onClick={onCopy}
                  >
                    <Icon.Copy />
                  </button>

                  <button
                    type="button"
                    className={`antimate-ghost-btn ${
                      liked ? "liked" : ""
                    }`}
                    aria-label="Like"
                    aria-pressed={liked}
                    onClick={onLike}
                  >
                    <Icon.ThumbsUp />
                  </button>

                  <button
                    type="button"
                    className={`antimate-ghost-btn ${
                      disliked ? "liked" : ""
                    }`}
                    aria-label="Dislike"
                    aria-pressed={disliked}
                    onClick={onDislike}
                  >
                    <Icon.ThumbsDown />
                  </button>

                </div>
              )}

          </div>
        )}

      </div>
    </div>
  );
}
