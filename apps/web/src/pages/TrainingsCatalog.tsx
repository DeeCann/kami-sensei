import { useQuery } from "@tanstack/react-query";
import {
  ArrowLeft,
  BookOpen,
  Clock,
  FileText,
  Layers,
  MoveRight,
  PlayCircle,
  Search,
  Sparkles,
} from "lucide-react";
import { useMemo, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import Footer from "@/components/Home/Footer";
import SectionLabel from "@/components/Home/SectionLabel";
import { Reveal } from "@/components/Motion";
import { PurchaseDialog } from "@/components/Trainings/PurchaseDialog";
import {
  api,
  formatDuration,
  formatPricePln,
  type OnlineTrainingSummary,
  type TrainingFormatType,
} from "@/lib/api";

const FORMAT_TABS: Array<{
  value: "ALL" | TrainingFormatType;
  label: string;
  kanji: string;
}> = [
  { value: "ALL", label: "All formats", kanji: "全" },
  { value: "VIDEO", label: "Video Materials", kanji: "映" },
  { value: "MIXED", label: "Complete Trainings", kanji: "完" },
  { value: "PDF", label: "Literature & PDF", kanji: "書" },
];

const FORMAT_BADGE: Record<
  TrainingFormatType,
  { label: string; kanji: string; icon: typeof PlayCircle }
> = {
  VIDEO: { label: "Video", kanji: "映", icon: PlayCircle },
  MIXED: { label: "Complete · Video + PDF", kanji: "全", icon: Layers },
  PDF: { label: "Literature & PDF", kanji: "書", icon: BookOpen },
};

const TrainingsCatalog = () => {
  const [searchParams, setSearchParams] = useSearchParams();
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedForPurchase, setSelectedForPurchase] =
    useState<OnlineTrainingSummary | null>(null);

  const rawFormat = searchParams.get("format")?.toUpperCase() ?? "ALL";
  const activeFormat: "ALL" | TrainingFormatType =
    rawFormat === "VIDEO" || rawFormat === "PDF" || rawFormat === "MIXED"
      ? rawFormat
      : "ALL";
  const activeCategory = searchParams.get("category") ?? "ALL";

  const { data, isLoading, isError } = useQuery({
    queryKey: ["training-catalog"],
    queryFn: () => api.getTrainingCatalog(),
  });

  const categories = data?.categories ?? [];
  const allTrainings = data?.trainings ?? [];

  const filteredTrainings = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return allTrainings.filter((t) => {
      if (activeFormat !== "ALL" && t.format !== activeFormat) return false;
      if (activeCategory !== "ALL" && t.category.slug !== activeCategory)
        return false;
      if (q) {
        const hay = `${t.title} ${t.shortDescription ?? ""} ${t.description ?? ""} ${t.category.name}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [allTrainings, activeFormat, activeCategory, searchQuery]);

  const setFilter = (key: "format" | "category", value: string) => {
    const next = new URLSearchParams(searchParams);
    if (value === "ALL") next.delete(key);
    else next.set(key, value);
    setSearchParams(next, { replace: true });
  };

  const resetFilters = () => {
    setSearchQuery("");
    setSearchParams({}, { replace: true });
  };

  return (
    <div className="min-h-screen bg-washi text-walnut flex flex-col">
      {/* Subpage Header */}
      <header className="border-b border-sand bg-washi sticky top-0 z-30">
        <div className="max-w-7xl mx-auto px-6 lg:px-10 h-20 flex items-center justify-between gap-6">
          <Link
            to="/"
            className="flex items-center gap-3 group"
            aria-label="Kami Sensei Home"
          >
            <img
              src="https://storage.googleapis.com/uxpilot-auth.appspot.com/script_ks_symbol_green_0737ee16602d74c3.png"
              alt="Kami Sensei"
              className="h-11 w-auto transition-transform duration-300 group-hover:scale-[1.03]"
            />
            <img
              src="https://storage.googleapis.com/uxpilot-auth.appspot.com/script_ks_wordmark_green_1119d2daae310cbb.png"
              alt="Kami Sensei"
              className="h-4 w-auto hidden sm:block"
            />
          </Link>

          <div className="flex items-center gap-6">
            <Link
              to="/"
              className="text-xs tracking-widest uppercase inline-flex items-center gap-2 text-walnut/70 hover:text-walnut transition-colors"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              Back to home
            </Link>
            <Link
              to="/#konsultacja"
              className="hidden sm:inline-block text-xs tracking-widest uppercase border border-walnut px-5 py-2.5 hover:bg-walnut hover:text-washi transition-colors"
            >
              Consultation
            </Link>
          </div>
        </div>
      </header>

      <main className="flex-1">
        {/* Hero */}
        <section className="bg-oat border-b border-sand py-16 lg:py-24">
          <div className="max-w-7xl mx-auto px-6 lg:px-10">
            <Reveal>
              <SectionLabel
                num="05"
                title="Kami Sensei Academy"
                jp="（けんしゅう）"
                className="mb-6"
              />
              <div className="grid lg:grid-cols-12 gap-8 items-end">
                <div className="lg:col-span-7">
                  <h1 className="font-serif text-4xl lg:text-6xl leading-tight">
                    Online Trainings &<br />
                    <span className="text-wood">Study Literature</span>
                  </h1>
                </div>
                <div className="lg:col-span-5">
                  <p className="text-walnut/75 leading-relaxed">
                    Browse all video courses, complete training programmes and PDF
                    compendiums published by Kami Sensei Academy. Inspect the
                    curriculum, watch free preview lessons and order access for
                    your studio.
                  </p>
                </div>
              </div>
            </Reveal>
          </div>
        </section>

        {/* Filters */}
        <section className="border-b border-sand bg-washi">
          <div className="max-w-7xl mx-auto px-6 lg:px-10 py-6 space-y-5">
            <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
              <div className="flex flex-wrap gap-2">
                {FORMAT_TABS.map((tab) => {
                  const active = activeFormat === tab.value;
                  return (
                    <button
                      key={tab.value}
                      type="button"
                      onClick={() => setFilter("format", tab.value)}
                      className={`px-4 py-2 text-xs tracking-widest uppercase border transition-colors ${
                        active
                          ? "bg-walnut text-washi border-walnut"
                          : "bg-washi text-walnut/75 border-sand hover:border-wood"
                      }`}
                    >
                      <span className="font-serif mr-1.5 opacity-75">
                        {tab.kanji}
                      </span>
                      {tab.label}
                    </button>
                  );
                })}
              </div>

              <div className="relative w-full lg:w-72">
                <Search className="w-4 h-4 text-walnut/45 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="search"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search trainings..."
                  className="w-full bg-oat/50 border border-sand pl-10 pr-4 py-2.5 text-sm focus:outline-none focus:border-wood placeholder:text-walnut/40"
                />
              </div>
            </div>

            {categories.length > 0 && (
              <div className="flex flex-wrap items-center gap-2 pt-1">
                <span className="text-[11px] tracking-[0.25em] uppercase text-walnut/50 mr-2">
                  Category:
                </span>
                <button
                  type="button"
                  onClick={() => setFilter("category", "ALL")}
                  className={`px-3 py-1 text-xs transition-colors border ${
                    activeCategory === "ALL"
                      ? "bg-oat border-walnut text-walnut font-medium"
                      : "border-transparent text-walnut/65 hover:text-walnut"
                  }`}
                >
                  All ({allTrainings.length})
                </button>
                {categories.map((cat) => {
                  const active = activeCategory === cat.slug;
                  return (
                    <button
                      key={cat.id}
                      type="button"
                      onClick={() => setFilter("category", cat.slug)}
                      className={`px-3 py-1 text-xs transition-colors border ${
                        active
                          ? "bg-oat border-walnut text-walnut font-medium"
                          : "border-transparent text-walnut/65 hover:text-walnut"
                      }`}
                    >
                      {cat.name} ({cat.publishedCount})
                    </button>
                  );
                })}
              </div>
            )}
          </div>
        </section>

        {/* Trainings Grid */}
        <section className="py-16 lg:py-24">
          <div className="max-w-7xl mx-auto px-6 lg:px-10">
            {isLoading ? (
              <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-8">
                {[1, 2, 3].map((n) => (
                  <div
                    key={n}
                    className="border border-sand bg-oat/30 h-[440px] animate-pulse"
                  />
                ))}
              </div>
            ) : isError ? (
              <div className="border border-sand bg-oat/40 p-12 text-center max-w-xl mx-auto">
                <p className="font-serif text-2xl mb-3">
                  Catalogue temporarily unavailable
                </p>
                <p className="text-sm text-walnut/70 mb-6">
                  Could not connect to the Academy server. Please try again in a
                  moment or contact us directly.
                </p>
                <Link
                  to="/#konsultacja"
                  className="inline-block bg-walnut text-washi px-7 py-3 text-xs tracking-widest uppercase hover:bg-wood transition-colors"
                >
                  Contact Academy
                </Link>
              </div>
            ) : filteredTrainings.length === 0 ? (
              <div className="border border-sand bg-oat/50 px-8 py-14 sm:px-12 sm:py-16 text-center max-w-2xl mx-auto">
                <span className="w-12 h-12 bg-hanko text-washi font-serif text-xl inline-flex items-center justify-center rounded-[3px] mb-6">
                  準
                </span>
                <p className="text-xs tracking-[0.32em] uppercase text-hanko mb-3">
                  Kami Sensei Academy · In preparation
                </p>
                <h2 className="font-serif text-3xl sm:text-4xl text-walnut mb-4">
                  Coming Soon
                </h2>
                <p className="text-sm sm:text-base text-walnut/70 leading-relaxed max-w-md mx-auto mb-8">
                  We are currently preparing our online video courses, complete programmes and trichology PDF publications. Leave your email to hear from us first when access opens.
                </p>
                <div className="flex flex-wrap items-center justify-center gap-4">
                  <Link
                    to="/#konsultacja"
                    className="bg-walnut text-washi px-8 py-3.5 text-xs tracking-widest uppercase hover:bg-wood transition-colors inline-flex items-center gap-2.5"
                  >
                    Notify me at launch
                    <MoveRight className="w-4 h-4" />
                  </Link>
                  {allTrainings.length > 0 && (
                    <button
                      type="button"
                      onClick={resetFilters}
                      className="border border-walnut text-walnut px-6 py-3.5 text-xs tracking-widest uppercase hover:bg-walnut hover:text-washi transition-colors"
                    >
                      All formats
                    </button>
                  )}
                </div>
              </div>
            ) : (
              <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-8">
                {filteredTrainings.map((item) => {
                  const badge = FORMAT_BADGE[item.format];
                  const duration = formatDuration(item.totalDurationSeconds);
                  return (
                    <article
                      key={item.id}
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
                            <span className="font-serif text-5xl text-wood/50">
                              {badge.kanji}
                            </span>
                            <span className="text-[11px] tracking-[0.25em] uppercase">
                              {badge.label}
                            </span>
                          </div>
                        )}
                        <span className="absolute top-3 left-3 bg-washi/95 text-walnut text-[10px] tracking-widest uppercase px-2.5 py-1">
                          {badge.label}
                        </span>
                        {item.hasFreePreview && (
                          <span className="absolute top-3 right-3 bg-moss text-washi text-[10px] tracking-widest uppercase px-2.5 py-1 inline-flex items-center gap-1">
                            <Sparkles className="w-3 h-3" />
                            Free preview
                          </span>
                        )}
                      </Link>

                      <div className="p-7 flex flex-col flex-1">
                        <p className="text-[11px] tracking-[0.25em] uppercase text-hanko mb-2">
                          {item.category.name}
                        </p>
                        <h2 className="font-serif text-2xl leading-snug mb-3 group-hover:text-wood transition-colors">
                          <Link to={`/trainings/${item.slug}`}>
                            {item.title}
                          </Link>
                        </h2>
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

                        <div className="mt-auto pt-5 border-t border-sand space-y-4">
                          <div className="flex items-center justify-between">
                            <span className="font-serif text-2xl">
                              {formatPricePln(item.pricePln)}
                            </span>
                            <Link
                              to={`/trainings/${item.slug}`}
                              className="text-xs tracking-widest uppercase inline-flex items-center gap-1.5 text-walnut/75 hover:text-wood transition-colors"
                            >
                              Syllabus
                              <MoveRight className="w-3.5 h-3.5 text-wood" />
                            </Link>
                          </div>

                          <button
                            type="button"
                            onClick={() => setSelectedForPurchase(item)}
                            className="w-full bg-walnut text-washi py-3 text-xs tracking-widest uppercase hover:bg-wood transition-colors"
                          >
                            Buy access
                          </button>
                        </div>
                      </div>
                    </article>
                  );
                })}
              </div>
            )}
          </div>
        </section>
      </main>

      <Footer />

      <PurchaseDialog
        training={selectedForPurchase}
        open={Boolean(selectedForPurchase)}
        onOpenChange={(open) => {
          if (!open) setSelectedForPurchase(null);
        }}
      />
    </div>
  );
};

export default TrainingsCatalog;
