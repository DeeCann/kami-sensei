import { AnimatePresence, motion } from "framer-motion";
import { useState, type ReactNode } from "react";
import { Reveal, Stagger, StaggerItem, ZEN_EASE } from "@/components/Motion";
import SectionLabel from "./SectionLabel";

interface RitualPillar {
  id: string;
  numeral: string;
  kanji: string;
  jpReading: string;
  title: string;
  short: string;
  lead: string;
  lifeImpact: string;
  hmcImpact: string;
  practice: string;
  icon: ReactNode;
  artwork: ReactNode;
}

const pillars: RitualPillar[] = [
  {
    id: "psychology",
    numeral: "一",
    kanji: "心",
    jpReading: "こころ · Kokoro",
    title: "Psychology",
    short: "How you hold stress shapes how your body breathes.",
    lead: "Thoughts are never silent inside the body. Chronic tension narrows circulation, tightens the scalp and steals rest long before we consciously notice.",
    lifeImpact:
      "Pausing to recognise emotional overload shifts the nervous system out of constant urgency — bringing clearer decisions, gentler presence and room to breathe.",
    hmcImpact:
      "A calmer mind softens cranial fascia tension, helps quiet stress-related shedding and turns daily care from a chore into restorative stillness.",
    practice: "Three slow exhales with unclenched jaw and dropped shoulders before beginning your evening care.",
    icon: (
      <svg viewBox="0 0 32 32" fill="none" className="w-6 h-6" aria-hidden="true">
        <path
          d="M23.5 9.2A10.5 10.5 0 1 0 26.2 18"
          stroke="currentColor"
          strokeWidth="1.25"
          strokeLinecap="round"
        />
        <circle cx="16" cy="16" r="3.5" stroke="currentColor" strokeWidth="1.2" />
      </svg>
    ),
    artwork: (
      <svg viewBox="0 0 220 220" fill="none" className="w-full h-full" aria-hidden="true">
        <path
          d="M168 62A78 78 0 1 0 184 128"
          stroke="currentColor"
          strokeWidth="1.4"
          strokeLinecap="round"
          className="text-wood/55"
        />
        <circle cx="110" cy="110" r="52" stroke="currentColor" strokeWidth="1" strokeDasharray="3 6" className="text-walnut/30" />
        <circle cx="110" cy="110" r="24" stroke="currentColor" strokeWidth="1.2" className="text-hanko/70" />
        <line x1="110" y1="22" x2="110" y2="48" stroke="currentColor" strokeWidth="1" className="text-walnut/25" />
        <line x1="110" y1="172" x2="110" y2="198" stroke="currentColor" strokeWidth="1" className="text-walnut/25" />
      </svg>
    ),
  },
  {
    id: "diet",
    numeral: "二",
    kanji: "食",
    jpReading: "しょく · Shoku",
    title: "Diet",
    short: "Living nourishment that builds hair, skin and quiet energy.",
    lead: "What arrives on your plate becomes the quiet chemistry of your thoughts, your skin barrier and every millimetre of new hair.",
    lifeImpact:
      "Warm, unhurried meals rich in water, natural fats and clean protein stabilise mood, focus and steady energy across the entire day.",
    hmcImpact:
      "Nourishment from within feeds the hair follicle matrix while calming subtle inflammation that clouds both scalp comfort and mental clarity.",
    practice: "Eat one meal a day without screens — noticing warmth, simplicity and enoughness.",
    icon: (
      <svg viewBox="0 0 32 32" fill="none" className="w-6 h-6" aria-hidden="true">
        <path d="M6 16h20a10 10 0 0 1-20 0Z" stroke="currentColor" strokeWidth="1.25" />
        <path d="M12 26h8" stroke="currentColor" strokeWidth="1.25" strokeLinecap="round" />
        <path d="M16 12c0-3 2-5 4-6" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round" />
        <path d="M16 12c0-2.5-1.8-4.2-3.5-5" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round" />
      </svg>
    ),
    artwork: (
      <svg viewBox="0 0 220 220" fill="none" className="w-full h-full" aria-hidden="true">
        <path d="M46 118h128a64 64 0 0 1-128 0Z" stroke="currentColor" strokeWidth="1.3" className="text-wood/60" />
        <line x1="82" y1="186" x2="138" y2="186" stroke="currentColor" strokeWidth="1.2" className="text-walnut/35" />
        <path d="M110 104c0-28 14-48 36-58-4 24-14 44-36 58Z" stroke="currentColor" strokeWidth="1.15" className="text-moss/80" />
        <path d="M110 104c0-22-12-38-30-46 4 20 12 35 30 46Z" stroke="currentColor" strokeWidth="1.15" className="text-hanko/65" />
        <circle cx="110" cy="118" r="78" stroke="currentColor" strokeWidth="0.9" strokeDasharray="2 7" className="text-walnut/20" />
      </svg>
    ),
  },
  {
    id: "movement",
    numeral: "三",
    kanji: "動",
    jpReading: "どう · Dō",
    title: "Movement",
    short: "Rhythm that releases tension and wakes circulation.",
    lead: "Movement is how the body processes what the mind holds onto. Even gentle daily rhythm unlocks stiffness in the neck, shoulders and scalp.",
    lifeImpact:
      "Regular, unforced motion clears mental fog, balances stress hormones and brings you back from abstract thoughts into the living weight of your body.",
    hmcImpact:
      "Healthy blood and lymph flow delivers oxygen and nutrients directly to the scalp — easing the tight shoulder-and-neck tension behind fatigue.",
    practice: "A twenty-minute walk without headphones, letting your shoulders soften and your gaze rest on the horizon.",
    icon: (
      <svg viewBox="0 0 32 32" fill="none" className="w-6 h-6" aria-hidden="true">
        <path
          d="M5 13c4-4 7 4 11 0s7 4 11 0"
          stroke="currentColor"
          strokeWidth="1.25"
          strokeLinecap="round"
        />
        <path
          d="M5 20c4-4 7 4 11 0s7 4 11 0"
          stroke="currentColor"
          strokeWidth="1.25"
          strokeLinecap="round"
        />
      </svg>
    ),
    artwork: (
      <svg viewBox="0 0 220 220" fill="none" className="w-full h-full" aria-hidden="true">
        <path
          d="M28 84c26-26 52 26 82 0s56 26 82 0"
          stroke="currentColor"
          strokeWidth="1.3"
          strokeLinecap="round"
          className="text-wood/60"
        />
        <path
          d="M28 114c26-26 52 26 82 0s56 26 82 0"
          stroke="currentColor"
          strokeWidth="1.3"
          strokeLinecap="round"
          className="text-hanko/70"
        />
        <path
          d="M28 144c26-26 52 26 82 0s56 26 82 0"
          stroke="currentColor"
          strokeWidth="1.1"
          strokeLinecap="round"
          className="text-walnut/30"
        />
        <circle cx="110" cy="110" r="82" stroke="currentColor" strokeWidth="0.9" strokeDasharray="3 6" className="text-walnut/20" />
      </svg>
    ),
  },
  {
    id: "sleep",
    numeral: "四",
    kanji: "眠",
    jpReading: "ねむり · Nemuri",
    title: "Sleep",
    short: "The night stillness where cells and thoughts repair.",
    lead: "Nothing replaces the quiet architecture of deep sleep. It is the only hour in which the brain clears noise and the body truly rebuilds.",
    lifeImpact:
      "Restorative nights sharpen clarity, soften emotional reactivity and gift the next morning a grounded sense of steadiness.",
    hmcImpact:
      "Hair follicle renewal and scalp barrier repair peak during deep sleep — making an unhurried evening wind-down one of the most potent care rituals.",
    practice: "Dim the room an hour before bed and spend two quiet minutes warming the scalp with gentle fingertips.",
    icon: (
      <svg viewBox="0 0 32 32" fill="none" className="w-6 h-6" aria-hidden="true">
        <path
          d="M22.5 19.8A8.5 8.5 0 0 1 12.2 9.5a8.5 8.5 0 1 0 10.3 10.3Z"
          stroke="currentColor"
          strokeWidth="1.25"
          strokeLinejoin="round"
        />
      </svg>
    ),
    artwork: (
      <svg viewBox="0 0 220 220" fill="none" className="w-full h-full" aria-hidden="true">
        <path
          d="M152 136A58 58 0 0 1 84 68a58 58 0 1 0 68 68Z"
          stroke="currentColor"
          strokeWidth="1.35"
          strokeLinejoin="round"
          className="text-wood/65"
        />
        <line x1="34" y1="168" x2="186" y2="168" stroke="currentColor" strokeWidth="1.1" className="text-walnut/30" />
        <line x1="60" y1="180" x2="160" y2="180" stroke="currentColor" strokeWidth="1" className="text-hanko/50" />
        <circle cx="152" cy="64" r="3" fill="currentColor" className="text-hanko/70" />
        <circle cx="170" cy="84" r="2" fill="currentColor" className="text-wood/60" />
      </svg>
    ),
  },
  {
    id: "circle",
    numeral: "五",
    kanji: "縁",
    jpReading: "えん · En",
    title: "Inner Circle",
    short: "Keeping only those who respect your calm and inner order.",
    lead: "Peace is fragile when shared with the wrong energy. Protecting your inner order means stepping away from toxic dynamics and keeping close only those who honour your stillness.",
    lifeImpact:
      "Clear personal boundaries preserve your comfort zone and free quiet emotional energy — replacing subtle daily drain with trust, ease and mutual respect.",
    hmcImpact:
      "Relational tension is one of the deepest hidden drivers of chronic stress — releasing draining ties directly softens nervous-system overload, scalp tightness and stress-related shedding.",
    practice:
      "Notice after each conversation whether you feel calmer or depleted — and give yourself permission to protect your boundaries without guilt.",
    icon: (
      <svg viewBox="0 0 32 32" fill="none" className="w-6 h-6" aria-hidden="true">
        <circle cx="16" cy="16" r="11.5" stroke="currentColor" strokeWidth="1.1" strokeDasharray="2.5 3" />
        <circle cx="13.2" cy="16" r="4.5" stroke="currentColor" strokeWidth="1.25" />
        <circle cx="18.8" cy="16" r="4.5" stroke="currentColor" strokeWidth="1.25" />
      </svg>
    ),
    artwork: (
      <svg viewBox="0 0 220 220" fill="none" className="w-full h-full" aria-hidden="true">
        <circle cx="110" cy="110" r="82" stroke="currentColor" strokeWidth="1.15" strokeDasharray="4 6" className="text-walnut/30" />
        <circle cx="110" cy="110" r="64" stroke="currentColor" strokeWidth="1" className="text-moss/55" />
        <circle cx="92" cy="110" r="34" stroke="currentColor" strokeWidth="1.35" className="text-wood/65" />
        <circle cx="128" cy="110" r="34" stroke="currentColor" strokeWidth="1.35" className="text-hanko/70" />
        <circle cx="110" cy="110" r="3" fill="currentColor" className="text-hanko/75" />
      </svg>
    ),
  },
];

