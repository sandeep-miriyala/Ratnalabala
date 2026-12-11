"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import {
  Alert,
  Box,
  Button,
  Card,
  CardContent,
  Chip,
  CircularProgress,
  Grid,
  MenuItem,
  Select,
  Stack,
  Typography,
} from "@yuktishaalaa/yuktai/ui";
import type { GridColumn } from "@yuktishaalaa/yuktai";
import { OpenInNewRounded as OpenIcon } from "@/lib/yuktai-icons";
import { Refresh as RefreshIcon } from "@/lib/yuktai-icons";
import YGrid from "@/app/components/YuktaiGridClient";

type ActivityRow = {
  activity_id: number;
  session_id: string;
  event_name: string;
  page_path: string | null;
  letter: string | null;
  detail: string | null;
  success: boolean | null;
  device: string | null;
  language: string | null;
  client_time: string | null;
  created_at: string;
  [key: string]: unknown;
};

type SessionRow = {
  session_id: string;
  started_at: string;
  last_seen_at: string;
  ended_at: string | null;
  duration_seconds: number | null;
  page_views: number;
  first_page: string | null;
  last_page: string | null;
  device: string | null;
  language: string | null;
  [key: string]: unknown;
};

type DashboardData = {
  username: string;
  days: number;
  activity_summary: {
    events: number;
    page_views: number;
    session_starts: number;
    sessions: number;
  };
  session_summary: {
    sessions: number;
    open_sessions: number;
    page_views: number;
    average_duration_seconds: number | null;
  };
  table_counts: {
    activity_rows: number;
    session_rows: number;
    admin_accounts: number;
    active_logins: number;
  };
  top_events: Array<{ event_name: string; count: number }>;
  top_pages: Array<{ page_path: string; count: number }>;
  daily: Array<{ day: string; events: number; page_views: number; sessions: number }>;
  recent_activity: ActivityRow[];
  recent_sessions: SessionRow[];
  google_login?: boolean;
  user_summary?: { users: number; new_users: number; logins: number; active_users: number; pending_pictures?: number } | null;
  recent_users?: UserRow[];
  user_pictures?: PictureRow[];
};

type PictureRow = {
  picture_id: number;
  word: string;
  status: "pending" | "approved" | "rejected";
  created_at: string;
  bytes: number;
  email: string;
  sender: string;
};

type UserRow = {
  user_id: number;
  first_name: string | null;
  last_name: string | null;
  has_photo?: boolean;
  pictures?: number;
  name: string | null;
  email: string;
  login_count: number;
  created_at: string;
  last_login_at: string;
  device: string | null;
  [key: string]: unknown;
};

const USER_COLUMNS: GridColumn<UserRow>[] = [
  { key: "first_name", label: "First name", type: "text" },
  { key: "last_name", label: "Last name", type: "text" },
  { key: "email", label: "Email", type: "text" },
  { key: "pictures", label: "Pictures sent", type: "number" },
  { key: "login_count", label: "Logins", type: "number" },
  { key: "last_login_at", label: "Last login", type: "date", render: (value) => displayDate(value) },
  { key: "created_at", label: "First login", type: "date", render: (value) => displayDate(value) },
  { key: "device", label: "Device", type: "text" },
];

type GithubItem = {
  id?: number;
  number?: number;
  sha?: string;
  message?: string;
  title?: string;
  name?: string;
  state?: string;
  status?: string;
  conclusion?: string;
  branch?: string;
  event?: string;
  actor?: string;
  author?: string;
  date?: string;
  updated_at?: string;
  url?: string;
  run_number?: number;
  [key: string]: unknown;
};

type WorkflowRun = GithubItem & {
  id: number;
  jobs: Array<{
    name: string;
    status: string | null;
    conclusion: string | null;
    steps: Array<{ name: string; status: string | null; conclusion: string | null }>;
  }>;
};

type GithubData = {
  repository: string;
  commits: GithubItem[];
  pull_requests: GithubItem[];
  issues: GithubItem[];
  workflow_runs: WorkflowRun[];
  errors: string[];
};

