import React, { useState, useEffect, useMemo, useRef } from "react";
import {
  ChevronLeft,
  Plus,
  Search,
  Camera,
  FileText,
  Check,
  Settings,
  X,
  Download,
  Building2,
  Receipt,
  ClipboardList,
  Truck,
  BadgeCheck,
  Trash2,
} from "lucide-react";
import { supabase, STORAGE_BUCKET } from "./supabaseClient";

// ---------- utils ----------

function formatDate(d) {
  if (!d) return "";
  const [y, m, day] = d.split("-");
  return `${day}.${m}.${y}`;
}
function todayISO() {
  return new Date().toISOString().slice(0, 10);
}

// Compress an image to keep uploads small & fast on mobile networks.
// PDFs are uploaded as-is.
function compressIfImage(file, maxDim = 1600, quality = 0.75) {
  return new Promise((resolve, reject) => {
    if (file.type === "application/pdf") {
      resolve({ blob: file, type: "pdf", ext: "pdf" });
      return;
    }
    const img = new window.Image();
    const reader = new FileReader();
    reader.onload = (e) => {
      img.onload = () => {
        let { width, height } = img;
        if (width > height && width > maxDim) {
          height = Math.round((height * maxDim) / width);
          width = maxDim;
        } else if (height > maxDim) {
          width = Math.round((width * maxDim) / height);
          height = maxDim;
        }
        const canvas = document.createElement("canvas");
        canvas.width = width;
        canvas.height = height;
        canvas.getContext("2d").drawImage(img, 0, 0, width, height);
        canvas.toBlob(
          (blob) => resolve({ blob, type: "image", ext: "jpg" }),
          "image/jpeg",
          quality
        );
      };
      img.onerror = reject;
      img.src = e.target.result;
    };
    reader.onerror = reject;
    reader.readAsDataURL(file);
  });
}

async function uploadDoc(file) {
  const { blob, type, ext } = await compressIfImage(file);
  const path = `${crypto.randomUUID()}.${ext}`;
  const { error } = await supabase.storage.from(STORAGE_BUCKET).upload(path, blob, {
    contentType: type === "pdf" ? "application/pdf" : "image/jpeg",
  });
  if (error) throw error;
  const { data } = supabase.storage.from(STORAGE_BUCKET).getPublicUrl(path);
  return { url: data.publicUrl, type };
}

// ---------- design (identical visual system to the prototype) ----------

