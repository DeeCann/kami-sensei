import headspaRitualImage from "@/assets/headspa-ritual.jpg";
import { BooksyBookingLink } from "@/components/Booksy/BooksyProvider";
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
        src={headspaRitualImage}
        alt="A guest resting peacefully during a head spa ritual"
        strength={48}
        className="w-full h-full min-h-[360px] order-2"
      />
      <div className="order-1 px-6 lg:pr-20 lg:pl-[max(2.5rem,calc((100vw-80rem)/2+2.5rem))] py-24 lg:py-32 flex flex-col justify-center">
        <div>
          <Reveal>
            <SectionLabel num="06" title="Head Spa" jp="（へっどすぱ）" dark />
          </Reveal>
          <Reveal delay={0.1}>
            <h2 className="font-serif text-4xl lg:text-5xl leading-tight mb-8">Two hours<br />of complete stillness.</h2>
          </Reveal>
          <Reveal delay={0.18}>
            <p className="text-lg text-sand leading-relaxed mb-6">
              Head spa is a Japanese ritual of deep rest. You lie back, close your eyes, and let everything else fall away, while the scalp, the head, the neck and the shoulders are cared for with slow, attentive hands.
            </p>
          </Reveal>
          <Reveal delay={0.25}>
            <p className="text-sand/80 leading-relaxed mb-10">
              Nothing to decide, nothing to do. Natural products, warm water, gentle massage and quiet — for two unhurried hours that belong only to you.
            </p>
          </Reveal>
        </div>
        <Stagger as="ol" className="grid sm:grid-cols-2 gap-x-8 gap-y-6 mb-12" stagger={0.1} delay={0.15}>
          {steps.map(([k, t, d]) => (
            <StaggerItem key={t} as="li" className="border-t border-washi/25 pt-5">
              <p className="font-serif text-sand text-sm tracking-widest">{k}</p>
              <h3 className="font-serif text-lg mt-2 mb-1">{t}</h3>
              <p className="text-sm text-sand/80 leading-relaxed">{d}</p>
            </StaggerItem>
          ))}
        </Stagger>
        <Reveal delay={0.15} className="flex flex-wrap items-center gap-x-8 gap-y-4">
          <BooksyBookingLink
            className="bg-washi text-forest px-9 py-4 text-sm tracking-widest uppercase hover:bg-sand transition-colors duration-300 inline-flex items-center gap-3"
            iconClassName="w-3.5 h-3.5"
          >
            Book your head spa
          </BooksyBookingLink>
          <span className="text-xs tracking-widest uppercase text-sand/70">Booking on Booksy</span>
        </Reveal>
      </div>
    </div>
  </section>
);

export default HeadSpa;
