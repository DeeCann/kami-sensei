import { motion } from "framer-motion";
import { ParallaxImage, Reveal, Stagger, StaggerItem, VIEWPORT_ONCE, ZEN_EASE } from "@/components/Motion";
import SectionLabel from "./SectionLabel";

const pts = [
  ["一", "Optical craftsmanship", "Lenses ground in Japan, with a sharp image to the very edge of the frame."],
  ["二", "Matched to your studio", "We advise which model suits the way you work."],
  ["三", "Learning to use it", "Every device begins with training at the Kami Sensei Academy."],
];

const marks = [
  ["top-[22%] left-[28%]", "1", "200× optics"],
  ["top-[48%] right-[14%]", "2", "Polarised light"],
  ["bottom-[18%] left-[18%]", "3", "Hinoki wood stand"],
];

const Tools = () => (
  <section id="narzedzia" className="bg-oat py-28 lg:py-40 overflow-hidden">
    <div className="max-w-7xl mx-auto px-6 lg:px-10 grid lg:grid-cols-12 gap-16 lg:gap-12 items-center">
      <div className="lg:col-span-5 order-2 lg:order-1">
        <Reveal>
          <SectionLabel num="06" title="Tools" jp="（どうぐ）" />
          <h2 className="font-serif text-4xl lg:text-5xl leading-tight mb-8">See before<br />you touch.</h2>
          <p className="text-lg text-walnut/70 leading-relaxed mb-6">
            In Japanese tradition, a good tool is an extension of the craftsman's hand. We see the trichology camera the same way: it lets you look at the scalp with a precision the eye alone cannot offer.
          </p>
          <p className="text-walnut/70 leading-relaxed mb-10">
            We work with Japanese optical manufacturers and, as their partner, bring selected devices for clinics and trichologists to Poland.
          </p>
        </Reveal>
        <Reveal delay={0.1}>
          <div id="partner-note" className="flex items-center gap-5 border-l-2 border-hanko pl-6 mb-12">
            <div>
              <p className="text-xs tracking-[0.3em] uppercase text-hanko mb-2">Partner & distributor in Poland</p>
              <p className="font-serif text-xl leading-snug">Kyōto Optical Works <span className="text-walnut/50">· 京都光学</span></p>
            </div>
          </div>
        </Reveal>
        <Stagger as="ul" className="space-y-6 mb-12" stagger={0.09}>
          {pts.map(([k, t, d]) => (
            <StaggerItem key={t} as="li" className="flex gap-5">
              <span className="font-serif text-wood text-lg w-6">{k}</span>
              <div>
                <h3 className="font-serif text-lg mb-1">{t}</h3>
                <p className="text-sm text-walnut/65 leading-relaxed">{d}</p>
              </div>
            </StaggerItem>
          ))}
        </Stagger>
        <Reveal delay={0.15} className="flex flex-wrap items-center gap-x-8 gap-y-4">
          <a href="#konsultacja" className="bg-walnut text-washi px-9 py-4 text-sm tracking-widest uppercase hover:bg-wood transition-colors duration-300">Book a demonstration</a>
          <a href="#konsultacja" className="text-sm tracking-widest uppercase border-b border-walnut pb-1 hover:text-wood hover:border-wood transition-colors duration-300">Ask about availability</a>
        </Reveal>
      </div>
      <div className="lg:col-span-7 order-1 lg:order-2 relative">
        <div className="relative bg-washi">
          <ParallaxImage
            src="https://storage.googleapis.com/uxpilot-auth.appspot.com/gen_cb084897b6_1e6b85f26624de35.png"
            alt="Trichology camera on a wooden stand"
            strength={40}
            className="w-full aspect-[5/4]"
          />
          {marks.map(([pos, n, l], idx) => (
            <motion.div
              key={n}
              className={`absolute ${pos} z-10 flex items-center gap-3`}
              initial={{ opacity: 0, scale: 0.88 }}
              whileInView={{ opacity: 1, scale: 1 }}
              viewport={VIEWPORT_ONCE}
              transition={{ duration: 0.6, delay: 0.25 + idx * 0.14, ease: ZEN_EASE }}
            >
              <span className="relative w-7 h-7 flex items-center justify-center">
                <span className="absolute inset-0 rounded-full border border-walnut/60 animate-zen-pulse" />
                <span className="relative w-7 h-7 rounded-full border border-walnut bg-washi/90 text-[11px] flex items-center justify-center font-serif">{n}</span>
              </span>
              <span className="hidden sm:inline text-[11px] tracking-widest uppercase bg-washi/90 backdrop-blur-[2px] px-3 py-1.5">{l}</span>
            </motion.div>
          ))}
        </div>
        <span className="absolute -bottom-5 right-6 z-10 w-14 h-14 bg-hanko text-washi font-serif text-2xl flex items-center justify-center rounded-[3px]">匠</span>
        <p className="mt-8 text-xs tracking-widest uppercase text-walnut/50">Hikari Series · trichoscopy camera</p>
      </div>
    </div>
  </section>
);

export default Tools;
