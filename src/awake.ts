/**
 * Two things a tablet's browser does not do by itself while a game is played on it: keep the screen from going dark,
 * and give the page the whole screen.
 */

/**
 * Keeps the screen on while `playing()` says so. Where the browser has a wake lock (on https and on this computer
 * itself), that is used. Over the home network's plain address it does not exist: there a touched device plays a
 * tiny silent film in a loop, which keeps a tablet awake as any film does. Either has to be asked for while the
 * player is touching the screen, so it is asked again at every touch until it holds.
 */
export function keepAwake(playing: () => boolean): void {
  let lock: WakeLockSentinel | null = null;
  let film: HTMLVideoElement | null = null;
  const touched = window.matchMedia('(pointer: coarse)').matches;
  const hold = async (): Promise<void> => {
    if (!playing() || document.visibilityState !== 'visible') {
      void lock?.release().catch(() => undefined);
      lock = null;
      film?.pause();
      return;
    }
    if ('wakeLock' in navigator) {
      if (lock && !lock.released) return;
      try {
        lock = await navigator.wakeLock.request('screen');
      } catch {
        // Refused for now (a battery saver, a page not yet touched): the next touch asks again.
      }
      return;
    }
    if (!touched) return;
    if (!film) {
      film = document.createElement('video');
      film.src = `${import.meta.env.BASE_URL}awake.mp4`;
      film.loop = true;
      film.playsInline = true;
      film.setAttribute('playsinline', '');
      film.setAttribute('title', 'Glowmere');
    }
    if (film.paused) void film.play().catch(() => undefined);
  };
  for (const kind of ['pointerdown', 'keydown'] as const) window.addEventListener(kind, () => void hold(), { passive: true });
  document.addEventListener('visibilitychange', () => void hold());
}

/** The page's own names for the full screen, old and new: Safari on a tablet knew only the old ones for a long time. */
type OldPage = Document & { webkitFullscreenEnabled?: boolean; webkitFullscreenElement?: Element | null; webkitExitFullscreen?: () => void };
type OldRoot = HTMLElement & { webkitRequestFullscreen?: () => void };

/** Giving the page the whole screen and taking it back. `can` is false where the browser will not do it at all. */
export const fullScreen = {
  get can(): boolean {
    const page = document as OldPage;
    return !!(page.fullscreenEnabled || page.webkitFullscreenEnabled);
  },
  get on(): boolean {
    const page = document as OldPage;
    return !!(page.fullscreenElement ?? page.webkitFullscreenElement);
  },
  /** Whether the page already has the whole screen because it was opened from the home screen. */
  get alone(): boolean {
    return window.matchMedia('(display-mode: standalone), (display-mode: fullscreen)').matches || (navigator as Navigator & { standalone?: boolean }).standalone === true;
  },
  toggle(): void {
    const page = document as OldPage;
    const root = document.documentElement as OldRoot;
    if (this.on) {
      if (page.exitFullscreen) void page.exitFullscreen().catch(() => undefined);
      else page.webkitExitFullscreen?.();
    } else if (root.requestFullscreen) void root.requestFullscreen({ navigationUI: 'hide' }).catch(() => undefined);
    else root.webkitRequestFullscreen?.();
  },
  /** Calls back whenever the page gets or loses the whole screen. */
  watch(listener: () => void): void {
    for (const kind of ['fullscreenchange', 'webkitfullscreenchange']) document.addEventListener(kind, listener);
  },
};
