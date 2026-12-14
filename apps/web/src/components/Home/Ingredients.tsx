import { ParallaxImage, Reveal, Stagger, StaggerItem } from "@/components/Motion";
import SectionLabel from "./SectionLabel";

const list = [
  ["Rice water", "Inositol that strengthens the hair structure", "米"],
  ["Camellia oil", "Light nourishment without weighing hair down", "椿"],
  ["Green tea", "Antioxidants and calm for the skin", "茶"],
];

const Ingredients = () => (
  <section id="skladniki" className="bg-walnut text-washi">
    <div className="grid lg:grid-cols-2">
      <div className="px-6 lg:pr-20 lg:pl-[max(2.5rem,calc((100vw-80rem)/2+2.5rem))] py-24 lg:py-32 flex flex-col justify-center">
        <Reveal>
          <SectionLabel num="03" title="Ingredients" jp="（せいぶん）" dark />
          <h2 className="font-serif text-4xl lg:text-5xl leading-tight mb-10">Nature that<br />knows its place</h2>
        </Reveal>
        <Stagger as="ul" className="divide-y divide-washi/15" stagger={0.1}>
          {list.map(([t, d, k]) => (
            <StaggerItem key={t} as="li" className="py-6 flex justify-between gap-6">
              <div>
                <h3 className="font-serif text-xl">{t}</h3>
                <p className="text-sm text-sand mt-1">{d}</p>
              </div>
              <span className="font-serif text-sand text-2xl">{k}</span>
            </StaggerItem>
          ))}
        </Stagger>
      </div>
      <ParallaxImage
        src="https://storage.googleapis.com/uxpilot-auth.appspot.com/gen_81cb5e985e_1d781ffe718ba965.png"
        alt="Rice, camellia and green tea on a wooden tray"
        strength={46}
        className="w-full h-full min-h-[360px]"
      />
    </div>
  </section>
);

export default Ingredients;
