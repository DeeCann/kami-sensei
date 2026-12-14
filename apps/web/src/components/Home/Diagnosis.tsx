import { MoveRight } from "lucide-react";
import { Reveal, Stagger, StaggerItem } from "@/components/Motion";
import SectionLabel from "./SectionLabel";

const cards = [
  ["card-oily", "油", "Oily scalp", "Gentle cleansing and sebum balance without over-drying."],
  ["card-dry", "潤", "Dryness & irritation", "Soothing treatments that restore the scalp's protective barrier."],
  ["card-thin", "育", "Hair loss & thinning", "Support for hair follicles and a plan based on trichoscopy."],
];

const Diagnosis = () => (
  <section id="diagnoza" className="bg-oat py-24 lg:py-32">
    <div className="max-w-7xl mx-auto px-6 lg:px-10">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 mb-16">
        <Reveal>
          <SectionLabel num="01" title="Diagnosis" jp="（しんだん）" className="mb-6" />
          <h2 className="font-serif text-4xl lg:text-5xl">Start by understanding the skin</h2>
        </Reveal>
        <Reveal delay={0.12}>
          <p className="max-w-sm text-walnut/70 leading-relaxed">The three most common needs our clients come to us with.</p>
        </Reveal>
      </div>
      <Stagger className="grid md:grid-cols-3 gap-px bg-sand" stagger={0.1}>
        {cards.map(([id, k, t, d]) => (
          <StaggerItem key={id} id={id} as="article" className="bg-washi p-10 lg:p-12 group hover:bg-white transition-colors duration-500">
            <span className="font-serif text-5xl text-sand group-hover:text-hanko transition-colors duration-500 inline-block">{k}</span>
            <h3 className="font-serif text-2xl mt-10 mb-4">{t}</h3>
            <p className="text-walnut/70 leading-relaxed mb-8">{d}</p>
            <a href="#konsultacja" className="text-xs tracking-widest uppercase inline-flex items-center gap-3">
              Learn more <MoveRight className="w-4 h-4 text-wood transition-transform duration-300 group-hover:translate-x-1.5" />
            </a>
          </StaggerItem>
        ))}
      </Stagger>
    </div>
  </section>
);

export default Diagnosis;
