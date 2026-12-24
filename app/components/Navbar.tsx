"use client";

/* ═══════════════════════════════════════════════════════════════
   NAVBAR — రత్నాలబాల–జ్ఞానమాల

   • ఒకే వరుస (full → compact → ☰), కొలిచి నిర్ణయిస్తుంది
   • 3 గుంపులు, 25 మాలలు — lib/malas.ts నుంచి (ముఖ పేజీ కూడా అదే)
   • నొక్కే ప్రతి చోటు ≥ 44px; ☰ మెనూ కుడి నుండి, వెతకడంతో
   • ఇప్పుడున్న పేజీ ఉప-పేజీల్లోనూ (/poems/12) హైలైట్
   • Inline styles లేవు — globals.css §14 (rb-nav-*, rb-drawer-*)
   • బార్ రంగు = --secondary (globals.css §1 RB-THEME)
   • Cache Components: usePathname() <Suspense> లో
   ═══════════════════════════════════════════════════════════════ */

import NavColorPicker from "@/app/components/NavColorPicker";
import { AppBar, Toolbar, IconButton, Drawer, List, ListItem, ListItemText, Divider, Button, Popover, ListItemButton, Tooltip, InputBase } from "@yuktishaalaa/yuktai/ui";
import { Menu as MenuIcon } from "@/lib/yuktai-icons";
import { CloseRounded as CloseRoundedIcon } from "@/lib/yuktai-icons";
import { SearchRounded as SearchRoundedIcon } from "@/lib/yuktai-icons";
import { ExpandMoreRounded as ExpandMoreRoundedIcon } from "@/lib/yuktai-icons";
import { ExpandLessRounded as ExpandLessRoundedIcon } from "@/lib/yuktai-icons";
import { LightModeRounded as LightModeRoundedIcon } from "@/lib/yuktai-icons";
import { DarkModeRounded as DarkModeRoundedIcon } from "@/lib/yuktai-icons";
import { ChatBubbleOutlineRounded as ChatBubbleOutlineRoundedIcon } from "@/lib/yuktai-icons";
import { ArrowForwardRounded as ArrowForwardRoundedIcon } from "@/lib/yuktai-icons";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Suspense, useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import NavSearch from "@/app/components/ask/NavSearch";
import UserButton, { LoginResultNote } from "@/app/components/UserButton";
import StyleToggle from "@/app/components/ask/StyleToggle";
import { MALA_GROUPS, type MalaGroup } from "@/lib/malas";

type NavItem = { label: string; path: string };
type NavGroup = { label: string; Icon: MalaGroup["Icon"]; items: NavItem[] };

const NAV_GROUPS: NavGroup[] = MALA_GROUPS.map((g: MalaGroup) => ({
  label: g.label,
  Icon: g.Icon,
  items: g.items.map((m) => ({ label: m.navLabel ?? m.label, path: m.path })),
}));

const HOME_LABEL = "ముంగిలి";
const OPEN_SOURCE_LABEL = "ఓపెన్ సోర్స్";
const FEEDBACK_URL = "https://forms.gle/neSAQEpdRrQZPCCQ8";
const MAIN_CONTENT_ID = "main-content";

const isActivePath = (path: string, pathname: string | null) => !!pathname && (pathname === path || (path !== "/" && pathname.startsWith(`${path}/`)));
const cx = (...c: (string | false | null | undefined)[]) => c.filter(Boolean).join(" ");

/* ─── skip link ─── */
function skipToMainContent(e: React.MouseEvent<HTMLAnchorElement>) {
  e.preventDefault();
  const target = document.getElementById(MAIN_CONTENT_ID) ?? document.querySelector<HTMLElement>("main");
  if (!target) return;
  if (!target.hasAttribute("tabindex")) target.setAttribute("tabindex", "-1");
  target.focus({ preventScroll: true });
  const reduce = window.matchMedia?.("(prefers-reduced-motion: reduce)")?.matches ?? false;
  target.scrollIntoView({ behavior: reduce ? "auto" : "smooth", block: "start" });
}

