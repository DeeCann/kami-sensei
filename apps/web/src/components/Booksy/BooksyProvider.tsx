import { Calendar, Loader2, SquareArrowOutUpRight, X } from "lucide-react";
import {
  createContext,
  type AnchorHTMLAttributes,
  type MouseEvent,
  type ReactNode,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
} from "react";

export const BOOKSY_BUSINESS_ID = "257126";
export const BOOKSY_COUNTRY = "pl";
export const BOOKSY_LANG = "pl";
export const BOOKSY_PROFILE_URL = "https://rzemioslowlosa.booksy.com";

const BOOKSY_WIDGET_SCRIPT_SRC = `https://booksy.com/widget/code.js?id=${BOOKSY_BUSINESS_ID}&country=${BOOKSY_COUNTRY}&lang=${BOOKSY_LANG}&mode=inline`;

interface BooksyContextValue {
  isOpen: boolean;
  openBooking: () => void;
  closeBooking: () => void;
}

const BooksyContext = createContext<BooksyContextValue | null>(null);

export const useBooksy = () => {
  const ctx = useContext(BooksyContext);
  if (!ctx) {
    throw new Error("useBooksy must be used within BooksyProvider");
  }
  return ctx;
};

interface BooksyBookingLinkProps
  extends Omit<AnchorHTMLAttributes<HTMLAnchorElement>, "href"> {
  children: ReactNode;
  showIcon?: boolean;
  iconClassName?: string;
}

export const BooksyBookingLink = ({
  children,
  onClick,
  showIcon = true,
  iconClassName = "w-3.5 h-3.5",
  ...rest
}: BooksyBookingLinkProps) => {
  const { openBooking } = useBooksy();

  const handleClick = (e: MouseEvent<HTMLAnchorElement>) => {
    onClick?.(e);
    if (
      e.defaultPrevented ||
      e.button !== 0 ||
      e.metaKey ||
      e.ctrlKey ||
      e.shiftKey ||
      e.altKey
    ) {
      return;
    }
    e.preventDefault();
    openBooking();
  };

  return (
    <a
      href={BOOKSY_PROFILE_URL}
      target="_blank"
      rel="noopener noreferrer"
      onClick={handleClick}
      {...rest}
    >
      {children}
      {showIcon && <Calendar className={iconClassName} aria-hidden="true" />}
    </a>
  );
};