const EMPTY_GITHUB: GithubData = {
  repository: "",
  commits: [],
  pull_requests: [],
  issues: [],
  workflow_runs: [],
  errors: [],
};

function displayDate(value: unknown): string {
  if (typeof value !== "string" || !value) return "—";
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? value : date.toLocaleString();
}

function displayDuration(value: number | null | undefined): string {
  if (typeof value !== "number") return "—";
  const hours = Math.floor(value / 3600);
  const minutes = Math.floor((value % 3600) / 60);
  return hours ? `${hours}h ${minutes}m` : `${minutes}m`;
}

function formatWorkflowJobs(value: unknown): string {
  if (!Array.isArray(value)) return "Job details unavailable";
  return value.map((job: unknown) => {
    if (typeof job !== "object" || job === null) return "";
    const record = job as Record<string, unknown>;
    const name = typeof record.name === "string" ? record.name : "Job";
    const result = typeof record.conclusion === "string" ? record.conclusion : String(record.status || "unknown");
    const steps = Array.isArray(record.steps)
      ? record.steps.filter((step: unknown): step is Record<string, unknown> =>
          typeof step === "object" && step !== null)
      : [];
    const stepLines = steps.map((step) => {
      const stepName = typeof step.name === "string" ? step.name : "Step";
      const stepResult = typeof step.conclusion === "string" ? step.conclusion : String(step.status || "unknown");
      return `  ${stepName}: ${stepResult}`;
    });
    return [`${name}: ${result}`, ...stepLines].join("\n");
  }).filter(Boolean).join("\n");
}

function repositoryLink(value: unknown) {
  if (typeof value !== "string" || !value) return "—";
  return (
    <a className="rb-admin-external-link" href={value} target="_blank" rel="noreferrer">
      Open <OpenIcon fontSize="small" />
    </a>
  );
}

const ACTIVITY_COLUMNS: GridColumn<ActivityRow>[] = [
  { key: "created_at", label: "Time", type: "date", render: (value) => displayDate(value) },
  { key: "event_name", label: "Event", type: "text" },
  { key: "page_path", label: "Page", type: "text" },
  { key: "device", label: "Device", type: "text" },
  { key: "language", label: "Language", type: "text" },
  { key: "detail", label: "Details", type: "text" },
];

const SESSION_COLUMNS: GridColumn<SessionRow>[] = [
  { key: "started_at", label: "Started", type: "date", render: (value) => displayDate(value) },
  { key: "ended_at", label: "Ended", type: "date", render: (value) => displayDate(value) },
  { key: "duration_seconds", label: "Duration", type: "number", render: (value) => displayDuration(typeof value === "number" ? value : null) },
  { key: "page_views", label: "Pages", type: "number" },
  { key: "first_page", label: "Entry page", type: "text" },
  { key: "last_page", label: "Last page", type: "text" },
  { key: "device", label: "Device", type: "text" },
];

const COMMIT_COLUMNS: GridColumn<GithubItem>[] = [
  { key: "sha", label: "Commit", type: "text" },
  { key: "message", label: "Message", type: "text" },
  { key: "author", label: "Author", type: "text" },
  { key: "date", label: "Date", type: "date", render: (value) => displayDate(value) },
  { key: "url", label: "Link", sortable: false, render: repositoryLink },
];

const WORK_COLUMNS: GridColumn<GithubItem>[] = [
  { key: "number", label: "#", type: "number" },
  { key: "title", label: "Title", type: "text" },
  { key: "state", label: "State", type: "badge" },
  { key: "author", label: "Author", type: "text" },
  { key: "updated_at", label: "Updated", type: "date", render: (value) => displayDate(value) },
  { key: "url", label: "Link", sortable: false, render: repositoryLink },
];