/* ─── theme toggle (bar + drawer stay in sync via <html data-theme>) ─── */
const readIsDark = () => {
  const attr = document.documentElement.getAttribute("data-theme");
  return attr ? attr === "dark" : window.matchMedia("(prefers-color-scheme: dark)").matches;
};

function useThemeToggle() {
  const [isDark, setIsDark] = useState(false);
  useEffect(() => {
    setIsDark(readIsDark());
    const mo = new MutationObserver(() => setIsDark(readIsDark()));
    mo.observe(document.documentElement, { attributes: true, attributeFilter: ["data-theme"] });
    return () => mo.disconnect();
  }, []);
  const toggle = () => {
    const next = readIsDark() ? "light" : "dark";
    document.documentElement.setAttribute("data-theme", next);
    try {
      localStorage.setItem("theme", next);
    } catch {
      /* private browsing */
    }
  };
  return { isDark, toggle };
}

function ThemeToggleButton({ variant = "bar" }: { variant?: "bar" | "icon" | "list" }) {
  const { isDark, toggle } = useThemeToggle();
  const label = isDark ? "లైట్ మోడ్‌కు మార్చండి" : "డార్క్ మోడ్‌కు మార్చండి";
  const icon = isDark ? <LightModeRoundedIcon /> : <DarkModeRoundedIcon />;

  if (variant === "list")
    return (
      <ListItemButton onClick={toggle} className="rb-drawer__row">
        {icon}
        <ListItemText primary={label} />
      </ListItemButton>
    );

  if (variant === "icon")
    return (
      <Tooltip title={label}>
        <IconButton onClick={toggle} aria-label={label} className="rb-nav__icon-btn">
          {icon}
        </IconButton>
      </Tooltip>
    );

  return (
    <Button onClick={toggle} startIcon={icon} className="rb-nav__pill rb-nav__outline">
      {isDark ? "లైట్ మోడ్" : "డార్క్ మోడ్"}
    </Button>
  );
}

/* ─── bar link ─── */
function BarLink({ href, active, compact, children }: { href: string; active: boolean; compact: boolean; children: React.ReactNode }) {
  return (
    <Link href={href} aria-current={active ? "page" : undefined} className={cx("rb-nav__pill", compact && "is-compact", active && "is-active")}>
      {children}
    </Link>
  );
}

/* ─── dropdown group ─── */
function DesktopGroup({ group, compact, pathname }: { group: NavGroup; compact: boolean; pathname: string | null }) {
  const [anchor, setAnchor] = useState<null | HTMLElement>(null);
  const open = Boolean(anchor);
  const isActive = group.items.some((i) => isActivePath(i.path, pathname));
  const text = compact ? (
    group.label
  ) : (
    <>
      <group.Icon className="rb-nav__gicon" aria-hidden="true" /> {group.label}
    </>
  );

  if (group.items.length === 1)
    return (
      <Tooltip title={group.items[0].label}>
        <span>
          <BarLink href={group.items[0].path} active={isActive} compact={compact}>
            {text}
          </BarLink>
        </span>
      </Tooltip>
    );

  const groupIndex = NAV_GROUPS.indexOf(group);
  return (
    <>
      <Button
        onClick={(e) => setAnchor(e.currentTarget)}
        aria-haspopup="true"
        aria-expanded={open}
        endIcon={open ? <ExpandLessRoundedIcon /> : <ExpandMoreRoundedIcon />}
        className={cx("rb-nav__pill", compact && "is-compact", isActive && "is-active")}
      >
        {text}
      </Button>
      <GroupMenu anchor={anchor} onClose={() => setAnchor(null)} groupIndex={groupIndex} pathname={pathname} />
    </>
  );
}

