import { useQuery } from "@tanstack/react-query";
import {
  BookOpen,
  Clock,
  FileText,
  Layers,
  MoveRight,
  PlayCircle,
} from "lucide-react";
import { Link } from "react-router-dom";
import {
  ParallaxImage,
  Reveal,
  Stagger,
  StaggerItem,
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
    description: string;
    highlights: string[];
    icon: typeof PlayCircle;
    featured?: boolean;
  }
> = {
  VIDEO: {
    label: "Video Materials",
    shortLabel: "Video",
    kanji: "映",
    description:
      "Step-by-step recorded demonstrations of scalp care, trichoscopy and Japanese hand techniques — watch at your own pace.",
    highlights: [
      "Structured video lessons & chapters",
      "Close-up practical demonstrations",
      "Watch anytime from your account",
    ],
    icon: PlayCircle,
  },
  MIXED: {
    label: "Complete Trainings",
    shortLabel: "Complete",
    kanji: "全",
    description:
      "Full Academy programmes combining comprehensive video episodes with downloadable PDF protocols, checklists and study guides.",
    highlights: [
      "Complete video curriculum + PDF library",
      "Treatment protocols & client checklists",
      "Free preview lessons where available",
    ],
    icon: Layers,
    featured: true,
  },
  PDF: {
    label: "Literature & PDF",
    shortLabel: "PDF",
    kanji: "書",
    description:
      "Curated trichology compendiums, diagnostic cards, INCI ingredient guides and illustrated reference atlases ready for clinic work.",
    highlights: [
      "Illustrated PDF atlases & scripts",
      "Diagnostic forms & consultation sheets",
      "Ready to print or keep on tablet",
    ],
    icon: BookOpen,
  },
};

const FORMAT_ORDER: TrainingFormatType[] = ["VIDEO", "MIXED", "PDF"];