const RUN_COLUMNS: GridColumn<WorkflowRun>[] = [
  { key: "name", label: "Workflow", type: "text" },
  { key: "run_number", label: "Run", type: "number" },
  { key: "status", label: "Status", type: "badge" },
  { key: "conclusion", label: "Result", type: "badge" },
  { key: "branch", label: "Branch", type: "text" },
  { key: "event", label: "Trigger", type: "text" },
  { key: "actor", label: "By", type: "text" },
  { key: "updated_at", label: "Updated", type: "date", render: (value) => displayDate(value) },
  { key: "jobs", label: "Jobs and steps", sortable: false, render: (value) => <Box className="rb-admin-job-details">{formatWorkflowJobs(value)}</Box> },
  { key: "url", label: "Details", sortable: false, render: repositoryLink },
];

/* వాడుకరులు పంపిన పదం బొమ్మలు: చూడండి → ఆమోదించు / వద్దు → Download (<పదం>.webp)
   ఆమోదించినదాన్ని public/words/ లో వేసి push చేస్తే చాలు: గ్యాలరీ, thumb, జాబితా తనంతట తామే. */
function PictureReview({ rows, onChanged }: { rows: PictureRow[]; onChanged: () => void }) {
  const [busy, setBusy] = useState<number | null>(null);
  const setStatus = async (id: number, status: PictureRow["status"]) => {
    setBusy(id);
    try {
      await fetch("/api/main?endpoint=admin_picture_status", {
        method: "POST",
        credentials: "same-origin",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id, status }),
      });
    } finally {
      setBusy(null);
      onChanged();
    }
  };
  if (!rows.length)
    return <Typography color="text.secondary" className="rb-admin-hint">No pictures sent yet.</Typography>;
  return (
    <div className="rb-admin-pics">
      <Typography component="h3" variant="h6" className="rb-admin-pics__h">
        Pictures sent by readers ({rows.filter((r) => r.status === "pending").length} waiting)
      </Typography>
      <p className="rb-admin-hint">Approve → Download → put the file in public/words/ and push. The gallery updates by itself.</p>
      <ul className="rb-admin-pics__list">
        {rows.map((p) => (
          <li key={p.picture_id} className={`rb-admin-pic is-${p.status}`}>
            <img src={`/api/main?endpoint=admin_picture_image&id=${p.picture_id}`} alt={p.word} loading="lazy" width={160} height={160} />
            <b className="rb-admin-pic__word">{p.word}</b>
            <span className="rb-admin-pic__by">
              {p.sender} · {p.email}
            </span>
            <span className="rb-admin-pic__by">
              {displayDate(p.created_at)} · {Math.round(p.bytes / 1024)} KB · {p.status}
            </span>
            <span className="rb-admin-pic__actions">
              <Button size="small" variant={p.status === "approved" ? "contained" : "outlined"} disabled={busy === p.picture_id} onClick={() => void setStatus(p.picture_id, "approved")}>
                Approve
              </Button>
              <Button size="small" color="error" variant={p.status === "rejected" ? "contained" : "outlined"} disabled={busy === p.picture_id} onClick={() => void setStatus(p.picture_id, "rejected")}>
                Reject
              </Button>
              <Button size="small" href={`/api/main?endpoint=admin_picture_image&id=${p.picture_id}&download=1`}>
                Download
              </Button>
            </span>
          </li>
        ))}
      </ul>
    </div>
  );
}

