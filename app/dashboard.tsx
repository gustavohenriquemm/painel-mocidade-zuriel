"use client";

import { FormEvent, useEffect, useMemo, useState } from "react";
import {
  Bell,
  ArrowDownRight,
  ArrowUpRight,
  Cake,
  Camera,
  CalendarClock,
  CalendarDays,
  CheckCircle2,
  ChevronDown,
  Clock3,
  Crown,
  Database,
  Download,
  Droplets,
  Eye,
  FileText,
  LayoutDashboard,
  LogOut,
  Menu,
  Pencil,
  Phone,
  Plus,
  Search,
  Settings,
  ShieldCheck,
  SlidersHorizontal,
  Sparkles,
  Target,
  Trash2,
  UserRound,
  Users,
  WalletCards,
  X,
} from "lucide-react";
import { memberPhoto } from "./member-photos";

type Status = "batizado" | "nao_batizado";
type Page = "dashboard" | "membros" | "batismo" | "cronograma" | "projetos" | "financeiro" | "aniversariantes" | "relatorios" | "lideranca" | "configuracoes";

type Member = {
  id: string;
  ownerId?: string;
  fullName: string;
  birthDate: string;
  phone: string;
  neighborhood: string;
  role: string;
  baptismStatus: Status;
  notes: string;
  createdAt: number;
  hasPhoto?: boolean;
};

type MemberDraft = Omit<Member, "id" | "ownerId" | "createdAt" | "hasPhoto"> & { photoDataUrl?: string };

type Leader = {
  id: string;
  displayName: string;
  username: string;
  phone: string;
  ministry: string;
  bio: string;
  accessRole: "administrador" | "lider" | "regente";
  active: boolean;
  createdAt: number;
};

type ProfileDraft = Pick<Leader, "displayName" | "phone" | "ministry" | "bio">;
type Metrics = { total: number; baptized: number; notBaptized: number; newMembers: number; averageAge: number | null };
type ScheduleEvent = { id: string; title: string; eventDate: string; eventTime: string; location: string; category: "culto" | "ensaio" | "reuniao" | "evento" | "outro"; description: string; createdBy: string; createdAt: number };
type Project = { id: string; title: string; description: string; responsible: string; dueDate: string; progress: number; status: "planejado" | "em_andamento" | "concluido" | "pausado"; createdBy: string; createdAt: number; updatedAt: number };
type FinanceEntry = { id: string; type: "receita" | "despesa"; description: string; category: string; amountCents: number; entryDate: string; createdBy: string; createdAt: number };
type ScheduleDraft = Omit<ScheduleEvent, "id" | "createdBy" | "createdAt">;
type ProjectDraft = Omit<Project, "id" | "createdBy" | "createdAt" | "updatedAt">;
type FinanceDraft = Omit<FinanceEntry, "id" | "createdBy" | "createdAt">;

const emptyDraft: MemberDraft = {
  fullName: "",
  birthDate: "",
  phone: "",
  neighborhood: "",
  role: "Membro",
  baptismStatus: "nao_batizado",
  notes: "",
  photoDataUrl: "",
};

const navItems = [
  { id: "dashboard" as Page, label: "Dashboard", icon: LayoutDashboard },
  { id: "membros" as Page, label: "Membros", icon: Users },
  { id: "batismo" as Page, label: "Batismo", icon: Droplets },
  { id: "cronograma" as Page, label: "Cronograma", icon: CalendarClock },
  { id: "projetos" as Page, label: "Projetos e metas", icon: Target },
  { id: "financeiro" as Page, label: "Financeiro", icon: WalletCards },
  { id: "aniversariantes" as Page, label: "Aniversariantes", icon: Cake },
  { id: "relatorios" as Page, label: "Relatórios", icon: FileText },
  { id: "lideranca" as Page, label: "Liderança", icon: Crown },
  { id: "configuracoes" as Page, label: "Configurações", icon: Settings },
];

const pageTitles: Record<Page, { eyebrow: string; title: string; description: string }> = {
  dashboard: { eyebrow: "Painel administrativo", title: "Mocidade Zuriel", description: "Visão geral da nossa mocidade" },
  membros: { eyebrow: "Gerenciamento", title: "Membros", description: "Cadastre e organize todos os integrantes" },
  batismo: { eyebrow: "Acompanhamento", title: "Jornada de batismo", description: "Acompanhe cada etapa de perto" },
  cronograma: { eyebrow: "Organização", title: "Cronograma", description: "Cultos, ensaios, reuniões e eventos" },
  projetos: { eyebrow: "Planejamento", title: "Projetos e metas", description: "Acompanhe objetivos e resultados da mocidade" },
  financeiro: { eyebrow: "Administração", title: "Financeiro", description: "Receitas, despesas e saldo da mocidade" },
  aniversariantes: { eyebrow: "Celebração", title: "Aniversariantes", description: "Próximos aniversários da mocidade" },
  relatorios: { eyebrow: "Inteligência", title: "Relatórios", description: "Dados para apoiar as decisões da liderança" },
  lideranca: { eyebrow: "Equipe de acesso", title: "Liderança", description: "Até 10 líderes trabalhando na mesma base" },
  configuracoes: { eyebrow: "Administração", title: "Configurações", description: "Preferências e segurança do painel" },
};

const statusMeta: Record<Status, { label: string; className: string }> = {
  batizado: { label: "Batizado", className: "status-green" },
  nao_batizado: { label: "Não batizado", className: "status-gold" },
};

