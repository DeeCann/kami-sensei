import { motion, useReducedMotion, useScroll, useTransform } from "framer-motion";
import { useRef } from "react";
import heroStudioImage from "@/assets/hero-studio.jpg";
import { Reveal, Stagger, StaggerItem, ZEN_EASE } from "@/components/Motion";

const Hero = () => {
  const sectionRef = useRef<HTMLElement>(null);
  const prefersReduced = useReducedMotion();

  const { scrollYProgress } = useScroll({
    target: sectionRef,
    offset: ["start start", "end start"],
  });

  const parallaxY = useTransform(scrollYProgress, [0, 1], prefersReduced ? [0, 0] : [0, 90]);

  return (
    <section
      ref={sectionRef}
      id="hero"
      className="relative min-h-[620px] lg:min-h-[calc(100vh-6rem)] flex items-center overflow-hidden"
    >
      {/* Layer 1: Scroll parallax container */}
      <motion.div
        style={{ y: parallaxY }}
        className="absolute inset-0 w-full h-full will-change-transform"
      >
        {/* Layer 2: Ultra-slow 24s breathing drift (Ken Burns) */}
        <div className="w-full h-full animate-hero-breathe">
          {/* Layer 3: Soft mist-to-sharp entrance */}
          <motion.img
            src={heroStudioImage}
            alt="A woman resting on a lounger in a calm Japanese treatment room with shoji screens, tatami and a bamboo garden"
            loading="eager"
            {...{ fetchpriority: "high" }}
            initial={prefersReduced ? false : { opacity: 0.82, filter: "blur(6px)" }}
            animate={{ opacity: 1, filter: "blur(0px)" }}
            transition={{ duration: 1.5, ease: ZEN_EASE }}
            className="w-full h-full object-cover object-[100%_42%]"
          />
        </div>
      </motion.div>

      {/* Layer 4: Komorebi (木漏れ日) — subtle warm morning sunlight drifting through bamboo */}
      <div aria-hidden="true" className="absolute inset-0 overflow-hidden pointer-events-none">
        <div
          className="animate-komorebi-a absolute -top-1/4 right-[8%] w-[58%] h-[130%] mix-blend-soft-light"
          style={{
            background:
              "radial-gradient(ellipse at 50% 35%, rgba(255, 245, 220, 0.85) 0%, rgba(255, 236, 198, 0.28) 42%, rgba(255, 236, 198, 0) 72%)",
          }}
        />
        <div
          className="animate-komorebi-b absolute top-[5%] right-[28%] w-[44%] h-[110%] mix-blend-soft-light"
          style={{
            background:
              "radial-gradient(ellipse at 45% 50%, rgba(255, 248, 230, 0.7) 0%, rgba(246, 241, 233, 0.2) 45%, rgba(246, 241, 233, 0) 75%)",
          }}
        />
      </div>

      {/* Readability gradients */}
      <div className="absolute inset-0 bg-gradient-to-r from-washi via-washi/85 to-washi/0 lg:via-washi/60 hidden sm:block pointer-events-none" />
      <div className="absolute inset-0 bg-washi/75 sm:hidden pointer-events-none" />

      <div className="relative w-full max-w-7xl mx-auto px-6 lg:px-10 py-24">
        <Stagger className="max-w-xl relative" stagger={0.12} delay={0.1} immediate>
          <StaggerItem>
            <p className="text-xs tracking-[0.35em] uppercase text-moss mb-8">
              Trichology · Head Spa · Head Mental Care
            </p>
          </StaggerItem>
          <StaggerItem>
            <h1 className="font-serif text-5xl lg:text-7xl leading-[1.1] mb-8">
              Healthy hair<br />begins<br /><span className="text-wood">in stillness.</span>
            </h1>
          </StaggerItem>
          <StaggerItem>
            <p className="text-lg leading-relaxed max-w-md text-walnut/80 mb-12">
              For generations in Japan, the scalp has been tended like a garden. We bring that ritual together with Scandinavian simplicity and modern trichology.
            </p>
          </StaggerItem>
          <StaggerItem>
            <div className="flex flex-wrap items-center gap-6">
              <a
                href="#konsultacja"
                className="bg-walnut text-washi px-9 py-4 text-sm tracking-widest uppercase hover:bg-wood transition-colors duration-300"
              >
                Book a diagnosis
              </a>
              <a
                href="#rytual"
                className="text-sm tracking-widest uppercase border-b border-walnut pb-1 hover:text-wood hover:border-wood transition-colors duration-300"
              >
                Discover the ritual
              </a>
            </div>
          </StaggerItem>
        </Stagger>
      </div>

      <Reveal
        immediate
        delay={0.55}
        y={-12}
        className="hidden lg:block absolute right-10 top-10 font-serif text-sm text-washi tracking-[0.5em] drop-shadow"
      >
        <div style={{ writingMode: "vertical-rl" }}>髪を整え、心を整える</div>
      </Reveal>
    </section>
  );
};

export default Hero;
