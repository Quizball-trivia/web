import { SOUND_FILES } from '@/lib/sounds/gameSounds';
import { createPitchPainter } from './components/MatchPitch';
import { formationSpots, frameAt, type Highlight, type MatchScript } from './matchSim';

/**
 * A goal as a short upright video for stories and chats: the move on the pitch, who scored it and QuizBall's name. It is
 * played once on a hidden canvas and recorded there, so it takes as long to make as it lasts.
 */

const W = 720, H = 1280;
const PITCH = { x: 0, y: 330, size: 720 };
/** The closing card stays this long after the celebration. */
const END_MS = 1500;
const FPS = 30;
const FONT = 'Poppins, "Noto Sans Arabic", "Noto Sans Georgian", system-ui, sans-serif';
/** The first the browser can write: MP4 opens everywhere, WebM is what the others make. */
const TYPES = ['video/mp4;codecs=avc1.42E01F,mp4a.40.2', 'video/mp4', 'video/webm;codecs=vp9,opus', 'video/webm;codecs=vp8,opus', 'video/webm'];

export interface GoalVideoText {
  /** "Goal of the tournament", the scorer, what kind of goal, his manager and the minute. */
  title: string; player: string; kind: string | null; manager: string;
  home: string; away: string; score: string;
  /** On the closing card, over the address. */
  invite: string;
}

export function goalVideoType(): string | null {
  if (typeof window === 'undefined' || typeof MediaRecorder === 'undefined' || typeof HTMLCanvasElement.prototype.captureStream !== 'function') return null;
  return TYPES.find((type) => MediaRecorder.isTypeSupported(type)) ?? null;
}

const token = (name: string) => `hsl(${getComputedStyle(document.documentElement).getPropertyValue(`--${name}`).trim()})`;

function loadImage(src: string): Promise<HTMLImageElement | null> {
  return new Promise((resolve) => {
    const image = new window.Image();
    image.onload = () => resolve(image);
    image.onerror = () => resolve(null);
    image.src = src;
  });
}

/** One line, made smaller until it fits. */
function line(ctx: CanvasRenderingContext2D, text: string, y: number, weight: number, size: number, color: string, width = W - 80) {
  let px = size;
  ctx.font = `${weight} ${px}px ${FONT}`;
  while (px > 18 && ctx.measureText(text).width > width) { px -= 2; ctx.font = `${weight} ${px}px ${FONT}`; }
  ctx.textAlign = 'center';
  ctx.fillStyle = color;
  ctx.fillText(text, W / 2, y, width);
}

/** The app's icon, with an app icon's round corners. */
function badge(ctx: CanvasRenderingContext2D, image: HTMLImageElement | null, x: number, y: number, size: number) {
  if (!image) return;
  const r = size * 0.22;
  ctx.save();
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + size, y, x + size, y + size, r);
  ctx.arcTo(x + size, y + size, x, y + size, r);
  ctx.arcTo(x, y + size, x, y, r);
  ctx.arcTo(x, y, x + size, y, r);
  ctx.clip();
  ctx.drawImage(image, x, y, size, size);
  ctx.restore();
}

/** A picture, a font or a sound that does not come in this long is done without: the video matters more. */
const ASSET_MS = 4000;
const within = <T>(work: Promise<T>): Promise<T | null> => new Promise((resolve) => {
  const timer = window.setTimeout(() => resolve(null), ASSET_MS);
  work.then(resolve, () => resolve(null)).finally(() => window.clearTimeout(timer));
});

