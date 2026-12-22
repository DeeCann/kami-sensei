import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  Clock,
  FileText,
  Film,
  GraduationCap,
  Plus,
  Search,
  Settings2,
  Trash2,
  Users,
  X,
} from "lucide-react";
import { useState, type FormEvent } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { toast } from "sonner";
import {
  adminApi,
  formatDuration,
  type OnlineTrainingListItem,
  type TrainingFormat,
  type TrainingStatus,
} from "@/lib/adminApi";

const statusMeta: Record<TrainingStatus, { label: string; cls: string }> = {
  PUBLISHED: { label: "Opublikowane", cls: "bg-moss/15 text-forest" },
  DRAFT: { label: "Szkic", cls: "bg-oat text-walnut/80" },
  ARCHIVED: { label: "Archiwum", cls: "bg-sand/50 text-walnut/60" },
};

const formatMeta: Record<TrainingFormat, string> = {
  VIDEO: "Wideo (odcinki)",
  PDF: "Materiały PDF",
  MIXED: "Wideo + PDF",
};

export const AdminTrainings = () => {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [searchParams, setSearchParams] = useSearchParams();
  const selectedCategoryId = searchParams.get("categoryId") || "";
  const [statusFilter, setStatusFilter] = useState("");
  const [search, setSearch] = useState("");

  const [createOpen, setCreateOpen] = useState(false);
  const [title, setTitle] = useState("");
  const [categoryId, setCategoryId] = useState("");
  const [format, setFormat] = useState<TrainingFormat>("VIDEO");
  const [pricePln, setPricePln] = useState("290");
  const [shortDescription, setShortDescription] = useState("");

  const { data: categories = [] } = useQuery({
    queryKey: ["admin", "categories"],
    queryFn: adminApi.getCategories,
  });

  const { data: trainings = [], isLoading } = useQuery({
    queryKey: ["admin", "trainings", selectedCategoryId, statusFilter, search],
    queryFn: () =>
      adminApi.getTrainings({
        categoryId: selectedCategoryId || undefined,
        status: statusFilter || undefined,
        search: search || undefined,
      }),
  });

  const createMutation = useMutation({
    mutationFn: () =>
      adminApi.createTraining({
        categoryId: categoryId || categories[0]?.id || "",
        title,
        shortDescription: shortDescription || undefined,
        pricePln: Math.max(0, parseInt(pricePln, 10) || 0),
        format,
        status: "DRAFT",
      }),
    onSuccess: (created) => {
      toast.success("Utworzono szkolenie. Możesz teraz dodać odcinki wideo i materiały PDF.");
      void queryClient.invalidateQueries({ queryKey: ["admin", "trainings"] });
      void queryClient.invalidateQueries({ queryKey: ["admin", "categories"] });
      void queryClient.invalidateQueries({ queryKey: ["admin", "stats"] });
      void queryClient.invalidateQueries({ queryKey: ["training-catalog"] });
      setCreateOpen(false);
      navigate(`/admin/trainings/${created.id}`);
    },
    onError: (e: Error) => toast.error(e.message),
  });

  const deleteMutation = useMutation({
    mutationFn: adminApi.deleteTraining,
    onSuccess: () => {
      toast.success("Usunięto szkolenie.");
      void queryClient.invalidateQueries({ queryKey: ["admin", "trainings"] });
      void queryClient.invalidateQueries({ queryKey: ["admin", "categories"] });
      void queryClient.invalidateQueries({ queryKey: ["admin", "stats"] });
      void queryClient.invalidateQueries({ queryKey: ["training-catalog"] });
    },
    onError: (e: Error) => toast.error(e.message),
  });

  const openCreateModal = () => {
    if (categories.length === 0) {
      toast.error("Najpierw utwórz przynajmniej jedną kategorię szkoleń.");
      navigate("/admin/categories");
      return;
    }
    setTitle("");
    setShortDescription("");
    setPricePln("290");
    setFormat("VIDEO");
    setCategoryId(selectedCategoryId || categories[0]?.id || "");
    setCreateOpen(true);
  };

  const handleCreate = (e: FormEvent) => {
    e.preventDefault();
    createMutation.mutate();
  };

  const handleDelete = (training: OnlineTrainingListItem) => {
    if (!window.confirm(`Czy na pewno usunąć szkolenie „${training.title}” wraz ze wszystkimi odcinkami i PDF-ami?`)) {
      return;
    }
    deleteMutation.mutate(training.id);
  };

  const setCategoryFilter = (catId: string) => {
    const next = new URLSearchParams(searchParams);
    if (catId) {
      next.set("categoryId", catId);
    } else {
      next.delete("categoryId");
    }
    setSearchParams(next);
  };

  return (
    <div className="space-y-8">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <p className="text-xs uppercase tracking-[0.3em] text-moss mb-2">Moduł e-learning</p>
          <h1 className="font-serif text-3xl lg:text-4xl text-walnut">Szkolenia online</h1>
          <p className="text-sm text-walnut/65 mt-2">
            Zarządzaj szkoleniami elektronicznymi, dodawaj odcinki wideo oraz pliki PDF do pobrania.
          </p>
        </div>
        <button
          type="button"
          onClick={openCreateModal}
          className="bg-forest text-washi px-5 py-3 text-xs uppercase tracking-widest hover:bg-walnut transition-colors inline-flex items-center gap-2 self-start sm:self-auto"
        >
          <Plus className="w-4 h-4" />
          Nowe szkolenie
        </button>
      </div>

      {/* Category tabs */}
      <div className="flex flex-wrap gap-2">
        <button
          type="button"
          onClick={() => setCategoryFilter("")}
          className={`px-4 py-2 text-xs uppercase tracking-widest border transition-colors ${
            !selectedCategoryId
              ? "bg-walnut text-washi border-walnut"
              : "bg-white text-walnut border-sand hover:border-wood"
          }`}
        >
          Wszystkie kategorie
        </button>
        {categories.map((cat) => (
          <button
            key={cat.id}
            type="button"
            onClick={() => setCategoryFilter(cat.id)}
            className={`px-4 py-2 text-xs uppercase tracking-widest border transition-colors ${
              selectedCategoryId === cat.id
                ? "bg-walnut text-washi border-walnut"
                : "bg-white text-walnut border-sand hover:border-wood"
            }`}
          >
            {cat.name} ({cat._count.trainings})
          </button>
        ))}
      </div>

      {/* Search & status filters */}
      <div className="flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-walnut/40 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Szukaj po nazwie lub opisie szkolenia..."
            className="w-full bg-white border border-sand pl-10 pr-4 py-2.5 text-sm focus:outline-none focus:border-wood"
          />
        </div>
        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="bg-white border border-sand px-4 py-2.5 text-sm focus:outline-none focus:border-wood"
        >
          <option value="">Wszystkie statusy</option>
          <option value="PUBLISHED">Opublikowane</option>
          <option value="DRAFT">Szkice</option>
          <option value="ARCHIVED">Archiwum</option>
        </select>
      </div>

      {/* Trainings grid/list */}
      {isLoading ? (
        <div className="bg-white border border-sand p-8 text-sm text-walnut/60">Ładowanie szkoleń...</div>
      ) : trainings.length === 0 ? (
        <div className="bg-white border border-sand p-12 text-center">
          <GraduationCap className="w-9 h-9 text-sand mx-auto mb-3" />
          <p className="text-sm text-walnut/70 mb-4">Nie znaleziono szkoleń dla wybranych filtrów.</p>
          <button
            type="button"
            onClick={openCreateModal}
            className="bg-forest text-washi px-5 py-2.5 text-xs uppercase tracking-widest inline-flex items-center gap-2"
          >
            <Plus className="w-3.5 h-3.5" /> Utwórz pierwsze szkolenie
          </button>
        </div>
      ) : (
        <div className="grid md:grid-cols-2 gap-6">
          {trainings.map((t) => {
            const st = statusMeta[t.status];
            return (
              <div
                key={t.id}
                className="bg-white border border-sand hover:border-wood transition-colors flex flex-col"
              >
                {t.coverImage && (
                  <div className="aspect-[16/7] bg-oat overflow-hidden border-b border-sand">
                    <img src={t.coverImage} alt={t.title} className="w-full h-full object-cover" />
                  </div>
                )}
                <div className="p-6 flex-1 flex flex-col">
                  <div className="flex items-center justify-between gap-3 mb-3">
                    <span className="text-[11px] uppercase tracking-widest text-hanko">
                      {t.category.name}
                    </span>
                    <span className={`px-2.5 py-1 text-[10px] uppercase tracking-widest rounded-sm ${st.cls}`}>
                      {st.label}
                    </span>
                  </div>

                  <Link
                    to={`/admin/trainings/${t.id}`}
                    className="font-serif text-2xl text-walnut hover:text-wood transition-colors leading-snug"
                  >
                    {t.title}
                  </Link>

                  {t.shortDescription && (
                    <p className="text-sm text-walnut/70 mt-2 line-clamp-2">{t.shortDescription}</p>
                  )}

                  <div className="flex flex-wrap items-center gap-x-5 gap-y-2 text-xs text-walnut/70 mt-5 pt-4 border-t border-sand/60">
                    <span className="inline-flex items-center gap-1.5">
                      <Film className="w-3.5 h-3.5 text-wood" />
                      {t._count.episodes} odc. wideo
                    </span>
                    {t.totalDurationSeconds > 0 && (
                      <span className="inline-flex items-center gap-1.5">
                        <Clock className="w-3.5 h-3.5 text-wood" />
                        {formatDuration(t.totalDurationSeconds)}
                      </span>
                    )}
                    <span className="inline-flex items-center gap-1.5">
                      <FileText className="w-3.5 h-3.5 text-wood" />
                      {t._count.materials} PDF
                    </span>
                    <span className="inline-flex items-center gap-1.5">
                      <Users className="w-3.5 h-3.5 text-moss" />
                      {t._count.enrollments} kursantów
                    </span>
                  </div>

                  <div className="mt-5 pt-4 border-t border-sand flex items-center justify-between gap-3">
                    <div>
                      <span className="text-[11px] uppercase tracking-widest text-walnut/50 block">
                        {formatMeta[t.format]}
                      </span>
                      <span className="font-serif text-xl text-walnut">{t.pricePln} zł</span>
                    </div>

                    <div className="flex items-center gap-2">
                      <Link
                        to={`/admin/trainings/${t.id}`}
                        className="bg-walnut text-washi px-4 py-2 text-xs uppercase tracking-widest hover:bg-wood transition-colors inline-flex items-center gap-2"
                      >
                        <Settings2 className="w-3.5 h-3.5" />
                        Zarządzaj treścią
                      </Link>
                      <button
                        type="button"
                        onClick={() => handleDelete(t)}
                        className="p-2 border border-sand hover:border-hanko text-walnut/60 hover:text-hanko transition-colors"
                        title="Usuń szkolenie"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Create Training Modal */}
      {createOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div className="fixed inset-0 bg-walnut/50" onClick={() => setCreateOpen(false)} />
          <div className="relative z-10 w-full max-w-lg bg-white border border-sand p-6 sm:p-8 shadow-lg">
            <div className="flex items-center justify-between mb-6">
              <h2 className="font-serif text-2xl text-walnut">Nowe szkolenie online</h2>
              <button type="button" onClick={() => setCreateOpen(false)} className="text-walnut/50 hover:text-walnut">
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleCreate} className="space-y-4">
              <div>
                <label className="block text-xs uppercase tracking-widest text-walnut/70 mb-1.5">
                  Kategoria *
                </label>
                <select
                  required
                  value={categoryId}
                  onChange={(e) => setCategoryId(e.target.value)}
                  className="w-full bg-washi border border-sand px-4 py-3 text-sm focus:outline-none focus:border-wood"
                >
                  {categories.map((cat) => (
                    <option key={cat.id} value={cat.id}>
                      {cat.name}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs uppercase tracking-widest text-walnut/70 mb-1.5">
                  Tytuł szkolenia *
                </label>
                <input
                  type="text"
                  required
                  minLength={2}
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="np. Japoński masaż Kansa – pełny kurs wideo"
                  className="w-full bg-washi border border-sand px-4 py-3 text-sm focus:outline-none focus:border-wood"
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs uppercase tracking-widest text-walnut/70 mb-1.5">
                    Format materiałów
                  </label>
                  <select
                    value={format}
                    onChange={(e) => setFormat(e.target.value as TrainingFormat)}
                    className="w-full bg-washi border border-sand px-4 py-3 text-sm focus:outline-none focus:border-wood"
                  >
                    <option value="VIDEO">Wideo (odcinki)</option>
                    <option value="PDF">Materiały PDF</option>
                    <option value="MIXED">Wideo + PDF</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs uppercase tracking-widest text-walnut/70 mb-1.5">
                    Cena docelowa (PLN)
                  </label>
                  <input
                    type="number"
                    min={0}
                    value={pricePln}
                    onChange={(e) => setPricePln(e.target.value)}
                    className="w-full bg-washi border border-sand px-4 py-3 text-sm focus:outline-none focus:border-wood"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs uppercase tracking-widest text-walnut/70 mb-1.5">
                  Krótki opis
                </label>
                <textarea
                  rows={3}
                  value={shortDescription}
                  onChange={(e) => setShortDescription(e.target.value)}
                  placeholder="Czego nauczy się kursant po ukończeniu szkolenia..."
                  className="w-full bg-washi border border-sand px-4 py-3 text-sm focus:outline-none focus:border-wood"
                />
              </div>

              <div className="flex justify-end gap-3 pt-4 border-t border-sand/70">
                <button
                  type="button"
                  onClick={() => setCreateOpen(false)}
                  className="px-4 py-2.5 text-xs uppercase tracking-widest border border-sand hover:border-walnut"
                >
                  Anuluj
                </button>
                <button
                  type="submit"
                  disabled={createMutation.isPending}
                  className="bg-forest text-washi px-6 py-2.5 text-xs uppercase tracking-widest hover:bg-walnut disabled:opacity-60"
                >
                  {createMutation.isPending ? "Tworzenie..." : "Utwórz i dodaj materiały"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