export const BooksyProvider = ({ children }: { children: ReactNode }) => {
  const [isOpen, setIsOpen] = useState(false);
  const [hasOpened, setHasOpened] = useState(false);
  const [isReady, setIsReady] = useState(false);
  const [hasError, setHasError] = useState(false);

  const hostRef = useRef<HTMLDivElement>(null);
  const closeButtonRef = useRef<HTMLButtonElement>(null);
  const previousFocusRef = useRef<HTMLElement | null>(null);

  const openBooking = useCallback(() => {
    previousFocusRef.current =
      document.activeElement instanceof HTMLElement ? document.activeElement : null;
    setHasOpened(true);
    setIsOpen(true);
  }, []);

  const closeBooking = useCallback(() => {
    setIsOpen(false);
  }, []);

  // Lock body scroll, handle Escape key, and manage focus while modal is open
  useEffect(() => {
    if (!isOpen) return;

    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    const rafId = window.requestAnimationFrame(() => {
      closeButtonRef.current?.focus();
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

  // Lazily inject Booksy official widget script on first modal open
  useEffect(() => {
    if (!hasOpened) return;
    const host = hostRef.current;
    if (!host) return;

    let iframeLoadHandler: (() => void) | null = null;
    let observedIframe: HTMLIFrameElement | null = null;

    const markReady = () => setIsReady(true);

    const attachIframeListener = () => {
      const iframe = host.querySelector("iframe");
      if (iframe && iframe !== observedIframe) {
        observedIframe = iframe;
        iframe.setAttribute("title", "Booksy – Gabinet Rzemiosło Włosa");
        iframeLoadHandler = () => markReady();
        iframe.addEventListener("load", iframeLoadHandler, { once: true });
      }
    };

    const observer = new MutationObserver(() => {
      attachIframeListener();
    });
    observer.observe(host, { childList: true, subtree: true });
    attachIframeListener();

    const onMessage = (event: MessageEvent) => {
      if (typeof event.origin === "string" && !event.origin.includes("booksy.")) {
        return;
      }
      const events = event.data?.events;
      if (!events) return;
      if (events.ready || events.resize) {
        markReady();
      }
      if (events.close) {
        setIsOpen(false);
      }
    };
    window.addEventListener("message", onMessage);

    const fallbackTimer = window.setTimeout(() => {
      markReady();
    }, 6000);

    if (host.dataset.booksyLoaded !== "true") {
      host.dataset.booksyLoaded = "true";
      const script = document.createElement("script");
      script.type = "text/javascript";
      script.async = true;
      script.src = BOOKSY_WIDGET_SCRIPT_SRC;
      script.onerror = () => {
        setHasError(true);
        setIsReady(true);
      };
      host.appendChild(script);
    }

    return () => {
      observer.disconnect();
      window.removeEventListener("message", onMessage);
      window.clearTimeout(fallbackTimer);
      if (observedIframe && iframeLoadHandler) {
        observedIframe.removeEventListener("load", iframeLoadHandler);
      }
    };
  }, [hasOpened]);

  return (
    <BooksyContext.Provider value={{ isOpen, openBooking, closeBooking }}>
      {children}

      {hasOpened && (
        <div
          className={`fixed inset-0 z-50 flex items-center justify-center p-0 sm:p-4 md:p-6 transition-opacity duration-200 ${
            isOpen
              ? "visible opacity-100 pointer-events-auto"
              : "invisible opacity-0 pointer-events-none"
          }`}
          role="dialog"
          aria-modal={isOpen ? "true" : undefined}
          aria-hidden={!isOpen}
          aria-labelledby="booksy-modal-title"
        >
          {/* Backdrop */}
          <div
            onClick={closeBooking}
            className="fixed inset-0 bg-walnut/55 backdrop-blur-[2px]"
            aria-hidden="true"
          />

          {/* Modal container */}
          <div
            className={`relative z-10 w-full max-w-[820px] h-full sm:h-auto sm:max-h-[90vh] bg-washi border border-sand shadow-2xl flex flex-col overflow-hidden sm:rounded-[3px] transition-transform duration-200 ${
              isOpen ? "translate-y-0 scale-100" : "translate-y-2 scale-[0.98]"
            }`}
          >
            {/* Header */}
            <div className="flex items-center justify-between gap-4 px-5 sm:px-7 py-4 border-b border-sand bg-washi shrink-0">
              <div className="min-w-0">
                <p className="text-[11px] tracking-[0.25em] uppercase text-moss">
                  Booksy · Online Booking
                </p>
                <h2
                  id="booksy-modal-title"
                  className="font-serif text-lg sm:text-xl text-walnut truncate mt-0.5"
                >
                  Gabinet Rzemiosło Włosa
                </h2>
              </div>

              <div className="flex items-center gap-3 sm:gap-4 shrink-0">
                <a
                  href={BOOKSY_PROFILE_URL}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="hidden sm:inline-flex items-center gap-1.5 text-xs tracking-widest uppercase text-walnut/70 hover:text-wood transition-colors"
                >
                  Open in Booksy
                  <SquareArrowOutUpRight className="w-3 h-3" aria-hidden="true" />
                </a>
                <button
                  ref={closeButtonRef}
                  type="button"
                  onClick={closeBooking}
                  className="p-2 -mr-2 text-walnut/70 hover:text-walnut transition-colors rounded focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-wood"
                  aria-label="Close booking calendar"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
            </div>

            {/* Widget viewport */}
            <div className="relative flex-1 overflow-y-auto bg-white min-h-[640px]">
              {!isReady && !hasError && (
                <div className="absolute inset-0 z-10 flex flex-col items-center justify-center gap-3 bg-washi/95 text-walnut/75">
                  <Loader2 className="w-6 h-6 animate-spin text-moss" aria-hidden="true" />
                  <p className="text-xs tracking-[0.2em] uppercase">
                    Loading Booksy calendar…
                  </p>
                </div>
              )}

              {hasError ? (
                <div className="flex flex-col items-center justify-center text-center px-6 py-20 bg-washi h-full">
                  <p className="font-serif text-xl text-walnut mb-3">
                    Could not load the embedded calendar
                  </p>
                  <p className="text-sm text-walnut/70 max-w-md mb-8">
                    Your browser or privacy extension may be blocking external booking widgets.
                    You can book directly on our Booksy page.
                  </p>
                  <a
                    href={BOOKSY_PROFILE_URL}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="bg-walnut text-washi px-8 py-3.5 text-xs tracking-widest uppercase hover:bg-wood transition-colors inline-flex items-center gap-2.5"
                  >
                    Open Booksy
                    <SquareArrowOutUpRight className="w-3.5 h-3.5" aria-hidden="true" />
                  </a>
                </div>
              ) : (
                <div ref={hostRef} className="booksy-embed-host w-full" />
              )}
            </div>
          </div>
        </div>
      )}
    </BooksyContext.Provider>
  );
};
