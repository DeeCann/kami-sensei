import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  KeyRound,
  Pencil,
  Plus,
  Search,
  Trash2,
  UserCheck,
  UserX,
  Users,
  X,
} from "lucide-react";
import { useMemo, useState, type FormEvent } from "react";
import { useOutletContext } from "react-router-dom";
import { toast } from "sonner";
import {
  adminApi,
  type AdminUser,
  type AuthUser,
  type OnlineTrainingListItem,
  type UserRole,
} from "@/lib/adminApi";

const roleLabels: Record<UserRole, { label: string; cls: string }> = {
  ADMIN: { label: "Administrator", cls: "bg-hanko text-washi" },
  EDITOR: { label: "Redaktor", cls: "bg-wood text-washi" },
  STUDENT: { label: "Kursant", cls: "bg-oat text-walnut" },
};

export const AdminUsers = () => {
  const { user: currentUser } = useOutletContext<{ user: AuthUser }>();
  const queryClient = useQueryClient();

  const [search, setSearch] = useState("");
  const [roleFilter, setRoleFilter] = useState("");

  // Create / edit user modal
  const [userModalOpen, setUserModalOpen] = useState(false);
  const [editingUser, setEditingUser] = useState<AdminUser | null>(null);
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [role, setRole] = useState<UserRole>("STUDENT");
  const [active, setActive] = useState(true);

  // Access modal
  const [accessUser, setAccessUser] = useState<AdminUser | null>(null);
  const [selectedTrainingIds, setSelectedTrainingIds] = useState<string[]>([]);

  const { data: users = [], isLoading } = useQuery({
    queryKey: ["admin", "users", search, roleFilter],
    queryFn: () =>
      adminApi.getUsers({
        search: search || undefined,
        role: roleFilter || undefined,
      }),
  });

  const { data: allTrainings = [] } = useQuery({
    queryKey: ["admin", "trainings", "all-for-access"],
    queryFn: () => adminApi.getTrainings(),
  });

  const trainingsByCategory = useMemo(() => {
    const groups = new Map<string, OnlineTrainingListItem[]>();
    for (const training of allTrainings) {
      const catName = training.category.name;
      const list = groups.get(catName) ?? [];
      list.push(training);
      groups.set(catName, list);
    }
    return Array.from(groups.entries());
  }, [allTrainings]);

  const invalidate = () => {
    void queryClient.invalidateQueries({ queryKey: ["admin", "users"] });
    void queryClient.invalidateQueries({ queryKey: ["admin", "stats"] });
    void queryClient.invalidateQueries({ queryKey: ["admin", "trainings"] });
  };

  const saveUserMutation = useMutation({
    mutationFn: () =>
      editingUser
        ? adminApi.updateUser(editingUser.id, {
            name,
            email,
            role,
            active,
            ...(password.trim() ? { password } : {}),
          })
        : adminApi.createUser({
            name,
            email,
            password,
            role,
            active,
          }),
    onSuccess: () => {
      toast.success(editingUser ? "Zapisano dane użytkownika." : "Utworzono nowego użytkownika.");
      invalidate();
      setUserModalOpen(false);
    },
    onError: (e: Error) => toast.error(e.message),
  });

  const deleteUserMutation = useMutation({
    mutationFn: adminApi.deleteUser,
    onSuccess: () => {
      toast.success("Usunięto użytkownika.");
      invalidate();
    },
    onError: (e: Error) => toast.error(e.message),
  });

  const syncAccessMutation = useMutation({
    mutationFn: () => adminApi.syncUserEnrollments(accessUser!.id, selectedTrainingIds),
    onSuccess: () => {
      toast.success("Zaktualizowano dostępy użytkownika do szkoleń.");
      invalidate();
      setAccessUser(null);
    },
    onError: (e: Error) => toast.error(e.message),
  });

  const openCreateModal = () => {
    setEditingUser(null);
    setName("");
    setEmail("");
    setPassword("");
    setRole("STUDENT");
    setActive(true);
    setUserModalOpen(true);
  };

  const openEditModal = (u: AdminUser) => {
    setEditingUser(u);
    setName(u.name);
    setEmail(u.email);
    setPassword("");
    setRole(u.role);
    setActive(u.active);
    setUserModalOpen(true);
  };

  const openAccessModal = (u: AdminUser) => {
    setAccessUser(u);
    setSelectedTrainingIds(u.enrollments.map((e) => e.trainingId));
  };

  const toggleTrainingSelection = (trainingId: string) => {
    setSelectedTrainingIds((prev) =>
      prev.includes(trainingId) ? prev.filter((id) => id !== trainingId) : [...prev, trainingId],
    );
  };

  return (
    <div className="space-y-8">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <p className="text-xs uppercase tracking-[0.3em] text-moss mb-2">Konta i uprawnienia</p>
          <h1 className="font-serif text-3xl lg:text-4xl text-walnut">Użytkownicy</h1>
          <p className="text-sm text-walnut/65 mt-2">
            Zarządzaj administratorami, redaktorami i kursantami oraz nadawaj ręcznie dostęp do wybranych szkoleń.
          </p>
        </div>
        <button
          type="button"
          onClick={openCreateModal}
          className="bg-forest text-washi px-5 py-3 text-xs uppercase tracking-widest hover:bg-walnut transition-colors inline-flex items-center gap-2 self-start sm:self-auto"
        >
          <Plus className="w-4 h-4" />
          Dodaj użytkownika
        </button>
      </div>

      {/* Filters */}
      <div className="flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-walnut/40 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Szukaj po imieniu, nazwisku lub adresie e-mail..."
            className="w-full bg-white border border-sand pl-10 pr-4 py-2.5 text-sm focus:outline-none focus:border-wood"
          />
        </div>
        <select
          value={roleFilter}
          onChange={(e) => setRoleFilter(e.target.value)}
          className="bg-white border border-sand px-4 py-2.5 text-sm focus:outline-none focus:border-wood"
        >
          <option value="">Wszystkie role</option>
          <option value="ADMIN">Administratorzy</option>
          <option value="EDITOR">Redaktorzy</option>
          <option value="STUDENT">Kursanci</option>
        </select>
      </div>

      {/* Users table */}
      <div className="bg-white border border-sand overflow-x-auto">
        {isLoading ? (
          <div className="p-8 text-sm text-walnut/60">Ładowanie użytkowników...</div>
        ) : users.length === 0 ? (
          <div className="p-12 text-center">
            <Users className="w-8 h-8 text-sand mx-auto mb-3" />
            <p className="text-sm text-walnut/70">Brak użytkowników spełniających kryteria.</p>
          </div>
        ) : (
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-sand bg-washi/60 text-[11px] uppercase tracking-widest text-walnut/65">
                <th className="py-3.5 px-5 font-medium">Użytkownik</th>
                <th className="py-3.5 px-4 font-medium">Rola</th>
                <th className="py-3.5 px-4 font-medium">Status</th>
                <th className="py-3.5 px-4 font-medium">Dostęp do szkoleń</th>
                <th className="py-3.5 px-5 font-medium text-right">Akcje</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-sand/70 text-sm">
              {users.map((u) => {
                const rm = roleLabels[u.role];
                const isSelf = u.id === currentUser.id;
                return (
                  <tr key={u.id} className="hover:bg-washi/40 transition-colors">
                    <td className="py-4 px-5">
                      <p className="font-medium text-walnut">
                        {u.name} {isSelf && <span className="text-xs text-moss">(Ty)</span>}
                      </p>
                      <p className="text-xs text-walnut/60">{u.email}</p>
                    </td>
                    <td className="py-4 px-4">
                      <span className={`px-2.5 py-1 text-[10px] uppercase tracking-widest rounded-sm ${rm.cls}`}>
                        {rm.label}
                      </span>
                    </td>
                    <td className="py-4 px-4">
                      {u.active ? (
                        <span className="inline-flex items-center gap-1.5 text-xs text-forest">
                          <UserCheck className="w-3.5 h-3.5 text-moss" /> Aktywny
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1.5 text-xs text-hanko">
                          <UserX className="w-3.5 h-3.5" /> Zablokowany
                        </span>
                      )}
                    </td>
                    <td className="py-4 px-4">
                      <button
                        type="button"
                        onClick={() => openAccessModal(u)}
                        className="inline-flex items-center gap-2 text-xs px-3 py-1.5 border border-sand bg-washi hover:border-wood transition-colors"
                      >
                        <KeyRound className="w-3.5 h-3.5 text-wood" />
                        <span>Szkolenia: <strong>{u.enrollments.length}</strong></span>
                      </button>
                    </td>
                    <td className="py-4 px-5 text-right">
                      <div className="inline-flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => openEditModal(u)}
                          className="p-2 border border-sand hover:border-wood text-walnut/70 hover:text-walnut"
                          title="Edytuj użytkownika"
                        >
                          <Pencil className="w-4 h-4" />
                        </button>
                        {!isSelf && (
                          <button
                            type="button"
                            onClick={() => {
                              if (window.confirm(`Czy na pewno usunąć konto ${u.email}?`)) {
                                deleteUserMutation.mutate(u.id);
                              }
                            }}
                            className="p-2 border border-sand hover:border-hanko text-walnut/60 hover:text-hanko"
                            title="Usuń użytkownika"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        )}
      </div>

      {/* Create / Edit User Modal */}
      {userModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div className="fixed inset-0 bg-walnut/50" onClick={() => setUserModalOpen(false)} />
          <div className="relative z-10 w-full max-w-lg bg-white border border-sand p-6 sm:p-8 shadow-lg">
            <div className="flex items-center justify-between mb-6">
              <h2 className="font-serif text-2xl text-walnut">
                {editingUser ? "Edytuj użytkownika" : "Dodaj użytkownika"}
              </h2>
              <button type="button" onClick={() => setUserModalOpen(false)} className="text-walnut/50 hover:text-walnut">
                <X className="w-5 h-5" />
              </button>
            </div>

            <form
              onSubmit={(e: FormEvent) => {
                e.preventDefault();
                saveUserMutation.mutate();
              }}
              className="space-y-4"
            >
              <div>
                <label className="block text-xs uppercase tracking-widest text-walnut/70 mb-1.5">
                  Imię i nazwisko *
                </label>
                <input
                  type="text"
                  required
                  minLength={2}
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="np. Anna Kowalska"
                  className="w-full bg-washi border border-sand px-4 py-3 text-sm focus:outline-none focus:border-wood"
                />
              </div>

              <div>
                <label className="block text-xs uppercase tracking-widest text-walnut/70 mb-1.5">
                  Adres e-mail *
                </label>
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="anna@example.com"
                  className="w-full bg-washi border border-sand px-4 py-3 text-sm focus:outline-none focus:border-wood"
                />
              </div>

              <div>
                <label className="block text-xs uppercase tracking-widest text-walnut/70 mb-1.5">
                  {editingUser ? "Nowe hasło (zostaw puste, aby nie zmieniać)" : "Hasło (min. 8 znaków) *"}
                </label>
                <input
                  type="password"
                  required={!editingUser}
                  minLength={editingUser ? 0 : 8}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  className="w-full bg-washi border border-sand px-4 py-3 text-sm focus:outline-none focus:border-wood"
                />
              </div>

              <div>
                <label className="block text-xs uppercase tracking-widest text-walnut/70 mb-1.5">
                  Rola w systemie
                </label>
                <select
                  value={role}
                  onChange={(e) => setRole(e.target.value as UserRole)}
                  className="w-full bg-washi border border-sand px-4 py-3 text-sm focus:outline-none focus:border-wood"
                >
                  <option value="STUDENT">Kursant (dostęp tylko do przyznanych szkoleń)</option>
                  <option value="EDITOR">Redaktor (zarządzanie kategoriami i szkoleniami)</option>
                  <option value="ADMIN">Administrator (pełny dostęp + użytkownicy)</option>
                </select>
              </div>

              <label className="flex items-center gap-2.5 cursor-pointer pt-1">
                <input
                  type="checkbox"
                  checked={active}
                  onChange={(e) => setActive(e.target.checked)}
                  className="w-4 h-4 accent-forest"
                />
                <span className="text-sm text-walnut">Konto aktywne</span>
              </label>

              <div className="flex justify-end gap-3 pt-4 border-t border-sand/70">
                <button
                  type="button"
                  onClick={() => setUserModalOpen(false)}
                  className="px-4 py-2.5 text-xs uppercase tracking-widest border border-sand hover:border-walnut"
                >
                  Anuluj
                </button>
                <button
                  type="submit"
                  disabled={saveUserMutation.isPending}
                  className="bg-forest text-washi px-6 py-2.5 text-xs uppercase tracking-widest hover:bg-walnut disabled:opacity-60"
                >
                  {saveUserMutation.isPending ? "Zapisywanie..." : editingUser ? "Zapisz zmiany" : "Utwórz konto"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Course Access Modal */}
      {accessUser && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div className="fixed inset-0 bg-walnut/50" onClick={() => setAccessUser(null)} />
          <div className="relative z-10 w-full max-w-xl bg-white border border-sand p-6 sm:p-8 shadow-lg max-h-[85vh] flex flex-col">
            <div className="flex items-center justify-between mb-4">
              <div>
                <p className="text-[11px] uppercase tracking-widest text-moss">Ręczne przypisanie dostępów</p>
                <h2 className="font-serif text-2xl text-walnut">{accessUser.name}</h2>
                <p className="text-xs text-walnut/60">{accessUser.email}</p>
              </div>
              <button type="button" onClick={() => setAccessUser(null)} className="text-walnut/50 hover:text-walnut">
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto space-y-5 py-3 border-y border-sand/70">
              {trainingsByCategory.length === 0 ? (
                <p className="text-sm text-walnut/60 py-6 text-center">
                  Brak utworzonych szkoleń online do przypisania.
                </p>
              ) : (
                trainingsByCategory.map(([catName, list]) => (
                  <div key={catName}>
                    <p className="text-[11px] uppercase tracking-widest text-hanko mb-2">{catName}</p>
                    <div className="space-y-2">
                      {list.map((training) => {
                        const checked = selectedTrainingIds.includes(training.id);
                        return (
                          <label
                            key={training.id}
                            className={`flex items-start gap-3 p-3 border cursor-pointer transition-colors ${
                              checked ? "border-forest bg-moss/5" : "border-sand hover:bg-washi/60"
                            }`}
                          >
                            <input
                              type="checkbox"
                              checked={checked}
                              onChange={() => toggleTrainingSelection(training.id)}
                              className="w-4 h-4 mt-0.5 accent-forest"
                            />
                            <div className="min-w-0 flex-1">
                              <p className="text-sm font-medium text-walnut">{training.title}</p>
                              <p className="text-xs text-walnut/60 mt-0.5">
                                {training._count.episodes} odc. wideo · {training._count.materials} PDF · {training.pricePln} zł
                              </p>
                            </div>
                          </label>
                        );
                      })}
                    </div>
                  </div>
                ))
              )}
            </div>

            <div className="flex items-center justify-between pt-4">
              <span className="text-xs text-walnut/65">
                Zaznaczono szkoleń: <strong>{selectedTrainingIds.length}</strong>
              </span>
              <div className="flex gap-3">
                <button
                  type="button"
                  onClick={() => setAccessUser(null)}
                  className="px-4 py-2.5 text-xs uppercase tracking-widest border border-sand hover:border-walnut"
                >
                  Anuluj
                </button>
                <button
                  type="button"
                  disabled={syncAccessMutation.isPending}
                  onClick={() => syncAccessMutation.mutate()}
                  className="bg-forest text-washi px-6 py-2.5 text-xs uppercase tracking-widest hover:bg-walnut disabled:opacity-60"
                >
                  {syncAccessMutation.isPending ? "Zapisywanie..." : "Zapisz dostępy"}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