/** The crowd, put on the recording only: nothing is heard while it is made. Null when the browser cannot, or it takes too long. */
async function crowdTrack(shotAtMs: number, signal: AbortSignal): Promise<{ track: MediaStreamTrack; start: () => void; stop: () => void } | null> {
  let context: AudioContext | null = null;
  // Given up on when the page is left, or after the wait: then everything it opened is closed at once.
  const control = new AbortController();
  const giveUp = () => control.abort();
  const timer = window.setTimeout(giveUp, ASSET_MS);
  signal.addEventListener('abort', giveUp);
  try {
    const audio = context = new AudioContext();
    const out = audio.createMediaStreamDestination();
    const load = async () => {
      const buffers = await Promise.all([SOUND_FILES.crowdBuild, SOUND_FILES.openingCrowdRoar].map(async (url) => audio.decodeAudioData(await (await fetch(url, { signal: control.signal })).arrayBuffer())));
      await audio.resume();
      return buffers;
    };
    const [build, roar] = await Promise.race([load(), new Promise<never>((_, reject) => {
      if (signal.aborted) giveUp();
      if (control.signal.aborted) reject(new Error('stopped'));
      control.signal.addEventListener('abort', () => reject(new Error('stopped')));
    })]);
    const at = (buffer: AudioBuffer, delayS: number, volume: number, forS?: number) => {
      const source = audio.createBufferSource();
      const gain = audio.createGain();
      source.buffer = buffer;
      gain.gain.value = volume;
      source.connect(gain).connect(out);
      source.start(audio.currentTime + delayS, 0, forS);
    };
    return {
      track: out.stream.getAudioTracks()[0],
      start: () => { at(build, 0, 0.7, shotAtMs / 1000 + 0.2); at(roar, shotAtMs / 1000, 0.9); },
      stop: () => void audio.close().catch(() => undefined),
    };
  } catch {
    void context?.close().catch(() => undefined);
    return null;
  } finally {
    window.clearTimeout(timer);
    signal.removeEventListener('abort', giveUp);
  }
}