export default function AdminDashboardPage() {
  const router = useRouter();
  const [days, setDays] = useState(30);
  const [data, setData] = useState<DashboardData | null>(null);
  const [github, setGithub] = useState<GithubData>(EMPTY_GITHUB);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState("");
  const [githubError, setGithubError] = useState("");
  const [logoutBusy, setLogoutBusy] = useState(false);

  const loadData = useCallback(async () => {
    setError("");
    setGithubError("");
    setRefreshing(true);
    try {
      const [dashboardResult, githubResult] = await Promise.allSettled([
        fetch(`/api/main?endpoint=admin_dashboard&days=${days}`, {
          cache: "no-store",
          credentials: "same-origin",
        }),
        fetch("/api/main?endpoint=admin_github", {
          cache: "no-store",
          credentials: "same-origin",
        }),
      ]);

      if (dashboardResult.status === "rejected") {
        setError("Dashboard data could not be reached. Try refreshing.");
      } else {
        const response = dashboardResult.value;
        const payload = await response.json() as DashboardData & { error?: string };
        if (response.status === 401) {
          router.replace("/admin/login");
          return;
        }
        if (!response.ok) {
          setError(payload.error || "Dashboard data could not be loaded.");
        } else {
          setData(payload);
        }
      }

      if (githubResult.status === "rejected") {
        setGithubError("GitHub activity could not be reached.");
      } else {
        const response = githubResult.value;
        const payload = await response.json() as GithubData & { error?: string };
        if (response.status === 401) {
          router.replace("/admin/login");
          return;
        }
        if (!response.ok) {
          setGithubError(payload.error || "GitHub activity could not be loaded.");
        } else {
          setGithub(payload);
          setGithubError(payload.errors.join(" "));
        }
      }
    } catch (loadError) {
      console.error("[Admin dashboard] data load failed:", loadError);
      setError("Dashboard data could not be loaded. Try refreshing.");
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [days, router]);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  async function logout() {
    setLogoutBusy(true);
    try {
      const response = await fetch("/api/main?endpoint=admin_logout", {
        method: "POST",
        credentials: "same-origin",
      });
      if (!response.ok) {
        const result = await response.json() as { error?: string };
        setError(result.error || "Logout failed. Please try again.");
        return;
      }
      router.replace("/admin/login");
    } catch {
      setError("Logout failed because the server could not be reached.");
    } finally {
      setLogoutBusy(false);
    }
  }

  const cards = useMemo(() => {
    if (!data) return [];
    return [
      { label: "Page views", value: data.activity_summary.page_views },
      { label: "Sessions", value: data.session_summary.sessions },
      { label: "Active sessions", value: data.session_summary.open_sessions },
      { label: "Avg. session", value: displayDuration(data.session_summary.average_duration_seconds) },
      { label: "Logged events", value: data.activity_summary.events },
      { label: "Session starts", value: data.activity_summary.session_starts },
    ];
  }, [data]);

  /* ఒక్క చూపులో: విఫలమైన workflows, తెరిచిన PRs / issues */
  const attention = useMemo(() => {
    const list: string[] = [];
    const failed = github.workflow_runs.filter((r) => r.conclusion === "failure");
    if (failed.length) list.push(`${failed.length} workflow runs failed (${[...new Set(failed.map((r) => r.name))].slice(0, 3).join(", ")})`);
    const prs = github.pull_requests.filter((p) => p.state === "open").length;
    if (prs) list.push(`${prs} open pull requests`);
    const issues = github.issues.filter((i) => i.state === "open").length;
    if (issues) list.push(`${issues} open issues`);
    return list;
  }, [github]);

  if (loading && !data) {
    return (
      <Box className="rb-admin-loading" role="status">
        <CircularProgress />
        <Typography>Loading private dashboard…</Typography>
      </Box>
    );
  }

  return (
    <Box component="main" className="rb-admin-page">
      <Stack className="rb-admin-header" direction={{ xs: "column", sm: "row" }} spacing={2}>
        <Box>
          <Typography component="h1" variant="h4" className="rb-admin-title">
            Site activity
          </Typography>
          <Typography color="text.secondary">
            Private dashboard · signed in as {data?.username || "admin"}
          </Typography>
        </Box>
        <Stack direction="row" spacing={1} alignItems="center">
          <Select
            size="small"
            value={days}
            aria-label="Activity period"
            onChange={(event) => setDays(Number(event.target.value))}
          >
            <MenuItem value={7}>7 days</MenuItem>
            <MenuItem value={30}>30 days</MenuItem>
            <MenuItem value={90}>90 days</MenuItem>
          </Select>
          <Button
            variant="outlined"
            onClick={() => void loadData()}
            disabled={refreshing}
            startIcon={refreshing ? <CircularProgress size={16} /> : <RefreshIcon />}
          >
            Refresh
          </Button>
          <Button variant="text" onClick={() => void logout()} disabled={logoutBusy}>
            {logoutBusy ? "Signing out…" : "Sign out"}
          </Button>
        </Stack>
      </Stack>

      {error && <Alert severity="error" role="alert" className="rb-admin-alert">{error}</Alert>}
      {attention.length > 0 && (
        <Alert severity="warning" className="rb-admin-alert">
          <strong>చూడాల్సినవి:</strong> {attention.join(" · ")}
        </Alert>
      )}

      <Grid container spacing={2} className="rb-admin-stats">
        {cards.map((card) => (
          <Grid key={card.label} size={{ xs: 12, sm: 6, lg: 4 }}>
            <Card elevation={0} className="rb-admin-stat-card">
              <CardContent>
                <Typography color="text.secondary">{card.label}</Typography>
                <Typography component="p" variant="h4" className="rb-admin-stat-value">
                  {typeof card.value === "number" ? card.value.toLocaleString() : card.value}
                </Typography>
              </CardContent>
            </Card>
          </Grid>
        ))}
      </Grid>

      {data && (
        <>
          <Grid container spacing={2} className="rb-admin-summary-grid">
            <Grid size={{ xs: 12, lg: 6 }}>
              <Card elevation={0} className="rb-admin-section">
                <CardContent>
                  <Typography component="h2" variant="h6">Top pages</Typography>
                  <Stack className="rb-admin-rank-list" component="ol" spacing={1}>
                    {data.top_pages.map((row) => (
                      <Box component="li" key={row.page_path}>
                        <span>{row.page_path}</span><Chip size="small" label={row.count.toLocaleString()} />
                      </Box>
                    ))}
                    {!data.top_pages.length && <Typography color="text.secondary">No page views for this period.</Typography>}
                  </Stack>
                </CardContent>
              </Card>
            </Grid>
            <Grid size={{ xs: 12, lg: 6 }}>
              <Card elevation={0} className="rb-admin-section">
                <CardContent>
                  <Typography component="h2" variant="h6">Event totals</Typography>
                  <Stack className="rb-admin-rank-list" component="ol" spacing={1}>
                    {data.top_events.map((row) => (
                      <Box component="li" key={row.event_name}>
                        <span>{row.event_name}</span><Chip size="small" label={row.count.toLocaleString()} />
                      </Box>
                    ))}
                  </Stack>
                </CardContent>
              </Card>
            </Grid>
          </Grid>

          <section className="rb-admin-section" aria-labelledby="admin-users-h">
            <Typography component="h2" variant="h5" id="admin-users-h">Google sign-ins</Typography>
            {data.google_login ? (
              <>
                <Stack direction="row" spacing={1} useFlexGap flexWrap="wrap" className="rb-admin-chips">
                  <Chip color="primary" label={`Users · ${(data.user_summary?.users ?? 0).toLocaleString()}`} />
                  <Chip label={`New in ${days} days · ${(data.user_summary?.new_users ?? 0).toLocaleString()}`} />
                  <Chip label={`Logins in ${days} days · ${(data.user_summary?.logins ?? 0).toLocaleString()}`} />
                  <Chip label={`Active users · ${(data.user_summary?.active_users ?? 0).toLocaleString()}`} />
                  <Chip color={(data.user_summary?.pending_pictures ?? 0) > 0 ? "warning" : "default"} label={`Pictures waiting · ${(data.user_summary?.pending_pictures ?? 0).toLocaleString()}`} />
                </Stack>
                <YGrid
                  data={data.recent_users ?? []}
                  rowKey="user_id"
                  columns={USER_COLUMNS}
                  search
                  toolName="ratnalabala_admin_users"
                />
                <PictureReview rows={data.user_pictures ?? []} onChanged={() => void loadData()} />
              </>
            ) : (
              <Typography color="text.secondary" className="rb-admin-hint">
                Google sign-in is off. To turn it on, add GOOGLE_CLIENT_ID in Vercel → Settings → Environment Variables
                (redirect URI: https://ratnalabala.vercel.app/api/auth/google) and redeploy. Sign-in stays optional for readers.
              </Typography>
            )}
          </section>

          <section className="rb-admin-section">
            <Typography component="h2" variant="h5">Daily traffic</Typography>
            <YGrid
              data={data.daily}
              rowKey="day"
              columns={[
                { key: "day", label: "Date", type: "date" },
                { key: "page_views", label: "Page views", type: "number" },
                { key: "sessions", label: "Sessions", type: "number" },
                { key: "events", label: "All events", type: "number" },
              ]}
              search
              toolName="ratnalabala_admin_daily"
            />
          </section>

          <section className="rb-admin-section">
            <Typography component="h2" variant="h5">Recent sessions</Typography>
            <Typography color="text.secondary">Database rows: {data.table_counts.session_rows.toLocaleString()}</Typography>
            <YGrid
              data={data.recent_sessions}
              rowKey="session_id"
              columns={SESSION_COLUMNS}
              search
              toolName="ratnalabala_admin_sessions"
            />
          </section>

          <section className="rb-admin-section">
            <Typography component="h2" variant="h5">Recent activity</Typography>
            <Typography color="text.secondary">Database rows: {data.table_counts.activity_rows.toLocaleString()}</Typography>
            <YGrid
              data={data.recent_activity}
              rowKey="activity_id"
              columns={ACTIVITY_COLUMNS}
              search
              toolName="ratnalabala_admin_activity"
            />
          </section>

          <section className="rb-admin-section">
            <Stack className="rb-admin-section-heading" direction={{ xs: "column", sm: "row" }} spacing={1}>
              <Box>
                <Typography component="h2" variant="h5">GitHub activity</Typography>
                <Typography color="text.secondary">{github.repository || "sandeep-miriyala/Ratnalabala"}</Typography>
              </Box>
            </Stack>
            {githubError && <Alert severity="warning" className="rb-admin-alert">{githubError}</Alert>}
            <Typography component="h3" variant="h6">Workflow runs</Typography>
            <YGrid
              data={github.workflow_runs}
              rowKey="id"
              columns={RUN_COLUMNS}
              search
              toolName="ratnalabala_admin_github_runs"
            />
            <Typography component="h3" variant="h6" className="rb-admin-subheading">Pull requests</Typography>
            <YGrid
              data={github.pull_requests}
              rowKey="number"
              columns={WORK_COLUMNS}
              search
              toolName="ratnalabala_admin_github_prs"
            />
            <Typography component="h3" variant="h6" className="rb-admin-subheading">Issues</Typography>
            <YGrid
              data={github.issues}
              rowKey="number"
              columns={WORK_COLUMNS}
              search
              toolName="ratnalabala_admin_github_issues"
            />
            <Typography component="h3" variant="h6" className="rb-admin-subheading">Commits</Typography>
            <YGrid
              data={github.commits}
              rowKey="sha"
              columns={COMMIT_COLUMNS}
              search
              toolName="ratnalabala_admin_github_commits"
            />
          </section>

          <Card elevation={0} className="rb-admin-table-summary">
            <CardContent>
              <Typography component="h2" variant="h6">Database overview</Typography>
              <Stack direction="row" spacing={1} useFlexGap flexWrap="wrap">
                <Chip label={`user_activity · ${data.table_counts.activity_rows.toLocaleString()} rows`} />
                <Chip label={`user_sessions · ${data.table_counts.session_rows.toLocaleString()} rows`} />
                <Chip label={`Admin accounts · ${data.table_counts.admin_accounts}`} />
                <Chip label={`Active admin logins · ${data.table_counts.active_logins}`} />
              </Stack>
            </CardContent>
          </Card>
        </>
      )}
    </Box>
  );
}
