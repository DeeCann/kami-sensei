import { ParallaxImage, Reveal, Stagger, StaggerItem } from "@/components/Motion";

const Hero = () => (
  <section id="hero" className="relative min-h-[620px] lg:min-h-[calc(100vh-6rem)] flex items-center overflow-hidden">
    <ParallaxImage
      src="https://storage.googleapis.com/uxpilot-auth.appspot.com/gen_4eedff7f63_8b9d5fef62a92b1d.png"
      alt="A woman resting on a lounger in a calm Japanese treatment room with shoji screens, tatami and a bamboo garden"
      hero
      eager
      strength={64}
      className="!absolute inset-0 w-full h-full"
      imgClassName="object-[70%_center]"
    />
    <div className="absolute inset-0 bg-gradient-to-r from-washi via-washi/85 to-washi/0 lg:via-washi/60 hidden sm:block pointer-events-none" />
    <div className="absolute inset-0 bg-washi/75 sm:hidden pointer-events-none" />
    <div className="relative w-full max-w-7xl mx-auto px-6 lg:px-10 py-24">
      <Stagger className="max-w-xl relative" stagger={0.12} delay={0.1} immediate>
        <StaggerItem>
          <p className="text-xs tracking-[0.35em] uppercase text-moss mb-8">Trichology · Beauty · Japanese Tradition</p>
        </StaggerItem>
        <StaggerItem>
          <h1 className="font-serif text-5xl lg:text-7xl leading-[1.1] mb-8">
            Healthy hair<br />begins<br /><span className="text-wood">in stillness.</span>
          </h1>
        </StaggerItem>
        <StaggerItem>
          <p className="text-lg leading-relaxed max-w-md text-walnut/80 mb-12">
            For generations in Japan, the scalp has been tended like a garden. We bring that ritual together with Scandinavian simplicity and modern trichology.
          </p>
        </StaggerItem>
        <StaggerItem>
          <div className="flex flex-wrap items-center gap-6">
            <a href="#konsultacja" className="bg-walnut text-washi px-9 py-4 text-sm tracking-widest uppercase hover:bg-wood transition-colors duration-300">
              Book a diagnosis
            </a>
            <a href="#rytual" className="text-sm tracking-widest uppercase border-b border-walnut pb-1 hover:text-wood hover:border-wood transition-colors duration-300">
              Discover the ritual
            </a>
          </div>
        </StaggerItem>
      </Stagger>
    </div>
    <Reveal
      immediate
      delay={0.55}
      y={-12}
      className="hidden lg:block absolute right-10 top-10 font-serif text-sm text-washi tracking-[0.5em] drop-shadow"
    >
      <div style={{ writingMode: "vertical-rl" }}>髪を整え、心を整える</div>
    </Reveal>
    <Reveal immediate delay={0.45} y={16} className="absolute bottom-0 right-6 lg:right-10 bg-washi px-6 py-5">
      <p className="font-serif text-3xl text-hanko leading-none">1987</p>
      <p className="text-xs tracking-widest uppercase mt-2 text-walnut/70">First atelier, Kyoto</p>
    </Reveal>
  </section>
);

export default Hero;
