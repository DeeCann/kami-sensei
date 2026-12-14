import { motion } from "framer-motion";
import { Menu } from "lucide-react";
import { ZEN_EASE } from "@/components/Motion";

const items = [
  ["#filozofia", "Philosophy", "（てつがく）"],
  ["#diagnoza", "Diagnosis", "（しんだん）"],
  ["#rytual", "Ritual", "（ぎしき）"],
  ["#skladniki", "Ingredients", "（せいぶん）"],
  ["#szkolenia", "Training", "（けんしゅう）"],
  ["#headspa", "Head Spa", "（へっどすぱ）"],
  ["#narzedzia", "Tools", "（どうぐ）"],
];

const Header = () => (
  <motion.header
    id="header"
    className="relative z-20 bg-washi"
    initial={{ opacity: 0, y: -8 }}
    animate={{ opacity: 1, y: 0 }}
    transition={{ duration: 0.65, ease: ZEN_EASE }}
  >
    <div className="max-w-7xl mx-auto px-6 lg:px-10 h-24 flex items-center justify-between">
      <a href="#" className="flex items-center gap-4 group" aria-label="Kami Sensei">
        <img src="https://storage.googleapis.com/uxpilot-auth.appspot.com/script_ks_symbol_green_0737ee16602d74c3.png" alt="Kami Sensei logo mark" className="h-14 w-auto transition-transform duration-500 group-hover:scale-[1.03]" />
        <img src="https://storage.googleapis.com/uxpilot-auth.appspot.com/script_ks_wordmark_green_1119d2daae310cbb.png" alt="Kami Sensei" className="h-5 w-auto hidden sm:block" />
      </a>
      <nav className="hidden md:flex items-start gap-5 lg:gap-8 text-xs lg:text-sm tracking-widest uppercase">
        {items.map(([href, label, jp]) => (
          <a key={href} href={href} className="hover:text-wood transition-colors duration-300 text-center">
            <span className={`block ${label === "Training" ? "border-b border-hanko pb-0.5" : ""}`}>{label}</span>
            <span className="block font-serif normal-case text-[10px] tracking-[0.15em] text-walnut/50 mt-1.5">{jp}</span>
          </a>
        ))}
      </nav>
      <a href="#konsultacja" className="hidden md:inline-block text-sm tracking-widest uppercase border border-walnut px-6 py-3 hover:bg-walnut hover:text-washi transition-colors duration-300 text-center">
        Consultation<span className="block font-serif normal-case text-[10px] tracking-[0.15em] opacity-60 mt-1">（そうだん）</span>
      </a>
      <button className="md:hidden text-xl" aria-label="Menu"><Menu /></button>
    </div>
  </motion.header>
);

export default Header;
