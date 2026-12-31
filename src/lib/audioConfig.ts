/**
 * Two-Track Party Soundtrack Configuration
 *
 * You can either:
 * 1. Paste your Cloudinary direct audio URLs below (recommended), OR
 * 2. Put MP3 files in `public/audio/` and use "/audio/ambient.mp3" & "/audio/special.mp3", OR
 * 3. Set NEXT_PUBLIC_BG_MUSIC_URL / NEXT_PUBLIC_SPECIAL_SONG_URL / NEXT_PUBLIC_SPECIAL_SONG_TIME in .env
 */
export const AUDIO_CONFIG = {
  // Track 1: Loops continuously in the background
  bgMusicUrl:
    process.env.NEXT_PUBLIC_BG_MUSIC_URL ||
    "https://res.cloudinary.com/drai7530k/video/upload/v1798726803/zephiramusic-lofi-loop-589689_qp6vgb.mp3",

  // Track 2: Plays once at `specialSongTime` (24h local time "HH:MM:SS"), then resumes Track 1
  specialSongUrl:
    process.env.NEXT_PUBLIC_SPECIAL_SONG_URL ||
    "https://res.cloudinary.com/drai7530k/video/upload/v1798726802/Europe_-_The_Final_Countdown_iaiayd.mp3",

  // 1m 58s before midnight -> 23:58:02 so 1:58.14 hits right at 00:00:00
  specialSongTime: process.env.NEXT_PUBLIC_SPECIAL_SONG_TIME || "23:58:02",
};

/**
 * Resolves `specialSongTime` ("HH:MM:SS") to a timestamp relative to `targetMidnightMs`.
 * Returns null if no `specialSongTime` is configured.
 */
export function getSpecialSongStartMs(targetMidnightMs: number): number | null {
  const raw = AUDIO_CONFIG.specialSongTime.trim();
  if (!raw) return null;

  const parts = raw.split(":").map(Number);
  if (parts.length < 2 || parts.some(Number.isNaN)) return null;
  const [hh, mm, ss = 0] = parts;

  const d = new Date(targetMidnightMs);
  if (hh === 0 && mm < 30) {
    d.setHours(hh, mm, ss, 0);
  } else {
    d.setDate(d.getDate() - 1);
    d.setHours(hh, mm, ss, 0);
  }
  return d.getTime();
}