const Ritual = () => {
  const [activeId, setActiveId] = useState<string>(pillars[0].id);
  const active = pillars.find((p) => p.id === activeId) ?? pillars[0];

  return (
    <section id="rytual" className="py-28 lg:py-40">
      <div className="max-w-7xl mx-auto px-6 lg:px-10">
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-8 mb-20">
          <div>
            <Reveal>
              <SectionLabel num="02" title="Ritual" jp="（ぎしき）" />
            </Reveal>
            <Reveal delay={0.1}>
              <h2 className="font-serif text-4xl lg:text-5xl leading-tight">
                Five forms of<br className="hidden sm:block" /> Head Mental Care.
              </h2>
            </Reveal>
          </div>
          <Reveal delay={0.2}>
            <p className="max-w-md text-walnut/70 leading-relaxed">
              A true ritual goes far beyond what touches the hair. It is the quiet alignment of mind, nourishment, motion, sleep and the people you keep close.
            </p>
          </Reveal>
        </div>

        {/* Preserved 5-column horizontal ritual grid */}
        <Stagger as="ol" className="grid sm:grid-cols-2 md:grid-cols-5 gap-8 md:gap-6" stagger={0.09} delay={0.12}>
          {pillars.map((pillar, i) => {
            const isActive = pillar.id === active.id;
            return (
              <StaggerItem key={pillar.id} id={`step-${i + 1}`} as="li">
                <button
                  type="button"
                  onMouseEnter={() => setActiveId(pillar.id)}
                  onFocus={() => setActiveId(pillar.id)}
                  onClick={() => setActiveId(pillar.id)}
                  aria-pressed={isActive}
                  className={`w-full h-full text-left border-t pt-6 pb-2 transition-colors duration-300 group flex flex-col ${
                    isActive
                      ? "border-hanko"
                      : "border-walnut/35 hover:border-walnut"
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span
                      className={`font-serif text-lg transition-colors duration-300 ${
                        isActive ? "text-hanko" : "text-hanko/70 group-hover:text-hanko"
                      }`}
                    >
                      {pillar.numeral}
                    </span>
                    <span
                      className={`transition-colors duration-300 ${
                        isActive ? "text-wood" : "text-walnut/35 group-hover:text-wood"
                      }`}
                    >
                      {pillar.icon}
                    </span>
                  </div>

                  <div className="flex items-baseline justify-between gap-2 mt-5 mb-2">
                    <h3
                      className={`font-serif text-xl transition-colors duration-300 ${
                        isActive ? "text-walnut" : "text-walnut/85 group-hover:text-walnut"
                      }`}
                    >
                      {pillar.title}
                    </h3>
                    <span
                      className={`font-serif text-sm transition-colors duration-300 ${
                        isActive ? "text-hanko" : "text-sand group-hover:text-wood"
                      }`}
                    >
                      {pillar.kanji}
                    </span>
                  </div>

                  <p className="text-sm text-walnut/70 leading-relaxed">{pillar.short}</p>

                  <span
                    className={`mt-4 inline-block text-[10px] tracking-[0.22em] uppercase transition-opacity duration-300 ${
                      isActive ? "text-hanko opacity-100" : "text-walnut/40 opacity-0 group-hover:opacity-80"
                    }`}
                  >
                    Exploring · {pillar.jpReading.split(" · ")[1]}
                  </span>
                </button>
              </StaggerItem>
            );
          })}
        </Stagger>

        {/* Stable Head Mental Care editorial detail stage (zero layout shift, clean cross-fade) */}
        <Reveal delay={0.18} className="mt-14">
          <div className="bg-oat/70 border border-sand relative overflow-hidden">
            <AnimatePresence mode="wait">
              <motion.div
                key={active.id}
                initial={{ opacity: 0, y: 6 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -4 }}
                transition={{ duration: 0.25, ease: ZEN_EASE }}
                className="grid lg:grid-cols-12 gap-8 lg:gap-12 p-8 sm:p-10 lg:p-14 items-center"
              >
                <div className="lg:col-span-8 space-y-6">
                  <div className="flex items-center gap-4">
                    <span className="w-11 h-11 bg-hanko text-washi font-serif text-xl flex items-center justify-center rounded-[3px] shrink-0">
                      {active.kanji}
                    </span>
                    <div>
                      <p className="text-[11px] tracking-[0.28em] uppercase text-moss">
                        Head Mental Care · Pillar {active.numeral} · {active.jpReading}
                      </p>
                      <h3 className="font-serif text-2xl sm:text-3xl text-walnut mt-0.5">
                        {active.title}
                      </h3>
                    </div>
                  </div>

                  <p className="font-serif text-lg sm:text-xl text-walnut/90 leading-relaxed max-w-2xl">
                    {active.lead}
                  </p>

                  <div className="grid sm:grid-cols-2 gap-6 pt-2 border-t border-sand">
                    <div>
                      <p className="text-[11px] uppercase tracking-[0.22em] text-hanko mb-2">
                        Impact on daily life
                      </p>
                      <p className="text-sm text-walnut/75 leading-relaxed">{active.lifeImpact}</p>
                    </div>
                    <div>
                      <p className="text-[11px] uppercase tracking-[0.22em] text-hanko mb-2">
                        Mind, scalp &amp; hair
                      </p>
                      <p className="text-sm text-walnut/75 leading-relaxed">{active.hmcImpact}</p>
                    </div>
                  </div>

                  <div className="border-l-2 border-wood pl-4 pt-0.5">
                    <p className="text-[10px] uppercase tracking-[0.25em] text-walnut/50 mb-1">
                      Daily micro-ritual
                    </p>
                    <p className="text-sm text-walnut/85 italic">{active.practice}</p>
                  </div>
                </div>

                {/* Bespoke Japanese minimalist line-art emblem */}
                <div className="lg:col-span-4 flex flex-col items-center justify-center relative">
                  <div className="relative w-44 h-44 sm:w-52 sm:h-52 flex items-center justify-center">
                    {active.artwork}
                    <span className="pointer-events-none absolute font-serif text-5xl text-walnut/15 select-none">
                      {active.kanji}
                    </span>
                  </div>
                </div>
              </motion.div>
            </AnimatePresence>
          </div>
        </Reveal>
      </div>
    </section>
  );
};

export default Ritual;