/** Plays the goal once and hands back the video. Rejects when the browser gives up on it, or the page is left meanwhile. */
export async function recordGoalVideo({ script, highlight, colors, text, type, onProgress, signal }: {
  script: MatchScript; highlight: Highlight; colors: [string, string]; text: GoalVideoText; type: string;
  onProgress: (share: number) => void; signal: AbortSignal;
}): Promise<File> {
  const lengthMs = highlight.buildMs + highlight.shotMs + highlight.afterMs;
  const canvas = document.createElement('canvas');
  canvas.width = W; canvas.height = H;
  const pitch = document.createElement('canvas');
  pitch.width = PITCH.size; pitch.height = PITCH.size;
  const ctx = canvas.getContext('2d'), pitchCtx = pitch.getContext('2d');
  if (!ctx || !pitchCtx) throw new Error('no canvas');
  const [logo, sound] = await Promise.all([
    within(loadImage('/assets/brand/quizball-icon-512.png')),
    crowdTrack(highlight.buildMs + highlight.shotMs, signal),
    document.fonts ? within(document.fonts.load('800 60px Poppins')) : null,
  ]);
  if (signal.aborted) { sound?.stop(); throw new Error('stopped'); }
  const page = token('surface-page'), yellow = token('brand-yellow'), green = token('brand-green'), red = token('brand-red-soft');
  const spots = script.teams.map(formationSpots);
  const paint = createPitchPainter(script, colors);

  const draw = (ms: number) => {
    paint(pitchCtx, PITCH.size, PITCH.size, frameAt(script, spots, highlight.startMs + Math.min(ms, lengthMs - 40)), { ratio: 2, fill: true });
    ctx.fillStyle = page;
    ctx.fillRect(0, 0, W, H);
    badge(ctx, logo, W / 2 - 42, 34, 84);
    line(ctx, text.title, 160, 700, 30, yellow);
    line(ctx, text.player, 232, 800, 68, '#FFFFFF');
    line(ctx, [text.kind, text.manager].filter(Boolean).join(' · '), 290, 600, 28, 'rgba(255,255,255,0.8)');
    ctx.drawImage(pitch, PITCH.x, PITCH.y);
    // The score of the match: both managers in their colours.
    ctx.font = `800 52px ${FONT}`;
    const middle = ctx.measureText(text.score).width / 2 + 34;
    line(ctx, text.score, 1128, 800, 52, '#FFFFFF');
    [text.home, text.away].forEach((name, side) => {
      const room = W / 2 - middle - 40;
      let px = 30;
      ctx.font = `700 ${px}px ${FONT}`;
      while (px > 18 && ctx.measureText(name).width > room) { px -= 2; ctx.font = `700 ${px}px ${FONT}`; }
      ctx.textAlign = side === 0 ? 'right' : 'left';
      ctx.fillStyle = colors[side];
      ctx.fillText(name, W / 2 + (side === 0 ? -middle : middle), 1122, room);
    });
    line(ctx, 'quizball.io', 1218, 800, 40, green);
    [red, yellow, green].forEach((color, index) => { ctx.fillStyle = color; ctx.fillRect((W / 3) * index, H - 12, W / 3 + 1, 12); });
    const end = Math.min(1, Math.max(0, (ms - lengthMs) / 260));
    if (end > 0) {
      ctx.globalAlpha = end;
      ctx.fillStyle = 'rgba(0,0,0,0.78)';
      ctx.fillRect(PITCH.x, PITCH.y, PITCH.size, PITCH.size);
      badge(ctx, logo, W / 2 - 110, PITCH.y + 130, 220);
      line(ctx, text.invite, PITCH.y + 440, 800, 44, '#FFFFFF');
      line(ctx, 'quizball.io', PITCH.y + 520, 800, 60, yellow);
      ctx.globalAlpha = 1;
    }
  };

  draw(0);
  const stream = canvas.captureStream(FPS);
  if (sound) stream.addTrack(sound.track);
  const recorder = new MediaRecorder(stream, { mimeType: type, videoBitsPerSecond: 5_000_000 });
  const parts: Blob[] = [];
  let broken = false;
  recorder.ondataavailable = (event) => { if (event.data.size > 0) parts.push(event.data); };
  // (A recorder that fails stops as well, so this always comes.)
  const done = new Promise<void>((resolve) => { recorder.onstop = () => resolve(); });
  let raf = 0;
  try {
    recorder.start();
    sound?.start();
    const startedAt = performance.now();
    await new Promise<void>((resolve, reject) => {
      // A page in the background is not drawn: half a video is no video.
      const hidden = () => { if (document.hidden) finish(() => reject(new Error('hidden'))); };
      const stop = () => finish(() => reject(new Error('stopped')));
      const finish = (end: () => void) => { document.removeEventListener('visibilitychange', hidden); recorder.onerror = () => { broken = true; }; signal.removeEventListener('abort', stop); end(); };
      document.addEventListener('visibilitychange', hidden);
      signal.addEventListener('abort', stop);
      recorder.onerror = () => { broken = true; finish(() => reject(new Error('recorder'))); };
      const tick = () => {
        const ms = performance.now() - startedAt;
        try { draw(ms); } catch (error) { finish(() => reject(error)); return; }
        onProgress(Math.min(1, ms / (lengthMs + END_MS)));
        if (ms >= lengthMs + END_MS) finish(resolve);
        else raf = window.requestAnimationFrame(tick);
      };
      // (He may have left the tab, or the page, while the pictures and sounds were fetched.)
      if (signal.aborted) stop();
      else if (document.hidden) hidden();
      else raf = window.requestAnimationFrame(tick);
    });
    if (recorder.state !== 'inactive') recorder.stop();
    await done;
    if (broken) throw new Error('recorder');
  } finally {
    window.cancelAnimationFrame(raf);
    if (recorder.state !== 'inactive') recorder.stop();
    stream.getTracks().forEach((track) => track.stop());
    sound?.stop();
  }
  const plain = type.split(';')[0];
  if (parts.length === 0) throw new Error('empty');
  return new File(parts, `quizball-goal.${plain === 'video/mp4' ? 'mp4' : 'webm'}`, { type: plain });
}