const styleSheet = `
  :root {
    --ink: #1C232B; --ink-soft: #4B5560; --paper: #F6F7F8; --paper-raised: #FFFFFF;
    --line: #DCE1E6; --blueprint: #1E3A5F; --blueprint-2: #2E5C8A;
    --safety: #FF6B35; --safety-deep: #E2551F; --good: #2E9E5B;
    --mono: 'JetBrains Mono', 'SF Mono', Consolas, monospace;
  }
  * { box-sizing: border-box; }
  html, body, #root { height: 100%; margin: 0; }
  .app-root { font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; background: var(--paper); color: var(--ink); min-height: 100vh; display: flex; flex-direction: column; }
  .stamp-track { display: flex; align-items: center; gap: 6px; padding: 14px 20px 10px; background: var(--paper); }
  .stamp { width: 26px; height: 26px; border-radius: 50%; border: 2px solid var(--line); display: flex; align-items: center; justify-content: center; font-family: var(--mono); font-size: 11px; font-weight: 700; color: var(--ink-soft); flex-shrink: 0; transition: all .2s; }
  .stamp.done { border-color: var(--good); color: var(--good); background: #EAF7EF; }
  .stamp.active { border-color: var(--safety); color: var(--safety-deep); background: #FFF1EA; transform: scale(1.12); }
  .stamp-line { flex: 1; height: 2px; background: var(--line); }
  .stamp-line.done { background: var(--good); }
  .topbar { display: flex; align-items: center; justify-content: space-between; padding: 16px 20px 4px; }
  .topbar-title { font-weight: 800; font-size: 15px; letter-spacing: 0.02em; color: var(--ink-soft); text-transform: uppercase; }
  .icon-btn { width: 40px; height: 40px; border-radius: 12px; border: 1.5px solid var(--line); background: var(--paper-raised); display: flex; align-items: center; justify-content: center; color: var(--ink); cursor: pointer; }
  .icon-btn:active { transform: scale(0.95); }
  .screen { flex: 1; padding: 8px 20px 28px; display: flex; flex-direction: column; max-width: 520px; margin: 0 auto; width: 100%; }
  .h1 { font-size: 26px; font-weight: 800; letter-spacing: -0.01em; margin: 8px 0 4px; color: var(--ink); }
  .sub { color: var(--ink-soft); font-size: 14px; margin-bottom: 20px; }
  .card-btn { width: 100%; text-align: left; background: var(--paper-raised); border: 1.5px solid var(--line); border-radius: 16px; padding: 18px; margin-bottom: 10px; display: flex; align-items: center; gap: 14px; cursor: pointer; transition: border-color .15s, transform .1s; }
  .card-btn:active { transform: scale(0.98); border-color: var(--safety); }
  .card-icon { width: 44px; height: 44px; border-radius: 12px; background: var(--blueprint); color: white; display: flex; align-items: center; justify-content: center; flex-shrink: 0; }
  .card-title { font-weight: 700; font-size: 16px; color: var(--ink); }
  .card-sub { font-size: 12.5px; color: var(--ink-soft); font-family: var(--mono); margin-top: 2px; }
  .field { margin-bottom: 16px; }
  .field label { display: block; font-size: 12.5px; font-weight: 700; color: var(--ink-soft); text-transform: uppercase; letter-spacing: 0.04em; margin-bottom: 6px; }
  .field input, .field select { width: 100%; padding: 14px 16px; border-radius: 12px; border: 1.5px solid var(--line); background: var(--paper-raised); font-size: 16px; color: var(--ink); font-family: inherit; }
  .field input:focus, .field select:focus { outline: none; border-color: var(--blueprint-2); }
  .btn-primary { background: var(--safety); color: white; border: none; border-radius: 14px; padding: 16px 20px; font-size: 16px; font-weight: 700; display: flex; align-items: center; justify-content: center; gap: 8px; cursor: pointer; width: 100%; }
  .btn-primary:active { background: var(--safety-deep); }
  .btn-primary:disabled { background: #C9CDD2; cursor: not-allowed; }
  .btn-secondary { background: transparent; color: var(--ink); border: 1.5px solid var(--line); border-radius: 14px; padding: 14px 20px; font-size: 15px; font-weight: 700; display: flex; align-items: center; justify-content: center; gap: 8px; cursor: pointer; width: 100%; }
  .btn-ghost { background: transparent; border: none; color: var(--blueprint-2); font-weight: 700; font-size: 14px; padding: 10px; cursor: pointer; }
  .search-wrap { position: relative; margin-bottom: 10px; }
  .search-wrap svg { position: absolute; left: 14px; top: 50%; transform: translateY(-50%); color: var(--ink-soft); }
  .search-wrap input { padding-left: 42px !important; }
  .file-drop { border: 2px dashed var(--line); border-radius: 16px; padding: 24px; text-align: center; background: var(--paper-raised); margin-bottom: 16px; cursor: pointer; }
  .file-drop.has-file { border-style: solid; border-color: var(--good); background: #EAF7EF; }
  .file-drop input { display: none; }
  .preview-thumb { max-width: 100%; max-height: 160px; border-radius: 10px; margin-top: 10px; }
  .doc-row { display: flex; align-items: center; gap: 10px; background: var(--paper-raised); border: 1.5px solid var(--line); border-radius: 12px; padding: 12px 14px; margin-bottom: 8px; }
  .doc-row .meta { flex: 1; min-width: 0; }
  .doc-row .name { font-weight: 700; font-size: 14px; }
  .doc-row .sub { margin: 0; font-size: 12px; font-family: var(--mono); }
  .footer-bar { margin-top: auto; padding-top: 16px; display: flex; flex-direction: column; gap: 10px; }
  .toast { position: fixed; bottom: 24px; left: 20px; right: 20px; max-width: 480px; margin: 0 auto; background: var(--ink); color: white; padding: 14px 18px; border-radius: 12px; font-size: 14px; font-weight: 600; display: flex; align-items: center; gap: 10px; box-shadow: 0 8px 24px rgba(0,0,0,0.2); z-index: 50; }
  .admin-root { background: var(--blueprint); min-height: 100vh; color: white; }
  .admin-topbar { display: flex; align-items: center; justify-content: space-between; padding: 18px 20px; max-width: 900px; margin: 0 auto; }
  .admin-tabs { display: flex; gap: 8px; padding: 0 20px 16px; max-width: 900px; margin: 0 auto; }
  .admin-tab { padding: 8px 16px; border-radius: 999px; font-size: 13px; font-weight: 700; background: rgba(255,255,255,0.08); color: rgba(255,255,255,0.7); cursor: pointer; border: 1px solid rgba(255,255,255,0.15); }
  .admin-tab.active { background: var(--safety); color: white; border-color: var(--safety); }
  .admin-panel { background: var(--paper); border-radius: 20px 20px 0 0; flex: 1; padding: 20px; color: var(--ink); max-width: 900px; margin: 0 auto; width: 100%; }
  .table-wrap { overflow-x: auto; border: 1.5px solid var(--line); border-radius: 12px; }
  table { border-collapse: collapse; width: 100%; font-size: 13px; }
  th { background: #EEF1F3; text-align: left; padding: 10px 12px; font-size: 11px; text-transform: uppercase; letter-spacing: 0.03em; color: var(--ink-soft); white-space: nowrap; }
  td { padding: 10px 12px; border-top: 1px solid var(--line); vertical-align: top; }
  .pill { display: inline-block; padding: 2px 8px; border-radius: 999px; background: #EAF7EF; color: var(--good); font-size: 11px; font-weight: 700; font-family: var(--mono); margin: 1px 2px; }
  .pill.warn { background: #FFF1EA; color: var(--safety-deep); }
  a.pill-link { text-decoration: none; }
`;

