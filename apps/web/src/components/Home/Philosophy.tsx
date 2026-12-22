import { MoveRight } from "lucide-react";
import { DrawLine, Reveal, Stagger, StaggerItem } from "@/components/Motion";
import SectionLabel from "./SectionLabel";

const pillars = [
  {
    id: "hmc-surface",
    kanji: "髪",
    eyebrow: "On the surface",
    title: "Hair & Scalp Biology",
    description:
      "We listen to the skin before we treat it. Healthy, luminous hair is the quiet outcome of a balanced scalp barrier, gentle cleansing and respect for natural rhythm.",
    href: "#skladniki",
    cta: "Three essential elements",
  },
  {
    id: "hmc-mind",
    kanji: "心",
    eyebrow: "Beneath the surface",
    title: "Mind & Nervous System",
    description:
      "Tension gathers first in the shoulders, neck and crown. Slow touch, warmth and unhurried breath quiet the senses so deep restoration can truly begin.",
    href: "#headspa",
    cta: "Experience Head Spa",
  },
  {
    id: "hmc-harmony",
    kanji: "和",
    eyebrow: "Daily Nagomi",
    title: "Harmony over Excess",
    description:
      "Fewer products, deeper presence. Like a Japanese home and a Scandinavian interior, every habit and every ingredient has a calm, deliberate place in daily life.",
    href: "#rytual",
    cta: "Five forms of ritual",
  },
] as const;

const Philosophy = () => (
  <section id="filozofia" className="bg-oat py-24 lg:py-36">
    <div className="max-w-7xl mx-auto px-6 lg:px-10">
      <DrawLine direction="vertical" className="block w-px h-14 bg-wood mb-10" />

      <div className="grid lg:grid-cols-12 gap-10 lg:gap-16 items-end mb-16 lg:mb-20">
        <div className="lg:col-span-7">
          <Reveal delay={0.06}>
            <div className="flex flex-wrap items-center gap-4 mb-6">
              <SectionLabel num="01" title="Philosophy" jp="（てつがく）" className="mb-0" />
              <span className="text-[11px] tracking-[0.28em] uppercase px-3 py-1.5 border border-wood/40 text-wood bg-washi/60">
                Head Mental Care
              </span>
            </div>
          </Reveal>
          <Reveal delay={0.14}>
            <h2 className="font-serif text-4xl lg:text-5xl xl:text-[3.35rem] leading-[1.12]">
              Head Mental Care.<br />
              <span className="text-wood">Nourishing what grows on your head — and quieting what lives within it.</span>
            </h2>
          </Reveal>
        </div>

        <div className="lg:col-span-5 space-y-4">
          <Reveal delay={0.22}>
            <p className="text-base lg:text-lg leading-relaxed text-walnut/80">
              <span className="font-serif text-walnut">Nagomi (和)</span> is a Japanese harmony that brings peace. At Kami Sensei, the scalp is never treated apart from the mind.
            </p>
          </Reveal>
          <Reveal delay={0.3}>
            <p className="text-sm lg:text-base leading-relaxed text-walnut/65">
              Stress, sleep, nourishment and touch all leave their mark on skin and hair. This path begins with stillness — connecting trichology with daily mental clarity.
            </p>
          </Reveal>
        </div>
      </div>

      {/* Three core dimensions of Head Mental Care */}
      <Stagger className="grid md:grid-cols-3 gap-px bg-sand" stagger={0.12} delay={0.12}>
        {pillars.map((item) => (
          <StaggerItem
            key={item.id}
            id={item.id}
            as="article"
            className="bg-washi p-10 lg:p-12 group hover:bg-white transition-colors duration-500 flex flex-col"
          >
            <div className="flex items-start justify-between gap-4">
              <span className="font-serif text-5xl text-sand group-hover:text-hanko transition-colors duration-500 inline-block">
                {item.kanji}
              </span>
              <span className="text-[10px] tracking-[0.26em] uppercase text-moss pt-2">
                {item.eyebrow}
              </span>
            </div>
            <h3 className="font-serif text-2xl mt-9 mb-4">{item.title}</h3>
            <p className="text-walnut/70 leading-relaxed mb-8">{item.description}</p>
            <a
              href={item.href}
              className="mt-auto text-xs tracking-widest uppercase inline-flex items-center gap-3 text-walnut/85 group-hover:text-walnut"
            >
              {item.cta}
              <MoveRight className="w-4 h-4 text-wood transition-transform duration-300 group-hover:translate-x-1.5" />
            </a>
          </StaggerItem>
        ))}
      </Stagger>
    </div>
  </section>
);

export default Philosophy;
