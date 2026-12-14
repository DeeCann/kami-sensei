import { Leaf, Ban, MountainSnow, HeartHandshake } from "lucide-react";
import { DrawLine, Reveal, Stagger, StaggerItem } from "@/components/Motion";
import SectionLabel from "./SectionLabel";

const feats = [
  [Leaf, "100% natural", "Only plant-based ingredients."],
  [Ban, "No synthetics", "Free of SLS, silicones, parabens and artificial fragrance."],
  [MountainSnow, "From Japanese farms", "Raw materials from small, family-run growers."],
  [HeartHandshake, "Gentle on skin", "Dermatologically tested, safe for sensitive skin."],
] as const;

const Philosophy = () => (
  <>
    <section id="filozofia" className="py-28 lg:py-40">
      <div className="max-w-7xl mx-auto px-6 lg:px-10">
        <DrawLine direction="vertical" className="block w-px h-16 bg-wood mb-10" />
        <Reveal>
          <SectionLabel hanko="和" title="Philosophy" jp="（てつがく）" />
        </Reveal>
        <Reveal delay={0.1}>
          <h2 className="font-serif text-3xl lg:text-5xl leading-snug mb-10 max-w-4xl">
            Nagomi — a harmony that brings peace. This is how Kami Sensei cares for the scalp.
          </h2>
        </Reveal>
        <Reveal delay={0.18}>
          <p className="text-lg leading-relaxed text-walnut/70 max-w-2xl">
            Fewer products, more attention. Every step has meaning, every ingredient its place — like in a Japanese home and a Scandinavian interior.
          </p>
        </Reveal>
      </div>
    </section>
    <section id="natural" className="pb-24 lg:pb-32">
      <div className="max-w-7xl mx-auto px-6 lg:px-10">
        <Stagger className="border-y border-sand py-12 grid grid-cols-2 lg:grid-cols-4 gap-y-10 gap-x-6" stagger={0.08}>
          {feats.map(([Icon, t, d]) => (
            <StaggerItem key={t} className="flex items-start gap-4">
              <Icon className="text-moss w-5 h-5 mt-1 shrink-0" />
              <div>
                <h3 className="font-serif text-lg">{t}</h3>
                <p className="text-sm text-walnut/65 mt-1 leading-relaxed">{d}</p>
              </div>
            </StaggerItem>
          ))}
        </Stagger>
      </div>
    </section>
  </>
);

export default Philosophy;
