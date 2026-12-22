import { AnimatePresence, motion } from "framer-motion";
import { MoveRight, X } from "lucide-react";
import { useState } from "react";
import ingredientsArtwork from "@/assets/ingredients-elements.jpg";
import { ParallaxImage, Reveal, Stagger, StaggerItem, ZEN_EASE } from "@/components/Motion";
import SectionLabel from "./SectionLabel";

interface IngredientElement {
  id: string;
  name: string;
  jpReading: string;
  kanji: string;
  subtitle: string;
  lead: string;
  hair: string;
  scalp: string;
  mind: string;
}

const elements: IngredientElement[] = [
  {
    id: "water",
    name: "Water",
    jpReading: "みず · Mizu",
    kanji: "水",
    subtitle: "The quiet carrier of hydration, flow and clarity",
    lead: "Where all life begins. Pure hydration gives every fibre flexibility and turns daily cleansing into a moment of renewal.",
    hair: "Restores inner elasticity from root to tip, keeping the hair cuticle supple, luminous and resilient against breakage.",
    scalp: "Supports healthy microcirculation, gentle purification and the delicate moisture balance of the skin barrier.",
    mind: "Warm water is the body's oldest signal of stillness — softening tension, slowing the breath and grounding your senses in the present.",
  },
  {
    id: "oils",
    name: "Oils",
    jpReading: "あぶら · Abura",
    kanji: "油",
    subtitle: "Botanical lipids that seal, protect and soothe",
    lead: "Pure plant oils echo the skin's own lipid coat — shielding against everyday dryness without ever weighing the hair down.",
    hair: "Smooths the outer cuticle, locks in precious hydration and lends weightless, natural radiance along the entire length.",
    scalp: "Calms sensitivity and irritation while reinforcing the hydrolipid barrier against urban fatigue and seasonal shifts.",
    mind: "Unhurried touch with warm botanical oil awakens the senses gently, inviting a hurried mind out of noise and back into calm rhythm.",
  },
  {
    id: "protein",
    name: "Protein",
    jpReading: "たんぱく · Tanpaku",
    kanji: "蛋",
    subtitle: "Plant & animal origin — the living architecture of strength",
    lead: "Drawn from both botanical extracts and natural animal proteins such as silk and keratin — the fundamental building blocks of living tissue.",
    hair: "Replenishes essential amino acids deep within the cortex, rebuilding weakened bonds to restore density, resilience and natural body.",
    scalp: "Nourishes the follicle matrix and supports natural skin regeneration, creating fertile ground for strong, vital growth.",
    mind: "Feeling genuine strength and vitality return to your hair cultivates quiet confidence — a grounded sense of daily care and inner balance.",
  },
];