export default function App() {
  const [mode, setMode] = useState("worker");
  const [step, setStep] = useState("home");
  const [toast, setToast] = useState(null);
  const [configError, setConfigError] = useState(false);

  const [projects, setProjects] = useState([]);
  const [invoices, setInvoices] = useState([]);
  const [loading, setLoading] = useState(true);

  const [draft, setDraft] = useState({
    projectId: null,
    invoiceId: null,
    invoiceNumber: "",
    invoiceDate: todayISO(),
    upd: null,
    delivery: null,
    certs: [],
  });

  useEffect(() => {
    if (!import.meta.env.VITE_SUPABASE_URL || !import.meta.env.VITE_SUPABASE_ANON_KEY) {
      setConfigError(true);
      setLoading(false);
      return;
    }
    loadAll();
  }, []);

  async function loadAll() {
    setLoading(true);
    const [{ data: p }, { data: inv }] = await Promise.all([
      supabase.from("projects").select("*").order("created_at"),
      supabase.from("invoices").select("*").order("created_at", { ascending: false }),
    ]);
    setProjects(p || []);
    setInvoices(inv || []);
    setLoading(false);
  }

  function showToast(msg) {
    setToast(msg);
    setTimeout(() => setToast(null), 2200);
  }

  function resetDraft() {
    setDraft({
      projectId: null,
      invoiceId: null,
      invoiceNumber: "",
      invoiceDate: todayISO(),
      upd: null,
      delivery: null,
      certs: [],
    });
  }

  if (configError) {
    return (
      <div className="app-root" style={{ padding: 30, alignItems: "center", justifyContent: "center", textAlign: "center" }}>
        <style>{styleSheet}</style>
        <div>
          <div style={{ fontWeight: 800, fontSize: 18, marginBottom: 8 }}>Не настроен Supabase</div>
          <div style={{ color: "var(--ink-soft)", fontSize: 14 }}>
            Добавьте переменные окружения VITE_SUPABASE_URL и VITE_SUPABASE_ANON_KEY
            (в настройках проекта на Vercel/Netlify) — см. README.md
          </div>
        </div>
      </div>
    );
  }

  if (loading) {
    return (
      <div className="app-root" style={{ alignItems: "center", justifyContent: "center" }}>
        <style>{styleSheet}</style>
        <div style={{ color: "var(--ink-soft)", fontWeight: 600 }}>Загрузка…</div>
      </div>
    );
  }

  if (mode === "admin") {
    return (
      <AdminPanel
        projects={projects}
        invoices={invoices}
        onClose={() => { setMode("worker"); loadAll(); }}
        onProjectsChange={loadAll}
        showToast={showToast}
      />
    );
  }

  return (
    <div className="app-root">
      <style>{styleSheet}</style>

      {step === "home" && <HomeScreen onStart={() => setStep("project")} onAdmin={() => setMode("admin")} />}
      {step !== "home" && step !== "done" && <StepProgress step={step} />}

      {step === "project" && (
        <ProjectStep
          projects={projects}
          onBack={() => setStep("home")}
          onSelect={(p) => { setDraft((d) => ({ ...d, projectId: p.id })); setStep("invoice"); }}
        />
      )}

      {step === "invoice" && (
        <InvoiceStep
          project={projects.find((p) => p.id === draft.projectId)}
          invoices={invoices.filter((i) => i.project_id === draft.projectId)}
          onBack={() => setStep("project")}
          onNext={async (invoiceId, number, date, isNew) => {
            if (isNew) {
              const { data, error } = await supabase
                .from("invoices")
                .insert({ project_id: draft.projectId, number, date })
                .select()
                .single();
              if (error) { showToast("Ошибка создания счёта"); return; }
              setInvoices((prev) => [data, ...prev]);
              invoiceId = data.id;
            }
            setDraft((d) => ({ ...d, invoiceId, invoiceNumber: number, invoiceDate: date }));
            setStep("upd");
          }}
        />
      )}

      {step === "upd" && (
        <DocStep
          title="УПД"
          onBack={() => setStep("invoice")}
          onNext={async ({ number, date, file }) => {
            let fileMeta = null;
            if (file) {
              try {
                fileMeta = await uploadDoc(file);
              } catch {
                showToast("Ошибка загрузки файла");
                return;
              }
            }
            await supabase.from("upd_docs").insert({
              invoice_id: draft.invoiceId, number, date,
              file_url: fileMeta?.url || null, file_type: fileMeta?.type || null,
            });
            setStep("delivery");
          }}
          onSkip={() => setStep("delivery")}
        />
      )}

      {step === "delivery" && (
        <DocStep
          title="Накладная"
          onBack={() => setStep("upd")}
          onNext={async ({ number, date, file }) => {
            let fileMeta = null;
            if (file) {
              try {
                fileMeta = await uploadDoc(file);
              } catch {
                showToast("Ошибка загрузки файла");
                return;
              }
            }
            await supabase.from("delivery_docs").insert({
              invoice_id: draft.invoiceId, number, date,
              file_url: fileMeta?.url || null, file_type: fileMeta?.type || null,
            });
            setStep("certs");
          }}
          onSkip={() => setStep("certs")}
        />
      )}

      {step === "certs" && (
        <CertsStep
          invoiceId={draft.invoiceId}
          onBack={() => setStep("delivery")}
          onFinish={() => setStep("done")}
          showToast={showToast}
        />
      )}

      {step === "done" && (
        <DoneScreen
          project={projects.find((p) => p.id === draft.projectId)}
          invoiceNumber={draft.invoiceNumber}
          onHome={() => { resetDraft(); setStep("home"); }}
          onAddAnother={() => {
            const keepProject = draft.projectId;
            resetDraft();
            setDraft((d) => ({ ...d, projectId: keepProject }));
            setStep("invoice");
          }}
        />
      )}

      {toast && <div className="toast"><Check size={16} color="#8CF0A8" />{toast}</div>}
    </div>
  );
}

