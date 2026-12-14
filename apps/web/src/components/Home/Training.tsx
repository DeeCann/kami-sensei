import { useQuery } from "@tanstack/react-query";
import { Microscope, Clock, MapPin, FileText, Droplet, FlaskConical, Hand, GraduationCap, MoveRight } from "lucide-react";
import { ParallaxImage, Reveal, Stagger, StaggerItem } from "@/components/Motion";
import { api } from "@/lib/api";
import SectionLabel from "./SectionLabel";

const fallbackDates = [
  ["Apr 12–13", "Trichology in Practice", "Warsaw", "Places available", "text-moss"],
  ["May 10", "Natural Shampoos & Conditioners", "Kraków", "Last 3 places", "text-hanko"],
  ["Jun 2–6", "The Japanese Kansa Ritual", "Warsaw", "Places available", "text-moss"],
] as const;

const Training = () => {
  const { data } = useQuery({
    queryKey: ["trainings"],
    queryFn: api.getTrainings,
  });

  const dates =
    data?.sessions && data.sessions.length > 0
      ? data.sessions.map((s) => [
          s.dateLabel,
          s.course.title,
          s.city,
          s.statusLabel || (s.status === "LIMITED" ? "Limited places" : s.status === "SOLD_OUT" ? "Sold out" : "Places available"),
          s.status === "AVAILABLE" ? "text-moss" : "text-hanko",
        ] as const)
      : fallbackDates;

  return (
    <section id="szkolenia" className="py-28 lg:py-36">
      <div className="max-w-7xl mx-auto px-6 lg:px-10">
        <div className="grid lg:grid-cols-12 gap-12 lg:gap-20 items-end mb-20">
          <Reveal className="lg:col-span-7">
            <SectionLabel num="04" title="Training" jp="（けんしゅう）" />
            <h2 className="font-serif text-4xl lg:text-6xl leading-tight">
              Kami Sensei Academy.<br /><span className="text-wood">The path to mastery.</span>
            </h2>
          </Reveal>
          <Reveal className="lg:col-span-5" delay={0.12}>
            <p className="text-lg text-walnut/70 leading-relaxed">
              We train trichologists, stylists and beauty therapists. We teach mindful work with natural shampoos, conditioners and rituals — exactly as it is done in Japan.
            </p>
          </Reveal>
        </div>

        <div id="training-tradition" className="grid lg:grid-cols-12 bg-oat mb-20">
          <div className="lg:col-span-5 relative">
            <ParallaxImage
              src="https://storage.googleapis.com/uxpilot-auth.appspot.com/gen_fc806765d0_382c663a862d988a.png"
              alt="A Japanese master teaches a scalp massage technique"
              strength={42}
              className="w-full h-full min-h-[360px]"
            />
            <span className="absolute top-5 left-5 z-10 w-12 h-12 bg-hanko text-washi font-serif text-xl flex items-center justify-center rounded-[3px]">
              師
            </span>
          </div>
          <div className="lg:col-span-7 p-10 lg:p-16 flex flex-col justify-center">
            <Reveal>
              <p className="text-xs tracking-[0.35em] uppercase text-hanko mb-5">Our method</p>
              <h3 className="font-serif text-3xl lg:text-4xl leading-snug mb-6">Japan as the model of ritual</h3>
              <p className="text-walnut/70 leading-relaxed mb-10 max-w-xl">
                Every course is built on the finest methods of Japanese tradition. We teach patience, precision of the hand and respect for nature — and only then technique.
              </p>
            </Reveal>
            <Stagger className="grid sm:grid-cols-3 gap-8" stagger={0.1}>
              {[
                ["守", "Shu — learning", "Faithfully mastering classical techniques."],
                ["破", "Ha — development", "Adapting the method to each client."],
                ["離", "Ri — mastery", "Your own, conscious way of working."],
              ].map(([k, t, d]) => (
                <StaggerItem key={t}>
                  <span className="font-serif text-3xl text-wood">{k}</span>
                  <h4 className="font-serif text-lg mt-2 mb-1">{t}</h4>
                  <p className="text-sm text-walnut/65 leading-relaxed">{d}</p>
                </StaggerItem>
              ))}
            </Stagger>
          </div>
        </div>

        <Stagger className="grid md:grid-cols-3 gap-8" stagger={0.1}>
          <StaggerItem id="course-1" as="article" className="border border-sand p-9 flex flex-col hover:border-wood hover:-translate-y-1 transition-all duration-500 bg-washi group">
            <div className="flex justify-between items-start mb-8"><span className="text-xs tracking-widest uppercase bg-oat px-3 py-1.5">Foundations</span><Microscope className="text-wood w-5 h-5" /></div>
            <h3 className="font-serif text-2xl mb-3">Trichology in Practice</h3>
            <p className="text-walnut/70 leading-relaxed mb-8">Scalp anatomy, trichoscopy and recognising the most common conditions.</p>
            <ul className="text-sm space-y-3 mb-10 text-walnut/75">
              <li className="flex gap-3"><Clock className="text-moss w-4 h-4 mt-0.5 shrink-0" />2 days · 16 hours</li>
              <li className="flex gap-3"><MapPin className="text-moss w-4 h-4 mt-0.5 shrink-0" />In person, groups of up to 8</li>
              <li className="flex gap-3"><FileText className="text-moss w-4 h-4 mt-0.5 shrink-0" />Kami Sensei certificate</li>
            </ul>
            <div className="mt-auto flex items-center justify-between pt-6 border-t border-sand"><span className="font-serif text-xl">€340</span><a href="#konsultacja" className="text-xs tracking-widest uppercase inline-flex items-center gap-2">Enrol <MoveRight className="text-wood w-4 h-4 transition-transform duration-300 group-hover:translate-x-1" /></a></div>
          </StaggerItem>

          <StaggerItem id="course-2" as="article" className="border border-sand p-9 flex flex-col hover:border-wood hover:-translate-y-1 transition-all duration-500 bg-washi group">
            <div className="flex justify-between items-start mb-8"><span className="text-xs tracking-widest uppercase bg-oat px-3 py-1.5">Products</span><Droplet className="text-wood w-5 h-5" /></div>
            <h3 className="font-serif text-2xl mb-3">Natural Shampoos & Conditioners</h3>
            <p className="text-walnut/70 leading-relaxed mb-8">Choosing and using natural cosmetics for each scalp and hair type, and reading ingredient lists.</p>
            <ul className="text-sm space-y-3 mb-10 text-walnut/75">
              <li className="flex gap-3"><Clock className="text-moss w-4 h-4 mt-0.5 shrink-0" />1 day · 8 hours</li>
              <li className="flex gap-3"><FlaskConical className="text-moss w-4 h-4 mt-0.5 shrink-0" />Hands-on workshop with product samples</li>
              <li className="flex gap-3"><FileText className="text-moss w-4 h-4 mt-0.5 shrink-0" />Kami Sensei certificate</li>
            </ul>
            <div className="mt-auto flex items-center justify-between pt-6 border-t border-sand"><span className="font-serif text-xl">€180</span><a href="#konsultacja" className="text-xs tracking-widest uppercase inline-flex items-center gap-2">Enrol <MoveRight className="text-wood w-4 h-4 transition-transform duration-300 group-hover:translate-x-1" /></a></div>
          </StaggerItem>

          <StaggerItem id="course-3" as="article" className="border border-walnut p-9 flex flex-col bg-walnut text-washi relative hover:-translate-y-1 transition-transform duration-500 group">
            <span className="absolute -top-3 right-6 bg-hanko text-washi text-[11px] tracking-widest uppercase px-3 py-1.5">Flagship</span>
            <div className="flex justify-between items-start mb-8"><span className="text-xs tracking-widest uppercase bg-washi/10 px-3 py-1.5">Advanced</span><Hand className="text-sand w-5 h-5" /></div>
            <h3 className="font-serif text-2xl mb-3">The Japanese Kansa Ritual</h3>
            <p className="text-sand leading-relaxed mb-8">The complete scalp massage and care path, taught in the method of the masters of Kyoto.</p>
            <ul className="text-sm space-y-3 mb-10 text-washi/85">
              <li className="flex gap-3"><Clock className="text-sand w-4 h-4 mt-0.5 shrink-0" />5 days · 40 hours</li>
              <li className="flex gap-3"><GraduationCap className="text-sand w-4 h-4 mt-0.5 shrink-0" />Mentoring and practice with models</li>
              <li className="flex gap-3"><FileText className="text-sand w-4 h-4 mt-0.5 shrink-0" />Kami Sensei master diploma</li>
            </ul>
            <div className="mt-auto flex items-center justify-between pt-6 border-t border-washi/20"><span className="font-serif text-xl">€900</span><a href="#konsultacja" className="text-xs tracking-widest uppercase inline-flex items-center gap-2">Enrol <MoveRight className="text-sand w-4 h-4 transition-transform duration-300 group-hover:translate-x-1" /></a></div>
          </StaggerItem>
        </Stagger>

        <div id="training-dates" className="mt-20 grid lg:grid-cols-12 gap-10">
          <Reveal className="lg:col-span-4">
            <h3 className="font-serif text-3xl mb-4">Upcoming dates</h3>
            <p className="text-walnut/70 leading-relaxed">Places are limited so every participant has time with the instructor.</p>
          </Reveal>
          <Stagger as="ul" className="lg:col-span-8 divide-y divide-sand border-y border-sand" stagger={0.08}>
            {dates.map(([d, c, city, s, cls]) => (
              <StaggerItem key={d} as="li" className="py-6 flex flex-wrap items-center gap-x-8 gap-y-2">
                <span className="font-serif text-2xl w-28">{d}</span>
                <span className="flex-1 min-w-[200px]">{c}</span>
                <span className="text-sm text-walnut/60">{city}</span>
                <span className={`text-xs tracking-widest uppercase ${cls}`}>{s}</span>
              </StaggerItem>
            ))}
          </Stagger>
        </div>
      </div>
    </section>
  );
};

export default Training;
