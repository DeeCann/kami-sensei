import { Clock, MapPin, Phone, SquareArrowOutUpRight } from "lucide-react";
import studioFounderImage from "@/assets/studio-founder.jpg";
import { BooksyBookingLink } from "@/components/Booksy/BooksyProvider";
import { ParallaxImage, Reveal, Stagger, StaggerItem, StampReveal } from "@/components/Motion";
import SectionLabel from "./SectionLabel";

const pillars = [
  [
    "一",
    "Holistic diagnostics",
    "Detailed interview, lab-result review and trichoscopy to identify the true cause of hair loss, dandruff, seborrhoea or scalp sensitivity.",
  ],
  [
    "二",
    "Targeted therapies",
    "Clinical protocols for alopecia, psoriasis, scalp barrier balance and hair-shaft reconstruction — paired with personalised home care.",
  ],
  [
    "三",
    "Specialist care",
    "Interdisciplinary collaboration with endocrinologists, dermatologists and dietitians whenever hair signals deeper imbalance.",
  ],
  [
    "四",
    "Head SPA ritual",
    "Deep calm through gentle scalp massage, hydrotherapy, aromatherapy, light therapy and restorative sounds of nature.",
  ],
] as const;

const Studio = () => (
  <section id="gabinet" className="bg-oat py-28 lg:py-36 overflow-hidden">
    <div className="max-w-7xl mx-auto px-6 lg:px-10 grid lg:grid-cols-12 gap-14 lg:gap-16 items-center">
      <div className="lg:col-span-7 order-2 lg:order-1">
        <div>
          <Reveal>
            <SectionLabel num="04" title="Gabinet Rzemiosło Włosa" jp="（さろん）" />
          </Reveal>
          <Reveal delay={0.1}>
            <h2 className="font-serif text-4xl lg:text-5xl leading-tight mb-6">
              Where philosophy<br />
              <span className="text-wood">becomes touch.</span>
            </h2>
          </Reveal>
          <Reveal delay={0.18}>
            <p className="text-lg text-walnut/80 leading-relaxed mb-5 max-w-2xl">
              Hair is a barometer of the entire body. At{" "}
              <span className="font-serif text-walnut">Gabinet Rzemiosło Włosa</span> — our physical
              trichology atelier in Pruszków — you can experience everything Kami Sensei stands for in
              person.
            </p>
          </Reveal>
          <Reveal delay={0.25}>
            <p className="text-walnut/70 leading-relaxed mb-10 max-w-2xl">
              Guided by founder Aleksandra Przybylak, each visit unites precise trichoscopy and
              holistic root-cause diagnosis with calm, unhurried therapies and our signature Head SPA
              ritual.
            </p>
          </Reveal>
        </div>

        <Reveal delay={0.28}>
          <div className="border-l-2 border-hanko pl-6 mb-10 space-y-2">
            <p className="text-xs tracking-[0.28em] uppercase text-hanko">
              Physical Trichology Atelier · Experience in person
            </p>
            <p className="font-serif text-xl text-walnut">
              Gabinet Rzemiosło Włosa{" "}
              <span className="text-walnut/50">· Aleksandra Przybylak</span>
            </p>
            <div className="flex flex-wrap gap-x-6 gap-y-2 pt-1 text-xs text-walnut/70">
              <span className="inline-flex items-center gap-1.5">
                <MapPin className="w-3.5 h-3.5 text-moss" />
                ul. Dobra 21, Pruszków
              </span>
              <span className="inline-flex items-center gap-1.5">
                <Clock className="w-3.5 h-3.5 text-moss" />
                Mon–Fri 10:00–18:00 · Sat 10:00–14:00
              </span>
              <a
                href="tel:+48789595014"
                className="inline-flex items-center gap-1.5 hover:text-wood transition-colors"
              >
                <Phone className="w-3.5 h-3.5 text-moss" />
                +48 789 595 014
              </a>
            </div>
          </div>
        </Reveal>

        <Stagger as="ul" className="grid sm:grid-cols-2 gap-x-8 gap-y-6 mb-12" stagger={0.09}>
          {pillars.map(([k, title, desc]) => (
            <StaggerItem key={title} as="li" className="border-t border-sand pt-5">
              <span className="font-serif text-wood text-sm tracking-widest">{k}</span>
              <h3 className="font-serif text-lg mt-2 mb-1.5 text-walnut">{title}</h3>
              <p className="text-sm text-walnut/70 leading-relaxed">{desc}</p>
            </StaggerItem>
          ))}
        </Stagger>

        <Reveal delay={0.15} className="flex flex-wrap items-center gap-x-8 gap-y-4">
          <BooksyBookingLink className="bg-walnut text-washi px-9 py-4 text-sm tracking-widest uppercase hover:bg-wood transition-colors duration-300 inline-flex items-center gap-3">
            Book a visit
          </BooksyBookingLink>
          <a
            href="https://rzemioslowlosa.pl"
            target="_blank"
            rel="noopener noreferrer"
            className="text-sm tracking-widest uppercase border-b border-walnut pb-1 hover:text-wood hover:border-wood transition-colors duration-300 inline-flex items-center gap-2"
          >
            rzemioslowlosa.pl
            <SquareArrowOutUpRight className="w-3 h-3" />
          </a>
        </Reveal>
      </div>

      <div className="lg:col-span-5 order-1 lg:order-2 relative">
        <div className="relative bg-washi">
          <ParallaxImage
            src={studioFounderImage}
            alt="Aleksandra Przybylak, founder of Gabinet Rzemiosło Włosa, holding an anatomical hair follicle model in a serene studio"
            strength={36}
            className="w-full aspect-[3/4]"
            imgClassName="object-top"
          />
        </div>
        <StampReveal
          title="Takumi — craftsmanship"
          delay={0.38}
          className="absolute -bottom-5 right-6 z-10 w-14 h-14 bg-hanko text-washi font-serif text-2xl flex items-center justify-center rounded-[3px]"
        >
          匠
        </StampReveal>
        <Reveal delay={0.44} y={10}>
          <p className="mt-8 text-xs tracking-widest uppercase text-walnut/55">
            Aleksandra Przybylak · Trichologist · Pruszków
          </p>
        </Reveal>
      </div>
    </div>
  </section>
);

export default Studio;
