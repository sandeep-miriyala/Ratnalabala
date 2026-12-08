"use client";

import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { Alert, Box, Button, CircularProgress, Paper, Stack, TextField, Typography } from "@yuktishaalaa/yuktai/ui";
import { LockTwoTone as LockIcon } from "@/lib/yuktai-icons";

export default function AdminLoginPage() {
  const router = useRouter();
  const [username, setUsername] = useState("");
  const [show, setShow] = useState(false);
  const [caps, setCaps] = useState(false);
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    setBusy(true);
    try {
      const response = await fetch("/api/main?endpoint=admin_login", {
        method: "POST",
        credentials: "same-origin",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ username, password }),
      });
      const result = await response.json() as { error?: string };
      if (!response.ok) {
        const hint =
          response.status === 429
            ? " 15 నిమిషాలు ఆగి మళ్ళీ ప్రయత్నించండి."
            : response.status === 401
              ? " Password మర్చిపోతే: Vercel → Settings → Environment Variables లో ADMIN_INITIAL_PASSWORD (14+ అక్షరాలు) మార్చి redeploy చేసి, ఆ కొత్త password తో లోపలికి రండి."
              : response.status === 403
                ? " సైట్ address నుంచే తెరవండి (వేరే tab/preview link కాదు)."
                : "";
        setError((result.error || "Unable to sign in.") + hint);
        return;
      }
      router.replace("/admin");
    } catch {
      setError("Sign in is unavailable. Please try again.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <Box className="rb-admin-login-page">
      <Paper component="section" elevation={0} className="rb-admin-login-card">
        <Stack spacing={2.5} alignItems="stretch">
          <Box className="rb-admin-login-icon" aria-hidden="true">
            <LockIcon />
          </Box>
          <Box>
            <Typography component="h1" variant="h4" className="rb-admin-title">
              Admin sign in
            </Typography>
            <Typography color="text.secondary">
              Private dashboard for Ratnalabala
            </Typography>
          </Box>
          {error && <Alert severity="error" role="alert">{error}</Alert>}
          <Box component="form" onSubmit={submit} className="rb-admin-login-form">
            <Stack spacing={2}>
              <TextField
                label="Username"
                name="username"
                autoComplete="username"
                value={username}
                onChange={(event) => setUsername(event.target.value)}
                required
                fullWidth
              />
              <TextField
                label="Password"
                name="password"
                type={show ? "text" : "password"}
                autoComplete="current-password"
                value={password}
                onChange={(event) => setPassword(event.target.value)}
                onKeyUp={(event) => setCaps(event.getModifierState?.("CapsLock") ?? false)}
                required
                fullWidth
                helperText={caps ? "⚠ Caps Lock ఆన్‌లో ఉంది" : " "}
              />
              <Button type="button" variant="text" onClick={() => setShow((v) => !v)} aria-pressed={show}>
                {show ? "Password దాచు" : "Password చూపించు"}
              </Button>
              <Button type="submit" variant="contained" disabled={busy || !password || !username.trim()} fullWidth>
                {busy ? <CircularProgress size={22} color="inherit" /> : "Sign in"}
              </Button>
            </Stack>
          </Box>
        </Stack>
      </Paper>
    </Box>
  );
}
