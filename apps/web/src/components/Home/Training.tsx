import { useQuery } from "@tanstack/react-query";
import {
  Clock,
  FileText,
  MoveRight,
  PlayCircle,
} from "lucide-react";
import { Link } from "react-router-dom";
import trainingMasterImage from "@/assets/training-master.jpg";
import {
  ParallaxImage,
  Reveal,
  Stagger,
  StaggerItem,
  StampReveal,
} from "@/components/Motion";
import {
  api,
  formatDuration,
  formatPricePln,
  type TrainingFormatType,
} from "@/lib/api";
import SectionLabel from "./SectionLabel";

const formatMeta: Record<
  TrainingFormatType,
  {
    label: string;
    shortLabel: string;
    kanji: string;
  }
> = {
  VIDEO: {
    label: "Video Materials",
    shortLabel: "Video",
    kanji: "映",
  },
  MIXED: {
    label: "Complete Trainings",
    shortLabel: "Complete",
    kanji: "全",
  },
  PDF: {
    label: "Literature & PDF",
    shortLabel: "PDF",
    kanji: "書",
  },
};

const Training = () => {
  const { data } = useQuery({
    queryKey: ["training-catalog"],
    queryFn: () => api.getTrainingCatalog(),
  });

  const publishedTrainings = data?.trainings ?? [];
  const featuredTrainings = publishedTrainings.slice(0, 3);

  return (
    <section id="szkolenia" className="py-28 lg:py-36">
      <div className="max-w-7xl mx-auto px-6 lg:px-10">
        <div className="grid lg:grid-cols-12 gap-12 lg:gap-20 items-end mb-20">
          <div className="lg:col-span-7">
            <Reveal>
              <SectionLabel num="05" title="Training" jp="（けんしゅう）" />
            </Reveal>
            <Reveal delay={0.1}>
              <h2 className="font-serif text-4xl lg:text-6xl leading-tight">
                Kami Sensei Academy.<br />
                <span className="text-wood">The path to mastery.</span>
              </h2>
            </Reveal>
          </div>
          <Reveal className="lg:col-span-5" delay={0.2}>
            <p className="text-lg text-walnut/70 leading-relaxed">
              We train everyone who wants to discover the secrets of the Head Spa ritual. We teach mindful work with natural shampoos, conditioners and rituals — exactly as it is done in Japan.
            </p>
          </Reveal>
        </div>

        <div id="training-tradition" className="grid lg:grid-cols-12 bg-oat mb-20">
          <div className="lg:col-span-5 relative">
            <ParallaxImage
              src={trainingMasterImage}
              alt="An instructor teaches a Japanese scalp massage technique in a serene studio"
              strength={42}
              className="w-full h-full min-h-[360px]"
            />
            <StampReveal
              delay={0.34}
              className="absolute top-5 left-5 z-10 w-12 h-12 bg-hanko text-washi font-serif text-xl flex items-center justify-center rounded-[3px]"
            >
              師
            </StampReveal>
          </div>
          <div className="lg:col-span-7 p-10 lg:p-16 flex flex-col justify-center">
            <div>
              <Reveal delay={0.08}>
                <p className="text-xs tracking-[0.35em] uppercase text-hanko mb-5">Our method</p>
              </Reveal>
              <Reveal delay={0.15}>
                <h3 className="font-serif text-3xl lg:text-4xl leading-snug mb-6">
                  Japan as the model of ritual
                </h3>
              </Reveal>
              <Reveal delay={0.22}>
                <p className="text-walnut/70 leading-relaxed mb-10 max-w-xl">
                  Every course is built on the finest methods of Japanese tradition. We teach patience, precision of the hand and respect for nature — and only then technique.
                </p>
              </Reveal>
            </div>
            <Stagger className="grid sm:grid-cols-3 gap-8" stagger={0.11} delay={0.2}>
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

        {/* Live preview of published trainings managed in /admin */}
        {featuredTrainings.length > 0 && (
          <div>
            <Reveal className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-10">
              <div>
                <p className="text-xs tracking-[0.3em] uppercase text-hanko mb-2">
                  Available now
                </p>
                <h3 className="font-serif text-3xl">Selected trainings</h3>
              </div>
              <p className="text-sm text-walnut/60">
                {publishedTrainings.length}{" "}
                {publishedTrainings.length === 1
                  ? "published programme"
                  : "published programmes"}{" "}
                in the catalogue
              </p>
            </Reveal>

            <Stagger className="grid md:grid-cols-3 gap-8" stagger={0.09}>
              {featuredTrainings.map((item) => {
                const fmtInfo = formatMeta[item.format];
                const duration = formatDuration(item.totalDurationSeconds);
                return (
                  <StaggerItem
                    key={item.id}
                    as="article"
                    className="border border-sand bg-washi flex flex-col hover:border-wood transition-colors duration-300 group"
                  >
                    <Link
                      to={`/trainings/${item.slug}`}
                      className="block aspect-[16/10] bg-oat overflow-hidden relative"
                    >
                      {item.coverImage ? (
                        <img
                          src={item.coverImage}
                          alt={item.title}
                          className="w-full h-full object-cover transition-transform duration-700 ease-out group-hover:scale-105"
                        />
                      ) : (
                        <div className="w-full h-full flex flex-col items-center justify-center text-walnut/40 gap-2">
                          <span className="font-serif text-4xl text-wood/50">
                            {fmtInfo.kanji}
                          </span>
                          <span className="text-[11px] tracking-[0.25em] uppercase">
                            {fmtInfo.label}
                          </span>
                        </div>
                      )}
                      <span className="absolute top-3 left-3 bg-washi/95 text-walnut text-[10px] tracking-widest uppercase px-2.5 py-1">
                        {fmtInfo.shortLabel}
                      </span>
                    </Link>

                    <div className="p-7 flex flex-col flex-1">
                      <p className="text-[11px] tracking-[0.25em] uppercase text-hanko mb-2">
                        {item.category.name}
                      </p>
                      <h4 className="font-serif text-xl leading-snug mb-3 group-hover:text-wood transition-colors">
                        <Link to={`/trainings/${item.slug}`}>{item.title}</Link>
                      </h4>
                      {item.shortDescription && (
                        <p className="text-sm text-walnut/70 leading-relaxed mb-6 line-clamp-3">
                          {item.shortDescription}
                        </p>
                      )}

                      <div className="flex flex-wrap gap-x-4 gap-y-2 text-xs text-walnut/65 mb-6">
                        {item.episodeCount > 0 && (
                          <span className="inline-flex items-center gap-1.5">
                            <PlayCircle className="w-3.5 h-3.5 text-moss" />
                            {item.episodeCount}{" "}
                            {item.episodeCount === 1 ? "lesson" : "lessons"}
                          </span>
                        )}
                        {duration && (
                          <span className="inline-flex items-center gap-1.5">
                            <Clock className="w-3.5 h-3.5 text-moss" />
                            {duration}
                          </span>
                        )}
                        {item.materialCount > 0 && (
                          <span className="inline-flex items-center gap-1.5">
                            <FileText className="w-3.5 h-3.5 text-moss" />
                            {item.materialCount} PDF
                          </span>
                        )}
                      </div>

                      <div className="mt-auto pt-5 border-t border-sand flex items-center justify-between">
                        <span className="font-serif text-lg">
                          {formatPricePln(item.pricePln)}
                        </span>
                        <Link
                          to={`/trainings/${item.slug}`}
                          className="text-xs tracking-widest uppercase inline-flex items-center gap-2 hover:text-wood transition-colors"
                        >
                          View details
                          <MoveRight className="w-4 h-4 text-wood transition-transform duration-300 group-hover:translate-x-1" />
                        </Link>
                      </div>
                    </div>
                  </StaggerItem>
                );
              })}
            </Stagger>
          </div>
        )}

        {/* Dedicated link CTA bar to the full Trainings subpage */}
        <Reveal delay={0.1}>
          <div className="mt-16 bg-oat border border-sand px-8 py-10 lg:px-12 lg:py-12 flex flex-col lg:flex-row items-start lg:items-center justify-between gap-8">
            <div className="max-w-2xl">
              <div className="flex flex-wrap items-center gap-3 mb-3">
                <p className="text-xs tracking-[0.3em] uppercase text-hanko">
                  Kami Sensei Academy Catalogue
                </p>
                <span className="bg-hanko text-washi text-[10px] tracking-[0.25em] uppercase px-2.5 py-1">
                  Coming Soon
                </span>
              </div>
              <h3 className="font-serif text-2xl lg:text-3xl leading-snug mb-2">
                Online trainings, video courses & PDF publications
              </h3>
              <p className="text-sm text-walnut/70 leading-relaxed">
                Our digital Academy programmes and trichology literature are currently in preparation. Explore upcoming formats and leave your email to be notified when enrollment opens.
              </p>
            </div>
            <Link
              to="/trainings"
              className="bg-walnut text-washi px-9 py-4 text-xs tracking-widest uppercase hover:bg-wood transition-colors duration-300 inline-flex items-center gap-3 shrink-0"
            >
              Coming Soon
              <MoveRight className="w-4 h-4" />
            </Link>
          </div>
        </Reveal>
      </div>
    </section>
  );
};

export default Training;
