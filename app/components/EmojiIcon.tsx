/* emoji బదులు yuktai icon (UI లో emoji లు వద్దు — వరుసగా కనిపించేలా, అందరి పరికరాల్లో ఒకేలా).
   పాత emoji ని ఇస్తే దానికి సరిపోయే icon; సరిపోయేది లేకపోతే ఏమీ చూపదు (అలంకారం మాత్రమే కాబట్టి).
   ఎప్పుడూ aria-hidden — అర్థం పక్కన ఉన్న మాటలోనే ఉంటుంది. */

import * as I from "@yuktishaalaa/yuktai/icons";

type IconComp = (p: { size?: number | string; className?: string; "aria-hidden"?: boolean | "true" }) => React.ReactElement | null;

const MAP: Record<string, keyof typeof I> = {
  "🔊": "SpeakerIcon", "🔈": "SpeakerIcon", "🔉": "SpeakerIcon", "🔇": "VolumeOffIcon", "🎧": "HeadphonesIcon",
  "📖": "ReadingIcon", "📘": "BookIcon", "📚": "BookIcon", "📕": "BookIcon", "📗": "BookIcon", "📙": "BookIcon", "📜": "QuoteIcon",
  "✓": "CheckIcon", "✅": "CheckIcon", "✔": "CheckIcon", "☑": "CheckIcon",
  "📊": "BarChartIcon", "📈": "TrendingUpIcon", "📉": "TrendingDownIcon",
  "🎵": "MusicIcon", "🎶": "MusicIcon", "🎼": "MusicIcon", "🎸": "MusicIcon", "🎻": "MusicIcon", "🥁": "MusicIcon", "🪘": "MusicIcon", "🎹": "MusicIcon", "🪕": "MusicIcon", "🎺": "MusicIcon",
  "🤖": "RobotIcon", "🔤": "AbcIcon", "🔠": "AbcIcon", "🔡": "AbcIcon", "🔢": "AbcIcon", "🅰": "AbcIcon",
  "✨": "SparkIcon", "🎉": "SparkIcon", "🚀": "SparkIcon", "🌟": "StarIcon", "⭐": "StarIcon", "🏆": "TrophyIcon", "🥇": "TrophyIcon", "🎯": "TargetIcon",
  "📦": "StorageIcon", "💡": "BulbIcon", "🔍": "SearchIcon", "🔎": "SearchIcon", "🔒": "LockIcon", "🔐": "LockIcon", "🔓": "UnlockIcon", "🔑": "KeyIcon",
  "📄": "FileIcon", "📝": "PenIcon", "📃": "FileIcon", "📑": "FileIcon", "📂": "FileIcon", "📁": "FileIcon", "🗂": "FileIcon", "📰": "FileIcon", "🖨": "FileIcon",
  "📱": "PhoneIcon", "📲": "PhoneIcon", "💻": "ComputerIcon", "🖥": "ComputerIcon", "⌨": "KeyboardIcon", "🖱": "TouchIcon", "👆": "TouchIcon",
  "⚙": "ToolsIcon", "🛠": "ToolsIcon", "🔧": "ToolsIcon", "🎛": "ToolsIcon", "🧰": "ToolsIcon",
  "🎤": "MicIcon", "🎙": "MicIcon", "🎨": "PaletteIcon", "🖌": "PaletteIcon", "🧠": "BrainIcon",
  "✕": "CloseIcon", "❌": "CloseIcon", "✖": "CloseIcon", "🚫": "CloseIcon",
  "🔄": "RepeatIcon", "🔁": "RepeatIcon", "🔃": "RepeatIcon", "🔀": "ShuffleIcon",
  "⚠": "AlertIcon", "🔔": "AlertIcon", "❗": "AlertIcon", "ℹ": "InfoIcon", "❓": "HelpIcon", "❔": "HelpIcon",
  "🙏": "NamaskarIcon", "🕉": "TempleIcon", "🛕": "TempleIcon", "🪔": "LampIcon",
  "⬆": "ArrowUpIcon", "⬇": "ArrowDownIcon", "⬅": "ArrowLeftIcon", "➡": "ArrowRightIcon", "↩": "UndoIcon", "↪": "RedoIcon",
  "📥": "DownloadIcon", "📤": "UploadIcon", "💾": "SaveIcon", "🗑": "DeleteIcon", "🧹": "CleaningIcon",
  "✍": "PenIcon", "✏": "PenIcon", "🖊": "PenIcon", "🖋": "PenIcon",
  "🏠": "HomeIcon", "🏡": "HomeIcon", "⏱": "ClockIcon", "⏰": "ClockIcon", "⌛": "ClockIcon", "⏳": "ClockIcon", "🕐": "ClockIcon",
  "👩": "PersonIcon", "👨": "PersonIcon", "👶": "PersonIcon", "🧒": "PersonIcon", "👦": "PersonIcon", "👧": "PersonIcon", "🧑": "PersonIcon", "👤": "PersonIcon",
  "👥": "UsersIcon", "👪": "UsersIcon", "👨‍👩‍👧": "UsersIcon",
  "☰": "MenuIcon", "📅": "CalendarIcon", "📆": "CalendarIcon", "🗓": "CalendarIcon",
  "🌐": "GlobeIcon", "🌍": "GlobeIcon", "🌏": "GlobeIcon", "🗺": "MapIcon", "📍": "PinIcon", "🧭": "ExploreIcon",
  "⚡": "SpeedIcon", "🖼": "ImageIcon", "🏞": "ImageIcon", "📷": "ImageIcon", "📸": "ImageIcon", "🌄": "ImageIcon",
  "➕": "PlusIcon", "➖": "MinusIcon", "🎬": "MovieIcon", "🎞": "MovieIcon", "📺": "MovieIcon", "📹": "MovieIcon", "🎥": "MovieIcon",
  "💬": "ChatIcon", "🗨": "ChatIcon", "💭": "ChatIcon",
  "▶": "PlayIcon", "⏯": "PlayIcon", "⏸": "PauseIcon", "⏹": "StopIcon", "⏭": "SkipIcon", "⏩": "SkipIcon",
  "📋": "CopyIcon", "❤": "HeartIcon", "💖": "HeartIcon", "♥": "HeartIcon", "🔗": "LinkIcon",
  "🎓": "SchoolIcon", "🏫": "SchoolIcon", "🧘": "MeditateIcon", "☀": "SunIcon", "🌞": "SunIcon", "🌅": "SunriseIcon", "🌇": "SunsetIcon", "🌙": "MoonIcon", "🌛": "MoonIcon",
  "🎮": "TrophyIcon", "🧩": "IntegrationIcon", "👀": "EyeIcon", "👁": "EyeIcon", "🎁": "GiftIcon", "🎂": "CakeIcon",
  "🤔": "HelpIcon", "✿": "StarIcon", "💯": "CheckIcon", "📿": "TempleIcon", "🌼": "StarIcon", "🌸": "StarIcon", "🌺": "StarIcon", "💐": "GiftIcon",
  "🌱": "SparkIcon", "🆕": "SparkIcon", "👉": "ArrowRightIcon", "➔": "ArrowRightIcon", "➜": "ArrowRightIcon", "→": "ArrowRightIcon", "🎲": "ShuffleIcon",
  "☁": "CloudIcon", "📡": "WifiIcon", "🔌": "PlugIcon", "💰": "WalletIcon", "⚖": "GavelIcon", "🧪": "BugReportIcon",
};

const strip = (e: string) => e.replace(/️/g, "");

/** రంగు చతురస్రాలు (పట్టికల గుర్తులు) — రంగే అర్థం కాబట్టి icon కాదు, రంగు పెట్టె */
const SQUARES: Record<string, string> = { "🟩": "#1f8a3b", "🟥": "#c0392b", "🟨": "#e0a100", "🟦": "#1f4e8c", "⬜": "#e5e7eb", "⬛": "#111111" };

/** emoji → icon (లేకపోతే null) */
export default function EmojiIcon({ e, size = "1.1em" }: { e: string; size?: number | string }) {
  const sq = SQUARES[strip(e)];
  if (sq) return <span className="rb-emoji-sq" style={{ background: sq }} aria-hidden="true" />;
  const name = MAP[strip(e)] ?? MAP[e];
  if (!name) return null;
  const C = I[name] as unknown as IconComp;
  return <C size={size} className="rb-emoji-icon" aria-hidden="true" />;
}
