import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  ArrowDown,
  ArrowUp,
  FolderKanban,
  Pencil,
  Plus,
  Trash2,
  X,
} from "lucide-react";
import { useState, type FormEvent } from "react";
import { Link } from "react-router-dom";
import { toast } from "sonner";
import { adminApi, type TrainingCategory } from "@/lib/adminApi";

interface CategoryFormState {
  name: string;
  description: string;
  active: boolean;
}

const emptyForm: CategoryFormState = {
  name: "",
  description: "",
  active: true,
};

export const AdminCategories = () => {
  const queryClient = useQueryClient();
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<TrainingCategory | null>(null);
  const [form, setForm] = useState<CategoryFormState>(emptyForm);

  const { data: categories = [], isLoading } = useQuery({
    queryKey: ["admin", "categories"],
    queryFn: adminApi.getCategories,
  });

  const invalidate = () => {
    void queryClient.invalidateQueries({ queryKey: ["admin", "categories"] });
    void queryClient.invalidateQueries({ queryKey: ["admin", "stats"] });
  };

  const createMutation = useMutation({
    mutationFn: () =>
      adminApi.createCategory({
        name: form.name,
        description: form.description || undefined,
        active: form.active,
      }),
    onSuccess: () => {
      toast.success("Dodano nową kategorię szkoleń.");
      invalidate();
      closeModal();
    },
    onError: (e: Error) => toast.error(e.message),
  });

  const updateMutation = useMutation({
    mutationFn: ({ id, payload }: { id: string; payload: Parameters<typeof adminApi.updateCategory>[1] }) =>
      adminApi.updateCategory(id, payload),
    onSuccess: () => {
      toast.success("Zapisano zmiany w kategorii.");
      invalidate();
      closeModal();
    },
    onError: (e: Error) => toast.error(e.message),
  });

  const deleteMutation = useMutation({
    mutationFn: adminApi.deleteCategory,
    onSuccess: () => {
      toast.success("Usunięto kategorię.");
      invalidate();
    },
    onError: (e: Error) => toast.error(e.message),
  });

  const openCreate = () => {
    setEditing(null);
    setForm(emptyForm);
    setModalOpen(true);
  };

  const openEdit = (cat: TrainingCategory) => {
    setEditing(cat);
    setForm({
      name: cat.name,
      description: cat.description ?? "",
      active: cat.active,
    });
    setModalOpen(true);
  };

  const closeModal = () => {
    setModalOpen(false);
    setEditing(null);
    setForm(emptyForm);
  };

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (editing) {
      updateMutation.mutate({
        id: editing.id,
        payload: {
          name: form.name,
          description: form.description || null,
          active: form.active,
        },
      });
    } else {
      createMutation.mutate();
    }
  };

  const handleMove = async (index: number, delta: -1 | 1) => {
    const targetIdx = index + delta;
    if (targetIdx < 0 || targetIdx >= categories.length) return;
    const current = categories[index];
    const sibling = categories[targetIdx];
    try {
      await Promise.all([
        adminApi.updateCategory(current.id, { sortOrder: sibling.sortOrder }),
        adminApi.updateCategory(sibling.id, { sortOrder: current.sortOrder }),
      ]);
      invalidate();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Nie udało się zmienić kolejności.");
    }
  };

  const handleDelete = (cat: TrainingCategory) => {
    if (cat._count.trainings > 0) {
      toast.error(`Kategoria "${cat.name}" zawiera ${cat._count.trainings} szkoleń. Najpierw je przenieś lub usuń.`);
      return;
    }
    if (!window.confirm(`Czy na pewno usunąć kategorię „${cat.name}”?`)) return;
    deleteMutation.mutate(cat.id);
  };

  const isSaving = createMutation.isPending || updateMutation.isPending;

  return (
    <div className="space-y-8">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <p className="text-xs uppercase tracking-[0.3em] text-moss mb-2">Struktura Akademii</p>
          <h1 className="font-serif text-3xl lg:text-4xl text-walnut">Kategorie szkoleń</h1>
          <p className="text-sm text-walnut/65 mt-2">
            Podziel szkolenia elektroniczne na przejrzyste kategorie. Kolejność na liście odpowiada kolejności wyświetlania.
          </p>
        </div>
        <button
          type="button"
          onClick={openCreate}
          className="bg-forest text-washi px-5 py-3 text-xs uppercase tracking-widest hover:bg-walnut transition-colors inline-flex items-center gap-2 self-start sm:self-auto"
        >
          <Plus className="w-4 h-4" />
          Nowa kategoria
        </button>
      </div>

      <div className="bg-white border border-sand">
        {isLoading ? (
          <div className="p-8 text-sm text-walnut/60">Ładowanie kategorii...</div>
        ) : categories.length === 0 ? (
          <div className="p-12 text-center">
            <FolderKanban className="w-8 h-8 text-sand mx-auto mb-3" />
            <p className="text-sm text-walnut/70 mb-4">Brak kategorii. Dodaj pierwszą kategorię, aby tworzyć w niej szkolenia.</p>
            <button
              type="button"
              onClick={openCreate}
              className="bg-forest text-washi px-5 py-2.5 text-xs uppercase tracking-widest inline-flex items-center gap-2"
            >
              <Plus className="w-3.5 h-3.5" /> Dodaj kategorię
            </button>
          </div>
        ) : (
          <div className="divide-y divide-sand/70">
            {categories.map((cat, idx) => (
              <div
                key={cat.id}
                className="p-5 sm:px-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4 hover:bg-washi/40 transition-colors"
              >
                <div className="flex items-start gap-4 min-w-0">
                  <div className="flex flex-col gap-1 pt-0.5">
                    <button
                      type="button"
                      disabled={idx === 0}
                      onClick={() => void handleMove(idx, -1)}
                      className="p-1 text-walnut/45 hover:text-walnut disabled:opacity-25"
                      title="Przesuń w górę"
                    >
                      <ArrowUp className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      disabled={idx === categories.length - 1}
                      onClick={() => void handleMove(idx, 1)}
                      className="p-1 text-walnut/45 hover:text-walnut disabled:opacity-25"
                      title="Przesuń w dół"
                    >
                      <ArrowDown className="w-3.5 h-3.5" />
                    </button>
                  </div>

                  <div className="min-w-0">
                    <div className="flex items-center gap-2.5 flex-wrap">
                      <span className="text-xs font-mono text-walnut/45">#{idx + 1}</span>
                      <h2 className="font-serif text-xl text-walnut">{cat.name}</h2>
                      {!cat.active && (
                        <span className="text-[10px] uppercase tracking-widest px-2 py-0.5 bg-oat text-walnut/60 rounded-sm">
                          Ukryta
                        </span>
                      )}
                    </div>
                    {cat.description && (
                      <p className="text-sm text-walnut/70 mt-1 max-w-2xl">{cat.description}</p>
                    )}
                    <p className="text-xs text-walnut/45 mt-1.5 font-mono">/{cat.slug}</p>
                  </div>
                </div>

                <div className="flex items-center gap-3 shrink-0">
                  <Link
                    to={`/admin/trainings?categoryId=${cat.id}`}
                    className="text-xs px-3 py-1.5 bg-oat text-walnut hover:bg-sand/70 transition-colors rounded-sm"
                  >
                    Szkolenia: <strong>{cat._count.trainings}</strong>
                  </Link>
                  <button
                    type="button"
                    onClick={() => openEdit(cat)}
                    className="p-2 border border-sand hover:border-wood text-walnut/70 hover:text-walnut transition-colors"
                    title="Edytuj kategorię"
                  >
                    <Pencil className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => handleDelete(cat)}
                    disabled={deleteMutation.isPending}
                    className="p-2 border border-sand hover:border-hanko text-walnut/60 hover:text-hanko transition-colors"
                    title="Usuń kategorię"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Create / Edit modal */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div className="fixed inset-0 bg-walnut/50" onClick={closeModal} />
          <div className="relative z-10 w-full max-w-lg bg-white border border-sand p-6 sm:p-8 shadow-lg">
            <div className="flex items-center justify-between mb-6">
              <h2 className="font-serif text-2xl text-walnut">
                {editing ? "Edytuj kategorię" : "Nowa kategoria szkoleń"}
              </h2>
              <button type="button" onClick={closeModal} className="text-walnut/50 hover:text-walnut">
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="space-y-5">
              <div>
                <label className="block text-xs uppercase tracking-widest text-walnut/70 mb-2">
                  Nazwa kategorii *
                </label>
                <input
                  type="text"
                  required
                  minLength={2}
                  value={form.name}
                  onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))}
                  placeholder="np. Podstawy trychologii"
                  className="w-full bg-washi border border-sand px-4 py-3 text-sm focus:outline-none focus:border-wood"
                />
              </div>

              <div>
                <label className="block text-xs uppercase tracking-widest text-walnut/70 mb-2">
                  Opis kategorii
                </label>
                <textarea
                  rows={3}
                  value={form.description}
                  onChange={(e) => setForm((f) => ({ ...f, description: e.target.value }))}
                  placeholder="Krótki opis czego dotyczą szkolenia w tej kategorii..."
                  className="w-full bg-washi border border-sand px-4 py-3 text-sm focus:outline-none focus:border-wood"
                />
              </div>

              <label className="flex items-center gap-3 cursor-pointer">
                <input
                  type="checkbox"
                  checked={form.active}
                  onChange={(e) => setForm((f) => ({ ...f, active: e.target.checked }))}
                  className="w-4 h-4 accent-forest"
                />
                <span className="text-sm text-walnut">Kategoria aktywna (widoczna dla kursantów)</span>
              </label>

              <div className="flex justify-end gap-3 pt-4 border-t border-sand/70">
                <button
                  type="button"
                  onClick={closeModal}
                  className="px-4 py-2.5 text-xs uppercase tracking-widest border border-sand hover:border-walnut transition-colors"
                >
                  Anuluj
                </button>
                <button
                  type="submit"
                  disabled={isSaving}
                  className="bg-forest text-washi px-6 py-2.5 text-xs uppercase tracking-widest hover:bg-walnut transition-colors disabled:opacity-60"
                >
                  {isSaving ? "Zapisywanie..." : editing ? "Zapisz zmiany" : "Utwórz kategorię"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