/* ─── గుంపు మెనూ: నొక్కిన గుంపు మాలలు మాత్రమే, ఆ బటన్ కిందే చిన్న పెట్టెలో ───
   • ఒక్కో మాల: బొమ్మ + పేరు + ఒక్క లైన్ వివరణ (పూర్తిగా, కత్తిరించకుండా).
   • గుంపుకు ఒక రంగు. ↑ ↓ బాణాలతో, Tab తో కదలవచ్చు; Esc తో మూసివేయవచ్చు.
   • "అన్ని మాలలు" — జ్ఞానమాల పేజీకి (అన్నీ ఒకే చోట). */
const GROUP_COLORS = ["#c25e00", "#0b5cad", "#0f7a1f", "#8a2846", "#6b3fa0", "#00707a"];

function GroupMenu({ anchor, onClose, groupIndex, pathname }: { anchor: HTMLElement | null; onClose: () => void; groupIndex: number; pathname: string | null }) {
  const g = MALA_GROUPS[groupIndex] ?? MALA_GROUPS[0];
  const listRef = useRef<HTMLUListElement>(null);
  const open = Boolean(anchor);
  // తెరవగానే మొదటి మాల మీద focus (కీబోర్డ్‌తో వెంటనే ↑ ↓); మూసినప్పుడు తిరిగి గుంపు బటన్ మీదకు
  useEffect(() => {
    if (!open) return;
    let tries = 0;
    let id = 0;
    const focusFirst = () => {
      const first = listRef.current?.querySelector<HTMLAnchorElement>("a");
      if (first) first.focus({ preventScroll: true });
      else if (tries++ < 10) id = requestAnimationFrame(focusFirst);
    };
    id = requestAnimationFrame(focusFirst);
    const button = anchor;
    return () => {
      cancelAnimationFrame(id);
      if (button && document.activeElement && !document.activeElement.closest(".rb-dd") && document.activeElement !== document.body) return;
      button?.focus({ preventScroll: true });
    };
  }, [open, anchor]);
  const onKey = (e: React.KeyboardEvent) => {
    if (e.key !== "ArrowDown" && e.key !== "ArrowUp") return;
    const links = Array.from(listRef.current?.querySelectorAll<HTMLAnchorElement>("a") ?? []);
    const i = links.indexOf(document.activeElement as HTMLAnchorElement);
    const next = links[(i + (e.key === "ArrowDown" ? 1 : -1) + links.length) % links.length];
    next?.focus();
    e.preventDefault();
  };
  return (
    <Popover
      open={open}
      onClose={onClose}
      anchorEl={anchor}
      anchorOrigin={{ vertical: "bottom", horizontal: "left" }}
      transformOrigin={{ vertical: "top", horizontal: "left" }}
      transitionDuration={{ enter: 160, exit: 100 }}
      slotProps={{ paper: { className: "rb-dd", style: { "--g": GROUP_COLORS[groupIndex % GROUP_COLORS.length] } as React.CSSProperties } }}
    >
      <nav aria-label={`${g.label} మాలలు`} onKeyDown={onKey}>
        <p className="rb-dd__h">
          <g.Icon className="rb-dd__hicon" aria-hidden="true" /> {g.label}
        </p>
        <ul ref={listRef} className="rb-dd__list">
          {g.items.map((m) => {
            const active = isActivePath(m.path, pathname);
            return (
              <li key={m.path}>
                <Link href={m.path} onClick={onClose} aria-current={active ? "page" : undefined} className={cx("rb-dd__link", active && "is-active")}>
                  <span className="rb-dd__icon" aria-hidden="true">
                    <m.Icon />
                  </span>
                  <span className="rb-dd__text">
                    <span className="rb-dd__name">{m.label}</span>
                    <span className="rb-dd__intro">{m.intro}</span>
                  </span>
                </Link>
              </li>
            );
          })}
        </ul>
        <Link href="/gnanamala" onClick={onClose} className="rb-dd__all">
          అన్ని మాలలు ఒకే చోట <ArrowForwardRoundedIcon aria-hidden="true" />
        </Link>
      </nav>
    </Popover>
  );
}