const Training = () => {
  const { data } = useQuery({
    queryKey: ["training-catalog"],
    queryFn: () => api.getTrainingCatalog(),
  });

  const publishedTrainings = data?.trainings ?? [];
  const featuredTrainings = publishedTrainings.slice(0, 3);

  const countByFormat: Record<TrainingFormatType, number> = {
    VIDEO: publishedTrainings.filter((t) => t.format === "VIDEO").length,
    MIXED: publishedTrainings.filter((t) => t.format === "MIXED").length,
    PDF: publishedTrainings.filter((t) => t.format === "PDF").length,
  };

  return (
    <section id="szkolenia" className="py-28 lg:py-36">
      <div className="max-w-7xl mx-auto px-6 lg:px-10">
        <div className="grid lg:grid-cols-12 gap-12 lg:gap-20 items-end mb-20">
          <Reveal className="lg:col-span-7">
            <SectionLabel num="04" title="Training" jp="（けんしゅう）" />
            <h2 className="font-serif text-4xl lg:text-6xl leading-tight">
              Kami Sensei Academy.<br />
              <span className="text-wood">The path to mastery.</span>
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
              <h3 className="font-serif text-3xl lg:text-4xl leading-snug mb-6">
                Japan as the model of ritual
              </h3>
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

        {/* Online Academy Formats (Video, Complete Trainings, Literature & PDF) */}
        <div className="mb-12 flex flex-col md:flex-row md:items-end justify-between gap-6">
          <Reveal>
            <p className="text-xs tracking-[0.35em] uppercase text-hanko mb-3">
              Online Academy · Materials & Courses
            </p>
            <h3 className="font-serif text-3xl lg:text-4xl leading-snug">
              Learn through video, complete programmes & PDF literature
            </h3>
          </Reveal>
          <Reveal delay={0.1}>
            <Link
              to="/trainings"
              className="inline-flex items-center gap-3 text-xs tracking-widest uppercase border-b border-walnut pb-1.5 hover:text-wood hover:border-wood transition-colors duration-300 shrink-0"
            >
              Browse full catalogue
              <MoveRight className="w-4 h-4 text-wood" />
            </Link>
          </Reveal>
        </div>

        <Stagger className="grid md:grid-cols-3 gap-8" stagger={0.1}>
          {FORMAT_ORDER.map((fmt) => {
            const info = formatMeta[fmt];
            const Icon = info.icon;
            const count = countByFormat[fmt];
            const isFeatured = Boolean(info.featured);

            return (
              <StaggerItem
                key={fmt}
                as="article"
                className={
                  isFeatured
                    ? "border border-walnut p-9 flex flex-col bg-walnut text-washi relative hover:-translate-y-1 transition-transform duration-500 group"
                    : "border border-sand p-9 flex flex-col hover:border-wood hover:-translate-y-1 transition-all duration-500 bg-washi group"
                }
              >
                {isFeatured && (
                  <span className="absolute -top-3 right-6 bg-hanko text-washi text-[11px] tracking-widest uppercase px-3 py-1.5">
                    Complete path
                  </span>
                )}
                <div className="flex justify-between items-start mb-8">
                  <span
                    className={
                      isFeatured
                        ? "text-xs tracking-widest uppercase bg-washi/10 px-3 py-1.5"
                        : "text-xs tracking-widest uppercase bg-oat px-3 py-1.5"
                    }
                  >
                    {info.shortLabel}
                  </span>
                  <Icon
                    className={
                      isFeatured ? "text-sand w-5 h-5" : "text-wood w-5 h-5"
                    }
                  />
                </div>

                <div className="flex items-baseline gap-3 mb-3">
                  <span
                    className={
                      isFeatured
                        ? "font-serif text-2xl text-sand/70"
                        : "font-serif text-2xl text-wood/70"
                    }
                  >
                    {info.kanji}
                  </span>
                  <h4 className="font-serif text-2xl">{info.label}</h4>
                </div>

                <p
                  className={
                    isFeatured
                      ? "text-sand leading-relaxed mb-8"
                      : "text-walnut/70 leading-relaxed mb-8"
                  }
                >
                  {info.description}
                </p>

                <ul
                  className={
                    isFeatured
                      ? "text-sm space-y-3 mb-10 text-washi/85"
                      : "text-sm space-y-3 mb-10 text-walnut/75"
                  }
                >
                  {info.highlights.map((h) => (
                    <li key={h} className="flex gap-3">
                      <span
                        className={
                          isFeatured
                            ? "text-sand font-serif leading-5"
                            : "text-moss font-serif leading-5"
                        }
                      >
                        —
                      </span>
                      <span>{h}</span>
                    </li>
                  ))}
                </ul>

                <div
                  className={
                    isFeatured
                      ? "mt-auto flex items-center justify-between pt-6 border-t border-washi/20"
                      : "mt-auto flex items-center justify-between pt-6 border-t border-sand"
                  }
                >
                  <span
                    className={
                      isFeatured
                        ? "text-xs tracking-widest uppercase text-sand/80"
                        : "text-xs tracking-widest uppercase text-walnut/55"
                    }
                  >
                    {count > 0
                      ? `${count} ${count === 1 ? "training" : "trainings"}`
                      : "Online access"}
                  </span>
                  <Link
                    to={`/trainings?format=${fmt}`}
                    className="text-xs tracking-widest uppercase inline-flex items-center gap-2"
                  >
                    Explore
                    <MoveRight
                      className={
                        isFeatured
                          ? "text-sand w-4 h-4 transition-transform duration-300 group-hover:translate-x-1"
                          : "text-wood w-4 h-4 transition-transform duration-300 group-hover:translate-x-1"
                      }
                    />
                  </Link>
                </div>
              </StaggerItem>
            );
          })}
        </Stagger>

        {/* Live preview of published trainings managed in /admin */}
        {featuredTrainings.length > 0 && (
          <div className="mt-20">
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
              <p className="text-xs tracking-[0.3em] uppercase text-hanko mb-2">
                Kami Sensei Academy Catalogue
              </p>
              <h3 className="font-serif text-2xl lg:text-3xl leading-snug mb-2">
                Browse all online trainings, video courses & PDF publications
              </h3>
              <p className="text-sm text-walnut/70 leading-relaxed">
                Filter by category and format, inspect the full lesson syllabus, watch free previews and order instant access for your practice.
              </p>
            </div>
            <Link
              to="/trainings"
              className="bg-walnut text-washi px-9 py-4 text-xs tracking-widest uppercase hover:bg-wood transition-colors duration-300 inline-flex items-center gap-3 shrink-0"
            >
              View all trainings & buy
              <MoveRight className="w-4 h-4" />
            </Link>
          </div>
        </Reveal>
      </div>
    </section>
  );
};

export default Training;
