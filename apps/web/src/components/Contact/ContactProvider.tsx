import {
  CheckCircle2,
  Loader2,
  Mail,
  RefreshCw,
  Send,
  ShieldCheck,
  X,
} from "lucide-react";
import {
  createContext,
  type FormEvent,
  type ReactNode,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
} from "react";
import { Link } from "react-router-dom";
import { api } from "@/lib/api";

export const CONTACT_EMAIL = "contact@kamisensei.com";

interface ContactContextValue {
  isOpen: boolean;
  openContact: () => void;
  closeContact: () => void;
}

const ContactContext = createContext<ContactContextValue | null>(null);

export const useContact = () => {
  const ctx = useContext(ContactContext);
  if (!ctx) {
    throw new Error("useContact must be used within ContactProvider");
  }
  return ctx;
};

interface ChallengeState {
  question: string;
  token: string;
}

export const ContactProvider = ({ children }: { children: ReactNode }) => {
  const [isOpen, setIsOpen] = useState(false);

  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [message, setMessage] = useState("");
  const [website, setWebsite] = useState(""); // Honeypot field
  const [challenge, setChallenge] = useState<ChallengeState | null>(null);
  const [challengeLoading, setChallengeLoading] = useState(false);
  const [challengeError, setChallengeError] = useState<string | null>(null);
  const [challengeAnswer, setChallengeAnswer] = useState("");
  const [consent, setConsent] = useState(false);

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [submitted, setSubmitted] = useState(false);

  const nameInputRef = useRef<HTMLInputElement>(null);
  const previousFocusRef = useRef<HTMLElement | null>(null);

  const loadChallenge = useCallback(async () => {
    setChallengeLoading(true);
    setChallengeError(null);
    setChallengeAnswer("");
    try {
      const data = await api.getContactChallenge();
      setChallenge({ question: data.question, token: data.token });
    } catch {
      setChallenge(null);
      setChallengeError("Could not load security check. Please retry.");
    } finally {
      setChallengeLoading(false);
    }
  }, []);

  const resetForm = useCallback(() => {
    setName("");
    setEmail("");
    setMessage("");
    setWebsite("");
    setChallengeAnswer("");
    setConsent(false);
    setError(null);
    setSubmitted(false);
  }, []);

  const openContact = useCallback(() => {
    previousFocusRef.current =
      document.activeElement instanceof HTMLElement ? document.activeElement : null;
    setError(null);
    setIsOpen(true);
  }, []);

  const closeContact = useCallback(() => {
    setIsOpen(false);
  }, []);

  // Load fresh security challenge each time modal opens (unless already showing success screen)
  useEffect(() => {
    if (isOpen && !submitted) {
      void loadChallenge();
    }
  }, [isOpen, submitted, loadChallenge]);

  // Lock body scroll, handle Escape key, and restore focus
  useEffect(() => {
    if (!isOpen) return;

    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    const rafId = window.requestAnimationFrame(() => {
      nameInputRef.current?.focus();
    });

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setIsOpen(false);
      }
    };

    window.addEventListener("keydown", onKeyDown);
    return () => {
      window.cancelAnimationFrame(rafId);
      document.body.style.overflow = prevOverflow;
      window.removeEventListener("keydown", onKeyDown);
      previousFocusRef.current?.focus();
    };
  }, [isOpen]);

  const handleSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setError(null);

    const trimmedName = name.trim();
    const trimmedEmail = email.trim();
    const trimmedMessage = message.trim();

    if (trimmedName.length < 2) {
      setError("Please enter your full name (at least 2 characters).");
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmedEmail)) {
      setError("Please enter a valid email address.");
      return;
    }
    if (trimmedMessage.length < 10) {
      setError("Please write a message of at least 10 characters.");
      return;
    }
    if (!challenge) {
      setError("Security check is not ready yet. Please refresh it and try again.");
      return;
    }
    const numericAnswer = Number(challengeAnswer.trim());
    if (!challengeAnswer.trim() || !Number.isInteger(numericAnswer)) {
      setError("Please enter the numeric answer for the security check.");
      return;
    }
    if (!consent) {
      setError("Please accept the Privacy Policy before sending your message.");
      return;
    }

    setSubmitting(true);
    try {
      await api.sendContactMessage({
        name: trimmedName,
        email: trimmedEmail,
        message: trimmedMessage,
        website,
        challengeToken: challenge.token,
        challengeAnswer: numericAnswer,
        consent: true,
      });
      setSubmitted(true);
    } catch (err) {
      const msg =
        err instanceof Error
          ? err.message
          : `Could not send message. Please write directly to ${CONTACT_EMAIL}.`;
      setError(msg);
      // Refresh challenge on failure so expired/reused/wrong tokens recover cleanly
      if (
        msg.toLowerCase().includes("security") ||
        msg.toLowerCase().includes("verification") ||
        msg.toLowerCase().includes("quickly")
      ) {
        void loadChallenge();
      }
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <ContactContext.Provider value={{ isOpen, openContact, closeContact }}>
      {children}

      {isOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-0 sm:p-4 md:p-6"
          role="dialog"
          aria-modal="true"
          aria-labelledby="contact-modal-title"
        >
          {/* Backdrop */}
          <div
            onClick={closeContact}
            className="fixed inset-0 bg-walnut/55 backdrop-blur-[2px]"
            aria-hidden="true"
          />

          {/* Modal panel */}
          <div className="relative z-10 w-full max-w-xl h-full sm:h-auto sm:max-h-[92vh] bg-washi border border-sand shadow-2xl flex flex-col overflow-hidden sm:rounded-[3px]">
            {/* Header */}
            <div className="flex items-start justify-between gap-4 px-6 sm:px-8 py-5 border-b border-sand bg-washi shrink-0">
              <div>
                <p className="text-[11px] tracking-[0.25em] uppercase text-moss">
                  Contact · <span className="font-serif normal-case tracking-[0.15em]">（おといあわせ）</span>
                </p>
                <h2
                  id="contact-modal-title"
                  className="font-serif text-2xl text-walnut mt-1"
                >
                  Write to Kami Sensei
                </h2>
                <a
                  href={`mailto:${CONTACT_EMAIL}`}
                  className="mt-1.5 inline-flex items-center gap-1.5 text-xs text-walnut/65 hover:text-wood transition-colors"
                >
                  <Mail className="w-3.5 h-3.5 text-moss" aria-hidden="true" />
                  {CONTACT_EMAIL}
                </a>
              </div>

              <button
                type="button"
                onClick={closeContact}
                className="p-2 -mr-2 -mt-1 text-walnut/70 hover:text-walnut transition-colors rounded focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-wood"
                aria-label="Close contact form"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Body */}
            <div className="flex-1 overflow-y-auto px-6 sm:px-8 py-6">
              {submitted ? (
                <div className="py-10 text-center">
                  <div className="mx-auto mb-5 w-12 h-12 rounded-full bg-moss/15 text-moss flex items-center justify-center">
                    <CheckCircle2 className="w-6 h-6" aria-hidden="true" />
                  </div>
                  <h3 className="font-serif text-2xl text-walnut mb-3">
                    Message sent
                  </h3>
                  <p className="text-sm text-walnut/75 leading-relaxed max-w-md mx-auto mb-8">
                    Thank you for reaching out. Your message has been delivered to{" "}
                    <span className="text-walnut font-normal">{CONTACT_EMAIL}</span>{" "}
                    and we will respond as soon as possible.
                  </p>
                  <div className="flex flex-wrap items-center justify-center gap-4">
                    <button
                      type="button"
                      onClick={() => {
                        resetForm();
                        void loadChallenge();
                      }}
                      className="text-xs tracking-widest uppercase border border-walnut text-walnut px-6 py-3 hover:bg-walnut hover:text-washi transition-colors"
                    >
                      Send another message
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        resetForm();
                        closeContact();
                      }}
                      className="text-xs tracking-widest uppercase bg-walnut text-washi px-7 py-3 hover:bg-wood transition-colors"
                    >
                      Close
                    </button>
                  </div>
                </div>
              ) : (
                <form onSubmit={handleSubmit} className="space-y-5" noValidate>
                  {/* Honeypot field — hidden from humans, traps automated bots */}
                  <div
                    aria-hidden="true"
                    className="absolute -left-[9999px] top-auto w-px h-px overflow-hidden"
                  >
                    <label htmlFor="contact-website">Website</label>
                    <input
                      id="contact-website"
                      name="website"
                      type="text"
                      tabIndex={-1}
                      autoComplete="off"
                      value={website}
                      onChange={(e) => setWebsite(e.target.value)}
                    />
                  </div>

                  {/* Full name */}
                  <div>
                    <label
                      htmlFor="contact-name"
                      className="block text-xs tracking-[0.2em] uppercase text-walnut/80 mb-2"
                    >
                      Full name <span className="text-hanko">*</span>
                    </label>
                    <input
                      ref={nameInputRef}
                      id="contact-name"
                      name="name"
                      type="text"
                      required
                      maxLength={120}
                      autoComplete="name"
                      placeholder="e.g. Anna Kowalska"
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      className="w-full bg-white border border-sand px-4 py-3 text-sm text-walnut placeholder:text-walnut/40 focus:outline-none focus:border-wood transition-colors"
                    />
                  </div>

                  {/* Email */}
                  <div>
                    <label
                      htmlFor="contact-email"
                      className="block text-xs tracking-[0.2em] uppercase text-walnut/80 mb-2"
                    >
                      Email address <span className="text-hanko">*</span>
                    </label>
                    <input
                      id="contact-email"
                      name="email"
                      type="email"
                      required
                      maxLength={160}
                      autoComplete="email"
                      placeholder="you@example.com"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      className="w-full bg-white border border-sand px-4 py-3 text-sm text-walnut placeholder:text-walnut/40 focus:outline-none focus:border-wood transition-colors"
                    />
                  </div>

                  {/* Message */}
                  <div>
                    <div className="flex items-baseline justify-between mb-2">
                      <label
                        htmlFor="contact-message"
                        className="block text-xs tracking-[0.2em] uppercase text-walnut/80"
                      >
                        Message <span className="text-hanko">*</span>
                      </label>
                      <span className="text-[11px] text-walnut/50">
                        {message.length} / 3000
                      </span>
                    </div>
                    <textarea
                      id="contact-message"
                      name="message"
                      required
                      rows={5}
                      maxLength={3000}
                      placeholder="Tell us how we can help — consultations, trainings, collaborations or general inquiries…"
                      value={message}
                      onChange={(e) => setMessage(e.target.value)}
                      className="w-full bg-white border border-sand px-4 py-3 text-sm text-walnut placeholder:text-walnut/40 focus:outline-none focus:border-wood transition-colors resize-y min-h-[120px]"
                    />
                  </div>

                  {/* Anti-spam human verification */}
                  <div className="bg-oat/65 border border-sand px-4 py-3.5">
                    <div className="flex items-center justify-between gap-2 mb-2.5">
                      <span className="inline-flex items-center gap-1.5 text-[11px] tracking-[0.2em] uppercase text-moss">
                        <ShieldCheck className="w-3.5 h-3.5" aria-hidden="true" />
                        Anti-spam verification
                      </span>
                      <button
                        type="button"
                        onClick={() => void loadChallenge()}
                        disabled={challengeLoading}
                        className="inline-flex items-center gap-1 text-[11px] tracking-wider uppercase text-walnut/65 hover:text-wood transition-colors disabled:opacity-50"
                        title="Generate a new security question"
                      >
                        <RefreshCw
                          className={`w-3 h-3 ${challengeLoading ? "animate-spin" : ""}`}
                          aria-hidden="true"
                        />
                        Refresh
                      </button>
                    </div>

                    {challengeError ? (
                      <p className="text-xs text-hanko">{challengeError}</p>
                    ) : (
                      <div className="flex flex-wrap items-center gap-3">
                        <label
                          htmlFor="contact-challenge"
                          className="text-sm text-walnut"
                        >
                          What is{" "}
                          <strong className="font-serif text-base text-walnut">
                            {challenge ? challenge.question : "…"}
                          </strong>
                          ? <span className="text-hanko">*</span>
                        </label>
                        <input
                          id="contact-challenge"
                          name="challengeAnswer"
                          type="text"
                          inputMode="numeric"
                          pattern="[0-9]*"
                          required
                          autoComplete="off"
                          placeholder="Answer"
                          value={challengeAnswer}
                          onChange={(e) => setChallengeAnswer(e.target.value)}
                          className="w-24 bg-white border border-sand px-3 py-2 text-sm text-walnut placeholder:text-walnut/40 focus:outline-none focus:border-wood transition-colors"
                        />
                      </div>
                    )}
                  </div>

                  {/* Privacy consent */}
                  <label className="flex items-start gap-3 cursor-pointer select-none">
                    <input
                      type="checkbox"
                      checked={consent}
                      onChange={(e) => setConsent(e.target.checked)}
                      className="mt-0.5 h-4 w-4 accent-walnut border-sand rounded-none cursor-pointer"
                    />
                    <span className="text-xs text-walnut/75 leading-relaxed">
                      I agree to the processing of my contact details in order to answer my inquiry, in accordance with the{" "}
                      <Link
                        to="/privacy-policy"
                        onClick={closeContact}
                        className="underline underline-offset-2 text-walnut hover:text-wood transition-colors"
                      >
                        Privacy Policy
                      </Link>
                      .
                    </span>
                  </label>

                  {/* Error alert */}
                  {error && (
                    <div
                      role="alert"
                      className="border border-hanko/40 bg-hanko/10 px-4 py-3 text-xs text-hanko leading-relaxed"
                    >
                      {error}
                    </div>
                  )}

                  {/* Submit actions */}
                  <div className="pt-2 flex flex-wrap items-center justify-between gap-4">
                    <p className="text-[11px] text-walnut/55">
                      Sent directly to {CONTACT_EMAIL}
                    </p>
                    <button
                      type="submit"
                      disabled={submitting || challengeLoading || !challenge}
                      className="bg-walnut text-washi px-8 py-3.5 text-xs tracking-widest uppercase hover:bg-wood transition-colors duration-300 inline-flex items-center gap-2.5 disabled:opacity-50 disabled:cursor-not-allowed"
                    >
                      {submitting ? (
                        <>
                          <Loader2 className="w-3.5 h-3.5 animate-spin" aria-hidden="true" />
                          Sending…
                        </>
                      ) : (
                        <>
                          Send message
                          <Send className="w-3.5 h-3.5" aria-hidden="true" />
                        </>
                      )}
                    </button>
                  </div>
                </form>
              )}
            </div>
          </div>
        </div>
      )}
    </ContactContext.Provider>
  );
};
