import { MapPin, Phone, SquareArrowOutUpRight } from "lucide-react";
import consultationStudioImage from "@/assets/consultation-studio.jpg";
import { BooksyBookingLink } from "@/components/Booksy/BooksyProvider";
import { ParallaxImage, Reveal, StampReveal } from "@/components/Motion";
import SectionLabel from "./SectionLabel";

const Consultation = () => (
  <section id="konsultacja" className="relative bg-washi py-28 lg:py-36">
    <div className="max-w-7xl mx-auto px-6 lg:px-10 grid md:grid-cols-5 gap-12 items-center">
      <div className="md:col-span-3">
        <div>
          <Reveal>
            {/* Zmień na "08" po przywróceniu bloku Tools */}
            <SectionLabel num="07" title="Consultation" jp="（そうだん）" />
          </Reveal>
          <Reveal delay={0.1}>
            <h2 className="font-serif text-4xl lg:text-5xl leading-tight mb-6">
              Reserve a moment
              <br />
              for your scalp
            </h2>
          </Reveal>
          <Reveal delay={0.18}>
            <p className="text-lg text-walnut/80 leading-relaxed max-w-lg mb-4">
              Trichoscopy, an unhurried conversation and a personalised Head Mental Care ritual —
              held in person at{" "}
              <span className="font-serif text-walnut">Gabinet Rzemiosło Włosa</span>.
            </p>
          </Reveal>
          <Reveal delay={0.25}>
            <p className="text-sm text-walnut/65 leading-relaxed max-w-lg mb-10">
              Book your individual trichology consultation or Head SPA ritual directly through our
              atelier calendar, or explore full details on the clinic website.
            </p>
          </Reveal>
        </div>

        <Reveal delay={0.3}>
          <div className="flex flex-wrap items-center gap-x-8 gap-y-4">
            <BooksyBookingLink className="bg-walnut text-washi px-9 py-4 text-sm tracking-widest uppercase hover:bg-wood transition-colors duration-300 inline-flex items-center gap-3">
              Book at Gabinet Rzemiosło Włosa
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
          </div>
        </Reveal>

        <Reveal delay={0.38} y={12}>
          <div className="flex flex-wrap items-center gap-x-6 gap-y-2 pt-7 text-xs text-walnut/60">
            <span className="inline-flex items-center gap-1.5">
              <MapPin className="w-3.5 h-3.5 text-moss" />
              ul. Dobra 21, Pruszków
            </span>
            <a
              href="tel:+48789595014"
              className="inline-flex items-center gap-1.5 hover:text-wood transition-colors"
            >
              <Phone className="w-3.5 h-3.5 text-moss" />
              +48 789 595 014
            </a>
          </div>
        </Reveal>
      </div>
      <div className="md:col-span-2 relative hidden md:block">
        <ParallaxImage
          src={consultationStudioImage}
          alt="A calm studio interior with wood and washi paper"
          strength={38}
          className="w-full aspect-[3/4]"
        />
        <StampReveal
          delay={0.36}
          className="absolute -top-4 -left-4 z-10 w-14 h-14 bg-hanko text-washi font-serif text-2xl flex items-center justify-center rounded-[3px]"
        >
          髪
        </StampReveal>
      </div>
    </div>
  </section>
);

export default Consultation;
