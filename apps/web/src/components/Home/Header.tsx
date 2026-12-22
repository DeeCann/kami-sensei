import { AnimatePresence, motion } from "framer-motion";
import { Menu, X } from "lucide-react";
import { useEffect, useState } from "react";
import { ZEN_EASE } from "@/components/Motion";

const items = [
  ["#filozofia", "Philosophy", "（てつがく）"],
  ["#rytual", "Ritual", "（ぎしき）"],
  ["#skladniki", "Ingredients", "（せいぶん）"],
  ["#gabinet", "Atelier", "（さろん）"],
  ["#szkolenia", "Training", "（けんしゅう）"],
  ["#headspa", "Head Spa", "（へっどすぱ）"],
  // Tymczasowo ukryte razem z blokiem Tools
  // ["#narzedzia", "Tools", "（どうぐ）"],
];

const Header = () => {
  const [menuOpen, setMenuOpen] = useState(false);

  useEffect(() => {
    if (!menuOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setMenuOpen(false);
    };
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    window.addEventListener("keydown", onKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener("keydown", onKeyDown);
    };
  }, [menuOpen]);

  return (
    <>
      <motion.header
        id="header"
        className="relative z-30 bg-washi"
        initial={{ opacity: 0, y: -8 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.65, ease: ZEN_EASE }}
      >
        <div className="max-w-7xl mx-auto px-6 lg:px-10 h-24 flex items-center justify-between gap-4">
          <a href="#" className="flex items-center gap-3.5 group shrink-0" aria-label="Kami Sensei">
            <img
              src="https://storage.googleapis.com/uxpilot-auth.appspot.com/script_ks_symbol_green_0737ee16602d74c3.png"
              alt="Kami Sensei logo mark"
              className="h-12 xl:h-14 w-auto shrink-0 transition-transform duration-500 group-hover:scale-[1.03]"
            />
            <img
              src="https://storage.googleapis.com/uxpilot-auth.appspot.com/script_ks_wordmark_green_1119d2daae310cbb.png"
              alt="Kami Sensei"
              className="h-4 xl:h-5 w-auto shrink-0 hidden sm:block"
            />
          </a>

          <nav className="hidden lg:flex items-start gap-5 xl:gap-8 text-xs xl:text-sm tracking-widest uppercase">
            {items.map(([href, label, jp]) => (
              <a
                key={href}
                href={href}
                className="hover:text-wood transition-colors duration-300 text-center whitespace-nowrap shrink-0"
              >
                <span className={`block ${label === "Training" ? "border-b border-hanko pb-0.5" : ""}`}>
                  {label}
                </span>
                <span className="block font-serif normal-case text-[10px] tracking-[0.15em] text-walnut/50 mt-1.5">
                  {jp}
                </span>
              </a>
            ))}
          </nav>

          <a
            href="#konsultacja"
            className="hidden lg:inline-block shrink-0 whitespace-nowrap text-xs xl:text-sm tracking-widest uppercase border border-walnut px-5 xl:px-6 py-3 hover:bg-walnut hover:text-washi transition-colors duration-300 text-center"
          >
            Consultation
            <span className="block font-serif normal-case text-[10px] tracking-[0.15em] opacity-60 mt-1">
              （そうだん）
            </span>
          </a>

          <button
            type="button"
            onClick={() => setMenuOpen(true)}
            className="lg:hidden p-2.5 -mr-2 text-walnut hover:text-wood transition-colors"
            aria-label="Open menu"
            aria-expanded={menuOpen}
          >
            <Menu className="w-6 h-6" />
          </button>
        </div>
      </motion.header>

      {/* Mobile & Tablet Slide-over Drawer (up to <1024px, including iPad Mini 768px) */}
      <AnimatePresence>
        {menuOpen && (
          <div className="fixed inset-0 z-50 lg:hidden">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.25, ease: ZEN_EASE }}
              onClick={() => setMenuOpen(false)}
              className="fixed inset-0 bg-walnut/45"
            />

            <motion.aside
              initial={{ x: "100%" }}
              animate={{ x: 0 }}
              exit={{ x: "100%" }}
              transition={{ duration: 0.38, ease: ZEN_EASE }}
              className="fixed right-0 top-0 bottom-0 w-full max-w-sm bg-washi border-l border-sand flex flex-col justify-between p-8 shadow-2xl overflow-y-auto"
              role="dialog"
              aria-modal="true"
              aria-label="Site navigation"
            >
              <div>
                <div className="flex items-center justify-between pb-6 border-b border-sand">
                  <a
                    href="#"
                    onClick={() => setMenuOpen(false)}
                    className="flex items-center gap-3 shrink-0"
                    aria-label="Kami Sensei"
                  >
                    <img
                      src="https://storage.googleapis.com/uxpilot-auth.appspot.com/script_ks_symbol_green_0737ee16602d74c3.png"
                      alt="Kami Sensei logo mark"
                      className="h-11 w-auto shrink-0"
                    />
                    <img
                      src="https://storage.googleapis.com/uxpilot-auth.appspot.com/script_ks_wordmark_green_1119d2daae310cbb.png"
                      alt="Kami Sensei"
                      className="h-4 w-auto shrink-0"
                    />
                  </a>
                  <button
                    type="button"
                    onClick={() => setMenuOpen(false)}
                    className="p-2 -mr-2 text-walnut/70 hover:text-walnut transition-colors"
                    aria-label="Close menu"
                  >
                    <X className="w-6 h-6" />
                  </button>
                </div>

                <nav className="mt-8 divide-y divide-sand/70">
                  {items.map(([href, label, jp]) => (
                    <a
                      key={href}
                      href={href}
                      onClick={() => setMenuOpen(false)}
                      className="py-4 flex items-baseline justify-between gap-4 group"
                    >
                      <span
                        className={`text-sm tracking-[0.22em] uppercase transition-colors group-hover:text-wood ${
                          label === "Training" ? "border-b border-hanko pb-0.5" : ""
                        }`}
                      >
                        {label}
                      </span>
                      <span className="font-serif text-xs tracking-[0.15em] text-walnut/50">
                        {jp}
                      </span>
                    </a>
                  ))}
                </nav>
              </div>

              <div className="pt-8 mt-8 border-t border-sand">
                <a
                  href="#konsultacja"
                  onClick={() => setMenuOpen(false)}
                  className="block w-full bg-walnut text-washi py-4 text-center text-xs tracking-[0.25em] uppercase hover:bg-wood transition-colors"
                >
                  Consultation
                  <span className="block font-serif normal-case text-[11px] tracking-[0.15em] text-sand mt-1">
                    （そうだん）
                  </span>
                </a>
              </div>
            </motion.aside>
          </div>
        )}
      </AnimatePresence>
    </>
  );
};

export default Header;