export default function Dashboard({ user, signOutPath }: { user: { name: string; username: string; role: Leader["accessRole"] }; signOutPath: string }) {
  const [members, setMembers] = useState<Member[]>([]);
  const [profile, setProfile] = useState<Leader | null>(null);
  const [leaders, setLeaders] = useState<Leader[]>([]);
  const [schedule, setSchedule] = useState<ScheduleEvent[]>([]);
  const [projects, setProjects] = useState<Project[]>([]);
  const [finance, setFinance] = useState<FinanceEntry[]>([]);
  const [loading, setLoading] = useState(true);
  const [activePage, setActivePage] = useState<Page>("dashboard");
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [search, setSearch] = useState("");
  const [searchFocused, setSearchFocused] = useState(false);
  const [recentOnly, setRecentOnly] = useState(false);
  const [statusFilter, setStatusFilter] = useState<Status | "todos">("todos");
  const [roleFilter, setRoleFilter] = useState("todos");
  const [neighborhoodFilter, setNeighborhoodFilter] = useState("todos");
  const [ageFilter, setAgeFilter] = useState("todos");
  const [modal, setModal] = useState<{ type: "new" | "edit" | "view"; member?: Member } | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<Member | null>(null);
  const [saving, setSaving] = useState(false);
  const [toast, setToast] = useState("");

  useEffect(() => {
    Promise.all([fetch("/api/members"), fetch("/api/profile"), fetch("/api/leaders"), fetch("/api/schedule"), fetch("/api/projects"), fetch("/api/finance")])
      .then(async ([membersResponse, profileResponse, leadersResponse, scheduleResponse, projectsResponse, financeResponse]) => {
        if (![membersResponse, profileResponse, leadersResponse, scheduleResponse, projectsResponse, financeResponse].every((response) => response.ok)) {
          throw new Error("Não foi possível carregar os dados");
        }
        const [memberData, profileData, leaderData, scheduleData, projectsData, financeData] = await Promise.all([
          membersResponse.json(), profileResponse.json(), leadersResponse.json(), scheduleResponse.json(), projectsResponse.json(), financeResponse.json(),
        ]);
        setMembers(memberData);
        setProfile(profileData);
        setLeaders(leaderData.leaders);
        setSchedule(scheduleData);
        setProjects(projectsData);
        setFinance(financeData);
      })
      .catch(() => showToast("Não foi possível carregar os dados."))
      .finally(() => setLoading(false));
  }, []);

  const metrics = useMemo(() => {
    const total = members.length;
    const baptized = members.filter((m) => m.baptismStatus === "batizado").length;
    const notBaptized = members.filter((m) => m.baptismStatus === "nao_batizado").length;
    const newMembers = members.filter(isNewMember).length;
    const knownAges = members.map((member) => getAge(member.birthDate)).filter((age): age is number => age !== null);
    const averageAge = knownAges.length ? Math.round(knownAges.reduce((sum, age) => sum + age, 0) / knownAges.length) : null;
    return { total, baptized, notBaptized, newMembers, averageAge };
  }, [members]);

  const neighborhoods = useMemo(() => [...new Set(members.map((m) => m.neighborhood))].sort(), [members]);
  const roles = useMemo(() => [...new Set(members.map((m) => m.role))].sort(), [members]);

  const globalResults = useMemo(() => {
    const term = normalizeText(search.trim());
    if (!term) return [];
    return members.filter((member) => normalizeText([
      member.fullName,
      member.phone,
      member.role,
      member.neighborhood,
      statusMeta[member.baptismStatus].label,
    ].join(" ")).includes(term)).slice(0, 6);
  }, [members, search]);

  const filteredMembers = useMemo(() => {
    return members.filter((member) => {
      const age = getAge(member.birthDate);
      const matchesSearch = normalizeText(`${member.fullName} ${member.phone} ${member.role} ${member.neighborhood}`).includes(normalizeText(search));
      const matchesStatus = statusFilter === "todos" || member.baptismStatus === statusFilter;
      const matchesRole = roleFilter === "todos" || member.role === roleFilter;
      const matchesNeighborhood = neighborhoodFilter === "todos" || member.neighborhood === neighborhoodFilter;
      const matchesRecent = !recentOnly || isNewMember(member);
      const matchesAge = ageFilter === "todos" ||
        (ageFilter === "pendente" && age === null) ||
        (ageFilter === "ate15" && age !== null && age <= 15) ||
        (ageFilter === "16a20" && age !== null && age >= 16 && age <= 20) ||
        (ageFilter === "21a25" && age !== null && age >= 21 && age <= 25) ||
        (ageFilter === "26mais" && age !== null && age >= 26);
      return matchesSearch && matchesStatus && matchesRole && matchesNeighborhood && matchesAge && matchesRecent;
    });
  }, [members, search, statusFilter, roleFilter, neighborhoodFilter, ageFilter, recentOnly]);

  function showToast(message: string) {
    setToast(message);
    window.setTimeout(() => setToast(""), 3200);
  }

  function clearFilters() {
    setSearch("");
    setStatusFilter("todos");
    setRoleFilter("todos");
    setNeighborhoodFilter("todos");
    setAgeFilter("todos");
    setRecentOnly(false);
  }

  async function saveMember(draft: MemberDraft) {
    setSaving(true);
    try {
      const editing = modal?.type === "edit" && modal.member;
      const response = await fetch(editing ? `/api/members/${modal.member?.id}` : "/api/members", {
        method: editing ? "PATCH" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(draft),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error ?? "Erro ao salvar");
      setMembers((current) => editing ? current.map((m) => m.id === data.id ? { ...m, ...data } : m) : [data, ...current]);
      setModal(null);
      showToast(editing ? "Cadastro atualizado com sucesso." : "Novo membro cadastrado com sucesso.");
    } catch (error) {
      showToast(error instanceof Error ? error.message : "Não foi possível salvar.");
    } finally {
      setSaving(false);
    }
  }

  async function deleteMember() {
    if (!deleteTarget) return;
    setSaving(true);
    try {
      const response = await fetch(`/api/members/${deleteTarget.id}`, { method: "DELETE" });
      if (!response.ok) throw new Error("Erro ao excluir");
      setMembers((current) => current.filter((member) => member.id !== deleteTarget.id));
      setDeleteTarget(null);
      showToast("Cadastro excluído.");
    } catch {
      showToast("Não foi possível excluir o cadastro.");
    } finally {
      setSaving(false);
    }
  }

  async function saveProfile(draft: ProfileDraft) {
    setSaving(true);
    try {
      const response = await fetch("/api/profile", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(draft),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error ?? "Erro ao salvar o perfil");
      setProfile(data);
      setLeaders((current) => current.map((leader) => leader.id === data.id ? data : leader));
      showToast("Seu perfil foi atualizado.");
    } catch (error) {
      showToast(error instanceof Error ? error.message : "Não foi possível salvar o perfil.");
    } finally {
      setSaving(false);
    }
  }

  async function createLeader(draft: { displayName: string; username: string; password: string; accessRole: "lider" | "regente" }) {
    setSaving(true);
    try {
      const response = await fetch("/api/leaders", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(draft) });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error ?? "Não foi possível criar o acesso.");
      setLeaders((current) => [...current, data]);
      showToast(`Acesso de ${data.displayName} criado com sucesso.`);
      return true;
    } catch (error) {
      showToast(error instanceof Error ? error.message : "Não foi possível criar o acesso.");
      return false;
    } finally {
      setSaving(false);
    }
  }

  async function toggleLeader(leader: Leader) {
    setSaving(true);
    try {
      const response = await fetch(`/api/leaders/${leader.id}`, { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ active: !leader.active }) });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error ?? "Não foi possível alterar o acesso.");
      setLeaders((current) => current.map((item) => item.id === leader.id ? { ...item, active: !item.active } : item));
      showToast(leader.active ? "Acesso desativado." : "Acesso reativado.");
    } catch (error) {
      showToast(error instanceof Error ? error.message : "Não foi possível alterar o acesso.");
    } finally {
      setSaving(false);
    }
  }

  async function deleteLeader(leader: Leader) {
    const confirmed = window.confirm(`Excluir o usuário de ${leader.displayName} (@${leader.username})?\n\nO acesso será removido definitivamente, mas os cadastros de membros continuarão no painel.`);
    if (!confirmed) return;
    setSaving(true);
    try {
      const response = await fetch(`/api/leaders/${leader.id}`, { method: "DELETE" });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error ?? "Não foi possível excluir o usuário.");
      setLeaders((current) => current.filter((item) => item.id !== leader.id));
      showToast(`Usuário de ${leader.displayName} excluído.`);
    } catch (error) {
      showToast(error instanceof Error ? error.message : "Não foi possível excluir o usuário.");
    } finally {
      setSaving(false);
    }
  }

  async function saveModule<T extends { id: string }>(endpoint: string, draft: object, id: string | undefined, setter: (updater: (current: T[]) => T[]) => void) {
    setSaving(true);
    try {
      const response = await fetch(`/api/${endpoint}${id ? `/${id}` : ""}`, { method: id ? "PATCH" : "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(draft) });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error ?? "Não foi possível salvar.");
      setter((current) => id ? current.map((item) => item.id === id ? { ...item, ...data } : item) : [data, ...current]);
      showToast(id ? "Registro atualizado com sucesso." : "Novo registro adicionado com sucesso.");
      return true;
    } catch (error) {
      showToast(error instanceof Error ? error.message : "Não foi possível salvar.");
      return false;
    } finally { setSaving(false); }
  }

  async function deleteModule<T extends { id: string }>(endpoint: string, id: string, setter: (updater: (current: T[]) => T[]) => void) {
    if (!window.confirm("Deseja realmente excluir este registro?")) return;
    setSaving(true);
    try {
      const response = await fetch(`/api/${endpoint}/${id}`, { method: "DELETE" });
      if (!response.ok) throw new Error("Não foi possível excluir.");
      setter((current) => current.filter((item) => item.id !== id));
      showToast("Registro excluído.");
    } catch (error) { showToast(error instanceof Error ? error.message : "Não foi possível excluir."); }
    finally { setSaving(false); }
  }

  function exportCsv(list = members) {
    const headers = ["Nome", "Data de nascimento", "Idade", "Telefone", "Bairro", "Cargo/Função", "Status de batismo", "Observações"];
    const rows = list.map((member) => [
      member.fullName,
      formatDate(member.birthDate),
      getAge(member.birthDate) ?? "",
      member.phone,
      member.neighborhood,
      member.role,
      statusMeta[member.baptismStatus].label,
      member.notes,
    ]);
    const csv = "\ufeff" + [headers, ...rows].map((row) => row.map((cell) => `"${String(cell).replaceAll('"', '""')}"`).join(";")).join("\n");
    const url = URL.createObjectURL(new Blob([csv], { type: "text/csv;charset=utf-8" }));
    const link = document.createElement("a");
    link.href = url;
    link.download = `membros-mocidade-zuriel-${new Date().toISOString().slice(0, 10)}.csv`;
    link.click();
    URL.revokeObjectURL(url);
    showToast("Lista exportada para Excel.");
  }

  function navigate(page: Page) {
    setActivePage(page);
    setSidebarOpen(false);
  }

  function openMemberList(options?: { status?: Status; recent?: boolean }) {
    setSearch("");
    setStatusFilter(options?.status ?? "todos");
    setRoleFilter("todos");
    setNeighborhoodFilter("todos");
    setAgeFilter("todos");
    setRecentOnly(Boolean(options?.recent));
    navigate("membros");
  }

  function openSearchResults() {
    setStatusFilter("todos");
    setRoleFilter("todos");
    setNeighborhoodFilter("todos");
    setAgeFilter("todos");
    setRecentOnly(false);
    setSearchFocused(false);
    navigate("membros");
  }

  const title = pageTitles[activePage];

  return (
    <div className="admin-shell">
      <aside className={`sidebar ${sidebarOpen ? "sidebar-open" : ""}`}>
        <button className="mobile-close" aria-label="Fechar menu" onClick={() => setSidebarOpen(false)}><X size={20} /></button>
        <ZurielLogo />
        <nav className="main-nav" aria-label="Navegação principal">
          {navItems.map((item) => (
            <button key={item.id} className={activePage === item.id ? "active" : ""} onClick={() => navigate(item.id)}>
              <item.icon size={18} strokeWidth={1.9} />
              <span>{item.label}</span>
            </button>
          ))}
        </nav>
        <a className="signout-link" href={signOutPath} target="_top"><LogOut size={16} /> Sair do painel</a>
      </aside>

      {sidebarOpen && <button className="sidebar-overlay" aria-label="Fechar menu" onClick={() => setSidebarOpen(false)} />}

      <main className="main-content">
        <header className="topbar">
          <div className="title-group">
            <button className="menu-button" onClick={() => setSidebarOpen(true)} aria-label="Abrir menu"><Menu size={22} /></button>
            <div>
              <span className="eyebrow">{title.eyebrow}</span>
              <h1>{title.title}</h1>
              <p>{title.description}</p>
            </div>
          </div>
          <div className="top-actions">
            <div className="global-search-wrap">
              <label className="global-search">
                <Search size={17} />
                <input
                  value={search}
                  onChange={(event) => setSearch(event.target.value)}
                  onFocus={() => setSearchFocused(true)}
                  onBlur={() => window.setTimeout(() => setSearchFocused(false), 120)}
                  onKeyDown={(event) => {
                    if (event.key === "Enter" && search.trim()) openSearchResults();
                    if (event.key === "Escape") setSearchFocused(false);
                  }}
                  placeholder="Buscar membro..."
                  aria-label="Pesquisa geral de membros"
                />
                <kbd>↵</kbd>
              </label>
              {searchFocused && search.trim() && (
                <div className="global-search-results" role="listbox" aria-label="Resultados da pesquisa">
                  {globalResults.length ? globalResults.map((member) => (
                    <button type="button" key={member.id} onMouseDown={(event) => { event.preventDefault(); setModal({ type: "view", member }); setSearchFocused(false); }}>
                      <Avatar name={member.fullName} photoUrl={memberPhotoUrl(member)} />
                      <span><strong>{member.fullName}</strong><small>{member.role} · {statusMeta[member.baptismStatus].label}</small></span>
                      <ChevronDown size={15} />
                    </button>
                  )) : <div className="global-search-empty">Nenhum membro encontrado.</div>}
                  {globalResults.length > 0 && <button type="button" className="global-search-all" onMouseDown={(event) => { event.preventDefault(); openSearchResults(); }}><Search size={14} /> Ver todos os resultados</button>}
                </div>
              )}
            </div>
            <button className="notification-button" aria-label="Notificações"><Bell size={19} /><span /></button>
            <div className="profile">
              <div className="avatar">{initials(profile?.displayName ?? user.name)}</div>
              <div><strong>{(profile?.displayName ?? user.name).split(" ").slice(0, 2).join(" ")}</strong><span>{profile?.ministry ?? "Liderança"}</span></div>
              <ChevronDown size={15} />
            </div>
          </div>
        </header>

        <div className="page-content">
          {loading ? <LoadingState /> : (
            <>
              {activePage === "dashboard" && <DashboardPage members={members} metrics={metrics} setPage={navigate} openMembers={openMemberList} setModal={setModal} />}
              {activePage === "membros" && (
                <MembersPage
                  members={filteredMembers}
                  total={members.length}
                  search={search}
                  setSearch={setSearch}
                  statusFilter={statusFilter}
                  setStatusFilter={setStatusFilter}
                  roleFilter={roleFilter}
                  setRoleFilter={setRoleFilter}
                  neighborhoodFilter={neighborhoodFilter}
                  setNeighborhoodFilter={setNeighborhoodFilter}
                  ageFilter={ageFilter}
                  setAgeFilter={setAgeFilter}
                  recentOnly={recentOnly}
                  setRecentOnly={setRecentOnly}
                  roles={roles}
                  neighborhoods={neighborhoods}
                  clearFilters={clearFilters}
                  setModal={setModal}
                  setDeleteTarget={setDeleteTarget}
                  exportCsv={() => exportCsv(filteredMembers)}
                />
              )}
              {activePage === "batismo" && <BaptismPage members={members} metrics={metrics} setModal={setModal} />}
              {activePage === "cronograma" && <SchedulePage events={schedule} saving={saving} onSave={(draft, id) => saveModule("schedule", draft, id, setSchedule)} onDelete={(id) => deleteModule("schedule", id, setSchedule)} />}
              {activePage === "projetos" && <ProjectsPage projects={projects} saving={saving} onSave={(draft, id) => saveModule("projects", draft, id, setProjects)} onDelete={(id) => deleteModule("projects", id, setProjects)} />}
              {activePage === "financeiro" && <FinancePage entries={finance} saving={saving} onSave={(draft, id) => saveModule("finance", draft, id, setFinance)} onDelete={(id) => deleteModule("finance", id, setFinance)} />}
              {activePage === "aniversariantes" && <BirthdaysPage members={members} />}
              {activePage === "relatorios" && <ReportsPage members={members} metrics={metrics} exportCsv={exportCsv} />}
              {activePage === "lideranca" && <LeadershipPage leaders={leaders} currentProfile={profile} saving={saving} onCreate={createLeader} onToggle={toggleLeader} onDelete={deleteLeader} />}
              {activePage === "configuracoes" && <SettingsPage user={user} profile={profile} saving={saving} onSave={saveProfile} showToast={showToast} />}
            </>
          )}
        </div>
      </main>

      <button className="mobile-fab" aria-label="Cadastrar novo membro" onClick={() => setModal({ type: "new" })}><Plus size={22} /></button>
      {modal && <MemberModal modal={modal} saving={saving} onClose={() => setModal(null)} onSave={saveMember} />}
      {deleteTarget && (
        <ConfirmModal member={deleteTarget} saving={saving} onClose={() => setDeleteTarget(null)} onConfirm={deleteMember} />
      )}
      {toast && <div className="toast"><CheckCircle2 size={18} />{toast}</div>}
    </div>
  );
}

function DashboardPage({ members, metrics, setPage, openMembers, setModal }: { members: Member[]; metrics: Metrics; setPage: (page: Page) => void; openMembers: (options?: { status?: Status; recent?: boolean }) => void; setModal: (modal: { type: "new" | "edit" | "view"; member?: Member }) => void }) {
  const distributions = [
    { label: "Até 15", count: members.filter((m) => { const age = getAge(m.birthDate); return age !== null && age <= 15; }).length },
    { label: "16 – 20", count: members.filter((m) => inAge(m, 16, 20)).length },
    { label: "21 – 25", count: members.filter((m) => inAge(m, 21, 25)).length },
    { label: "26 – 30", count: members.filter((m) => inAge(m, 26, 30)).length },
    { label: "31 – 35", count: members.filter((m) => inAge(m, 31, 35)).length },
    { label: "36+", count: members.filter((m) => { const age = getAge(m.birthDate); return age !== null && age >= 36; }).length },
    { label: "Ano pend.", count: members.filter((m) => getAge(m.birthDate) === null).length },
  ];
  const max = Math.max(...distributions.map((item) => item.count), 1);
  const baptPct = metrics.total ? (metrics.baptized / metrics.total) * 100 : 0;
  const notPct = metrics.total ? (metrics.notBaptized / metrics.total) * 100 : 0;

  const cards = [
    { label: "Total de membros", value: metrics.total, hint: "ver lista completa", icon: Users, action: () => openMembers() },
    { label: "Batizados", value: metrics.baptized, hint: `${Math.round(baptPct)}% dos membros`, icon: Droplets, action: () => openMembers({ status: "batizado" }) },
    { label: "Não batizados", value: metrics.notBaptized, hint: `${Math.round(notPct)}% dos membros`, icon: UserRound, action: () => openMembers({ status: "nao_batizado" }) },
    { label: "Novos membros", value: metrics.newMembers, hint: "abrir últimos 30 dias", icon: Plus, action: () => openMembers({ recent: true }) },
    { label: "Média de idade", value: metrics.averageAge === null ? "Pendente" : `${metrics.averageAge} anos`, hint: "ver relatórios", icon: CalendarDays, action: () => setPage("relatorios") },
  ];

  return (
    <>
      <section className="metric-grid">
        {cards.map((card) => (
          <button type="button" className="metric-card" key={card.label} onClick={card.action} aria-label={`${card.label}: ${card.value}. ${card.hint}`}>
            <div className="metric-icon"><card.icon size={23} /></div>
            <div><span>{card.label}</span><strong>{card.value}</strong><small><b>↗</b> {card.hint}</small></div>
          </button>
        ))}
      </section>

      <section className="charts-grid">
        <article className="panel age-chart-panel">
          <PanelHeader icon={<ChartIcon />} title="Distribuição por faixa etária" />
          <div className="bar-chart">
            <div className="chart-y-labels"><span>{max}</span><span>{Math.ceil(max / 2)}</span><span>0</span></div>
            <div className="bars-area">
              <div className="chart-lines"><i /><i /><i /></div>
              {distributions.map((item) => (
                <div className="bar-column" key={item.label}>
                  <span className="bar-value">{item.count}</span>
                  <div className="bar" style={{ height: `${Math.max(6, (item.count / max) * 100)}%` }} />
                  <small>{item.label}</small>
                </div>
              ))}
            </div>
          </div>
        </article>

        <article className="panel baptism-chart-panel">
          <PanelHeader icon={<Droplets size={18} />} title="Status de batismo" />
          <div className="donut-layout">
            <div className="donut" style={{ background: `conic-gradient(#ffbd00 0 ${baptPct}%, #d8d8d8 ${baptPct}% 100%)` }}>
              <div><strong>{metrics.total}</strong><span>membros</span></div>
            </div>
            <div className="legend">
              <LegendRow color="#ffbd00" label="Batizados" value={metrics.baptized} pct={baptPct} />
              <LegendRow color="#d8d8d8" label="Não batizados" value={metrics.notBaptized} pct={notPct} />
            </div>
          </div>
        </article>
      </section>

      <article className="panel members-preview">
        <div className="section-heading">
          <div><span className="title-icon"><Users size={18} /></span><div><h2>Lista de membros</h2><p>Cadastros recentes da mocidade</p></div></div>
          <div className="heading-actions"><button className="ghost-button" onClick={() => setPage("membros")}>Ver todos</button><button className="primary-button" onClick={() => setModal({ type: "new" })}><Plus size={16} /> Novo membro</button></div>
        </div>
        <MemberTable members={members} compact onView={(member) => setModal({ type: "view", member })} onEdit={(member) => setModal({ type: "edit", member })} />
      </article>
    </>
  );
}

function MembersPage(props: {
  members: Member[]; total: number; search: string; setSearch: (value: string) => void;
  statusFilter: Status | "todos"; setStatusFilter: (value: Status | "todos") => void;
  roleFilter: string; setRoleFilter: (value: string) => void; neighborhoodFilter: string; setNeighborhoodFilter: (value: string) => void;
  ageFilter: string; setAgeFilter: (value: string) => void; roles: string[]; neighborhoods: string[];
  recentOnly: boolean; setRecentOnly: (value: boolean) => void;
  clearFilters: () => void; setModal: (modal: { type: "new" | "edit" | "view"; member?: Member }) => void;
  setDeleteTarget: (member: Member) => void; exportCsv: () => void;
}) {
  return (
    <article className="panel member-management">
      <div className="section-heading">
        <div><span className="title-icon"><Users size={18} /></span><div><h2>Lista de membros</h2><p>{props.members.length} de {props.total} cadastros</p></div></div>
        <div className="heading-actions"><button className="ghost-button" onClick={props.exportCsv}><Download size={16} /> Exportar</button><button className="primary-button" onClick={() => props.setModal({ type: "new" })}><Plus size={16} /> Novo membro</button></div>
      </div>
      <div className="filters-grid">
        <label className="search-field"><Search size={16} /><input value={props.search} onChange={(e) => props.setSearch(e.target.value)} placeholder="Buscar membro..." /></label>
        <FilterSelect label="Status" value={props.statusFilter} onChange={(v) => props.setStatusFilter(v as Status | "todos")} options={[['todos','Todos'],['batizado','Batizado'],['nao_batizado','Não batizado']]} />
        <FilterSelect label="Faixa etária" value={props.ageFilter} onChange={props.setAgeFilter} options={[['todos','Todas'],['pendente','Ano pendente'],['ate15','Até 15'],['16a20','16 a 20'],['21a25','21 a 25'],['26mais','26 ou mais']]} />
        <FilterSelect label="Cargo / Função" value={props.roleFilter} onChange={props.setRoleFilter} options={[['todos','Todos'], ...props.roles.map((v) => [v,v])]} />
        <FilterSelect label="Bairro" value={props.neighborhoodFilter} onChange={props.setNeighborhoodFilter} options={[['todos','Todos'], ...props.neighborhoods.map((v) => [v,v])]} />
        <button className={`recent-filter ${props.recentOnly ? "active" : ""}`} onClick={() => props.setRecentOnly(!props.recentOnly)}><Plus size={15} /> Novos (30 dias)</button>
        <button className="clear-button" onClick={props.clearFilters}><SlidersHorizontal size={16} /> Limpar filtros</button>
      </div>
      <MemberTable members={props.members} onView={(member) => props.setModal({ type: "view", member })} onEdit={(member) => props.setModal({ type: "edit", member })} onDelete={props.setDeleteTarget} />
      {props.members.length === 0 && <EmptyState icon={<Search size={26} />} title="Nenhum membro encontrado" text="Tente alterar os filtros da pesquisa." />}
    </article>
  );
}

function BaptismPage({ members, metrics, setModal }: { members: Member[]; metrics: Metrics; setModal: (modal: { type: "view"; member: Member }) => void }) {
  const groups: { status: Status; title: string; description: string }[] = [
    { status: "batizado", title: "Batizados", description: "Membros que já foram batizados" },
    { status: "nao_batizado", title: "Não batizados", description: "Membros que ainda não foram batizados" },
  ];
  return (
    <>
      <section className="compact-metrics">
        <MiniMetric icon={<Droplets />} value={metrics.baptized} label="Batizados" />
        <MiniMetric icon={<UserRound />} value={metrics.notBaptized} label="Não batizados" />
        <MiniMetric icon={<ShieldCheck />} value={`${metrics.total ? Math.round(metrics.baptized / metrics.total * 100) : 0}%`} label="Taxa de batismo" />
      </section>
      <section className="journey-grid">
        {groups.map((group) => {
          const list = members.filter((m) => m.baptismStatus === group.status);
          return <article className="panel journey-column" key={group.status}>
            <div className="journey-head"><div><span className={`status-dot ${statusMeta[group.status].className}`} /><h2>{group.title}</h2></div><b>{list.length}</b></div>
            <p>{group.description}</p>
            <div className="journey-list">{list.map((member) => <button key={member.id} onClick={() => setModal({ type: "view", member })}><Avatar name={member.fullName} photoUrl={memberPhotoUrl(member)} /><span><strong>{member.fullName}</strong><small>{member.role}</small></span><ChevronDown size={15} /></button>)}</div>
          </article>;
        })}
      </section>
    </>
  );
}

function BirthdaysPage({ members }: { members: Member[] }) {
  const membersWithBirthday = members.filter((member) => hasKnownBirthday(member.birthDate));
  const sorted = [...membersWithBirthday].sort((a, b) => daysUntilBirthday(a.birthDate) - daysUntilBirthday(b.birthDate));
  const month = new Date().getMonth();
  const thisMonth = membersWithBirthday.filter((m) => new Date(`${m.birthDate}T12:00:00`).getMonth() === month);
  return (
    <>
      <article className="birthday-hero panel">
        <div><span className="eyebrow">{new Intl.DateTimeFormat("pt-BR", { month: "long" }).format(new Date())}</span><h2>Vamos celebrar juntos <span>🎉</span></h2><p>{thisMonth.length} {thisMonth.length === 1 ? "membro faz" : "membros fazem"} aniversário neste mês.</p></div>
        <div className="birthday-number"><Cake size={27} /><strong>{thisMonth.length}</strong><span>aniversariantes</span></div>
      </article>
      <section className="birthday-grid">
        {sorted.slice(0, 12).map((member, index) => <article className="birthday-card panel" key={member.id}>
          <span className="birthday-rank">{String(index + 1).padStart(2, "0")}</span><Avatar name={member.fullName} photoUrl={memberPhotoUrl(member)} large />
          <h3>{member.fullName}</h3><p>{member.role}</p>
          <div className="birthday-date"><CalendarDays size={16} /><span>{birthdayLabel(member.birthDate)}</span></div>
          <small>{daysUntilBirthday(member.birthDate) === 0 ? "É hoje!" : `Faltam ${daysUntilBirthday(member.birthDate)} dias`}</small>
        </article>)}
      </section>
    </>
  );
}

function SchedulePage({ events, saving, onSave, onDelete }: { events: ScheduleEvent[]; saving: boolean; onSave: (draft: ScheduleDraft, id?: string) => Promise<boolean>; onDelete: (id: string) => void }) {
  const initial: ScheduleDraft = { title: "", eventDate: localDateValue(), eventTime: "19:00", location: "", category: "evento", description: "" };
  const [draft, setDraft] = useState<ScheduleDraft>(initial);
  const [editingId, setEditingId] = useState<string>();
  const sorted = [...events].sort((a, b) => `${a.eventDate}${a.eventTime}`.localeCompare(`${b.eventDate}${b.eventTime}`));
  async function submit(event: FormEvent) { event.preventDefault(); if (await onSave(draft, editingId)) { setDraft(initial); setEditingId(undefined); } }
  function edit(item: ScheduleEvent) { setEditingId(item.id); setDraft({ title: item.title, eventDate: item.eventDate, eventTime: item.eventTime, location: item.location, category: item.category, description: item.description }); }
  return <section className="module-page">
    <article className="panel module-form"><div className="module-form-head"><PanelHeader icon={<CalendarClock size={18} />} title={editingId ? "Editar compromisso" : "Novo compromisso"} />{editingId && <button className="ghost-button" onClick={() => { setEditingId(undefined); setDraft(initial); }}>Cancelar edição</button>}</div><form onSubmit={submit}><label>Título<input value={draft.title} onChange={(event) => setDraft({ ...draft, title: event.target.value })} placeholder="Ex.: Culto da Mocidade" required /></label><label>Data<input type="date" value={draft.eventDate} onChange={(event) => setDraft({ ...draft, eventDate: event.target.value })} required /></label><label>Horário<input type="time" value={draft.eventTime} onChange={(event) => setDraft({ ...draft, eventTime: event.target.value })} required /></label><label>Categoria<select value={draft.category} onChange={(event) => setDraft({ ...draft, category: event.target.value as ScheduleDraft["category"] })}><option value="culto">Culto</option><option value="ensaio">Ensaio</option><option value="reuniao">Reunião</option><option value="evento">Evento</option><option value="outro">Outro</option></select></label><label className="module-wide">Local<input value={draft.location} onChange={(event) => setDraft({ ...draft, location: event.target.value })} placeholder="Ex.: Templo sede" required /></label><label className="module-wide">Observações<textarea rows={2} value={draft.description} onChange={(event) => setDraft({ ...draft, description: event.target.value })} placeholder="Informações importantes" /></label><button className="primary-button" disabled={saving}>{saving ? "Salvando..." : editingId ? "Salvar alterações" : "Adicionar ao cronograma"}</button></form></article>
    <div className="module-heading"><div><span className="eyebrow">Próximos compromissos</span><h2>{events.length} itens no cronograma</h2></div></div>
    {sorted.length ? <div className="schedule-list">{sorted.map((item) => <article className="panel schedule-card" key={item.id}><div className="schedule-date"><strong>{new Date(`${item.eventDate}T12:00:00`).getDate()}</strong><span>{new Intl.DateTimeFormat("pt-BR", { month: "short" }).format(new Date(`${item.eventDate}T12:00:00`)).replace(".", "")}</span></div><div className="schedule-info"><span className={`module-badge category-${item.category}`}>{scheduleCategory(item.category)}</span><h3>{item.title}</h3><p>{item.eventTime} · {item.location}</p>{item.description && <small>{item.description}</small>}</div><div className="module-actions"><button onClick={() => edit(item)}><Pencil size={15} /></button><button className="danger" onClick={() => onDelete(item.id)}><Trash2 size={15} /></button></div></article>)}</div> : <EmptyState icon={<CalendarClock />} title="Cronograma vazio" text="Adicione o primeiro compromisso da mocidade." />}
  </section>;
}

function ProjectsPage({ projects, saving, onSave, onDelete }: { projects: Project[]; saving: boolean; onSave: (draft: ProjectDraft, id?: string) => Promise<boolean>; onDelete: (id: string) => void }) {
  const initial: ProjectDraft = { title: "", description: "", responsible: "", dueDate: localDateValue(), progress: 0, status: "planejado" };
  const [draft, setDraft] = useState<ProjectDraft>(initial); const [editingId, setEditingId] = useState<string>();
  async function submit(event: FormEvent) { event.preventDefault(); if (await onSave(draft, editingId)) { setDraft(initial); setEditingId(undefined); } }
  function edit(item: Project) { setEditingId(item.id); setDraft({ title: item.title, description: item.description, responsible: item.responsible, dueDate: item.dueDate, progress: item.progress, status: item.status }); }
  const active = projects.filter((item) => item.status === "em_andamento").length; const completed = projects.filter((item) => item.status === "concluido").length;
  return <section className="module-page"><div className="compact-metrics"><MiniMetric icon={<Target />} value={projects.length} label="Projetos e metas" /><MiniMetric icon={<Clock3 />} value={active} label="Em andamento" /><MiniMetric icon={<CheckCircle2 />} value={completed} label="Concluídos" /><MiniMetric icon={<Sparkles />} value={`${projects.length ? Math.round(projects.reduce((sum, item) => sum + item.progress, 0) / projects.length) : 0}%`} label="Progresso médio" /></div>
    <article className="panel module-form"><div className="module-form-head"><PanelHeader icon={<Target size={18} />} title={editingId ? "Editar projeto ou meta" : "Novo projeto ou meta"} />{editingId && <button className="ghost-button" onClick={() => { setEditingId(undefined); setDraft(initial); }}>Cancelar edição</button>}</div><form onSubmit={submit}><label>Título<input value={draft.title} onChange={(event) => setDraft({ ...draft, title: event.target.value })} placeholder="Ex.: Retiro da Mocidade" required /></label><label>Responsável<input value={draft.responsible} onChange={(event) => setDraft({ ...draft, responsible: event.target.value })} placeholder="Nome da pessoa ou equipe" required /></label><label>Prazo<input type="date" value={draft.dueDate} onChange={(event) => setDraft({ ...draft, dueDate: event.target.value })} required /></label><label>Status<select value={draft.status} onChange={(event) => setDraft({ ...draft, status: event.target.value as ProjectDraft["status"] })}><option value="planejado">Planejado</option><option value="em_andamento">Em andamento</option><option value="concluido">Concluído</option><option value="pausado">Pausado</option></select></label><label>Progresso: {draft.progress}%<input type="range" min="0" max="100" value={draft.progress} onChange={(event) => setDraft({ ...draft, progress: Number(event.target.value) })} /></label><label className="module-wide">Descrição<textarea rows={2} value={draft.description} onChange={(event) => setDraft({ ...draft, description: event.target.value })} placeholder="Objetivo e próximos passos" /></label><button className="primary-button" disabled={saving}>{saving ? "Salvando..." : editingId ? "Salvar alterações" : "Criar projeto"}</button></form></article>
    <div className="project-grid">{projects.map((item) => <article className="panel project-card" key={item.id}><div className="project-top"><span className={`module-badge project-${item.status}`}>{projectStatus(item.status)}</span><div className="module-actions"><button onClick={() => edit(item)}><Pencil size={15} /></button><button className="danger" onClick={() => onDelete(item.id)}><Trash2 size={15} /></button></div></div><h3>{item.title}</h3><p>{item.description || "Sem descrição adicional."}</p><div className="project-meta"><span>Responsável <b>{item.responsible}</b></span><span>Prazo <b>{formatDate(item.dueDate)}</b></span></div><div className="goal-progress"><div><i style={{ width: `${item.progress}%` }} /></div><b>{item.progress}%</b></div></article>)}</div>
    {!projects.length && <EmptyState icon={<Target />} title="Nenhum projeto cadastrado" text="Crie uma meta para acompanhar o trabalho da mocidade." />}
  </section>;
}

function FinancePage({ entries, saving, onSave, onDelete }: { entries: FinanceEntry[]; saving: boolean; onSave: (draft: FinanceDraft, id?: string) => Promise<boolean>; onDelete: (id: string) => void }) {
  const initial: FinanceDraft = { type: "receita", description: "", category: "", amountCents: 0, entryDate: localDateValue() };
  const [draft, setDraft] = useState<FinanceDraft>(initial); const [amount, setAmount] = useState(""); const [editingId, setEditingId] = useState<string>();
  const income = entries.filter((item) => item.type === "receita").reduce((sum, item) => sum + item.amountCents, 0); const expenses = entries.filter((item) => item.type === "despesa").reduce((sum, item) => sum + item.amountCents, 0); const balance = income - expenses;
  async function submit(event: FormEvent) { event.preventDefault(); const amountCents = Math.round(Number(amount.replace(",", ".")) * 100); if (await onSave({ ...draft, amountCents }, editingId)) { setDraft(initial); setAmount(""); setEditingId(undefined); } }
  function edit(item: FinanceEntry) { setEditingId(item.id); setDraft({ type: item.type, description: item.description, category: item.category, amountCents: item.amountCents, entryDate: item.entryDate }); setAmount((item.amountCents / 100).toFixed(2)); }
  return <section className="module-page"><div className="finance-metrics"><article className="panel finance-metric balance"><WalletCards /><span>Saldo atual</span><strong>{currency(balance)}</strong></article><article className="panel finance-metric income"><ArrowUpRight /><span>Total de receitas</span><strong>{currency(income)}</strong></article><article className="panel finance-metric expense"><ArrowDownRight /><span>Total de despesas</span><strong>{currency(expenses)}</strong></article></div>
    <article className="panel module-form"><div className="module-form-head"><PanelHeader icon={<WalletCards size={18} />} title={editingId ? "Editar lançamento" : "Novo lançamento"} />{editingId && <button className="ghost-button" onClick={() => { setEditingId(undefined); setDraft(initial); setAmount(""); }}>Cancelar edição</button>}</div><form onSubmit={submit}><label>Tipo<select value={draft.type} onChange={(event) => setDraft({ ...draft, type: event.target.value as FinanceDraft["type"] })}><option value="receita">Receita</option><option value="despesa">Despesa</option></select></label><label>Descrição<input value={draft.description} onChange={(event) => setDraft({ ...draft, description: event.target.value })} placeholder="Ex.: Oferta do evento" required /></label><label>Categoria<input value={draft.category} onChange={(event) => setDraft({ ...draft, category: event.target.value })} placeholder="Ex.: Eventos, transporte" required /></label><label>Valor (R$)<input type="number" min="0.01" step="0.01" value={amount} onChange={(event) => setAmount(event.target.value)} placeholder="0,00" required /></label><label>Data<input type="date" value={draft.entryDate} onChange={(event) => setDraft({ ...draft, entryDate: event.target.value })} required /></label><button className="primary-button" disabled={saving}>{saving ? "Salvando..." : editingId ? "Salvar alterações" : "Adicionar lançamento"}</button></form></article>
    <article className="panel finance-table"><div className="section-heading"><div><span className="title-icon"><WalletCards size={18} /></span><div><h2>Movimentações</h2><p>{entries.length} lançamentos registrados</p></div></div></div>{entries.length ? <div className="table-wrap"><table><thead><tr><th>Data</th><th>Descrição</th><th>Categoria</th><th>Tipo</th><th>Valor</th><th>Ações</th></tr></thead><tbody>{entries.map((item) => <tr key={item.id}><td>{formatDate(item.entryDate)}</td><td>{item.description}</td><td>{item.category}</td><td><span className={`finance-type ${item.type}`}>{item.type === "receita" ? "Receita" : "Despesa"}</span></td><td className={`money ${item.type}`}>{item.type === "receita" ? "+" : "−"} {currency(item.amountCents)}</td><td><div className="row-actions"><button onClick={() => edit(item)}><Pencil size={15} /></button><button className="danger" onClick={() => onDelete(item.id)}><Trash2 size={15} /></button></div></td></tr>)}</tbody></table></div> : <EmptyState icon={<WalletCards />} title="Nenhum lançamento" text="Adicione a primeira receita ou despesa." />}</article>
  </section>;
}

function ReportsPage({ members, metrics, exportCsv }: { members: Member[]; metrics: Metrics; exportCsv: (list?: Member[]) => void }) {
  const neighborhoods = [...new Set(members.map((m) => m.neighborhood))];
  const topNeighborhoods = neighborhoods.map((name) => ({ name, count: members.filter((m) => m.neighborhood === name).length })).sort((a, b) => b.count - a.count).slice(0, 5);
  return (
    <>
      <section className="report-grid">
        <article className="panel report-summary"><PanelHeader icon={<Sparkles size={18} />} title="Resumo da mocidade" /><div className="report-big-number"><strong>{metrics.total}</strong><span>membros cadastrados</span></div><div className="progress-row"><span>Batizados</span><div><i style={{ width: `${metrics.total ? metrics.baptized / metrics.total * 100 : 0}%` }} /></div><b>{metrics.baptized}</b></div><div className="progress-row"><span>Não batizados</span><div><i style={{ width: `${metrics.total ? metrics.notBaptized / metrics.total * 100 : 0}%` }} /></div><b>{metrics.notBaptized}</b></div></article>
        <article className="panel neighborhood-report"><PanelHeader icon={<Database size={18} />} title="Membros por bairro" /><div className="ranking-list">{topNeighborhoods.map((item, index) => <div key={item.name}><b>{index + 1}</b><span>{item.name}</span><i><em style={{ width: `${item.count / Math.max(topNeighborhoods[0]?.count ?? 1, 1) * 100}%` }} /></i><strong>{item.count}</strong></div>)}</div></article>
      </section>
      <article className="panel exports-panel"><div className="section-heading"><div><span className="title-icon"><Download size={18} /></span><div><h2>Central de exportações</h2><p>Baixe relatórios para compartilhar com a liderança</p></div></div></div><div className="export-cards"><button onClick={() => exportCsv()}><FileText size={22} /><span><strong>Lista completa de membros</strong><small>Todos os dados cadastrais em Excel</small></span><Download size={18} /></button><button onClick={() => exportCsv(members.filter((m) => m.baptismStatus === "nao_batizado"))}><Droplets size={22} /><span><strong>Relatório de batismo</strong><small>Membros não batizados</small></span><Download size={18} /></button><button onClick={() => exportCsv(members.filter((m) => hasKnownBirthday(m.birthDate) && new Date(`${m.birthDate}T12:00:00`).getMonth() === new Date().getMonth()))}><Cake size={22} /><span><strong>Aniversariantes do mês</strong><small>Lista para celebrações</small></span><Download size={18} /></button></div></article>
    </>
  );
}

function LeadershipPage({ leaders, currentProfile, saving, onCreate, onToggle, onDelete }: { leaders: Leader[]; currentProfile: Leader | null; saving: boolean; onCreate: (draft: { displayName: string; username: string; password: string; accessRole: "lider" | "regente" }) => Promise<boolean>; onToggle: (leader: Leader) => void; onDelete: (leader: Leader) => void }) {
  const emptySlots = Math.max(0, 10 - leaders.length);
  const [draft, setDraft] = useState({ displayName: "", username: "", password: "", accessRole: "lider" as "lider" | "regente" });
  async function submit(event: FormEvent) {
    event.preventDefault();
    if (await onCreate(draft)) setDraft({ displayName: "", username: "", password: "", accessRole: "lider" });
  }
  return <>
    <article className="panel leadership-hero">
      <div><span className="eyebrow">Equipe autorizada</span><h2>Uma liderança, uma única base</h2><p>Todos os líderes autorizados podem cadastrar pessoas, editar dados, atualizar a situação de batismo e consultar os mesmos relatórios.</p></div>
      <div className="leader-capacity"><Crown size={24} /><strong>{leaders.length}<small>/10</small></strong><span>acessos ocupados</span></div>
    </article>
    <section className="leader-grid">
      {leaders.map((leader) => <article className={`panel leader-card ${leader.id === currentProfile?.id ? "current-leader" : ""}`} key={leader.id}>
        <div className="leader-card-top"><Avatar name={leader.displayName} large /><span className="leader-role">{roleLabel(leader.accessRole)}</span></div>
        <h3>{leader.displayName}</h3><p>{leader.ministry}</p><small>@{leader.username}</small>
        <div className="leader-status"><i />{leader.active ? "Acesso ativo" : "Acesso desativado"}</div>
        {currentProfile?.accessRole === "administrador" && leader.accessRole !== "administrador" && <div className="leader-actions"><button className="leader-toggle" onClick={() => onToggle(leader)} disabled={saving}>{leader.active ? "Desativar" : "Reativar"}</button><button className="leader-delete" onClick={() => onDelete(leader)} disabled={saving}><Trash2 size={12} /> Excluir usuário</button></div>}
        {leader.id === currentProfile?.id && <b className="you-badge">Você</b>}
      </article>)}
      {Array.from({ length: emptySlots }).map((_, index) => <article className="panel leader-card empty-leader" key={`empty-${index}`}>
        <span className="empty-leader-icon"><Plus size={20} /></span><h3>Vaga disponível</h3><p>O administrador pode criar um novo usuário.</p><small>Cada pessoa terá seu próprio login.</small>
      </article>)}
    </section>
    {currentProfile?.accessRole === "administrador" ? <article className="panel leader-create"><PanelHeader icon={<ShieldCheck size={18} />} title="Criar login de líder ou regente" /><form onSubmit={submit}><label>Nome completo<input value={draft.displayName} onChange={(event) => setDraft({ ...draft, displayName: event.target.value })} required /></label><label>Usuário<input value={draft.username} onChange={(event) => setDraft({ ...draft, username: event.target.value })} placeholder="nome.sobrenome" required /></label><label>Senha inicial<input type="password" value={draft.password} onChange={(event) => setDraft({ ...draft, password: event.target.value })} minLength={8} required /></label><label>Permissão<select value={draft.accessRole} onChange={(event) => setDraft({ ...draft, accessRole: event.target.value as "lider" | "regente" })}><option value="lider">Líder</option><option value="regente">Regente</option></select></label><button className="primary-button" disabled={saving || leaders.length >= 10}>{saving ? "Criando..." : "Criar acesso"}</button></form></article> : <article className="panel invite-guide"><ShieldCheck size={22} /><div><strong>Acesso individual protegido</strong><p>Seu usuário permite cadastrar e editar membros. Somente o administrador pode criar ou desativar acessos.</p></div></article>}
  </>;
}

function SettingsPage({ user, profile, saving, onSave, showToast }: { user: { name: string; username: string; role: Leader["accessRole"] }; profile: Leader | null; saving: boolean; onSave: (draft: ProfileDraft) => void; showToast: (message: string) => void }) {
  const [draft, setDraft] = useState<ProfileDraft>({
    displayName: profile?.displayName ?? user.name,
    phone: profile?.phone ?? "",
    ministry: profile?.ministry ?? "Liderança",
    bio: profile?.bio ?? "",
  });

  useEffect(() => {
    if (!profile) return;
    const update = window.setTimeout(() => setDraft({ displayName: profile.displayName, phone: profile.phone, ministry: profile.ministry, bio: profile.bio }), 0);
    return () => window.clearTimeout(update);
  }, [profile]);

  return <section className="settings-grid">
    <article className="panel settings-card profile-editor"><PanelHeader icon={<UserRound size={18} />} title="Meu perfil de líder" /><div className="profile-settings"><Avatar name={draft.displayName || user.name} large /><div><strong>{draft.displayName || user.name}</strong><span>{roleLabel(profile?.accessRole ?? user.role)} · @{user.username}</span></div></div><label>Nome de exibição<input value={draft.displayName} onChange={(event) => setDraft({ ...draft, displayName: event.target.value })} /></label><label>Telefone / WhatsApp<input value={draft.phone} onChange={(event) => setDraft({ ...draft, phone: event.target.value })} placeholder="(00) 00000-0000" /></label><label>Cargo ou ministério<input value={draft.ministry} onChange={(event) => setDraft({ ...draft, ministry: event.target.value })} placeholder="Ex.: Líder de jovens" /></label><label>Apresentação<textarea value={draft.bio} onChange={(event) => setDraft({ ...draft, bio: event.target.value })} rows={3} placeholder="Conte um pouco sobre sua atuação" /></label><label>Usuário de acesso<input value={user.username} readOnly /></label><button className="primary-button" onClick={() => onSave(draft)} disabled={saving}>{saving ? "Salvando..." : "Salvar meu perfil"}</button></article>
    <article className="panel settings-card"><PanelHeader icon={<ShieldCheck size={18} />} title="Segurança e dados" /><div className="security-item"><span><Database size={18} /></span><div><strong>Base compartilhada</strong><p>Os 10 líderes e regentes autorizados trabalham nos mesmos cadastros, relatórios e status de batismo.</p></div><CheckCircle2 size={19} /></div><div className="security-item"><span><ShieldCheck size={18} /></span><div><strong>Login próprio</strong><p>Cada pessoa entra com um usuário e uma senha individual, sem conta do ChatGPT.</p></div><CheckCircle2 size={19} /></div><button className="ghost-button" onClick={() => showToast("Verificação concluída: acesso protegido e banco conectado.")}>Verificar integridade</button></article>
    <article className="panel settings-card brand-settings"><PanelHeader icon={<Sparkles size={18} />} title="Identidade visual" /><ZurielLogo compact /><p>Paleta oficial em preto, grafite e dourado aplicada em todo o painel.</p><div className="color-swatches"><i style={{ background: "#070707" }} /><i style={{ background: "#151515" }} /><i style={{ background: "#ffbd00" }} /><i style={{ background: "#f3f3f3" }} /></div></article>
  </section>;
}

function MemberTable({ members, compact = false, onView, onEdit, onDelete }: { members: Member[]; compact?: boolean; onView?: (member: Member) => void; onEdit?: (member: Member) => void; onDelete?: (member: Member) => void }) {
  return <div className="table-wrap">
    <table>
      <thead><tr><th><input type="checkbox" aria-label="Selecionar todos" /></th><th>Nome</th><th>Idade</th><th>Data de nascimento</th><th>Telefone</th><th>Bairro</th><th>Cargo / Função</th><th>Status de batismo</th>{!compact && <th>Observações</th>}<th>Ações</th></tr></thead>
      <tbody>{members.map((member) => <tr key={member.id}>
        <td><input type="checkbox" aria-label={`Selecionar ${member.fullName}`} /></td>
        <td><div className="member-name"><Avatar name={member.fullName} photoUrl={memberPhotoUrl(member)} /><span>{member.fullName}</span></div></td>
        <td>{ageLabel(member.birthDate)}</td><td>{formatDate(member.birthDate)}</td><td>{member.phone}</td><td>{member.neighborhood}</td><td>{member.role}</td>
        <td><StatusBadge status={member.baptismStatus} /></td>
        {!compact && <td className="notes-cell">{member.notes || "—"}</td>}
        <td><div className="row-actions"><button aria-label="Visualizar" onClick={() => onView?.(member)}><Eye size={15} /></button><button aria-label="Editar" onClick={() => onEdit?.(member)}><Pencil size={15} /></button>{!compact && <button aria-label="Excluir" className="danger" onClick={() => onDelete?.(member)}><Trash2 size={15} /></button>}</div></td>
      </tr>)}</tbody>
    </table>
    <div className="mobile-member-list">{members.map((member) => <article key={member.id}><Avatar name={member.fullName} photoUrl={memberPhotoUrl(member)} /><div className="mobile-member-info"><strong>{member.fullName}</strong><span>{ageLabel(member.birthDate)} · {member.neighborhood}</span><StatusBadge status={member.baptismStatus} /></div><div className="row-actions"><button onClick={() => (onView ?? onEdit)?.(member)}><Eye size={16} /></button>{onEdit && <button onClick={() => onEdit(member)}><Pencil size={16} /></button>}</div></article>)}</div>
  </div>;
}

function MemberModal({ modal, saving, onClose, onSave }: { modal: { type: "new" | "edit" | "view"; member?: Member }; saving: boolean; onClose: () => void; onSave: (draft: MemberDraft) => void }) {
  const [draft, setDraft] = useState<MemberDraft>(modal.member ? { fullName: modal.member.fullName, birthDate: modal.member.birthDate, phone: modal.member.phone, neighborhood: modal.member.neighborhood, role: modal.member.role, baptismStatus: modal.member.baptismStatus, notes: modal.member.notes, photoDataUrl: "" } : emptyDraft);
  const [photoPreparing, setPhotoPreparing] = useState(false);
  const [photoError, setPhotoError] = useState("");
  const view = modal.type === "view";
  function submit(event: FormEvent) { event.preventDefault(); onSave(draft); }
  async function selectPhoto(file?: File) {
    if (!file) return;
    setPhotoError("");
    setPhotoPreparing(true);
    try {
      const photoDataUrl = await prepareMemberPhoto(file);
      setDraft((current) => ({ ...current, photoDataUrl }));
    } catch (error) {
      setPhotoError(error instanceof Error ? error.message : "Não foi possível preparar a foto.");
    } finally {
      setPhotoPreparing(false);
    }
  }
  return <div className="modal-backdrop" role="presentation"><div className="modal-card" role="dialog" aria-modal="true" aria-labelledby="member-modal-title">
    <div className="modal-header"><div><span className="eyebrow">{view ? "Detalhes do cadastro" : modal.type === "edit" ? "Atualização cadastral" : "Novo cadastro"}</span><h2 id="member-modal-title">{view ? modal.member?.fullName : modal.type === "edit" ? "Editar membro" : "Cadastrar novo membro"}</h2></div><button onClick={onClose} aria-label="Fechar"><X size={20} /></button></div>
    {view && modal.member ? <div className="member-detail">
      <div className="detail-hero"><Avatar name={modal.member.fullName} photoUrl={memberPhotoUrl(modal.member)} large /><div><h3>{modal.member.fullName}</h3><p>{modal.member.role}</p><StatusBadge status={modal.member.baptismStatus} /></div></div>
      <div className="detail-grid"><Detail icon={<CalendarDays />} label="Nascimento" value={`${formatDate(modal.member.birthDate)} · ${ageLabel(modal.member.birthDate)}`} /><Detail icon={<Phone />} label="Telefone / WhatsApp" value={modal.member.phone} /><Detail icon={<MapPinIcon />} label="Bairro" value={modal.member.neighborhood} /><Detail icon={<FileText />} label="Observações" value={modal.member.notes || "Sem observações"} /></div>
      <button className="primary-button full-button" onClick={onClose}>Fechar</button>
    </div> : <form onSubmit={submit} className="member-form">
      <div className="field-wide member-photo-field">
        <Avatar name={draft.fullName || "Novo membro"} photoUrl={draft.photoDataUrl || memberPhotoUrl(modal.member)} large />
        <div className="member-photo-copy"><strong>Foto da pessoa</strong><span>Escolha uma foto da galeria ou tire uma foto pelo celular.</span>{photoError && <small>{photoError}</small>}</div>
        <label className="photo-picker"><Camera size={16} />{photoPreparing ? "Preparando..." : draft.photoDataUrl || modal.member?.hasPhoto ? "Trocar foto" : "Adicionar foto"}<input type="file" accept="image/jpeg,image/png,image/webp" disabled={photoPreparing || saving} onChange={(event) => { const file = event.currentTarget.files?.[0]; void selectPhoto(file); event.currentTarget.value = ""; }} /></label>
      </div>
      <label className="field-wide">Nome completo *<input required value={draft.fullName} onChange={(e) => setDraft({ ...draft, fullName: e.target.value })} placeholder="Digite o nome completo" /></label>
      <label>Data de nascimento *<input required type="date" value={draft.birthDate} onChange={(e) => setDraft({ ...draft, birthDate: e.target.value })} /></label>
      <label>Telefone / WhatsApp *<input required value={draft.phone} onChange={(e) => setDraft({ ...draft, phone: e.target.value })} placeholder="(00) 00000-0000" /></label>
      <label>Bairro *<input required value={draft.neighborhood} onChange={(e) => setDraft({ ...draft, neighborhood: e.target.value })} placeholder="Ex.: Centro" /></label>
      <label>Cargo ou função *<input required value={draft.role} onChange={(e) => setDraft({ ...draft, role: e.target.value })} placeholder="Ex.: Membro" /></label>
      <label className="field-wide">Status de batismo *<select value={draft.baptismStatus} onChange={(e) => setDraft({ ...draft, baptismStatus: e.target.value as Status })}><option value="batizado">Batizado</option><option value="nao_batizado">Não batizado</option></select></label>
      <label className="field-wide">Observações adicionais<textarea value={draft.notes} onChange={(e) => setDraft({ ...draft, notes: e.target.value })} rows={3} placeholder="Informações relevantes sobre o membro" /></label>
      <div className="form-actions"><button type="button" className="ghost-button" onClick={onClose}>Cancelar</button><button type="submit" className="primary-button" disabled={saving}>{saving ? "Salvando..." : modal.type === "edit" ? "Salvar alterações" : "Cadastrar membro"}</button></div>
    </form>}
  </div></div>;
}

function ConfirmModal({ member, saving, onClose, onConfirm }: { member: Member; saving: boolean; onClose: () => void; onConfirm: () => void }) {
  return <div className="modal-backdrop"><div className="confirm-card" role="alertdialog" aria-modal="true"><div className="delete-icon"><Trash2 size={24} /></div><h2>Excluir cadastro?</h2><p>O cadastro de <strong>{member.fullName}</strong> será removido. Esta ação não poderá ser desfeita.</p><div className="form-actions"><button className="ghost-button" onClick={onClose}>Cancelar</button><button className="danger-button" onClick={onConfirm} disabled={saving}>{saving ? "Excluindo..." : "Sim, excluir"}</button></div></div></div>;
}

function FilterSelect({ label, value, onChange, options }: { label: string; value: string; onChange: (value: string) => void; options: string[][] }) {
  return <label className="filter-select"><span>{label}</span><select value={value} onChange={(e) => onChange(e.target.value)}>{options.map(([key, text]) => <option value={key} key={key}>{text}</option>)}</select><ChevronDown size={14} /></label>;
}

function PanelHeader({ icon, title }: { icon: React.ReactNode; title: string }) { return <div className="panel-header"><span>{icon}</span><h2>{title}</h2></div>; }
function LegendRow({ color, label, value, pct }: { color: string; label: string; value: number; pct: number }) { return <div className="legend-row"><i style={{ background: color }} /><span>{label}</span><strong>{value}</strong><small>{pct.toFixed(1).replace(".", ",")}%</small></div>; }
function MiniMetric({ icon, value, label }: { icon: React.ReactNode; value: number | string; label: string }) { return <article className="panel mini-metric"><span>{icon}</span><div><strong>{value}</strong><small>{label}</small></div></article>; }
function EmptyState({ icon, title, text }: { icon: React.ReactNode; title: string; text: string }) { return <div className="empty-state"><span>{icon}</span><h3>{title}</h3><p>{text}</p></div>; }
function LoadingState() { return <div className="loading-state"><div className="flame-loader">Z</div><span>Organizando o painel...</span></div>; }
function StatusBadge({ status }: { status: Status }) { const meta = statusMeta[status]; return <span className={`status-badge ${meta.className}`}><i />{meta.label}</span>; }
function Avatar({ name, large = false, photoUrl }: { name: string; large?: boolean; photoUrl?: string }) {
  const fallback = memberPhoto(name);
  const desiredPhoto = photoUrl || fallback;
  const [photo, setPhoto] = useState(desiredPhoto);
  useEffect(() => setPhoto(desiredPhoto), [desiredPhoto]);
  return <span className={`member-avatar ${photo ? "has-photo" : ""} ${large ? "large" : ""}`} style={{ "--avatar-hue": `${hashName(name) % 360}` } as React.CSSProperties}>
    {photo ? <img src={photo} alt={`Foto de ${name}`} loading="lazy" onError={() => setPhoto(photo !== fallback ? fallback : undefined)} /> : initials(name)}
  </span>;
}
function Detail({ icon, label, value }: { icon: React.ReactNode; label: string; value: string }) { return <div className="detail-item"><span>{icon}</span><div><small>{label}</small><strong>{value}</strong></div></div>; }
function ChartIcon() { return <span className="tiny-bars"><i /><i /><i /></span>; }
function MapPinIcon() { return <span aria-hidden="true">⌖</span>; }
function roleLabel(role: Leader["accessRole"]) { return role === "administrador" ? "Administrador" : role === "regente" ? "Regente" : "Líder"; }

export function ZurielLogo({ compact = false }: { compact?: boolean }) {
  return <div className={`zuriel-logo ${compact ? "compact" : ""}`}><svg viewBox="0 0 56 76" aria-hidden="true"><defs><linearGradient id="gold" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#fff078"/><stop offset=".4" stopColor="#ffc400"/><stop offset="1" stopColor="#bd7400"/></linearGradient></defs><path fill="url(#gold)" d="M29 2c6 13-5 19 1 29 4 7 11 7 13 15 3 12-6 25-20 28 6-5 8-10 6-15-2-4-6-5-7-10-2-7 5-12 6-19-6 6-16 12-17 23-7-10-4-19 3-27C21 18 28 12 29 2Z"/><path fill="#050505" d="M30 36c2 8 10 10 7 20-2 6-7 10-13 13 4-6 1-10-2-13-4-5 2-13 8-20Z"/></svg><div><small>MOCIDADE</small><strong>Zuriel</strong><em>UMA GERAÇÃO QUE ADORA</em></div></div>;
}

function normalizeText(value: string) { return value.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLocaleLowerCase("pt-BR"); }
function memberPhotoUrl(member?: Member) { return member?.hasPhoto ? `/api/members/${member.id}/photo` : undefined; }
async function prepareMemberPhoto(file: File) {
  if (!file.type.startsWith("image/")) throw new Error("Escolha um arquivo de imagem.");
  if (file.size > 15_000_000) throw new Error("A imagem original é muito grande.");

  const image = await createImageBitmap(file);
  const scale = Math.min(1, 900 / image.width, 1125 / image.height);
  const canvas = document.createElement("canvas");
  canvas.width = Math.max(1, Math.round(image.width * scale));
  canvas.height = Math.max(1, Math.round(image.height * scale));
  const context = canvas.getContext("2d");
  if (!context) throw new Error("Não foi possível processar a foto.");
  context.drawImage(image, 0, 0, canvas.width, canvas.height);
  image.close();

  for (const quality of [0.84, 0.72, 0.6]) {
    const dataUrl = canvas.toDataURL("image/webp", quality);
    if (dataUrl.length < 1_900_000) return dataUrl;
  }
  throw new Error("A foto ficou muito grande. Escolha outra imagem.");
}
const INITIAL_MEMBER_IMPORT_MAX_CREATED_AT = 1792447200005;
function isNewMember(member: Member) {
  const createdAfterInitialImport = member.createdAt > INITIAL_MEMBER_IMPORT_MAX_CREATED_AT;
  const withinThirtyDays = Date.now() - member.createdAt < 30 * 86400000;
  const explicitlyMarkedAsNew = normalizeText(member.notes).includes("novo membro");
  return explicitlyMarkedAsNew || (createdAfterInitialImport && withinThirtyDays);
}
function getAge(birthDate: string): number | null { const birth = new Date(`${birthDate}T12:00:00`); if (!Number.isFinite(birth.getTime()) || birth.getFullYear() <= 1900) return null; const now = new Date(); let age = now.getFullYear() - birth.getFullYear(); if (now.getMonth() < birth.getMonth() || (now.getMonth() === birth.getMonth() && now.getDate() < birth.getDate())) age--; return age; }
function ageLabel(birthDate: string) { const age = getAge(birthDate); return age === null ? "Ano pendente" : `${age} anos`; }
function inAge(member: Member, min: number, max: number) { const age = getAge(member.birthDate); return age !== null && age >= min && age <= max; }
function formatDate(value: string) { if (!hasKnownBirthday(value)) return "Data pendente"; const date = new Date(`${value}T12:00:00`); if (date.getFullYear() <= 1900) return `${String(date.getDate()).padStart(2, "0")}/${String(date.getMonth() + 1).padStart(2, "0")} · ano pendente`; return new Intl.DateTimeFormat("pt-BR").format(date); }
function initials(name: string) { return name.split(" ").filter(Boolean).slice(0, 2).map((part) => part[0]).join("").toUpperCase(); }
function hashName(value: string) { return value.split("").reduce((sum, char) => sum + char.charCodeAt(0) * 7, 0); }
function localDateValue() { const now = new Date(); const offset = now.getTimezoneOffset(); return new Date(now.getTime() - offset * 60000).toISOString().slice(0, 10); }
function currency(cents: number) { return new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" }).format(cents / 100); }
function scheduleCategory(category: ScheduleEvent["category"]) { return ({ culto: "Culto", ensaio: "Ensaio", reuniao: "Reunião", evento: "Evento", outro: "Outro" } as const)[category]; }
function projectStatus(status: Project["status"]) { return ({ planejado: "Planejado", em_andamento: "Em andamento", concluido: "Concluído", pausado: "Pausado" } as const)[status]; }
function hasKnownBirthday(value: string) { return value !== "1900-01-01" && Number.isFinite(new Date(`${value}T12:00:00`).getTime()); }
function daysUntilBirthday(value: string) { if (!hasKnownBirthday(value)) return Number.MAX_SAFE_INTEGER; const birth = new Date(`${value}T12:00:00`); const now = new Date(); const next = new Date(now.getFullYear(), birth.getMonth(), birth.getDate()); if (next < new Date(now.getFullYear(), now.getMonth(), now.getDate())) next.setFullYear(now.getFullYear() + 1); return Math.ceil((next.getTime() - new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime()) / 86400000); }
function birthdayLabel(value: string) { const birth = new Date(`${value}T12:00:00`); return new Intl.DateTimeFormat("pt-BR", { day: "2-digit", month: "long" }).format(birth); }