/* ─── one row of the bar ─── */
function DesktopNav({ compact, pathname }: { compact: boolean; pathname: string | null }) {
  return (
    <>
      <BarLink href="/" active={pathname === "/"} compact={compact}>
        {HOME_LABEL}
      </BarLink>

      <BarLink href="/open-source" active={isActivePath("/open-source", pathname)} compact={compact}>
        {OPEN_SOURCE_LABEL}
      </BarLink>

      {NAV_GROUPS.map((g) => (
        <DesktopGroup key={g.label} group={g} compact={compact} pathname={pathname} />
      ))}

      {compact ? (
        <Tooltip title="అభిప్రాయం">
          <IconButton component="a" href={FEEDBACK_URL} target="_blank" rel="noopener noreferrer" aria-label="అభిప్రాయం (కొత్త ట్యాబ్‌లో)" className="rb-nav__icon-btn">
            <ChatBubbleOutlineRoundedIcon />
          </IconButton>
        </Tooltip>
      ) : (
        <a href={FEEDBACK_URL} target="_blank" rel="noopener noreferrer" aria-label="అభిప్రాయం (కొత్త ట్యాబ్‌లో)" className="rb-nav__pill rb-nav__outline">
          <ChatBubbleOutlineRoundedIcon className="rb-nav__gicon" aria-hidden="true" /> అభిప్రాయం
        </a>
      )}

      {/* మెనూ పిల్స్ కి, కింది యుటిలిటీ ఐకాన్లకి మధ్య విడిగా కనిపించేలా ఒక చిన్న గీత (2026-12) */}
      <span className="rb-nav__sep" aria-hidden="true" />

      {/* ప్రతి పేజీలోనూ పైన ఒకే వెతుకు బటన్ (2026-12) */}
      <NavSearch />
      <NavColorPicker variant="bar" />
      <ThemeToggleButton variant={compact ? "icon" : "bar"} />
      <UserButton variant={compact ? "compact" : "bar"} />
    </>
  );
}

/* ─── ☰ drawer ─── */
function DrawerItem({ item, pathname, onClose }: { item: NavItem; pathname: string | null; onClose: () => void }) {
  const active = isActivePath(item.path, pathname);
  return (
    <ListItem component={Link} href={item.path} onClick={onClose} aria-current={active ? "page" : undefined} className={cx("rb-drawer__item", active && "is-active")}>
      <ListItemText primary={item.label} secondary={active ? "మీరు ఇక్కడ ఉన్నారు" : undefined} />
    </ListItem>
  );
}

