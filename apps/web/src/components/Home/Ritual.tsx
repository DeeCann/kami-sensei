import { Reveal, Stagger, StaggerItem } from "@/components/Motion";
import SectionLabel from "./SectionLabel";

const steps = [
  ["一", "Combing", "With a wooden comb, to stimulate circulation."],
  ["二", "Cleansing", "A gentle enzymatic rice exfoliant."],
  ["三", "Washing", "pH-neutral shampoo, warm water."],
  ["四", "Serum", "A few drops of essence straight onto the skin."],
  ["五", "Massage", "Kansa technique and breath — for a calm mind."],
];

const Ritual = () => (
  <section id="rytual" className="py-28 lg:py-40">
    <div className="max-w-7xl mx-auto px-6 lg:px-10">
      <Reveal className="mb-20">
        <SectionLabel num="02" title="Ritual" jp="（ぎしき）" />
        <h2 className="font-serif text-4xl lg:text-5xl">Five steps. Five minutes of stillness.</h2>
      </Reveal>
      <Stagger as="ol" className="grid md:grid-cols-5 gap-10 md:gap-6" stagger={0.09}>
        {steps.map(([k, t, d], i) => (
          <StaggerItem key={t} id={`step-${i + 1}`} as="li" className="border-t border-walnut pt-6">
            <span className="font-serif text-hanko text-lg">{k}</span>
            <h3 className="font-serif text-xl mt-4 mb-2">{t}</h3>
            <p className="text-sm text-walnut/70 leading-relaxed">{d}</p>
          </StaggerItem>
        ))}
      </Stagger>
    </div>
  </section>
);

export default Ritual;
