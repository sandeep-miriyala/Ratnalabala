"use client";

/* Admin dashboard — సరళంగా, ఒకే చూపులో.
   పైన: హెచ్చరికలు (లెక్కలతో) + 5 ముఖ్య అంకెలు (ముందటి కాలంతో పోలిక).
   నాలుగు tabs మాత్రమే: Overview (చార్ట్, పేజీలు, పరికరాలు, AI) · People (Google వాడుకరులు)
   · Pictures (పాఠకులు పంపినవి + AI తనిఖీ) · More (activity, sessions, GitHub, database).
   డేటా: TanStack Query (cache, refresh); పట్టికలు: TanStack Table (DataTable). */

import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { QueryClient, QueryClientProvider, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import DataTable, { type ColumnDef } from "./DataTable";

/* ── types ── */
type Row = Record<string, unknown>;
type Alert = { level: "good" | "warn" | "info"; text: string };
type Dash = {
  username: string;
  days: number;
  activity_summary: { events: number; page_views: number; session_starts: number; sessions: number; failures?: number };
  session_summary: { sessions: number; open_sessions: number; page_views: number; average_duration_seconds: number | null };
  previous_summary?: { page_views: number; sessions: number; failures: number };
  table_counts: Record<string, number>;
  top_events: { event_name: string; count: number }[];
  top_pages: { page_path: string; count: number }[];
  daily: { day: string; events: number; page_views: number; sessions: number }[];
  devices?: { device: string; sessions: number }[];
  recent_activity: Row[];
  recent_sessions: Row[];
  google_login?: boolean;
  user_summary?: { users: number; new_users: number; logins: number; active_users: number; pending_pictures?: number } | null;
  recent_users?: Row[];
  user_pictures?: Picture[];
  alerts?: Alert[];
};
type Picture = { picture_id: number; word: string; status: "pending" | "approved" | "rejected"; created_at: string; bytes: number; email: string; sender: string };
type Github = { repository: string; commits: Row[]; pull_requests: Row[]; issues: Row[]; workflow_runs: Row[]; errors: string[] };

class AuthError extends Error {}

async function getJSON<T>(url: string): Promise<T> {
  const r = await fetch(url, { cache: "no-store", credentials: "same-origin" });
  if (r.status === 401) throw new AuthError("signin");
  const d = await r.json().catch(() => ({}));
  if (!r.ok) throw new Error((d as { error?: string }).error || "Could not load.");
  return d as T;
}
async function postJSON<T>(endpoint: string, body: unknown): Promise<T> {
  const r = await fetch(`/api/main?endpoint=${endpoint}`, {
    method: "POST",
    credentials: "same-origin",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
  const d = await r.json().catch(() => ({}));
  if (r.status === 401) throw new AuthError("signin");
  if (!r.ok) throw new Error((d as { error?: string }).error || "Failed.");
  return d as T;
}

/* ── helpers ── */
const fmt = (n: unknown) => (typeof n === "number" ? n.toLocaleString("en-IN") : "—");
function when(value: unknown): string {
  if (typeof value !== "string" || !value) return "—";
  const d = new Date(value.replace(" ", "T").replace(/([+-]\d\d)$/, "$1:00"));
  return Number.isNaN(d.getTime()) ? value : d.toLocaleString("en-IN", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" });
}
function duration(s: number | null | undefined) {
  if (typeof s !== "number") return "—";
  const m = Math.floor(s / 60);
  return m >= 60 ? `${Math.floor(m / 60)}h ${m % 60}m` : `${m}m ${s % 60}s`;
}
function change(now: number, before: number | undefined) {
  if (!before) return null;
  return Math.round(((now - before) * 100) / before);
}
const col = <T,>(key: keyof T & string, header: string, cell?: (v: unknown, row: T) => React.ReactNode): ColumnDef<T, unknown> => ({
  accessorKey: key,
  header,
  cell: cell ? (c) => cell(c.getValue(), c.row.original) : (c) => {
    const v = c.getValue();
    return v === null || v === undefined || v === "" ? "—" : String(v);
  },
});

/* ── small pieces ── */
function Kpi({ label, value, delta, hint }: { label: string; value: string; delta?: number | null; hint?: string }) {
  return (
    <div className="ad-kpi">
      <span className="ad-kpi__label">{label}</span>
      <b className="ad-kpi__value">{value}</b>
      {delta !== undefined && delta !== null ? (
        <span className={`ad-kpi__delta ${delta >= 0 ? "is-up" : "is-down"}`}>
          {delta >= 0 ? "▲" : "▼"} {Math.abs(delta)}% vs previous
        </span>
      ) : (
        hint && <span className="ad-kpi__hint">{hint}</span>
      )}
    </div>
  );
}

function DailyChart({ daily }: { daily: Dash["daily"] }) {
  const max = Math.max(1, ...daily.map((d) => d.page_views));
  if (!daily.length) return <p className="ad-muted">No visits in this period yet.</p>;
  return (
    <figure className="ad-chart" aria-label="Page views per day">
      <div className="ad-chart__bars">
        {daily.map((d) => (
          <span key={d.day} className="ad-chart__bar" style={{ height: `${Math.max(3, (d.page_views / max) * 100)}%` }} title={`${d.day}: ${d.page_views} page views, ${d.sessions} visits`}>
            <span className="ad-sr">{`${d.day}: ${d.page_views}`}</span>
          </span>
        ))}
      </div>
      <figcaption className="ad-chart__axis">
        <span>{daily[0].day}</span>
        <span>peak {fmt(max)}/day</span>
        <span>{daily[daily.length - 1].day}</span>
      </figcaption>
    </figure>
  );
}

function Bars({ rows, label }: { rows: { name: string; value: number }[]; label: string }) {
  const max = Math.max(1, ...rows.map((r) => r.value));
  if (!rows.length) return <p className="ad-muted">Nothing yet.</p>;
  return (
    <ul className="ad-bars" aria-label={label}>
      {rows.map((r) => (
        <li key={r.name}>
          <span className="ad-bars__name" title={r.name}>{r.name}</span>
          <span className="ad-bars__track">
            <span style={{ width: `${(r.value / max) * 100}%` }} />
          </span>
          <b>{fmt(r.value)}</b>
        </li>
      ))}
    </ul>
  );
}

/* ── AI ── */
function AiPanel({ days }: { days: number }) {
  const [q, setQ] = useState("");
  const summary = useMutation({ mutationFn: () => postJSON<{ text: string }>("admin_ai", { mode: "summary", days }) });
  const ask = useMutation({ mutationFn: (question: string) => postJSON<{ text: string }>("admin_ai", { mode: "ask", question, days }) });
  const examples = ["ఈ వారం ఎక్కువ చూసిన పేజీ ఏది?", "ఫోన్ నుంచి ఎంతమంది వచ్చారు?", "ముందటి కాలంతో పోలిస్తే ఎలా ఉంది?"];
  return (
    <section className="ad-card ad-ai" aria-labelledby="ad-ai-h">
      <h2 id="ad-ai-h">AI assistant</h2>
      <p className="ad-muted">Answers come only from the numbers on this dashboard. Names and emails are never sent to AI.</p>
      <div className="ad-row">
        <button type="button" className="ad-btn is-main" onClick={() => summary.mutate()} disabled={summary.isPending}>
          {summary.isPending ? "Thinking…" : `Summary of last ${days} days`}
        </button>
      </div>
      {summary.data && <p className="ad-ai__answer" lang="te">{summary.data.text}</p>}
      {summary.error && <p className="ad-error" role="alert">{(summary.error as Error).message}</p>}
      <form
        className="ad-ai__ask"
        onSubmit={(e) => {
          e.preventDefault();
          if (q.trim().length >= 3) ask.mutate(q.trim());
        }}
      >
        <label className="ad-sr" htmlFor="ad-ai-q">Ask the dashboard</label>
        <input id="ad-ai-q" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Ask in Telugu or English…" maxLength={300} />
        <button type="submit" className="ad-btn" disabled={ask.isPending || q.trim().length < 3}>
          {ask.isPending ? "…" : "Ask"}
        </button>
      </form>
      <div className="ad-chips">
        {examples.map((e) => (
          <button key={e} type="button" onClick={() => { setQ(e); ask.mutate(e); }}>
            {e}
          </button>
        ))}
      </div>
      {ask.data && <p className="ad-ai__answer" lang="te">{ask.data.text}</p>}
      {ask.error && <p className="ad-error" role="alert">{(ask.error as Error).message}</p>}
    </section>
  );
}

/* ── Pictures sent by readers ── */
function Pictures({ rows }: { rows: Picture[] }) {
  const qc = useQueryClient();
  const [filter, setFilter] = useState<"pending" | "all">("pending");
  const [ai, setAi] = useState<Record<number, { fits: boolean | null; reason: string } | "busy" | string>>({});
  const status = useMutation({
    mutationFn: ({ id, s }: { id: number; s: Picture["status"] }) => postJSON("admin_picture_status", { id, status: s }),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["dash"] }),
  });
  const check = async (id: number) => {
    setAi((a) => ({ ...a, [id]: "busy" }));
    try {
      const r = await postJSON<{ fits: boolean | null; reason: string }>("admin_picture_ai", { id });
      setAi((a) => ({ ...a, [id]: r }));
    } catch (e) {
      setAi((a) => ({ ...a, [id]: (e as Error).message }));
    }
  };
  const shown = filter === "pending" ? rows.filter((r) => r.status === "pending") : rows;
  return (
    <section className="ad-card" aria-labelledby="ad-pics-h">
      <div className="ad-row ad-row--between">
        <h2 id="ad-pics-h">Pictures sent by readers</h2>
        <div className="ad-seg" role="group" aria-label="Show">
          <button type="button" aria-pressed={filter === "pending"} onClick={() => setFilter("pending")}>
            Waiting ({rows.filter((r) => r.status === "pending").length})
          </button>
          <button type="button" aria-pressed={filter === "all"} onClick={() => setFilter("all")}>
            All ({rows.length})
          </button>
        </div>
      </div>
      <p className="ad-muted">Approve → Download → put the file in public/words/ and push. The gallery updates itself.</p>
      {shown.length === 0 ? (
        <p className="ad-muted">Nothing waiting.</p>
      ) : (
        <ul className="ad-pics">
          {shown.map((p) => {
            const a = ai[p.picture_id];
            return (
              <li key={p.picture_id} className={`ad-pic is-${p.status}`}>
                <img src={`/api/main?endpoint=admin_picture_image&id=${p.picture_id}`} alt={p.word} loading="lazy" width={200} height={200} />
                <b className="ad-pic__word">{p.word}</b>
                <span className="ad-muted">
                  {p.sender} · {when(p.created_at)} · {Math.round(p.bytes / 1024)} KB
                </span>
                {a === "busy" ? (
                  <span className="ad-muted">AI is looking…</span>
                ) : typeof a === "string" ? (
                  <span className="ad-error">{a}</span>
                ) : a ? (
                  <span className={`ad-pic__ai ${a.fits ? "is-good" : a.fits === false ? "is-bad" : ""}`} lang="te">
                    AI: {a.fits ? "fits" : a.fits === false ? "does not fit" : "unsure"} — {a.reason}
                  </span>
                ) : null}
                <span className="ad-row">
                  <button type="button" className={`ad-btn ${p.status === "approved" ? "is-good" : ""}`} onClick={() => status.mutate({ id: p.picture_id, s: "approved" })}>
                    Approve
                  </button>
                  <button type="button" className={`ad-btn ${p.status === "rejected" ? "is-bad" : ""}`} onClick={() => status.mutate({ id: p.picture_id, s: "rejected" })}>
                    Reject
                  </button>
                  <a className="ad-btn is-quiet" href={`/api/main?endpoint=admin_picture_image&id=${p.picture_id}&download=1`}>
                    Download
                  </a>
                  <button type="button" className="ad-btn is-quiet" onClick={() => void check(p.picture_id)} disabled={a === "busy"}>
                    AI check
                  </button>
                </span>
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}

/* ── More: activity, sessions, GitHub, database ── */
function More({ d }: { d: Dash }) {
  const gh = useQuery({ queryKey: ["github"], queryFn: () => getJSON<Github>("/api/main?endpoint=admin_github"), staleTime: 5 * 60_000 });
  const activityCols = useMemo<ColumnDef<Row, unknown>[]>(
    () => [
      col<Row>("created_at", "Time", (v) => when(v)),
      col<Row>("event_name", "Event"),
      col<Row>("page_path", "Page"),
      col<Row>("letter", "Letter"),
      col<Row>("detail", "Detail"),
      col<Row>("success", "OK", (v) => (v === false ? "✕" : v === true ? "✓" : "—")),
      col<Row>("device", "Device"),
    ],
    [],
  );
  const sessionCols = useMemo<ColumnDef<Row, unknown>[]>(
    () => [
      col<Row>("started_at", "Started", (v) => when(v)),
      col<Row>("duration_seconds", "Time spent", (v) => duration(v as number)),
      col<Row>("page_views", "Pages"),
      col<Row>("first_page", "First page"),
      col<Row>("last_page", "Last page"),
      col<Row>("device", "Device"),
    ],
    [],
  );
  const runCols = useMemo<ColumnDef<Row, unknown>[]>(
    () => [
      col<Row>("name", "Workflow", (v, r) => <a href={String(r.url ?? "#")} target="_blank" rel="noopener noreferrer">{String(v)}</a>),
      col<Row>("conclusion", "Result", (v) => <span className={`ad-tag is-${String(v)}`}>{String(v)}</span>),
      col<Row>("branch", "Branch"),
      col<Row>("updated_at", "Updated", (v) => when(v)),
    ],
    [],
  );
  const commitCols = useMemo<ColumnDef<Row, unknown>[]>(
    () => [
      col<Row>("message", "Commit", (v, r) => <a href={String(r.url ?? "#")} target="_blank" rel="noopener noreferrer">{String(v)}</a>),
      col<Row>("author", "Author"),
      col<Row>("date", "Date", (v) => when(v)),
    ],
    [],
  );
  return (
    <>
      <section className="ad-card">
        <DataTable title="Recent activity" data={d.recent_activity} columns={activityCols} csvName="activity" />
      </section>
      <section className="ad-card">
        <DataTable title="Recent visits" data={d.recent_sessions} columns={sessionCols} csvName="visits" />
      </section>
      <section className="ad-card">
        <h2>GitHub · {gh.data?.repository ?? ""}</h2>
        {gh.isLoading && <p className="ad-muted">Loading…</p>}
        {gh.error && <p className="ad-error">{(gh.error as Error).message}</p>}
        {gh.data?.errors?.length ? <p className="ad-muted">{gh.data.errors.join(" ")}</p> : null}
        {gh.data && (
          <div className="ad-grid2">
            <DataTable title="Workflow runs" data={gh.data.workflow_runs} columns={runCols} pageSize={5} />
            <DataTable title="Commits" data={gh.data.commits} columns={commitCols} pageSize={5} />
          </div>
        )}
      </section>
      <section className="ad-card">
        <h2>Database</h2>
        <ul className="ad-facts">
          {Object.entries(d.table_counts).map(([k, v]) => (
            <li key={k}>
              <span>{k.replace(/_/g, " ")}</span>
              <b>{fmt(v)}</b>
            </li>
          ))}
        </ul>
      </section>
    </>
  );
}

/* ── page ── */
const TABS = ["Overview", "People", "Pictures", "More"] as const;
type Tab = (typeof TABS)[number];

function Dashboard() {
  const router = useRouter();
  const qc = useQueryClient();
  const [days, setDays] = useState(30);
  const [tab, setTab] = useState<Tab>("Overview");
  const dash = useQuery({
    queryKey: ["dash", days],
    queryFn: () => getJSON<Dash>(`/api/main?endpoint=admin_dashboard&days=${days}`),
    refetchInterval: 5 * 60_000,
    retry: (n, e) => !(e instanceof AuthError) && n < 2,
  });
  const logout = useMutation({
    mutationFn: () => postJSON("admin_logout", {}),
    onSettled: () => router.replace("/admin/login"),
  });

  const signedOut = dash.error instanceof AuthError;
  useEffect(() => {
    if (signedOut) router.replace("/admin/login");
  }, [signedOut, router]);
  const d = dash.data;
  if (signedOut) return null;

  const userCols: ColumnDef<Row, unknown>[] = [
    col<Row>("first_name", "First name"),
    col<Row>("last_name", "Last name"),
    col<Row>("email", "Email"),
    col<Row>("login_count", "Logins"),
    col<Row>("pictures", "Pictures"),
    col<Row>("last_login_at", "Last login", (v) => when(v)),
    col<Row>("created_at", "First login", (v) => when(v)),
    col<Row>("device", "Device"),
  ];

  return (
    <main className="ad">
      <header className="ad-head">
        <div>
          <h1>Ratnalabala admin</h1>
          <p className="ad-muted">Signed in as {d?.username ?? "…"}</p>
        </div>
        <div className="ad-row">
          <div className="ad-seg" role="group" aria-label="Period">
            {[7, 30, 90].map((n) => (
              <button key={n} type="button" aria-pressed={days === n} onClick={() => setDays(n)}>
                {n} days
              </button>
            ))}
          </div>
          <button type="button" className="ad-btn is-quiet" onClick={() => void qc.invalidateQueries()} disabled={dash.isFetching}>
            {dash.isFetching ? "Refreshing…" : "Refresh"}
          </button>
          <button type="button" className="ad-btn is-quiet" onClick={() => logout.mutate()} disabled={logout.isPending}>
            Sign out
          </button>
        </div>
      </header>

      {dash.isLoading && <p className="ad-muted" role="status">Loading…</p>}
      {dash.error && !(dash.error instanceof AuthError) && <p className="ad-error" role="alert">{(dash.error as Error).message}</p>}

      {d && (
        <>
          {d.alerts && (
            <ul className="ad-alerts" aria-label="Alerts">
              {d.alerts.map((a, i) => (
                <li key={i} className={`is-${a.level}`} lang="te">
                  {a.text}
                </li>
              ))}
            </ul>
          )}

          <div className="ad-kpis">
            <Kpi label="Visits" value={fmt(d.activity_summary.sessions)} delta={change(d.activity_summary.sessions, d.previous_summary?.sessions)} />
            <Kpi label="Page views" value={fmt(d.activity_summary.page_views)} delta={change(d.activity_summary.page_views, d.previous_summary?.page_views)} />
            <Kpi label="Avg. visit" value={duration(d.session_summary.average_duration_seconds)} hint={`${fmt(d.session_summary.open_sessions)} open now`} />
            <Kpi label="Google users" value={fmt(d.user_summary?.users ?? 0)} hint={`${fmt(d.user_summary?.new_users ?? 0)} new · ${fmt(d.user_summary?.logins ?? 0)} logins`} />
            <Kpi label="Pictures waiting" value={fmt(d.user_summary?.pending_pictures ?? 0)} hint="sent by readers" />
          </div>

          <nav className="ad-tabs" role="tablist" aria-label="Sections">
            {TABS.map((t) => (
              <button key={t} type="button" role="tab" aria-selected={tab === t} onClick={() => setTab(t)}>
                {t}
                {t === "Pictures" && (d.user_summary?.pending_pictures ?? 0) > 0 && <span className="ad-badge">{d.user_summary?.pending_pictures}</span>}
              </button>
            ))}
          </nav>

          <div role="tabpanel" aria-label={tab}>
            {tab === "Overview" && (
              <div className="ad-grid">
                <section className="ad-card ad-span2">
                  <h2>Page views per day</h2>
                  <DailyChart daily={d.daily} />
                </section>
                <AiPanel days={days} />
                <section className="ad-card">
                  <h2>Top pages</h2>
                  <Bars rows={d.top_pages.slice(0, 8).map((r) => ({ name: r.page_path, value: r.count }))} label="Top pages" />
                </section>
                <section className="ad-card">
                  <h2>Devices</h2>
                  <Bars rows={(d.devices ?? []).map((r) => ({ name: r.device, value: r.sessions }))} label="Devices" />
                  <h2 className="ad-mt">What people do</h2>
                  <Bars rows={d.top_events.slice(0, 6).map((r) => ({ name: r.event_name, value: r.count }))} label="Events" />
                </section>
              </div>
            )}
            {tab === "People" && (
              <section className="ad-card">
                {d.google_login ? (
                  <DataTable title={`Google sign-ins (${fmt(d.user_summary?.users ?? 0)})`} data={d.recent_users ?? []} columns={userCols} csvName="google-users" empty="Nobody has signed in yet." />
                ) : (
                  <p className="ad-muted">
                    Google sign-in is off. Add GOOGLE_CLIENT_ID in Vercel → Settings → Environment Variables (redirect URI https://ratnalabala.vercel.app/api/auth/google) and redeploy.
                  </p>
                )}
              </section>
            )}
            {tab === "Pictures" && <Pictures rows={d.user_pictures ?? []} />}
            {tab === "More" && <More d={d} />}
          </div>
        </>
      )}
    </main>
  );
}

const client = new QueryClient({ defaultOptions: { queries: { refetchOnWindowFocus: false, staleTime: 30_000 } } });

export default function AdminDashboardPage() {
  return (
    <QueryClientProvider client={client}>
      <Dashboard />
    </QueryClientProvider>
  );
}
