import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  ArrowDown,
  ArrowLeft,
  ArrowUp,
  Clock,
  ExternalLink,
  FileText,
  Film,
  Image as ImageIcon,
  Pencil,
  Play,
  Plus,
  Save,
  ShieldAlert,
  Trash2,
  Upload,
  X,
} from "lucide-react";
import { useEffect, useState, type ChangeEvent, type FormEvent } from "react";
import { Link, useOutletContext, useParams } from "react-router-dom";
import { toast } from "sonner";
import { ProtectedVideoPlayer } from "@/components/admin/ProtectedVideoPlayer";
import {
  adminApi,
  formatBytes,
  formatDuration,
  formatDurationInput,
  parseDurationToSeconds,
  type AuthUser,
  type TrainingEpisode,
  type TrainingFormat,
  type TrainingMaterial,
  type TrainingStatus,
  type VideoSourceType,
} from "@/lib/adminApi";

type EditorTab = "details" | "episodes" | "materials";

export const AdminTrainingEditor = () => {
  const { id = "" } = useParams();
  const { user } = useOutletContext<{ user: AuthUser }>();
  const queryClient = useQueryClient();
  const [activeTab, setActiveTab] = useState<EditorTab>("episodes");

  // Basic info form state
  const [categoryId, setCategoryId] = useState("");
  const [title, setTitle] = useState("");
  const [shortDescription, setShortDescription] = useState("");
  const [description, setDescription] = useState("");
  const [coverImage, setCoverImage] = useState("");
  const [pricePln, setPricePln] = useState("0");
  const [format, setFormat] = useState<TrainingFormat>("VIDEO");
  const [status, setStatus] = useState<TrainingStatus>("DRAFT");
  const [uploadingCover, setUploadingCover] = useState(false);

  // Episode modal state
  const [episodeModalOpen, setEpisodeModalOpen] = useState(false);
  const [editingEpisode, setEditingEpisode] = useState<TrainingEpisode | null>(null);
  const [epTitle, setEpTitle] = useState("");
  const [epDescription, setEpDescription] = useState("");
  const [epDuration, setEpDuration] = useState("10:00");
  const [epSourceType, setEpSourceType] = useState<VideoSourceType>("EMBED");
  const [epVideoUrl, setEpVideoUrl] = useState("");
  const [epFreePreview, setEpFreePreview] = useState(false);
  const [epPublished, setEpPublished] = useState(true);
  const [uploadingVideo, setUploadingVideo] = useState(false);

  // Preview video modal
  const [previewEpisode, setPreviewEpisode] = useState<TrainingEpisode | null>(null);

  // Material (PDF) modal state
  const [materialModalOpen, setMaterialModalOpen] = useState(false);
  const [editingMaterial, setEditingMaterial] = useState<TrainingMaterial | null>(null);
  const [matTitle, setMatTitle] = useState("");
  const [matDescription, setMatDescription] = useState("");
  const [matFileUrl, setMatFileUrl] = useState("");
  const [matFileName, setMatFileName] = useState<string | null>(null);
  const [matFileSize, setMatFileSize] = useState<number | null>(null);
  const [uploadingPdf, setUploadingPdf] = useState(false);

  const { data: categories = [] } = useQuery({
    queryKey: ["admin", "categories"],
    queryFn: adminApi.getCategories,
  });

  const { data: training, isLoading } = useQuery({
    queryKey: ["admin", "training", id],
    queryFn: () => adminApi.getTraining(id),
    enabled: Boolean(id),
  });

  useEffect(() => {
    if (!training) return;
    setCategoryId(training.categoryId);
    setTitle(training.title);
    setShortDescription(training.shortDescription ?? "");
    setDescription(training.description ?? "");
    setCoverImage(training.coverImage ?? "");
    setPricePln(String(training.pricePln));
    setFormat(training.format);
    setStatus(training.status);
    if (training.format === "PDF" && training.episodes.length === 0) {
      setActiveTab("materials");
    }
  }, [training]);

  const refreshTraining = () => {
    void queryClient.invalidateQueries({ queryKey: ["admin", "training", id] });
    void queryClient.invalidateQueries({ queryKey: ["admin", "trainings"] });
    void queryClient.invalidateQueries({ queryKey: ["admin", "stats"] });
    void queryClient.invalidateQueries({ queryKey: ["training-catalog"] });
    void queryClient.invalidateQueries({ queryKey: ["training-detail"] });
  };

  const saveDetailsMutation = useMutation({
    mutationFn: () =>
      adminApi.updateTraining(id, {
        categoryId,
        title,
        shortDescription: shortDescription || null,
        description: description || null,
        coverImage: coverImage || null,
        pricePln: Math.max(0, parseInt(pricePln, 10) || 0),
        format,
        status,
      }),
    onSuccess: () => {
      toast.success("Zapisano ustawienia szkolenia.");
      refreshTraining();
    },
    onError: (e: Error) => toast.error(e.message),
  });

  const saveEpisodeMutation = useMutation({
    mutationFn: () => {
      const payload = {
        title: epTitle,
        description: epDescription || undefined,
        durationSeconds: parseDurationToSeconds(epDuration),
        sourceType: epSourceType,
        videoUrl: epVideoUrl,
        isFreePreview: epFreePreview,
        published: epPublished,
      };
      return editingEpisode
        ? adminApi.updateEpisode(editingEpisode.id, payload)
        : adminApi.createEpisode(id, payload);
    },
    onSuccess: () => {
      toast.success(editingEpisode ? "Zapisano zmiany w odcinku." : "Dodano nowy odcinek wideo.");
      refreshTraining();
      setEpisodeModalOpen(false);
    },
    onError: (e: Error) => toast.error(e.message),
  });

  const deleteEpisodeMutation = useMutation({
    mutationFn: adminApi.deleteEpisode,
    onSuccess: () => {
      toast.success("Usunięto odcinek.");
      refreshTraining();
    },
    onError: (e: Error) => toast.error(e.message),
  });

  const saveMaterialMutation = useMutation({
    mutationFn: () => {
      const payload = {
        title: matTitle,
        description: matDescription || undefined,
        fileUrl: matFileUrl,
        fileName: matFileName,
        fileSizeBytes: matFileSize,
      };
      return editingMaterial
        ? adminApi.updateMaterial(editingMaterial.id, payload)
        : adminApi.createMaterial(id, payload);
    },
    onSuccess: () => {
      toast.success(editingMaterial ? "Zapisano zmiany w materiale PDF." : "Dodano materiał PDF.");
      refreshTraining();
      setMaterialModalOpen(false);
    },
    onError: (e: Error) => toast.error(e.message),
  });

  const deleteMaterialMutation = useMutation({
    mutationFn: adminApi.deleteMaterial,
    onSuccess: () => {
      toast.success("Usunięto materiał PDF.");
      refreshTraining();
    },
    onError: (e: Error) => toast.error(e.message),
  });

  const handleCoverUpload = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadingCover(true);
    try {
      const res = await adminApi.uploadFile(file);
      setCoverImage(res.url);
      toast.success("Wgrano okładkę szkolenia.");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Błąd wgrywania okładki.");
    } finally {
      setUploadingCover(false);
      e.target.value = "";
    }
  };

  const handleVideoFileUpload = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    // Auto-detect video duration from local file metadata
    try {
      const objectUrl = URL.createObjectURL(file);
      const videoEl = document.createElement("video");
      videoEl.preload = "metadata";
      videoEl.onloadedmetadata = () => {
        if (Number.isFinite(videoEl.duration) && videoEl.duration > 0) {
          setEpDuration(formatDurationInput(Math.round(videoEl.duration)));
        }
        URL.revokeObjectURL(objectUrl);
      };
      videoEl.src = objectUrl;
    } catch {
      // ignore metadata read errors
    }

    setUploadingVideo(true);
    try {
      const res = await adminApi.uploadFile(file);
      setEpVideoUrl(res.url);
      setEpSourceType("UPLOAD");
      if (!epTitle.trim()) {
        setEpTitle(file.name.replace(/\.[^.]+$/, ""));
      }
      toast.success(`Wgrano plik wideo (${formatBytes(res.sizeBytes)}).`);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Nie udało się wgrać pliku wideo.");
    } finally {
      setUploadingVideo(false);
      e.target.value = "";
    }
  };

  const handlePdfUpload = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadingPdf(true);
    try {
      const res = await adminApi.uploadFile(file);
      setMatFileUrl(res.url);
      setMatFileName(res.fileName);
      setMatFileSize(res.sizeBytes);
      if (!matTitle.trim()) {
        setMatTitle(file.name.replace(/\.pdf$/i, ""));
      }
      toast.success(`Wgrano plik PDF (${formatBytes(res.sizeBytes)}).`);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Nie udało się wgrać pliku PDF.");
    } finally {
      setUploadingPdf(false);
      e.target.value = "";
    }
  };

  const openCreateEpisode = () => {
    setEditingEpisode(null);
    setEpTitle("");
    setEpDescription("");
    setEpDuration("10:00");
    setEpSourceType("EMBED");
    setEpVideoUrl("");
    setEpFreePreview(false);
    setEpPublished(true);
    setEpisodeModalOpen(true);
  };

  const openEditEpisode = (ep: TrainingEpisode) => {
    setEditingEpisode(ep);
    setEpTitle(ep.title);
    setEpDescription(ep.description ?? "");
    setEpDuration(formatDurationInput(ep.durationSeconds));
    setEpSourceType(ep.sourceType);
    setEpVideoUrl(ep.videoUrl);
    setEpFreePreview(ep.isFreePreview);
    setEpPublished(ep.published);
    setEpisodeModalOpen(true);
  };

  const moveEpisode = async (index: number, delta: -1 | 1) => {
    if (!training) return;
    const target = index + delta;
    if (target < 0 || target >= training.episodes.length) return;
    const reordered = [...training.episodes];
    const [item] = reordered.splice(index, 1);
    reordered.splice(target, 0, item);
    try {
      await adminApi.reorderEpisodes(
        training.id,
        reordered.map((ep) => ep.id),
      );
      refreshTraining();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Błąd zmiany kolejności.");
    }
  };

  const openCreateMaterial = () => {
    setEditingMaterial(null);
    setMatTitle("");
    setMatDescription("");
    setMatFileUrl("");
    setMatFileName(null);
    setMatFileSize(null);
    setMaterialModalOpen(true);
  };

  const openEditMaterial = (mat: TrainingMaterial) => {
    setEditingMaterial(mat);
    setMatTitle(mat.title);
    setMatDescription(mat.description ?? "");
    setMatFileUrl(mat.fileUrl);
    setMatFileName(mat.fileName);
    setMatFileSize(mat.fileSizeBytes);
    setMaterialModalOpen(true);
  };

  const moveMaterial = async (index: number, delta: -1 | 1) => {
    if (!training) return;
    const target = index + delta;
    if (target < 0 || target >= training.materials.length) return;
    const reordered = [...training.materials];
    const [item] = reordered.splice(index, 1);
    reordered.splice(target, 0, item);
    try {
      await adminApi.reorderMaterials(
        training.id,
        reordered.map((m) => m.id),
      );
      refreshTraining();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Błąd zmiany kolejności.");
    }
  };

  if (isLoading || !training) {
    return <div className="p-8 text-sm text-walnut/60">Ładowanie szkolenia...</div>;
  }

  const totalSeconds = training.episodes.reduce((sum, ep) => sum + ep.durationSeconds, 0);

  return (
    <div className="space-y-8">
      {/* Header */}
      <div>
        <Link
          to="/admin/trainings"
          className="text-xs uppercase tracking-widest text-walnut/60 hover:text-wood inline-flex items-center gap-2 mb-4"
        >
          <ArrowLeft className="w-3.5 h-3.5" /> Wróć do listy szkoleń
        </Link>

        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4">
          <div>
            <p className="text-xs uppercase tracking-[0.25em] text-hanko mb-1.5">
              {training.category.name}
            </p>
            <h1 className="font-serif text-3xl lg:text-4xl text-walnut">{training.title}</h1>
            <div className="flex flex-wrap items-center gap-x-5 gap-y-2 text-xs text-walnut/65 mt-3">
              <span className="inline-flex items-center gap-1.5">
                <Film className="w-3.5 h-3.5 text-wood" /> {training.episodes.length} odcinków wideo
              </span>
              <span className="inline-flex items-center gap-1.5">
                <Clock className="w-3.5 h-3.5 text-wood" /> Łącznie: {formatDuration(totalSeconds)}
              </span>
              <span className="inline-flex items-center gap-1.5">
                <FileText className="w-3.5 h-3.5 text-wood" /> {training.materials.length} materiałów PDF
              </span>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <select
              value={status}
              onChange={(e) => {
                const nextStatus = e.target.value as TrainingStatus;
                setStatus(nextStatus);
                adminApi
                  .updateTraining(id, { status: nextStatus })
                  .then(() => {
                    toast.success("Zmieniono status szkolenia.");
                    refreshTraining();
                  })
                  .catch((err: Error) => toast.error(err.message));
              }}
              className="bg-white border border-sand px-4 py-2.5 text-xs uppercase tracking-widest focus:outline-none focus:border-wood"
            >
              <option value="DRAFT">Status: Szkic</option>
              <option value="PUBLISHED">Status: Opublikowane</option>
              <option value="ARCHIVED">Status: Archiwum</option>
            </select>
          </div>
        </div>
      </div>

      {/* Tabs */}
      <div className="border-b border-sand flex flex-wrap gap-1">
        {(
          [
            ["episodes", `Odcinki wideo (${training.episodes.length})`, Film],
            ["materials", `Materiały PDF (${training.materials.length})`, FileText],
            ["details", "Informacje i ustawienia", Save],
          ] as const
        ).map(([tabKey, label, Icon]) => (
          <button
            key={tabKey}
            type="button"
            onClick={() => setActiveTab(tabKey)}
            className={`px-5 py-3.5 text-xs uppercase tracking-widest inline-flex items-center gap-2 border-b-2 transition-colors ${
              activeTab === tabKey
                ? "border-hanko text-walnut font-medium bg-white"
                : "border-transparent text-walnut/60 hover:text-walnut"
            }`}
          >
            <Icon className="w-3.5 h-3.5" />
            {label}
          </button>
        ))}
      </div>

      {/* TAB 1: EPISODES */}
      {activeTab === "episodes" && (
        <div className="space-y-5">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <h2 className="font-serif text-2xl text-walnut">Lista odcinków wideo</h2>
              <p className="text-sm text-walnut/65 mt-1">
                Dodawaj kolejne odcinki szkolenia z opisem i czasem trwania. Możesz dowolnie zmieniać ich kolejność.
              </p>
            </div>
            <button
              type="button"
              onClick={openCreateEpisode}
              className="bg-forest text-washi px-5 py-3 text-xs uppercase tracking-widest hover:bg-walnut transition-colors inline-flex items-center gap-2 self-start sm:self-auto"
            >
              <Plus className="w-4 h-4" />
              Dodaj odcinek wideo
            </button>
          </div>

          <div className="bg-white border border-sand">
            {training.episodes.length === 0 ? (
              <div className="p-12 text-center">
                <Film className="w-8 h-8 text-sand mx-auto mb-3" />
                <p className="text-sm text-walnut/70 mb-4">
                  To szkolenie nie ma jeszcze żadnego odcinka wideo.
                </p>
                <button
                  type="button"
                  onClick={openCreateEpisode}
                  className="bg-forest text-washi px-5 py-2.5 text-xs uppercase tracking-widest inline-flex items-center gap-2"
                >
                  <Plus className="w-3.5 h-3.5" /> Dodaj pierwszy odcinek
                </button>
              </div>
            ) : (
              <div className="divide-y divide-sand/70">
                {training.episodes.map((ep, idx) => (
                  <div
                    key={ep.id}
                    className="p-5 sm:px-6 flex flex-col lg:flex-row lg:items-center justify-between gap-4 hover:bg-washi/40 transition-colors"
                  >
                    <div className="flex items-start gap-4 min-w-0">
                      <div className="flex flex-col gap-0.5 pt-0.5">
                        <button
                          type="button"
                          disabled={idx === 0}
                          onClick={() => void moveEpisode(idx, -1)}
                          className="p-1 text-walnut/40 hover:text-walnut disabled:opacity-20"
                          title="Wyżej"
                        >
                          <ArrowUp className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          disabled={idx === training.episodes.length - 1}
                          onClick={() => void moveEpisode(idx, 1)}
                          className="p-1 text-walnut/40 hover:text-walnut disabled:opacity-20"
                          title="Niżej"
                        >
                          <ArrowDown className="w-3.5 h-3.5" />
                        </button>
                      </div>

                      <span className="w-9 h-9 bg-oat text-walnut font-serif text-sm flex items-center justify-center shrink-0 mt-0.5">
                        {idx + 1}
                      </span>

                      <div className="min-w-0">
                        <div className="flex items-center gap-2 flex-wrap">
                          <h3 className="font-serif text-lg text-walnut">{ep.title}</h3>
                          {ep.isFreePreview && (
                            <span className="text-[10px] uppercase tracking-widest px-2 py-0.5 bg-moss/15 text-forest rounded-sm">
                              Darmowy podgląd
                            </span>
                          )}
                          {!ep.published && (
                            <span className="text-[10px] uppercase tracking-widest px-2 py-0.5 bg-oat text-walnut/60 rounded-sm">
                              Ukryty
                            </span>
                          )}
                        </div>
                        {ep.description && (
                          <p className="text-sm text-walnut/70 mt-1 max-w-2xl">{ep.description}</p>
                        )}
                        <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-walnut/55 mt-2">
                          <span className="inline-flex items-center gap-1">
                            <Clock className="w-3 h-3" /> {formatDuration(ep.durationSeconds)}
                          </span>
                          <span>
                            {ep.sourceType === "UPLOAD" ? "Plik chroniony (serwer OVH)" : "Zewnętrzny embed"}
                          </span>
                        </div>
                      </div>
                    </div>

                    <div className="flex items-center gap-2 shrink-0">
                      <button
                        type="button"
                        onClick={() => setPreviewEpisode(ep)}
                        className="px-3.5 py-2 border border-walnut text-walnut hover:bg-walnut hover:text-washi text-xs uppercase tracking-widest transition-colors inline-flex items-center gap-1.5"
                      >
                        <Play className="w-3.5 h-3.5" /> Podgląd
                      </button>
                      <button
                        type="button"
                        onClick={() => openEditEpisode(ep)}
                        className="p-2 border border-sand hover:border-wood text-walnut/70 hover:text-walnut"
                        title="Edytuj odcinek"
                      >
                        <Pencil className="w-4 h-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          if (window.confirm(`Usunąć odcinek „${ep.title}”?`)) {
                            deleteEpisodeMutation.mutate(ep.id);
                          }
                        }}
                        className="p-2 border border-sand hover:border-hanko text-walnut/60 hover:text-hanko"
                        title="Usuń odcinek"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {/* TAB 2: PDF MATERIALS */}
      {activeTab === "materials" && (
        <div className="space-y-5">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <h2 className="font-serif text-2xl text-walnut">Materiały PDF do pobrania</h2>
              <p className="text-sm text-walnut/65 mt-1">
                Skrypty, checklisty, karty klienta lub pełne szkolenia w formie dokumentów PDF.
              </p>
            </div>
            <button
              type="button"
              onClick={openCreateMaterial}
              className="bg-forest text-washi px-5 py-3 text-xs uppercase tracking-widest hover:bg-walnut transition-colors inline-flex items-center gap-2 self-start sm:self-auto"
            >
              <Plus className="w-4 h-4" />
              Dodaj materiał PDF
            </button>
          </div>

          <div className="bg-white border border-sand">
            {training.materials.length === 0 ? (
              <div className="p-12 text-center">
                <FileText className="w-8 h-8 text-sand mx-auto mb-3" />
                <p className="text-sm text-walnut/70 mb-4">Brak dodanych plików PDF dla tego szkolenia.</p>
                <button
                  type="button"
                  onClick={openCreateMaterial}
                  className="bg-forest text-washi px-5 py-2.5 text-xs uppercase tracking-widest inline-flex items-center gap-2"
                >
                  <Plus className="w-3.5 h-3.5" /> Dodaj pierwszy plik PDF
                </button>
              </div>
            ) : (
              <div className="divide-y divide-sand/70">
                {training.materials.map((mat, idx) => (
                  <div
                    key={mat.id}
                    className="p-5 sm:px-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4 hover:bg-washi/40 transition-colors"
                  >
                    <div className="flex items-start gap-4 min-w-0">
                      <div className="flex flex-col gap-0.5 pt-0.5">
                        <button
                          type="button"
                          disabled={idx === 0}
                          onClick={() => void moveMaterial(idx, -1)}
                          className="p-1 text-walnut/40 hover:text-walnut disabled:opacity-20"
                        >
                          <ArrowUp className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          disabled={idx === training.materials.length - 1}
                          onClick={() => void moveMaterial(idx, 1)}
                          className="p-1 text-walnut/40 hover:text-walnut disabled:opacity-20"
                        >
                          <ArrowDown className="w-3.5 h-3.5" />
                        </button>
                      </div>

                      <span className="w-9 h-9 bg-oat text-hanko flex items-center justify-center shrink-0 mt-0.5">
                        <FileText className="w-4 h-4" />
                      </span>

                      <div className="min-w-0">
                        <h3 className="font-serif text-lg text-walnut">{mat.title}</h3>
                        {mat.description && (
                          <p className="text-sm text-walnut/70 mt-1 max-w-2xl">{mat.description}</p>
                        )}
                        <div className="flex items-center gap-3 text-xs text-walnut/50 mt-1.5">
                          {mat.fileName && <span className="font-mono">{mat.fileName}</span>}
                          {mat.fileSizeBytes && <span>{formatBytes(mat.fileSizeBytes)}</span>}
                        </div>
                      </div>
                    </div>

                    <div className="flex items-center gap-2 shrink-0">
                      <a
                        href={mat.fileUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="px-3.5 py-2 border border-walnut text-walnut hover:bg-walnut hover:text-washi text-xs uppercase tracking-widest transition-colors inline-flex items-center gap-1.5"
                      >
                        <ExternalLink className="w-3.5 h-3.5" /> Otwórz PDF
                      </a>
                      <button
                        type="button"
                        onClick={() => openEditMaterial(mat)}
                        className="p-2 border border-sand hover:border-wood text-walnut/70 hover:text-walnut"
                        title="Edytuj"
                      >
                        <Pencil className="w-4 h-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          if (window.confirm(`Usunąć materiał „${mat.title}”?`)) {
                            deleteMaterialMutation.mutate(mat.id);
                          }
                        }}
                        className="p-2 border border-sand hover:border-hanko text-walnut/60 hover:text-hanko"
                        title="Usuń"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {/* TAB 3: BASIC DETAILS */}
      {activeTab === "details" && (
        <form
          onSubmit={(e: FormEvent) => {
            e.preventDefault();
            saveDetailsMutation.mutate();
          }}
          className="bg-white border border-sand p-6 sm:p-8 space-y-6 max-w-3xl"
        >
          <div className="grid sm:grid-cols-2 gap-5">
            <div>
              <label className="block text-xs uppercase tracking-widest text-walnut/70 mb-2">Kategoria *</label>
              <select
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
              <label className="block text-xs uppercase tracking-widest text-walnut/70 mb-2">Format szkolenia</label>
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
          </div>

          <div>
            <label className="block text-xs uppercase tracking-widest text-walnut/70 mb-2">Tytuł szkolenia *</label>
            <input
              type="text"
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              className="w-full bg-washi border border-sand px-4 py-3 text-sm focus:outline-none focus:border-wood"
            />
          </div>

          <div className="grid sm:grid-cols-2 gap-5">
            <div>
              <label className="block text-xs uppercase tracking-widest text-walnut/70 mb-2">Cena docelowa (PLN)</label>
              <input
                type="number"
                min={0}
                value={pricePln}
                onChange={(e) => setPricePln(e.target.value)}
                className="w-full bg-washi border border-sand px-4 py-3 text-sm focus:outline-none focus:border-wood"
              />
            </div>

            <div>
              <label className="block text-xs uppercase tracking-widest text-walnut/70 mb-2">Status publikacji</label>
              <select
                value={status}
                onChange={(e) => setStatus(e.target.value as TrainingStatus)}
                className="w-full bg-washi border border-sand px-4 py-3 text-sm focus:outline-none focus:border-wood"
              >
                <option value="DRAFT">Szkic</option>
                <option value="PUBLISHED">Opublikowane</option>
                <option value="ARCHIVED">Archiwum</option>
              </select>
            </div>
          </div>

          <div>
            <label className="block text-xs uppercase tracking-widest text-walnut/70 mb-2">Krótki opis (zajawka)</label>
            <textarea
              rows={2}
              value={shortDescription}
              onChange={(e) => setShortDescription(e.target.value)}
              className="w-full bg-washi border border-sand px-4 py-3 text-sm focus:outline-none focus:border-wood"
            />
          </div>

          <div>
            <label className="block text-xs uppercase tracking-widest text-walnut/70 mb-2">Pełny opis szkolenia</label>
            <textarea
              rows={5}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              className="w-full bg-washi border border-sand px-4 py-3 text-sm focus:outline-none focus:border-wood"
            />
          </div>

          <div>
            <label className="block text-xs uppercase tracking-widest text-walnut/70 mb-2">Okładka szkolenia</label>
            <div className="flex flex-col sm:flex-row gap-3">
              <input
                type="text"
                value={coverImage}
                onChange={(e) => setCoverImage(e.target.value)}
                placeholder="Adres URL obrazu lub wgraj plik z dysku..."
                className="flex-1 bg-washi border border-sand px-4 py-3 text-sm focus:outline-none focus:border-wood"
              />
              <label className="cursor-pointer border border-walnut px-4 py-3 text-xs uppercase tracking-widest hover:bg-oat transition-colors inline-flex items-center justify-center gap-2">
                <ImageIcon className="w-4 h-4" />
                {uploadingCover ? "Wgrywanie..." : "Wgraj obraz"}
                <input
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  onChange={handleCoverUpload}
                  disabled={uploadingCover}
                  className="hidden"
                />
              </label>
            </div>
            {coverImage && (
              <img
                src={coverImage}
                alt="Podgląd okładki"
                className="mt-4 h-36 w-auto object-cover border border-sand"
              />
            )}
          </div>

          <div className="pt-4 border-t border-sand flex justify-end">
            <button
              type="submit"
              disabled={saveDetailsMutation.isPending}
              className="bg-forest text-washi px-6 py-3 text-xs uppercase tracking-widest hover:bg-walnut transition-colors inline-flex items-center gap-2 disabled:opacity-60"
            >
              <Save className="w-4 h-4" />
              {saveDetailsMutation.isPending ? "Zapisywanie..." : "Zapisz informacje"}
            </button>
          </div>
        </form>
      )}

      {/* EPISODE CREATE/EDIT MODAL */}
      {episodeModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 overflow-y-auto">
          <div className="fixed inset-0 bg-walnut/50" onClick={() => setEpisodeModalOpen(false)} />
          <div className="relative z-10 w-full max-w-xl bg-white border border-sand p-6 sm:p-8 shadow-lg my-8">
            <div className="flex items-center justify-between mb-6">
              <h2 className="font-serif text-2xl text-walnut">
                {editingEpisode ? "Edytuj odcinek wideo" : "Dodaj odcinek wideo"}
              </h2>
              <button type="button" onClick={() => setEpisodeModalOpen(false)} className="text-walnut/50 hover:text-walnut">
                <X className="w-5 h-5" />
              </button>
            </div>

            <form
              onSubmit={(e) => {
                e.preventDefault();
                saveEpisodeMutation.mutate();
              }}
              className="space-y-4"
            >
              <div>
                <label className="block text-xs uppercase tracking-widest text-walnut/70 mb-1.5">
                  Tytuł odcinka *
                </label>
                <input
                  type="text"
                  required
                  value={epTitle}
                  onChange={(e) => setEpTitle(e.target.value)}
                  placeholder="np. Odcinek 1: Technika masażu obręczy barkowej"
                  className="w-full bg-washi border border-sand px-4 py-3 text-sm focus:outline-none focus:border-wood"
                />
              </div>

              <div>
                <label className="block text-xs uppercase tracking-widest text-walnut/70 mb-1.5">
                  Opis odcinka
                </label>
                <textarea
                  rows={3}
                  value={epDescription}
                  onChange={(e) => setEpDescription(e.target.value)}
                  placeholder="Krótki opis zagadnień omawianych w tym odcinku..."
                  className="w-full bg-washi border border-sand px-4 py-3 text-sm focus:outline-none focus:border-wood"
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs uppercase tracking-widest text-walnut/70 mb-1.5">
                    Czas trwania (MM:SS)
                  </label>
                  <input
                    type="text"
                    value={epDuration}
                    onChange={(e) => setEpDuration(e.target.value)}
                    placeholder="np. 14:30"
                    className="w-full bg-washi border border-sand px-4 py-3 text-sm focus:outline-none focus:border-wood"
                  />
                </div>

                <div>
                  <label className="block text-xs uppercase tracking-widest text-walnut/70 mb-1.5">
                    Źródło materiału
                  </label>
                  <select
                    value={epSourceType}
                    onChange={(e) => setEpSourceType(e.target.value as VideoSourceType)}
                    className="w-full bg-washi border border-sand px-4 py-3 text-sm focus:outline-none focus:border-wood"
                  >
                    <option value="EMBED">Zewnętrzny streaming (Bunny / Vimeo / Cloudflare)</option>
                    <option value="UPLOAD">Plik wideo na serwerze OVH (MP4/WebM)</option>
                  </select>
                </div>
              </div>

              {epSourceType === "EMBED" ? (
                <div className="space-y-2">
                  <label className="block text-xs uppercase tracking-widest text-walnut/70">
                    Link / Embed URL wideo *
                  </label>
                  <input
                    type="url"
                    required
                    value={epVideoUrl}
                    onChange={(e) => setEpVideoUrl(e.target.value)}
                    placeholder="https://iframe.mediadelivery.net/embed/... lub https://player.vimeo.com/video/..."
                    className="w-full bg-washi border border-sand px-4 py-3 text-sm focus:outline-none focus:border-wood"
                  />
                  <div className="flex gap-2.5 p-3 bg-oat/70 border border-sand text-xs text-walnut/80 leading-relaxed">
                    <ShieldAlert className="w-4 h-4 text-hanko shrink-0 mt-0.5" />
                    <p>
                      <strong>Najlepsza ochrona przed kopiowaniem:</strong> dla płatnych kursów zalecamy{" "}
                      <strong>Bunny Stream</strong> lub <strong>Vimeo</strong> z włączoną blokadą domeny{" "}
                      <code className="font-mono">kamisensei.com</code> i szyfrowaniem HLS (MediaCage DRM).
                    </p>
                  </div>
                </div>
              ) : (
                <div className="space-y-2">
                  <label className="block text-xs uppercase tracking-widest text-walnut/70">
                    Plik wideo (chroniony stream przez serwer) *
                  </label>
                  <div className="flex flex-col sm:flex-row gap-3">
                    <input
                      type="text"
                      required
                      readOnly
                      value={epVideoUrl}
                      placeholder="Wgraj plik MP4 / WebM / MOV (do 250 MB)..."
                      className="flex-1 bg-washi border border-sand px-4 py-3 text-sm text-walnut/75"
                    />
                    <label className="cursor-pointer bg-walnut text-washi px-4 py-3 text-xs uppercase tracking-widest hover:bg-wood transition-colors inline-flex items-center justify-center gap-2">
                      <Upload className="w-4 h-4" />
                      {uploadingVideo ? "Wgrywanie..." : "Wgraj wideo"}
                      <input
                        type="file"
                        accept="video/mp4,video/webm,video/quicktime"
                        onChange={handleVideoFileUpload}
                        disabled={uploadingVideo}
                        className="hidden"
                      />
                    </label>
                  </div>
                  <p className="text-xs text-walnut/60">
                    Plik jest serwowany wyłącznie dla zalogowanych użytkowników z aktywnym dostępem (bez cache, z blokadą pobierania i dynamicznym znakiem wodnym).
                  </p>
                </div>
              )}

              <div className="flex flex-wrap gap-6 pt-2">
                <label className="flex items-center gap-2.5 cursor-pointer text-sm">
                  <input
                    type="checkbox"
                    checked={epFreePreview}
                    onChange={(e) => setEpFreePreview(e.target.checked)}
                    className="w-4 h-4 accent-forest"
                  />
                  Darmowy podgląd (lekcja próbna)
                </label>
                <label className="flex items-center gap-2.5 cursor-pointer text-sm">
                  <input
                    type="checkbox"
                    checked={epPublished}
                    onChange={(e) => setEpPublished(e.target.checked)}
                    className="w-4 h-4 accent-forest"
                  />
                  Odcinek opublikowany
                </label>
              </div>

              <div className="flex justify-end gap-3 pt-4 border-t border-sand/70">
                <button
                  type="button"
                  onClick={() => setEpisodeModalOpen(false)}
                  className="px-4 py-2.5 text-xs uppercase tracking-widest border border-sand hover:border-walnut"
                >
                  Anuluj
                </button>
                <button
                  type="submit"
                  disabled={saveEpisodeMutation.isPending || uploadingVideo}
                  className="bg-forest text-washi px-6 py-2.5 text-xs uppercase tracking-widest hover:bg-walnut disabled:opacity-60"
                >
                  {saveEpisodeMutation.isPending ? "Zapisywanie..." : editingEpisode ? "Zapisz odcinek" : "Dodaj odcinek"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* VIDEO PREVIEW MODAL */}
      {previewEpisode && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div className="fixed inset-0 bg-walnut/75" onClick={() => setPreviewEpisode(null)} />
          <div className="relative z-10 w-full max-w-4xl bg-white border border-sand p-6 shadow-xl">
            <div className="flex items-center justify-between mb-4">
              <div>
                <p className="text-[11px] uppercase tracking-widest text-moss">Podgląd odcinka</p>
                <h3 className="font-serif text-xl text-walnut">{previewEpisode.title}</h3>
              </div>
              <button type="button" onClick={() => setPreviewEpisode(null)} className="text-walnut/60 hover:text-walnut">
                <X className="w-5 h-5" />
              </button>
            </div>
            <ProtectedVideoPlayer
              sourceType={previewEpisode.sourceType}
              videoUrl={previewEpisode.videoUrl}
              title={previewEpisode.title}
              watermarkText={`${user.email} · Kami Sensei`}
            />
            {previewEpisode.description && (
              <p className="text-sm text-walnut/75 mt-4">{previewEpisode.description}</p>
            )}
          </div>
        </div>
      )}

      {/* MATERIAL (PDF) CREATE/EDIT MODAL */}
      {materialModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div className="fixed inset-0 bg-walnut/50" onClick={() => setMaterialModalOpen(false)} />
          <div className="relative z-10 w-full max-w-lg bg-white border border-sand p-6 sm:p-8 shadow-lg">
            <div className="flex items-center justify-between mb-6">
              <h2 className="font-serif text-2xl text-walnut">
                {editingMaterial ? "Edytuj materiał PDF" : "Dodaj materiał PDF"}
              </h2>
              <button type="button" onClick={() => setMaterialModalOpen(false)} className="text-walnut/50 hover:text-walnut">
                <X className="w-5 h-5" />
              </button>
            </div>

            <form
              onSubmit={(e) => {
                e.preventDefault();
                saveMaterialMutation.mutate();
              }}
              className="space-y-4"
            >
              <div>
                <label className="block text-xs uppercase tracking-widest text-walnut/70 mb-1.5">
                  Tytuł materiału *
                </label>
                <input
                  type="text"
                  required
                  value={matTitle}
                  onChange={(e) => setMatTitle(e.target.value)}
                  placeholder="np. Skrypt zabiegowy Head Spa (PDF)"
                  className="w-full bg-washi border border-sand px-4 py-3 text-sm focus:outline-none focus:border-wood"
                />
              </div>

              <div>
                <label className="block text-xs uppercase tracking-widest text-walnut/70 mb-1.5">
                  Opis materiału
                </label>
                <textarea
                  rows={3}
                  value={matDescription}
                  onChange={(e) => setMatDescription(e.target.value)}
                  placeholder="Co zawiera dokument PDF..."
                  className="w-full bg-washi border border-sand px-4 py-3 text-sm focus:outline-none focus:border-wood"
                />
              </div>

              <div>
                <label className="block text-xs uppercase tracking-widest text-walnut/70 mb-1.5">
                  Plik PDF (upload z dysku lub adres URL) *
                </label>
                <div className="flex flex-col sm:flex-row gap-3">
                  <input
                    type="text"
                    required
                    value={matFileUrl}
                    onChange={(e) => setMatFileUrl(e.target.value)}
                    placeholder="Wgraj plik PDF lub wklej URL..."
                    className="flex-1 bg-washi border border-sand px-4 py-3 text-sm focus:outline-none focus:border-wood"
                  />
                  <label className="cursor-pointer bg-walnut text-washi px-4 py-3 text-xs uppercase tracking-widest hover:bg-wood transition-colors inline-flex items-center justify-center gap-2">
                    <Upload className="w-4 h-4" />
                    {uploadingPdf ? "Wgrywanie..." : "Wgraj PDF"}
                    <input
                      type="file"
                      accept="application/pdf"
                      onChange={handlePdfUpload}
                      disabled={uploadingPdf}
                      className="hidden"
                    />
                  </label>
                </div>
                {matFileName && (
                  <p className="text-xs text-walnut/60 mt-1.5 font-mono">
                    {matFileName} {matFileSize ? `(${formatBytes(matFileSize)})` : ""}
                  </p>
                )}
              </div>

              <div className="flex justify-end gap-3 pt-4 border-t border-sand/70">
                <button
                  type="button"
                  onClick={() => setMaterialModalOpen(false)}
                  className="px-4 py-2.5 text-xs uppercase tracking-widest border border-sand hover:border-walnut"
                >
                  Anuluj
                </button>
                <button
                  type="submit"
                  disabled={saveMaterialMutation.isPending || uploadingPdf}
                  className="bg-forest text-washi px-6 py-2.5 text-xs uppercase tracking-widest hover:bg-walnut disabled:opacity-60"
                >
                  {saveMaterialMutation.isPending ? "Zapisywanie..." : editingMaterial ? "Zapisz zmiany" : "Dodaj PDF"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