function StepProgress({ step }) {
  const order = ["project", "invoice", "upd", "delivery", "certs"];
  const idx = order.indexOf(step);
  return (
    <div className="stamp-track">
      {order.map((s, i) => (
        <React.Fragment key={s}>
          <div className={`stamp ${i < idx ? "done" : i === idx ? "active" : ""}`}>{i < idx ? <Check size={13} /> : i + 1}</div>
          {i < order.length - 1 && <div className={`stamp-line ${i < idx ? "done" : ""}`} />}
        </React.Fragment>
      ))}
    </div>
  );
}

function HomeScreen({ onStart, onAdmin }) {
  return (
    <div className="screen" style={{ justifyContent: "space-between" }}>
      <div className="topbar">
        <div className="topbar-title">Учёт поставок</div>
        <div className="icon-btn" onClick={onAdmin}><Settings size={18} /></div>
      </div>
      <div style={{ flex: 1, display: "flex", flexDirection: "column", justifyContent: "center", alignItems: "center", textAlign: "center", gap: 6 }}>
        <div style={{ width: 88, height: 88, borderRadius: 24, background: "var(--blueprint)", display: "flex", alignItems: "center", justifyContent: "center", marginBottom: 18 }}>
          <ClipboardList size={40} color="var(--safety)" />
        </div>
        <div className="h1" style={{ margin: 0 }}>Приёмка материалов</div>
        <div className="sub" style={{ maxWidth: 260 }}>Внесите счёт, УПД, накладную и паспорт за одну минуту</div>
      </div>
      <div className="footer-bar" style={{ marginTop: 0 }}>
        <button className="btn-primary" onClick={onStart}>Начать приёмку <Plus size={18} /></button>
      </div>
    </div>
  );
}

function ProjectStep({ projects, onBack, onSelect }) {
  const active = projects.filter((p) => p.active !== false);
  return (
    <div className="screen">
      <div className="topbar" style={{ padding: 0, marginBottom: 4 }}>
        <div className="icon-btn" onClick={onBack}><ChevronLeft size={18} /></div>
      </div>
      <div className="h1">Выберите объект</div>
      <div className="sub">С каким проектом сейчас работаете?</div>
      {active.length === 0 && (
        <div style={{ color: "var(--ink-soft)", padding: 20, textAlign: "center" }}>
          Пока нет добавленных объектов.<br />Попросите администратора добавить их через шестерёнку на главном экране.
        </div>
      )}
      {active.map((p) => (
        <div className="card-btn" key={p.id} onClick={() => onSelect(p)}>
          <div className="card-icon"><Building2 size={20} /></div>
          <div>
            <div className="card-title">{p.name}</div>
            {p.address && <div className="card-sub">{p.address}</div>}
          </div>
        </div>
      ))}
    </div>
  );
}