const Ingredients = () => {
  const [hoveredId, setHoveredId] = useState<string | null>(null);
  const [pinnedId, setPinnedId] = useState<string | null>(null);

  const activeId = hoveredId ?? pinnedId;
  const activeElement = elements.find((item) => item.id === activeId) ?? null;

  const handleToggle = (id: string) => {
    setPinnedId((prev) => (prev === id ? null : id));
  };

  return (
    <section id="skladniki" className="bg-walnut text-washi">
      <div className="grid lg:grid-cols-2">
        <div className="px-6 lg:pr-20 lg:pl-[max(2.5rem,calc((100vw-80rem)/2+2.5rem))] py-24 lg:py-32 flex flex-col justify-center">
          <div>
            <Reveal>
              <SectionLabel num="03" title="Ingredients" jp="（せいぶん）" dark />
            </Reveal>
            <Reveal delay={0.1}>
              <h2 className="font-serif text-4xl lg:text-5xl leading-tight mb-5">
                Three elements<br />that sustain life
              </h2>
            </Reveal>
            <Reveal delay={0.18}>
              <p className="text-sm lg:text-base text-sand/85 leading-relaxed mb-10 max-w-md">
                Water, oils and protein — the foundational nutrients of life. In our Head Mental Care philosophy, they nourish what grows on your head and quiet what lives within it.
              </p>
            </Reveal>
          </div>

          <div onMouseLeave={() => setHoveredId(null)}>
            <Stagger as="ul" className="divide-y divide-washi/15" stagger={0.11} delay={0.2}>
              {elements.map((item) => {
                const isActive = activeId === item.id;
                const isPinned = pinnedId === item.id;
                return (
                  <StaggerItem key={item.id} as="li">
                    <button
                      type="button"
                      onMouseEnter={() => setHoveredId(item.id)}
                      onFocus={() => setHoveredId(item.id)}
                      onBlur={() => setHoveredId(null)}
                      onClick={() => handleToggle(item.id)}
                      aria-expanded={isActive}
                      className={`w-full text-left py-6 flex items-center justify-between gap-6 group transition-colors duration-300 ${
                        isActive ? "text-washi" : "text-washi/90 hover:text-washi"
                      }`}
                    >
                    <div className="pr-2">
                      <div className="flex items-center gap-3">
                        <h3 className="font-serif text-xl lg:text-2xl">{item.name}</h3>
                        <MoveRight
                          className={`w-4 h-4 transition-all duration-300 ${
                            isActive
                              ? "text-hanko translate-x-1 opacity-100"
                              : "text-sand/40 opacity-0 group-hover:opacity-80 group-hover:translate-x-1"
                          }`}
                        />
                      </div>
                      <p className="text-sm text-sand mt-1">{item.subtitle}</p>
                    </div>
                    <span
                      className={`font-serif text-2xl lg:text-3xl transition-colors duration-300 shrink-0 ${
                        isActive ? "text-hanko" : "text-sand group-hover:text-washi"
                      }`}
                    >
                      {item.kanji}
                    </span>
                  </button>

                  {/* Mobile / tablet inline expandable detail */}
                  <AnimatePresence initial={false}>
                    {isPinned && (
                      <motion.div
                        key={`mobile-${item.id}`}
                        initial={{ opacity: 0, height: 0 }}
                        animate={{ opacity: 1, height: "auto" }}
                        exit={{ opacity: 0, height: 0 }}
                        transition={{ duration: 0.4, ease: ZEN_EASE }}
                        className="lg:hidden overflow-hidden"
                      >
                        <div className="pb-6 pt-1 space-y-4 text-sm">
                          <p className="text-sand/90 leading-relaxed">{item.lead}</p>
                          <dl className="space-y-3 border-l border-hanko/70 pl-4">
                            <div>
                              <dt className="text-[11px] uppercase tracking-[0.22em] text-hanko mb-0.5">
                                一 · Hair
                              </dt>
                              <dd className="text-washi/85 leading-relaxed">{item.hair}</dd>
                            </div>
                            <div>
                              <dt className="text-[11px] uppercase tracking-[0.22em] text-hanko mb-0.5">
                                二 · Scalp
                              </dt>
                              <dd className="text-washi/85 leading-relaxed">{item.scalp}</dd>
                            </div>
                            <div>
                              <dt className="text-[11px] uppercase tracking-[0.22em] text-hanko mb-0.5">
                                三 · Mind &amp; Senses
                              </dt>
                              <dd className="text-washi/85 leading-relaxed">{item.mind}</dd>
                            </div>
                          </dl>
                        </div>
                      </motion.div>
                    )}
                  </AnimatePresence>
                </StaggerItem>
                );
              })}
            </Stagger>
          </div>
        </div>

        {/* Right visual column with parallax artwork + desktop editorial hover card */}
        <div
          className="relative min-h-[380px] lg:min-h-[660px] overflow-hidden"
          onMouseEnter={() => {
            if (activeElement) setHoveredId(activeElement.id);
          }}
          onMouseLeave={() => setHoveredId(null)}
        >
          <ParallaxImage
            src={ingredientsArtwork}
            alt="Pure still water in a wooden bowl, golden botanical oil and natural plant and animal protein elements on a dark walnut tray"
            strength={46}
            className="w-full h-full min-h-[380px] lg:min-h-[660px]"
          />

          {/* Smooth veil over artwork when detail card is visible on desktop */}
          <div
            aria-hidden="true"
            className={`hidden lg:block absolute inset-0 bg-walnut/55 transition-opacity duration-300 ease-out pointer-events-none ${
              activeElement ? "opacity-100" : "opacity-0"
            }`}
          />

          {/* Desktop editorial popup card — single stable shell with clean content cross-fade (no backdrop-filter pop) */}
          <AnimatePresence>
            {activeElement && (
              <motion.div
                key="ingredient-card-shell"
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: 6 }}
                transition={{ duration: 0.3, ease: ZEN_EASE }}
                className="hidden lg:flex absolute inset-0 items-center justify-center p-10 xl:p-14 pointer-events-none"
              >
                <div className="pointer-events-auto w-full max-w-lg bg-[#2f251e]/95 border border-sand/25 p-8 xl:p-10 shadow-2xl">
                  <AnimatePresence mode="wait">
                    <motion.div
                      key={activeElement.id}
                      initial={{ opacity: 0 }}
                      animate={{ opacity: 1 }}
                      exit={{ opacity: 0 }}
                      transition={{ duration: 0.2, ease: ZEN_EASE }}
                    >
                      <div className="flex items-start justify-between gap-4 mb-6">
                        <div className="flex items-center gap-4">
                          <span className="w-12 h-12 bg-hanko text-washi font-serif text-2xl flex items-center justify-center rounded-[3px] shrink-0">
                            {activeElement.kanji}
                          </span>
                          <div>
                            <p className="text-[10px] tracking-[0.3em] uppercase text-sand/70">
                              Head Mental Care · {activeElement.jpReading}
                            </p>
                            <h3 className="font-serif text-3xl text-washi mt-1 leading-none">
                              {activeElement.name}
                            </h3>
                          </div>
                        </div>
                        {pinnedId === activeElement.id && (
                          <button
                            type="button"
                            onClick={() => {
                              setPinnedId(null);
                              setHoveredId(null);
                            }}
                            aria-label="Close details"
                            className="text-sand/60 hover:text-washi transition-colors p-1"
                          >
                            <X className="w-4 h-4" />
                          </button>
                        )}
                      </div>

                      <p className="text-sm text-sand leading-relaxed mb-7 pb-6 border-b border-washi/15">
                        {activeElement.lead}
                      </p>

                      <dl className="space-y-5 text-sm">
                        <div className="flex gap-4">
                          <span className="font-serif text-hanko text-base w-5 shrink-0">一</span>
                          <div>
                            <dt className="text-[11px] uppercase tracking-[0.22em] text-sand/75 mb-1">
                              For the hair
                            </dt>
                            <dd className="text-washi/90 leading-relaxed">{activeElement.hair}</dd>
                          </div>
                        </div>

                        <div className="flex gap-4">
                          <span className="font-serif text-hanko text-base w-5 shrink-0">二</span>
                          <div>
                            <dt className="text-[11px] uppercase tracking-[0.22em] text-sand/75 mb-1">
                              For the scalp
                            </dt>
                            <dd className="text-washi/90 leading-relaxed">{activeElement.scalp}</dd>
                          </div>
                        </div>

                        <div className="flex gap-4">
                          <span className="font-serif text-hanko text-base w-5 shrink-0">三</span>
                          <div>
                            <dt className="text-[11px] uppercase tracking-[0.22em] text-sand/75 mb-1">
                              For mind &amp; daily stillness
                            </dt>
                            <dd className="text-washi/90 leading-relaxed">{activeElement.mind}</dd>
                          </div>
                        </div>
                      </dl>
                    </motion.div>
                  </AnimatePresence>
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </div>
    </section>
  );
};

export default Ingredients;
