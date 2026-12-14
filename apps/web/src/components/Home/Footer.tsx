import { Instagram, Youtube, Pin } from "lucide-react";
import { Reveal } from "@/components/Motion";

const Footer = () => (
  <footer id="footer" className="bg-forest text-washi py-16">
    <Reveal>
      <div className="max-w-7xl mx-auto px-6 lg:px-10 flex flex-col md:flex-row justify-between gap-10 items-start md:items-center">
        <div className="flex items-center gap-4">
          <img src="https://storage.googleapis.com/uxpilot-auth.appspot.com/script_ks_symbol_cream_8ec7f7c1930bb635.png" alt="Kami Sensei logo mark" className="h-14 w-auto" />
          <img src="https://storage.googleapis.com/uxpilot-auth.appspot.com/script_ks_wordmark_cream_4c613c1667c9c573.png" alt="Kami Sensei" className="h-4 w-auto" />
        </div>
        <nav className="flex flex-wrap gap-8 text-xs tracking-widest uppercase text-sand">
          <a href="#filozofia" className="hover:text-washi transition-colors duration-300">Philosophy</a>
          <a href="#rytual" className="hover:text-washi transition-colors duration-300">Ritual</a>
          <a href="#dziennik" className="hover:text-washi transition-colors duration-300">Journal</a>
          <a href="#konsultacja" className="hover:text-washi transition-colors duration-300">Contact</a>
        </nav>
        <div className="flex gap-5">
          <Instagram className="w-5 h-5 hover:text-sand transition-colors duration-300 cursor-pointer" />
          <Pin className="w-5 h-5 hover:text-sand transition-colors duration-300 cursor-pointer" />
          <Youtube className="w-5 h-5 hover:text-sand transition-colors duration-300 cursor-pointer" />
        </div>
      </div>
      <p className="max-w-7xl mx-auto px-6 lg:px-10 mt-10 pt-8 border-t border-washi/15 text-xs text-sand/70">
        © 2025 Kami Sensei. Scalp care inspired by Japan.
      </p>
    </Reveal>
  </footer>
);

export default Footer;
