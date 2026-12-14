import { SquareArrowOutUpRight } from "lucide-react";
import { ParallaxImage, Reveal, Stagger, StaggerItem } from "@/components/Motion";
import SectionLabel from "./SectionLabel";

const steps = [
  ["一", "Cleansing", "Gentle purification of the scalp with warm water."],
  ["二", "Massage", "Scalp, head, neck and shoulder girdle."],
  ["三", "Nourishing", "Natural oils and essences, applied slowly."],
  ["四", "Silence", "The quiet at the end, before you return."],
];

const HeadSpa = () => (
  <section id="headspa" className="bg-forest text-washi">
    <div className="grid lg:grid-cols-2">
      <ParallaxImage
        src="https://storage.googleapis.com/uxpilot-auth.appspot.com/gen_6fe6ececcb_9a83d5b6a72ce62c.png"
        alt="A guest resting peacefully during a head spa ritual"
        strength={48}
        className="w-full h-full min-h-[360px] order-2"
      />
      <div className="order-1 px-6 lg:pr-20 lg:pl-[max(2.5rem,calc((100vw-80rem)/2+2.5rem))] py-24 lg:py-32 flex flex-col justify-center">
        <Reveal>
          <SectionLabel num="05" title="Head Spa" jp="（へっどすぱ）" dark />
          <h2 className="font-serif text-4xl lg:text-5xl leading-tight mb-8">Two hours<br />of complete stillness.</h2>
          <p className="text-lg text-sand leading-relaxed mb-6">
            Head spa is a Japanese ritual of deep rest. You lie back, close your eyes, and let everything else fall away, while the scalp, the head, the neck and the shoulders are cared for with slow, attentive hands.
          </p>
          <p className="text-sand/80 leading-relaxed mb-10">
            Nothing to decide, nothing to do. Natural products, warm water, gentle massage and quiet — for two unhurried hours that belong only to you.
          </p>
        </Reveal>
        <Stagger as="ol" className="grid sm:grid-cols-2 gap-x-8 gap-y-6 mb-12" stagger={0.09}>
          {steps.map(([k, t, d]) => (
            <StaggerItem key={t} as="li" className="border-t border-washi/25 pt-5">
              <p className="font-serif text-sand text-sm tracking-widest">{k}</p>
              <h3 className="font-serif text-lg mt-2 mb-1">{t}</h3>
              <p className="text-sm text-sand/80 leading-relaxed">{d}</p>
            </StaggerItem>
          ))}
        </Stagger>
        <Reveal delay={0.15} className="flex flex-wrap items-center gap-x-8 gap-y-4">
          <a href="https://booksy.com" target="_blank" rel="noopener noreferrer" className="bg-washi text-forest px-9 py-4 text-sm tracking-widest uppercase hover:bg-sand transition-colors duration-300 inline-flex items-center gap-3">
            Book your head spa <SquareArrowOutUpRight className="w-3 h-3" />
          </a>
          <span className="text-xs tracking-widest uppercase text-sand/70">Booking on Booksy</span>
        </Reveal>
      </div>
    </div>
  </section>
);

export default HeadSpa;