function NavDrawer({ open, onClose, pathname }: { open: boolean; onClose: () => void; pathname: string | null }) {
  const [query, setQuery] = useState("");
  const q = query.trim().toLowerCase();

  useEffect(() => {
    if (!open) setQuery("");
  }, [open]);

  const groups = useMemo(() => {
    if (!q) return NAV_GROUPS;
    return NAV_GROUPS.map((g) => (g.label.toLowerCase().includes(q) ? g : { ...g, items: g.items.filter((i) => i.label.toLowerCase().includes(q)) })).filter((g) => g.items.length);
  }, [q]);

  const showHome = !q || HOME_LABEL.includes(q);
  const showOpenSource = !q || OPEN_SOURCE_LABEL.toLowerCase().includes(q);
  const nothing = !groups.length && !showHome && !showOpenSource;

  return (
    <Drawer anchor="right" open={open} onClose={onClose} slotProps={{ paper: { className: "rb-drawer" } }}>
      <nav aria-label="ప్రధాన మెనూ" className="rb-drawer__nav">
        <div className="rb-drawer__head">
          <p className="rb-drawer__title">రత్నాలబాల–జ్ఞానమాల</p>
          <Button onClick={onClose} startIcon={<CloseRoundedIcon />} className="rb-drawer__close">
            మూసివేయండి
          </Button>
        </div>

        <div className="rb-drawer__search-wrap">
          <label className="rb-drawer__search">
            <SearchRoundedIcon aria-hidden />
            <InputBase value={query} onChange={(e) => setQuery(e.target.value)} placeholder="మాల పేరు వెతకండి" inputProps={{ "aria-label": "మాల పేరు వెతకండి", type: "search" }} />
          </label>
        </div>

        <div className="rb-drawer__user">
          <UserButton variant="row" />
        </div>

        {/* ముఖ పేజీ రూపం (చాట్ / క్లాసిక్): ఇక్కడ లేబుల్‌తో స్పష్టంగా — పైన ఐకాన్ల వరుసలో అస్పష్టంగా ఉండేది (2026-12) */}
        <div className="rb-drawer__style">
          <p className="rb-drawer__style-h">ముఖ పేజీ రూపం</p>
          <StyleToggle />
        </div>

        <div className="rb-drawer__body">
          <List disablePadding>
            {showHome && <DrawerItem item={{ label: HOME_LABEL, path: "/" }} pathname={pathname === "/" ? "/" : null} onClose={onClose} />}
            {showOpenSource && <DrawerItem item={{ label: OPEN_SOURCE_LABEL, path: "/open-source" }} pathname={pathname} onClose={onClose} />}
            {groups.map((g) => (
              <li key={g.label} className="rb-drawer__group">
                <h2 className="rb-drawer__group-title">
                  <g.Icon className="rb-nav__gicon" aria-hidden="true" />
                  {g.label}
                </h2>
                <List disablePadding>
                  {g.items.map((item) => (
                    <DrawerItem key={item.path} item={item} pathname={pathname} onClose={onClose} />
                  ))}
                </List>
              </li>
            ))}
          </List>

          {nothing && (
            <p className="rb-drawer__empty">
              &ldquo;{query}&rdquo; పేరుతో మాల దొరకలేదు. పేరులో కొంత భాగం మాత్రమే టైప్ చేసి చూడండి (ఉదా: &ldquo;పద్య&rdquo;).
            </p>
          )}

          <Divider className="rb-drawer__divider" />
          <ThemeToggleButton variant="list" />
          <NavColorPicker variant="list" />
          <ListItemButton component="a" href={FEEDBACK_URL} target="_blank" rel="noopener noreferrer" onClick={onClose} className="rb-drawer__row">
            <ChatBubbleOutlineRoundedIcon />
            <ListItemText primary="అభిప్రాయం చెప్పండి" secondary="కొత్త ట్యాబ్‌లో తెరుచుకుంటుంది" />
          </ListItemButton>
        </div>
      </nav>
    </Drawer>
  );
}

/* ─── "does it fit on one row?" — measured (font & text size change widths) ─── */
type NavMode = "full" | "compact" | "drawer";
const useIsoLayoutEffect = typeof window !== "undefined" ? useLayoutEffect : useEffect;

function useNavMode() {
  const toolbarRef = useRef<HTMLDivElement>(null);
  const brandRef = useRef<HTMLAnchorElement>(null);
  const fullRef = useRef<HTMLDivElement>(null);
  const compactRef = useRef<HTMLDivElement>(null);
  const [mode, setMode] = useState<NavMode | null>(null);

  const measure = useCallback(() => {
    const bar = toolbarRef.current;
    const brand = brandRef.current;
    if (!bar || !brand) return;
    const cs = getComputedStyle(bar);
    const available = bar.clientWidth - parseFloat(cs.paddingLeft) - parseFloat(cs.paddingRight) - brand.offsetWidth - 24;
    const full = fullRef.current?.scrollWidth ?? Infinity;
    const compact = compactRef.current?.scrollWidth ?? Infinity;
    // డెస్క్‌టాప్ వెడల్పుల్లో (≥900px) ఎప్పుడూ ☰ డ్రాయర్‌కు పడిపోకూడదు — "నిలువు మాలలు" డ్రాప్‌డౌన్లతో
    // ఒక సాధారణ (standard) మెనూగానే కనిపించాలి; ఇరుకుగా ఉంటే compact లేబుళ్ళతో అయినా అదే పద్ధతి (2026-12)
    const isDesktopWidth = typeof window !== "undefined" && window.innerWidth >= 900;
    if (full <= available) setMode("full");
    else if (compact <= available || isDesktopWidth) setMode("compact");
    else setMode("drawer");
  }, []);

  useIsoLayoutEffect(() => {
    measure();
    const ro = new ResizeObserver(() => measure());
    [toolbarRef, brandRef, fullRef, compactRef].forEach((r) => r.current && ro.observe(r.current));
    document.fonts?.ready.then(measure).catch(() => {});
    document.fonts?.addEventListener?.("loadingdone", measure);
    return () => {
      ro.disconnect();
      document.fonts?.removeEventListener?.("loadingdone", measure);
    };
  }, [measure]);

  return { mode, toolbarRef, brandRef, fullRef, compactRef };
}