function InvoiceStep({ project, invoices, onBack, onNext }) {
  const [query, setQuery] = useState("");
  const [creating, setCreating] = useState(false);
  const [newNumber, setNewNumber] = useState("");
  const [newDate, setNewDate] = useState(todayISO());

  const filtered = useMemo(() => {
    if (!query.trim()) return invoices.slice(0, 8);
    return invoices.filter((i) => i.number.toLowerCase().includes(query.toLowerCase()));
  }, [query, invoices]);

  if (creating) {
    return (
      <div className="screen">
        <div className="topbar" style={{ padding: 0, marginBottom: 4 }}>
          <div className="icon-btn" onClick={() => setCreating(false)}><ChevronLeft size={18} /></div>
        </div>
        <div className="h1">Новый счёт</div>
        <div className="sub">{project?.name}</div>
        <div className="field">
          <label>Номер счёта</label>
          <input autoFocus value={newNumber} onChange={(e) => setNewNumber(e.target.value)} placeholder="Например, 154" />
        </div>
        <div className="field">
          <label>Дата счёта</label>
          <input type="date" value={newDate} onChange={(e) => setNewDate(e.target.value)} />
        </div>
        <div className="footer-bar">
          <button className="btn-primary" disabled={!newNumber.trim()} onClick={() => onNext(null, newNumber.trim(), newDate, true)}>
            Продолжить <Check size={18} />
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="screen">
      <div className="topbar" style={{ padding: 0, marginBottom: 4 }}>
        <div className="icon-btn" onClick={onBack}><ChevronLeft size={18} /></div>
      </div>
      <div className="h1">Счёт</div>
      <div className="sub">{project?.name} — найдите существующий счёт или создайте новый</div>
      <div className="search-wrap">
        <Search size={17} />
        <input placeholder="Введите номер счёта…" value={query} onChange={(e) => setQuery(e.target.value)} />
      </div>
      <div style={{ marginBottom: 16 }}>
        {filtered.map((inv) => (
          <div className="card-btn" key={inv.id} onClick={() => onNext(inv.id, inv.number, inv.date, false)}>
            <div className="card-icon" style={{ background: "var(--blueprint-2)" }}><Receipt size={18} /></div>
            <div>
              <div className="card-title">Счёт № {inv.number}</div>
              <div className="card-sub">{formatDate(inv.date)}</div>
            </div>
          </div>
        ))}
        {query.trim() && filtered.length === 0 && (
          <div style={{ color: "var(--ink-soft)", padding: "12px 4px", fontSize: 14 }}>Совпадений не найдено</div>
        )}
      </div>
      <div className="footer-bar">
        <button className="btn-secondary" onClick={() => { setCreating(true); setNewNumber(query); }}>
          <Plus size={18} /> Такого счёта нет — создать
        </button>
      </div>
    </div>
  );
}

function DocStep({ title, onBack, onNext, onSkip }) {
  const [number, setNumber] = useState("");
  const [date, setDate] = useState(todayISO());
  const [file, setFile] = useState(null);
  const [preview, setPreview] = useState(null);
  const [saving, setSaving] = useState(false);
  const inputRef = useRef(null);

  function handleFile(e) {
    const f = e.target.files?.[0];
    if (!f) return;
    setFile(f);
    if (f.type !== "application/pdf") {
      const reader = new FileReader();
      reader.onload = (ev) => setPreview(ev.target.result);
      reader.readAsDataURL(f);
    } else {
      setPreview("pdf");
    }
  }

  return (
    <div className="screen">
      <div className="topbar" style={{ padding: 0, marginBottom: 4 }}>
        <div className="icon-btn" onClick={onBack}><ChevronLeft size={18} /></div>
      </div>
      <div className="h1">{title}</div>
      <div className="sub">Прикрепите документ и укажите реквизиты</div>

      <div className={`file-drop ${file ? "has-file" : ""}`} onClick={() => inputRef.current?.click()}>
        <input ref={inputRef} type="file" accept="image/*,application/pdf" capture="environment" onChange={handleFile} />
        {file ? (
          <>
            <Check size={22} color="var(--good)" />
            <div style={{ fontWeight: 700, marginTop: 6, fontSize: 14 }}>{file.name}</div>
            {preview && preview !== "pdf" && <img src={preview} className="preview-thumb" alt="preview" />}
            {preview === "pdf" && <div className="card-sub" style={{ marginTop: 4 }}>PDF прикреплён</div>}
          </>
        ) : (
          <>
            <Camera size={26} color="var(--ink-soft)" />
            <div style={{ marginTop: 8, fontWeight: 700, fontSize: 14 }}>Сделать фото или выбрать файл</div>
            <div className="card-sub">Фото, скан или PDF</div>
          </>
        )}
      </div>

      <div className="field">
        <label>Номер {title.toLowerCase()}</label>
        <input value={number} onChange={(e) => setNumber(e.target.value)} placeholder="Введите номер" />
      </div>
      <div className="field">
        <label>Дата {title.toLowerCase()}</label>
        <input type="date" value={date} onChange={(e) => setDate(e.target.value)} />
      </div>

      <div className="footer-bar">
        <button
          className="btn-primary"
          disabled={!number.trim() || !file || saving}
          onClick={async () => {
            setSaving(true);
            await onNext({ number: number.trim(), date, file });
            setSaving(false);
          }}
        >
          {saving ? "Сохранение…" : <>Продолжить <Check size={18} /></>}
        </button>
        <button className="btn-ghost" onClick={onSkip}>Пропустить этот шаг</button>
      </div>
    </div>
  );
}

function CertsStep({ invoiceId, onBack, onFinish, showToast }) {
  const [certs, setCerts] = useState([]);
  const [adding, setAdding] = useState(true);
  const [name, setName] = useState("");
  const [file, setFile] = useState(null);
  const [preview, setPreview] = useState(null);
  const [saving, setSaving] = useState(false);
  const inputRef = useRef(null);

  function handleFile(e) {
    const f = e.target.files?.[0];
    if (!f) return;
    setFile(f);
    if (f.type !== "application/pdf") {
      const reader = new FileReader();
      reader.onload = (ev) => setPreview(ev.target.result);
      reader.readAsDataURL(f);
    } else {
      setPreview("pdf");
    }
  }

  async function commitCert() {
    setSaving(true);
    try {
      const fileMeta = await uploadDoc(file);
      const { data, error } = await supabase
        .from("certificates")
        .insert({ invoice_id: invoiceId, name: name.trim(), file_url: fileMeta.url, file_type: fileMeta.type })
        .select()
        .single();
      if (error) throw error;
      setCerts((c) => [...c, data]);
      setName(""); setFile(null); setPreview(null); setAdding(false);
    } catch {
      showToast("Ошибка сохранения паспорта");
    }
    setSaving(false);
  }

  async function removeCert(id) {
    await supabase.from("certificates").delete().eq("id", id);
    setCerts((c) => c.filter((x) => x.id !== id));
  }

  return (
    <div className="screen">
      <div className="topbar" style={{ padding: 0, marginBottom: 4 }}>
        <div className="icon-btn" onClick={onBack}><ChevronLeft size={18} /></div>
      </div>
      <div className="h1">Паспорт</div>
      <div className="sub">Можно прикрепить несколько паспортов к одному счёту</div>

      {certs.map((c) => (
        <div className="doc-row" key={c.id}>
          <div className="card-icon" style={{ width: 36, height: 36, background: "var(--blueprint-2)" }}><BadgeCheck size={16} /></div>
          <div className="meta">
            <div className="name">{c.name || "Без названия"}</div>
            <div className="sub">{c.file_type === "pdf" ? "PDF" : "Фото"}</div>
          </div>
          <div className="icon-btn" style={{ width: 34, height: 34, border: "none" }} onClick={() => removeCert(c.id)}>
            <Trash2 size={15} color="var(--safety-deep)" />
          </div>
        </div>
      ))}

      {adding ? (
        <>
          <div className={`file-drop ${file ? "has-file" : ""}`} onClick={() => inputRef.current?.click()}>
            <input ref={inputRef} type="file" accept="image/*,application/pdf" capture="environment" onChange={handleFile} />
            {file ? (
              <>
                <Check size={22} color="var(--good)" />
                {preview && preview !== "pdf" && <img src={preview} className="preview-thumb" alt="preview" />}
                {preview === "pdf" && <div className="card-sub" style={{ marginTop: 4 }}>PDF прикреплён</div>}
              </>
            ) : (
              <>
                <Camera size={26} color="var(--ink-soft)" />
                <div style={{ marginTop: 8, fontWeight: 700, fontSize: 14 }}>Сделать фото или выбрать файл</div>
              </>
            )}
          </div>
          <div className="field">
            <label>Название паспорта</label>
            <input autoFocus value={name} onChange={(e) => setName(e.target.value)} placeholder="Например: Паспорт на трубу ПВХ 110" />
          </div>
          <div className="footer-bar" style={{ marginTop: 8 }}>
            <button className="btn-primary" disabled={!file || !name.trim() || saving} onClick={commitCert}>
              {saving ? "Сохранение…" : <><Plus size={18} /> Добавить паспорт</>}
            </button>
          </div>
        </>
      ) : (
        <button className="btn-secondary" style={{ marginBottom: 20 }} onClick={() => setAdding(true)}>
          <Plus size={18} /> Добавить ещё паспорт
        </button>
      )}

      <div className="footer-bar">
        <button className="btn-primary" onClick={onFinish}>Завершить приёмку <Check size={18} /></button>
      </div>
    </div>
  );
}

function DoneScreen({ project, invoiceNumber, onHome, onAddAnother }) {
  return (
    <div className="screen" style={{ justifyContent: "center", alignItems: "center", textAlign: "center" }}>
      <div style={{ width: 88, height: 88, borderRadius: "50%", background: "#EAF7EF", display: "flex", alignItems: "center", justifyContent: "center", marginBottom: 20 }}>
        <Check size={42} color="var(--good)" />
      </div>
      <div className="h1">Готово</div>
      <div className="sub">Документы по счёту № {invoiceNumber} ({project?.name}) сохранены</div>
      <div className="footer-bar" style={{ width: "100%", marginTop: 30 }}>
        <button className="btn-primary" onClick={onAddAnother}><Plus size={18} /> Добавить ещё счёт</button>
        <button className="btn-secondary" onClick={onHome}>На главный экран</button>
      </div>
    </div>
  );
}

// ================= ADMIN =================

function AdminPanel({ projects, invoices, onClose, onProjectsChange, showToast }) {
  const [tab, setTab] = useState("report");
  return (
    <div className="admin-root">
      <style>{styleSheet}</style>
      <div className="admin-topbar">
        <div style={{ fontWeight: 800, fontSize: 15, letterSpacing: "0.02em", textTransform: "uppercase" }}>Панель администратора</div>
        <div className="icon-btn" style={{ background: "rgba(255,255,255,0.1)", border: "1px solid rgba(255,255,255,0.2)", color: "white" }} onClick={onClose}>
          <X size={18} />
        </div>
      </div>
      <div className="admin-tabs">
        <div className={`admin-tab ${tab === "report" ? "active" : ""}`} onClick={() => setTab("report")}>Отчёт</div>
        <div className={`admin-tab ${tab === "projects" ? "active" : ""}`} onClick={() => setTab("projects")}>Объекты</div>
      </div>
      <div className="admin-panel">
        {tab === "projects" && <ProjectsAdmin projects={projects} onChange={onProjectsChange} showToast={showToast} />}
        {tab === "report" && <ReportAdmin projects={projects} invoices={invoices} />}
      </div>
    </div>
  );
}

function ProjectsAdmin({ projects, onChange, showToast }) {
  const [name, setName] = useState("");
  const [address, setAddress] = useState("");

  async function addProject() {
    if (!name.trim()) return;
    const { error } = await supabase.from("projects").insert({ name: name.trim(), address: address.trim(), active: true });
    if (error) { showToast("Ошибка добавления"); return; }
    setName(""); setAddress("");
    onChange();
    showToast("Объект добавлен");
  }
  async function toggleActive(p) {
    await supabase.from("projects").update({ active: !p.active }).eq("id", p.id);
    onChange();
  }
  async function removeProject(id) {
    await supabase.from("projects").delete().eq("id", id);
    onChange();
  }

  return (
    <div>
      <div style={{ fontWeight: 800, fontSize: 18, marginBottom: 14 }}>Добавить объект</div>
      <div className="field">
        <label>Название проекта</label>
        <input value={name} onChange={(e) => setName(e.target.value)} placeholder="корпус 15, пос. Сосенское" />
      </div>
      <div className="field">
        <label>Адрес (необязательно)</label>
        <input value={address} onChange={(e) => setAddress(e.target.value)} placeholder="д. Столбово" />
      </div>
      <button className="btn-primary" style={{ marginBottom: 28 }} onClick={addProject} disabled={!name.trim()}>
        <Plus size={18} /> Добавить объект
      </button>
      <div style={{ fontWeight: 800, fontSize: 18, marginBottom: 14 }}>Все объекты ({projects.length})</div>
      {projects.map((p) => (
        <div className="doc-row" key={p.id}>
          <div className="meta">
            <div className="name">{p.name}</div>
            {p.address && <div className="sub">{p.address}</div>}
          </div>
          <button className="btn-ghost" onClick={() => toggleActive(p)}>{p.active !== false ? "Скрыть" : "Показать"}</button>
          <div className="icon-btn" style={{ width: 34, height: 34, border: "none" }} onClick={() => removeProject(p.id)}>
            <Trash2 size={15} color="var(--safety-deep)" />
          </div>
        </div>
      ))}
      {projects.length === 0 && <div style={{ color: "var(--ink-soft)" }}>Объектов пока нет</div>}
    </div>
  );
}

function ReportAdmin({ projects, invoices }) {
  const [range, setRange] = useState("7");
  const [projectFilter, setProjectFilter] = useState("all");
  const [rows, setRows] = useState(null);
  const [loading, setLoading] = useState(false);

  async function loadReport() {
    setLoading(true);
    const cutoffDate = range === "all" ? null : new Date(Date.now() - Number(range) * 24 * 3600 * 1000).toISOString();

    let query = supabase
      .from("invoices")
      .select("*, upd_docs(*), delivery_docs(*), certificates(*)")
      .order("created_at", { ascending: false });
    if (cutoffDate) query = query.gte("created_at", cutoffDate);
    if (projectFilter !== "all") query = query.eq("project_id", projectFilter);

    const { data, error } = await query;
    if (!error && data) {
      setRows(
        data.map((inv) => ({
          invoice: inv,
          project: projects.find((p) => p.id === inv.project_id),
          docs: { upd: inv.upd_docs || [], delivery: inv.delivery_docs || [], certs: inv.certificates || [] },
        }))
      );
    }
    setLoading(false);
  }

  useEffect(() => {
    loadReport();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [range, projectFilter, invoices.length]);

  function exportCSV() {
    if (!rows) return;
    const header = ["Проект", "Счёт №", "Дата счёта", "УПД №", "УПД дата", "Накладная №", "Накладная дата", "Паспорта"];
    const lines = [header.join(";")];
    for (const r of rows) {
      lines.push(
        [
          r.project?.name || "—",
          r.invoice.number,
          formatDate(r.invoice.date),
          r.docs.upd.map((u) => u.number).join(", "),
          r.docs.upd.map((u) => formatDate(u.date)).join(", "),
          r.docs.delivery.map((d) => d.number).join(", "),
          r.docs.delivery.map((d) => formatDate(d.date)).join(", "),
          r.docs.certs.map((c) => c.name).join(", "),
        ]
          .map((v) => `"${(v || "").replace(/"/g, '""')}"`)
          .join(";")
      );
    }
    const blob = new Blob(["\uFEFF" + lines.join("\n")], { type: "text/csv;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `otchet_${todayISO()}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  }

  return (
    <div>
      <div style={{ display: "flex", gap: 10, marginBottom: 16, flexWrap: "wrap" }}>
        <select value={range} onChange={(e) => setRange(e.target.value)} style={{ padding: "10px 14px", borderRadius: 10, border: "1.5px solid var(--line)", fontSize: 14 }}>
          <option value="7">Последние 7 дней</option>
          <option value="30">Последние 30 дней</option>
          <option value="all">Все время</option>
        </select>
        <select value={projectFilter} onChange={(e) => setProjectFilter(e.target.value)} style={{ padding: "10px 14px", borderRadius: 10, border: "1.5px solid var(--line)", fontSize: 14 }}>
          <option value="all">Все объекты</option>
          {projects.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
        </select>
        <button className="btn-secondary" style={{ width: "auto", padding: "10px 16px" }} onClick={exportCSV} disabled={!rows || rows.length === 0}>
          <Download size={16} /> CSV
        </button>
      </div>

      {loading && <div style={{ color: "var(--ink-soft)" }}>Загрузка отчёта…</div>}
      {!loading && rows && rows.length === 0 && (
        <div style={{ color: "var(--ink-soft)", padding: 20, textAlign: "center" }}>За выбранный период записей нет</div>
      )}
      {!loading && rows && rows.length > 0 && (
        <div className="table-wrap">
          <table>
            <thead>
              <tr><th>Объект</th><th>Счёт</th><th>УПД</th><th>Накладная</th><th>Паспорта</th></tr>
            </thead>
            <tbody>
              {rows.map((r) => (
                <tr key={r.invoice.id}>
                  <td>{r.project?.name || "—"}</td>
                  <td>
                    <div style={{ fontWeight: 700 }}>№ {r.invoice.number}</div>
                    <div style={{ color: "var(--ink-soft)", fontFamily: "var(--mono)", fontSize: 11 }}>{formatDate(r.invoice.date)}</div>
                  </td>
                  <td>
                    {r.docs.upd.length === 0 && <span className="pill warn">нет</span>}
                    {r.docs.upd.map((u) => (
                      <a key={u.id} className="pill-link" href={u.file_url} target="_blank" rel="noreferrer">
                        <span className="pill">№{u.number} · {formatDate(u.date)}</span>
                      </a>
                    ))}
                  </td>
                  <td>
                    {r.docs.delivery.length === 0 && <span className="pill warn">нет</span>}
                    {r.docs.delivery.map((d) => (
                      <a key={d.id} className="pill-link" href={d.file_url} target="_blank" rel="noreferrer">
                        <span className="pill">№{d.number} · {formatDate(d.date)}</span>
                      </a>
                    ))}
                  </td>
                  <td>
                    {r.docs.certs.length === 0 && <span className="pill warn">нет</span>}
                    {r.docs.certs.map((c) => (
                      <a key={c.id} className="pill-link" href={c.file_url} target="_blank" rel="noreferrer">
                        <span className="pill">{c.name}</span>
                      </a>
                    ))}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
