import { Instagram, Linkedin } from "lucide-react";
import { Link } from "react-router-dom";
import logoSymbolCream from "@/assets/logo-symbol-cream.png";
import logoWordmarkCream from "@/assets/logo-wordmark-cream.png";
import { useContact } from "@/components/Contact/ContactProvider";
import { Reveal } from "@/components/Motion";

const Footer = () => {
  const { openContact } = useContact();

  return (
  <footer id="footer" className="bg-forest text-washi py-16">
    <div className="max-w-7xl mx-auto px-6 lg:px-10 flex flex-col md:flex-row justify-between gap-10 items-start md:items-center">
      <Reveal delay={0}>
        <Link to="/" className="flex items-center gap-4">
          <img src={logoSymbolCream} alt="Kami Sensei logo mark" className="h-14 w-auto" />
          <img src={logoWordmarkCream} alt="Kami Sensei" className="h-4 w-auto" />
        </Link>
      </Reveal>
      <Reveal delay={0.1}>
        <nav className="flex flex-wrap gap-8 text-xs tracking-widest uppercase text-sand">
          <a href="/#filozofia" className="hover:text-washi transition-colors duration-300">Philosophy</a>
          <a href="/#rytual" className="hover:text-washi transition-colors duration-300">Ritual</a>
          <Link to="/trainings" className="hover:text-washi transition-colors duration-300">Trainings</Link>
          <button
            type="button"
            onClick={openContact}
            className="uppercase tracking-widest hover:text-washi transition-colors duration-300"
          >
            Contact
          </button>
          <Link to="/privacy-policy" className="hover:text-washi transition-colors duration-300">Privacy Policy</Link>
        </nav>
      </Reveal>
      <Reveal delay={0.18}>
        <div className="flex gap-5">
          <a
            href="https://www.instagram.com/rzemioslowlosa/"
            target="_blank"
            rel="noopener noreferrer"
            aria-label="Instagram – Rzemiosło Włosa"
            className="hover:text-sand transition-colors duration-300"
          >
            <Instagram className="w-5 h-5" />
          </a>
          <a
            href="https://www.linkedin.com/company/kami-sensei"
            target="_blank"
            rel="noopener noreferrer"
            aria-label="LinkedIn – Kami Sensei"
            className="hover:text-sand transition-colors duration-300"
          >
            <Linkedin className="w-5 h-5" />
          </a>
        </div>
      </Reveal>
    </div>
    <Reveal delay={0.25} y={10}>
      <p className="max-w-7xl mx-auto px-6 lg:px-10 mt-10 pt-8 border-t border-washi/15 text-xs text-sand/70">
        © {Math.max(2026, new Date().getFullYear())} Kami Sensei. Nourishing what grows on your head — and quieting what lives within it.
      </p>
    </Reveal>
  </footer>
  );
};

export default Footer;