function MeasureCopy({ innerRef, compact }: { innerRef: React.RefObject<HTMLDivElement | null>; compact: boolean }) {
  return (
    <div aria-hidden className="rb-nav__measure">
      <div ref={innerRef} {...{ inert: true }} className="rb-nav__measure-inner">
        <DesktopNav compact={compact} pathname={null} />
      </div>
    </div>
  );
}

/* ─── navbar ─── */
function NavbarView({ pathname }: { pathname: string | null }) {
  const [drawerOpen, setDrawerOpen] = useState(false);
  const { mode, toolbarRef, brandRef, fullRef, compactRef } = useNavMode();
  const closeDrawer = useCallback(() => setDrawerOpen(false), []);

  useEffect(() => setDrawerOpen(false), [pathname]);

  return (
    <>
      <a href={`#${MAIN_CONTENT_ID}`} onClick={skipToMainContent} className="rb-skip-link">
        ప్రధాన కంటెంట్‌కు వెళ్ళండి
      </a>

      <AppBar position="sticky" elevation={0} className="rb-nav">
        <Toolbar ref={toolbarRef} disableGutters className="rb-nav__bar" data-mode={mode ?? "auto"}>
          <Link ref={brandRef} href="/" aria-label="రత్నాలబాల–జ్ఞానమాల, ముంగిలి" className="rb-nav__brand">
            {/* తాతగారి బొమ్మ — ముంగిలి హీరో నుంచి ఇక్కడికి తరలించాం, ఎప్పుడూ కనిపించేలా (2026-12) */}
            <img src="/kavi-hero.webp" alt="" width={32} height={32} className="rb-nav__kavi" decoding="async" fetchPriority="low" />
            <span className="rb-nav__brand-text">
              <span className="rb-show-xs">రత్నాలబాల</span>
              <span className="rb-hide-xs">రత్నాలబాల–జ్ఞానమాల</span>
            </span>
          </Link>

          <MeasureCopy innerRef={fullRef} compact={false} />
          <MeasureCopy innerRef={compactRef} compact />

          <nav aria-label="ప్రధాన మెనూ" className="rb-nav__desktop">
            <DesktopNav compact={mode === "compact"} pathname={pathname} />
          </nav>

          {/* ☰ with a word — three lines alone may not be clear to older readers */}
          <div className="rb-nav__compact-tools">
            <NavSearch />
            <UserButton variant="mini" />
            {/* చిన్న తెరలో ఐకాన్ మాత్రమే (అక్షరం దాక్కుంటుంది, aria-label తోనే అందుబాటు) */}
            <Button onClick={() => setDrawerOpen(true)} aria-expanded={drawerOpen} aria-haspopup="dialog" aria-label="మెనూ తెరవండి" startIcon={<MenuIcon />} className="rb-nav__pill rb-nav__outline rb-nav__menu-btn">
              <span className="rb-nav__menu-txt">మెనూ</span>
            </Button>
          </div>
        </Toolbar>
      </AppBar>

      <NavDrawer open={drawerOpen} onClose={closeDrawer} pathname={pathname} />
      <LoginResultNote />
    </>
  );
}

function NavbarWithPath() {
  return <NavbarView pathname={usePathname()} />;
}

export default function Navbar() {
  return (
    <Suspense fallback={<NavbarView pathname={null} />}>
      <NavbarWithPath />
    </Suspense>
  );
}
