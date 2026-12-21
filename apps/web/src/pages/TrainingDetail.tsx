import { useQuery } from "@tanstack/react-query";
import {
  ArrowLeft,
  BookOpen,
  Check,
  Clock,
  FileText,
  Layers,
  Lock,
  PlayCircle,
} from "lucide-react";
import { useState } from "react";
import { Link, useParams } from "react-router-dom";
import Footer from "@/components/Home/Footer";
import { PurchaseDialog } from "@/components/Trainings/PurchaseDialog";
import {
  api,
  formatDuration,
  formatPricePln,
  type OnlineTrainingEpisodePublic,
  type TrainingFormatType,
} from "@/lib/api";

const FORMAT_INFO: Record<
  TrainingFormatType,
  { label: string; kanji: string; icon: typeof PlayCircle }
> = {
  VIDEO: { label: "Video Materials", kanji: "映", icon: PlayCircle },
  MIXED: { label: "Complete Training · Video + PDF", kanji: "全", icon: Layers },
  PDF: { label: "Literature & PDF", kanji: "書", icon: BookOpen },
};

function formatFileSize(bytes: number | null): string {
  if (!bytes || bytes <= 0) return "PDF";
  if (bytes < 1024 * 1024) return `${Math.round(bytes / 1024)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

const TrainingDetail = () => {
  const { slug } = useParams<{ slug: string }>();
  const [purchaseOpen, setPurchaseOpen] = useState(false);
  const [activePreview, setActivePreview] =
    useState<OnlineTrainingEpisodePublic | null>(null);

  const { data: training, isLoading, isError } = useQuery({
    queryKey: ["training-detail", slug],
    queryFn: () => api.getTrainingBySlug(slug!),
    enabled: Boolean(slug),
  });

  return (
    <div className="min-h-screen bg-washi text-walnut flex flex-col">
      <header className="border-b border-sand bg-washi sticky top-0 z-30">
        <div className="max-w-7xl mx-auto px-6 lg:px-10 h-20 flex items-center justify-between gap-6">
          <Link to="/" className="flex items-center gap-3 group">
            <img
              src="https://storage.googleapis.com/uxpilot-auth.appspot.com/script_ks_symbol_green_0737ee16602d74c3.png"
              alt="Kami Sensei"
              className="h-11 w-auto"
            />
            <img
              src="https://storage.googleapis.com/uxpilot-auth.appspot.com/script_ks_wordmark_green_1119d2daae310cbb.png"
              alt="Kami Sensei"
              className="h-4 w-auto hidden sm:block"
            />
          </Link>
          <Link
            to="/trainings"
            className="text-xs tracking-widest uppercase inline-flex items-center gap-2 text-walnut/70 hover:text-walnut transition-colors"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            All trainings
          </Link>
        </div>
      </header>

      <main className="flex-1 py-14 lg:py-20">
        <div className="max-w-7xl mx-auto px-6 lg:px-10">
          {isLoading ? (
            <div className="h-96 bg-oat/40 border border-sand animate-pulse" />
          ) : isError || !training ? (
            <div className="border border-sand bg-oat/40 p-12 text-center max-w-xl mx-auto">
              <h1 className="font-serif text-3xl mb-3">Training not found</h1>
              <p className="text-sm text-walnut/70 mb-6">
                This programme may have been moved or is not currently published.
              </p>
              <Link
                to="/trainings"
                className="inline-block bg-walnut text-washi px-7 py-3 text-xs tracking-widest uppercase hover:bg-wood transition-colors"
              >
                Return to catalogue
              </Link>
            </div>
          ) : (
            <>
              {/* Breadcrumb */}
              <nav className="text-xs tracking-widest uppercase text-walnut/50 mb-8 flex flex-wrap items-center gap-2">
                <Link to="/" className="hover:text-walnut">
                  Home
                </Link>
                <span>/</span>
                <Link to="/trainings" className="hover:text-walnut">
                  Trainings
                </Link>
                <span>/</span>
                <span className="text-walnut">{training.title}</span>
              </nav>

              <div className="grid lg:grid-cols-12 gap-12 items-start">
                {/* Main Column */}
                <div className="lg:col-span-8 space-y-12">
                  <div>
                    <div className="flex flex-wrap items-center gap-3 mb-4">
                      <span className="text-xs tracking-[0.25em] uppercase text-hanko">
                        {training.category.name}
                      </span>
                      <span className="text-sand">·</span>
                      <span className="text-xs tracking-widest uppercase bg-oat px-3 py-1">
                        {FORMAT_INFO[training.format].label}
                      </span>
                    </div>

                    <h1 className="font-serif text-3xl lg:text-5xl leading-tight mb-5">
                      {training.title}
                    </h1>

                    {training.shortDescription && (
                      <p className="text-lg text-walnut/75 leading-relaxed">
                        {training.shortDescription}
                      </p>
                    )}
                  </div>

                  {/* Cover or Free Preview Player */}
                  {activePreview?.previewVideoUrl ? (
                    <div className="border border-sand bg-forest p-4 space-y-3">
                      <div className="flex items-center justify-between text-xs text-sand px-1">
                        <span>
                          Free preview · {activePreview.title}
                        </span>
                        <button
                          type="button"
                          onClick={() => setActivePreview(null)}
                          className="underline hover:text-washi"
                        >
                          Close preview
                        </button>
                      </div>
                      {activePreview.previewSourceType === "EMBED" ? (
                        <div className="aspect-video w-full bg-black">
                          <iframe
                            src={activePreview.previewVideoUrl}
                            title={activePreview.title}
                            className="w-full h-full"
                            allow="autoplay; fullscreen; picture-in-picture"
                            allowFullScreen
                          />
                        </div>
                      ) : (
                        <video
                          src={activePreview.previewVideoUrl}
                          controls
                          controlsList="nodownload"
                          className="w-full aspect-video bg-black"
                        />
                      )}
                    </div>
                  ) : training.coverImage ? (
                    <div className="aspect-[16/9] bg-oat overflow-hidden border border-sand">
                      <img
                        src={training.coverImage}
                        alt={training.title}
                        className="w-full h-full object-cover"
                      />
                    </div>
                  ) : null}

                  {/* Full Description */}
                  {training.description && (
                    <section className="space-y-4">
                      <h2 className="font-serif text-2xl lg:text-3xl">
                        About this training
                      </h2>
                      <div className="text-walnut/80 leading-relaxed whitespace-pre-line">
                        {training.description}
                      </div>
                    </section>
                  )}

                  {/* Video Episodes Syllabus */}
                  {training.episodes.length > 0 && (
                    <section className="space-y-5">
                      <div className="flex items-end justify-between border-b border-sand pb-4">
                        <div>
                          <p className="text-xs tracking-[0.3em] uppercase text-hanko mb-1">
                            Video curriculum
                          </p>
                          <h2 className="font-serif text-2xl lg:text-3xl">
                            Lessons ({training.episodes.length})
                          </h2>
                        </div>
                        {training.totalDurationSeconds > 0 && (
                          <span className="text-xs tracking-widest uppercase text-walnut/60">
                            Total: {formatDuration(training.totalDurationSeconds)}
                          </span>
                        )}
                      </div>

                      <ol className="divide-y divide-sand border-b border-sand">
                        {training.episodes.map((ep, idx) => (
                          <li
                            key={ep.id}
                            className="py-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                          >
                            <div className="flex gap-4">
                              <span className="font-serif text-lg text-wood w-7 shrink-0">
                                {String(idx + 1).padStart(2, "0")}
                              </span>
                              <div>
                                <h3 className="font-serif text-lg leading-snug mb-1">
                                  {ep.title}
                                </h3>
                                {ep.description && (
                                  <p className="text-sm text-walnut/65 leading-relaxed">
                                    {ep.description}
                                  </p>
                                )}
                              </div>
                            </div>

                            <div className="flex items-center gap-4 pl-11 sm:pl-0 shrink-0">
                              {ep.durationSeconds > 0 && (
                                <span className="text-xs text-walnut/55 inline-flex items-center gap-1">
                                  <Clock className="w-3.5 h-3.5" />
                                  {formatDuration(ep.durationSeconds)}
                                </span>
                              )}
                              {ep.isFreePreview && ep.previewVideoUrl ? (
                                <button
                                  type="button"
                                  onClick={() => setActivePreview(ep)}
                                  className="text-xs tracking-widest uppercase bg-moss text-washi px-3.5 py-1.5 hover:bg-forest transition-colors inline-flex items-center gap-1.5"
                                >
                                  <PlayCircle className="w-3.5 h-3.5" />
                                  Preview
                                </button>
                              ) : (
                                <span className="text-xs text-walnut/45 inline-flex items-center gap-1">
                                  <Lock className="w-3.5 h-3.5" />
                                  Full access
                                </span>
                              )}
                            </div>
                          </li>
                        ))}
                      </ol>
                    </section>
                  )}

                  {/* PDF / Literature Materials */}
                  {training.materials.length > 0 && (
                    <section className="space-y-5">
                      <div className="border-b border-sand pb-4">
                        <p className="text-xs tracking-[0.3em] uppercase text-hanko mb-1">
                          Downloadable literature
                        </p>
                        <h2 className="font-serif text-2xl lg:text-3xl">
                          PDF Materials ({training.materials.length})
                        </h2>
                      </div>

                      <ul className="space-y-4">
                        {training.materials.map((mat) => (
                          <li
                            key={mat.id}
                            className="border border-sand bg-oat/40 p-5 flex items-start justify-between gap-4"
                          >
                            <div className="flex gap-4">
                              <FileText className="w-5 h-5 text-wood mt-0.5 shrink-0" />
                              <div>
                                <h3 className="font-serif text-lg mb-1">
                                  {mat.title}
                                </h3>
                                {mat.description && (
                                  <p className="text-sm text-walnut/70 leading-relaxed">
                                    {mat.description}
                                  </p>
                                )}
                              </div>
                            </div>
                            <span className="text-[11px] tracking-widest uppercase text-walnut/55 shrink-0">
                              {formatFileSize(mat.fileSizeBytes)}
                            </span>
                          </li>
                        ))}
                      </ul>
                    </section>
                  )}
                </div>

                {/* Sticky Purchase Sidebar */}
                <aside className="lg:col-span-4 lg:sticky lg:top-28">
                  <div className="bg-oat border border-sand p-8 space-y-6">
                    <div>
                      <p className="text-[11px] tracking-[0.3em] uppercase text-hanko mb-2">
                        Online Access
                      </p>
                      <p className="font-serif text-4xl">
                        {formatPricePln(training.pricePln)}
                      </p>
                    </div>

                    <ul className="space-y-3 text-sm text-walnut/80 pt-2 border-t border-sand">
                      <li className="flex items-start gap-3">
                        <Check className="w-4 h-4 text-moss mt-0.5 shrink-0" />
                        <span>Format: {FORMAT_INFO[training.format].label}</span>
                      </li>
                      {training.episodeCount > 0 && (
                        <li className="flex items-start gap-3">
                          <Check className="w-4 h-4 text-moss mt-0.5 shrink-0" />
                          <span>
                            {training.episodeCount}{" "}
                            {training.episodeCount === 1
                              ? "video lesson"
                              : "video lessons"}
                            {training.totalDurationSeconds > 0
                              ? ` (${formatDuration(training.totalDurationSeconds)})`
                              : ""}
                          </span>
                        </li>
                      )}
                      {training.materialCount > 0 && (
                        <li className="flex items-start gap-3">
                          <Check className="w-4 h-4 text-moss mt-0.5 shrink-0" />
                          <span>
                            {training.materialCount} downloadable PDF{" "}
                            {training.materialCount === 1 ? "file" : "files"}
                          </span>
                        </li>
                      )}
                      <li className="flex items-start gap-3">
                        <Check className="w-4 h-4 text-moss mt-0.5 shrink-0" />
                        <span>
                          Individual Academy access assigned to your account
                        </span>
                      </li>
                    </ul>

                    <button
                      type="button"
                      onClick={() => setPurchaseOpen(true)}
                      className="w-full bg-walnut text-washi py-4 text-xs tracking-widest uppercase hover:bg-wood transition-colors"
                    >
                      Buy / Order access
                    </button>

                    <p className="text-xs text-walnut/60 text-center leading-relaxed">
                      Have questions before purchasing?{" "}
                      <Link
                        to="/#konsultacja"
                        className="underline hover:text-walnut"
                      >
                        Write to us
                      </Link>
                    </p>
                  </div>
                </aside>
              </div>
            </>
          )}
        </div>
      </main>

      <Footer />

      {training && (
        <PurchaseDialog
          training={training}
          open={purchaseOpen}
          onOpenChange={setPurchaseOpen}
        />
      )}
    </div>
  );
};

export default TrainingDetail;
