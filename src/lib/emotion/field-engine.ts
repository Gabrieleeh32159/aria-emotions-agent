import { EMOTIONS } from "./emotions";
import type { EmotionConfig, EmotionKey } from "./types";

interface FieldState {
  rgb: [number, number, number];
  len: number;
  lenVar: number;
  speed: number;
  turb: number;
  spin: number;
  spark: number;
  ring: number;
}

interface Star {
  x: number;
  y: number;
  r: number;
  p: number;
  s: number;
}

interface Ray {
  ang: number;
  ph: number;
  fr: number;
  lf: number;
  sign: number;
}

interface Spark {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
}

interface Ring {
  r: number;
  grow: number;
  life: number;
  w: number;
}

const RAY_COUNT = 200;

function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * t;
}

function col(c: readonly number[], a: number): string {
  return `rgba(${c[0] | 0},${c[1] | 0},${c[2] | 0},${a})`;
}

function stateFrom(cfg: EmotionConfig): FieldState {
  return {
    rgb: [...cfg.rgb],
    len: cfg.len,
    lenVar: cfg.lenVar,
    speed: cfg.speed,
    turb: cfg.turb,
    spin: cfg.spin,
    spark: cfg.spark,
    ring: cfg.ring,
  };
}

/**
 * The emotion field renderer. Plain TypeScript — no React — so it can be unit
 * tested and reused. Ported 1:1 from `emotion-agent.html`, with smooth lerping
 * toward a target emotion, expanding rings, sparks, event bursts, and a starfield.
 */
export class EmotionFieldEngine {
  private readonly canvas: HTMLCanvasElement;
  private readonly ctx: CanvasRenderingContext2D;
  private readonly dpr: number;

  private w = 0;
  private h = 0;
  private stars: Star[] = [];
  private readonly rays: Ray[] = [];
  private sparks: Spark[] = [];
  private rings: Ring[] = [];
  private shake = 0;

  private cur: FieldState = stateFrom(EMOTIONS.neutral);
  private target: FieldState = stateFrom(EMOTIONS.neutral);

  private t = 0;
  private spin = 0;
  private ringT = 0;
  private last = 0;
  private fpsEMA = 60;

  private rafId = 0;
  private running = false;
  private reducedMotion = false;

  constructor(canvas: HTMLCanvasElement) {
    this.canvas = canvas;
    const ctx = canvas.getContext("2d");
    if (!ctx) throw new Error("2D canvas context unavailable");
    this.ctx = ctx;
    this.dpr = Math.min(
      typeof window !== "undefined" ? window.devicePixelRatio || 1 : 1,
      2,
    );

    for (let i = 0; i < RAY_COUNT; i++) {
      this.rays.push({
        ang: (i / RAY_COUNT) * 6.283 + Math.random() * 0.025,
        ph: Math.random() * 6.28,
        fr: 0.6 + Math.random() * 2.0,
        lf: 0.55 + Math.random() * 0.8,
        sign: Math.random() < 0.5 ? -1 : 1,
      });
    }
  }

  setReducedMotion(value: boolean): void {
    this.reducedMotion = value;
  }

  getFps(): number {
    return Math.round(this.fpsEMA);
  }

  setTarget(cfg: EmotionConfig): void {
    this.target = stateFrom(cfg);
  }

  resize(): void {
    const rect = this.canvas.getBoundingClientRect();
    this.w = rect.width;
    this.h = rect.height;
    this.canvas.width = this.w * this.dpr;
    this.canvas.height = this.h * this.dpr;
    this.ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
    this.genStars();
  }

  start(): void {
    if (this.running) return;
    this.running = true;
    this.last = typeof performance !== "undefined" ? performance.now() : 0;
    this.rafId = requestAnimationFrame(this.frame);
  }

  stop(): void {
    this.running = false;
    if (this.rafId) cancelAnimationFrame(this.rafId);
    this.rafId = 0;
  }

  /** Trigger the burst/ring choreography for a given emotion. */
  fireEvent(key: EmotionKey): void {
    if (this.reducedMotion) return;
    const u = Math.min(this.w, this.h);
    if (key === "angry") {
      this.shake = 10;
      for (let i = 0; i < 3; i++)
        this.rings.push({ r: u * 0.12, grow: 1.5, life: 1, w: 2.4 });
      this.burst(90, u, 320);
    } else if (key === "excited") {
      for (let i = 0; i < 4; i++)
        this.rings.push({ r: u * 0.12 + i * 8, grow: 1.2, life: 1, w: 1.8 });
      this.burst(130, u, 260);
    } else if (key === "happy") {
      this.rings.push({ r: u * 0.12, grow: 0.7, life: 1, w: 1.6 });
      this.burst(40, u, 180);
    } else if (key === "curious") {
      this.rings.push({ r: u * 0.12, grow: 1.0, life: 1, w: 1.2 });
      this.rings.push({ r: u * 0.12, grow: 1.4, life: 1, w: 1.0 });
      this.burst(35, u, 200);
    } else if (key === "sad") {
      this.rings.push({ r: u * 0.42, grow: -0.7, life: 1, w: 1.2 });
      this.burst(12, u, 80);
    } else {
      this.rings.push({ r: u * 0.12, grow: 0.6, life: 1, w: 1.2 });
    }
  }

  private genStars(): void {
    this.stars = [];
    const n = Math.round((this.w * this.h) / 9000);
    for (let i = 0; i < n; i++) {
      this.stars.push({
        x: Math.random(),
        y: Math.random(),
        r: Math.random() * 1.2 + 0.2,
        p: Math.random() * 6.28,
        s: 0.5 + Math.random() * 1.5,
      });
    }
  }

  private burst(n: number, u: number, vmax: number): void {
    for (let i = 0; i < n; i++) {
      const a = Math.random() * 6.28;
      const v = 80 + Math.random() * vmax;
      this.sparks.push({
        x: this.w / 2 + Math.cos(a) * u * 0.14,
        y: this.h / 2 + Math.sin(a) * u * 0.14,
        vx: Math.cos(a) * v,
        vy: Math.sin(a) * v,
        life: 1,
      });
    }
  }

  private readonly frame = (now: number): void => {
    if (!this.running) return;
    const { ctx } = this;
    const dt = Math.min((now - this.last) / 1000, 0.05);
    this.last = now;
    this.fpsEMA = this.fpsEMA * 0.92 + (1 / Math.max(dt, 0.001)) * 0.08;

    const k = 1 - Math.pow(0.0015, dt);
    const cur = this.cur;
    const target = this.target;
    cur.len = lerp(cur.len, target.len, k);
    cur.lenVar = lerp(cur.lenVar, target.lenVar, k);
    cur.speed = lerp(cur.speed, target.speed, k);
    cur.turb = lerp(cur.turb, target.turb, k);
    cur.spin = lerp(cur.spin, target.spin, k);
    cur.spark = lerp(cur.spark, target.spark, k);
    cur.ring = lerp(cur.ring, target.ring, k);
    for (let c = 0; c < 3; c++) cur.rgb[c] = lerp(cur.rgb[c], target.rgb[c], k);

    // Calm everything down when the user prefers reduced motion.
    const motion = this.reducedMotion ? 0.12 : 1;
    this.t += dt * cur.speed * motion;
    this.spin += dt * cur.spin * motion;

    let sx = 0;
    let sy = 0;
    if (this.shake > 0.1) {
      sx = (Math.random() - 0.5) * this.shake;
      sy = (Math.random() - 0.5) * this.shake;
      this.shake *= Math.pow(0.001, dt);
    }
    ctx.save();
    ctx.translate(sx, sy);

    const cx = this.w / 2;
    const cy = this.h / 2;
    const u = Math.min(this.w, this.h);
    const R0 = 8;

    ctx.fillStyle = "#03040a";
    ctx.fillRect(-20, -20, this.w + 40, this.h + 40);

    for (const st of this.stars) {
      const a = 0.25 + 0.55 * (0.5 + 0.5 * Math.sin((now / 600) * st.s + st.p));
      ctx.fillStyle = `rgba(200,210,235,${a * 0.5})`;
      ctx.fillRect(st.x * this.w, st.y * this.h, st.r, st.r);
    }

    const halo = ctx.createRadialGradient(cx, cy, u * 0.04, cx, cy, u * 0.66);
    halo.addColorStop(0, col(cur.rgb, 0.3));
    halo.addColorStop(0.45, col(cur.rgb, 0.11));
    halo.addColorStop(1, col(cur.rgb, 0));
    ctx.fillStyle = halo;
    ctx.fillRect(0, 0, this.w, this.h);

    ctx.globalCompositeOperation = "lighter";

    this.ringT += dt;
    if (this.ringT > 0.1 / (cur.ring + 0.04)) {
      this.ringT = 0;
      if (cur.ring > 0.05 && !this.reducedMotion)
        this.rings.push({ r: u * 0.12, grow: 1, life: 1, w: 1.3 });
    }
    for (let ri = this.rings.length - 1; ri >= 0; ri--) {
      const rg = this.rings[ri];
      rg.r += dt * u * 0.5 * rg.grow * (cur.speed * 0.4 + 0.7);
      rg.life -= dt * 0.65;
      if (rg.life <= 0 || rg.r < 2) {
        this.rings.splice(ri, 1);
        continue;
      }
      ctx.strokeStyle = col(cur.rgb, rg.life * 0.22);
      ctx.lineWidth = rg.w;
      ctx.beginPath();
      ctx.arc(cx, cy, rg.r, 0, 6.28);
      ctx.stroke();
    }

    const passes = this.fpsEMA < 40 ? 2 : 3;
    for (const ry of this.rays) {
      const ang = ry.ang + this.spin;
      const wob = Math.sin(this.t * ry.fr + ry.ph);
      const trb =
        Math.sin(this.t * ry.fr * 2.4 + ry.ph * 1.7) *
        Math.sin(this.t * 0.6 + ry.ph);
      let len =
        R0 +
        u *
          0.4 *
          cur.len *
          ry.lf *
          (1 + cur.lenVar * wob + cur.turb * trb * 0.6);
      if (len < R0 + 4) len = R0 + 4;
      const cs = Math.cos(ang);
      const sn = Math.sin(ang);
      const curl = cur.turb * 0.18 * len * ry.sign;
      const x0 = cx + cs * R0;
      const y0 = cy + sn * R0;
      const x1 = cx + cs * len + -sn * curl;
      const y1 = cy + sn * len + cs * curl;
      if (passes === 3) {
        ctx.strokeStyle = col(cur.rgb, 0.035);
        ctx.lineWidth = 3.4;
        ctx.beginPath();
        ctx.moveTo(x0, y0);
        ctx.lineTo(x1, y1);
        ctx.stroke();
      }
      ctx.strokeStyle = col(cur.rgb, 0.07);
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(x0, y0);
      ctx.lineTo(x1, y1);
      ctx.stroke();
      ctx.strokeStyle = col(cur.rgb, 0.16 * ry.lf);
      ctx.lineWidth = 0.85;
      ctx.beginPath();
      ctx.moveTo(x0, y0);
      ctx.lineTo(x1, y1);
      ctx.stroke();
    }

    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(this.spin * 1.25);
    ctx.strokeStyle = col(cur.rgb, 0.18);
    ctx.lineWidth = 0.7;
    ctx.setLineDash([6, 18]);
    ctx.beginPath();
    ctx.arc(0, 0, u * 0.29, 0, 6.28);
    ctx.stroke();
    ctx.rotate(-this.spin * 2.4);
    ctx.setLineDash([3, 14]);
    ctx.beginPath();
    ctx.arc(0, 0, u * 0.355, 0, 6.28);
    ctx.stroke();
    ctx.restore();
    ctx.setLineDash([]);

    const corePulse = 0.5 + 0.5 * Math.sin(now / 420);
    ctx.strokeStyle = col(cur.rgb, 0.35 + corePulse * 0.3);
    ctx.lineWidth = 2.2 + corePulse * 1.5;
    ctx.beginPath();
    ctx.arc(cx, cy, u * 0.115, 0, 6.28);
    ctx.stroke();

    if (!this.reducedMotion) {
      let sp = cur.spark * dt * 60;
      while (sp > 0) {
        if (Math.random() < sp) {
          const a = Math.random() * 6.28;
          const v = 70 + Math.random() * 180;
          this.sparks.push({
            x: cx + Math.cos(a) * u * 0.15,
            y: cy + Math.sin(a) * u * 0.15,
            vx: Math.cos(a) * v,
            vy: Math.sin(a) * v,
            life: 1,
          });
        }
        sp--;
      }
    }
    for (let s = this.sparks.length - 1; s >= 0; s--) {
      const pt = this.sparks[s];
      pt.x += pt.vx * dt;
      pt.y += pt.vy * dt;
      pt.vx *= 0.99;
      pt.vy *= 0.99;
      pt.life -= dt * 0.7;
      if (pt.life <= 0) {
        this.sparks.splice(s, 1);
        continue;
      }
      ctx.fillStyle = col(cur.rgb, pt.life * 0.9);
      ctx.beginPath();
      ctx.arc(pt.x, pt.y, 1.8 * pt.life + 0.4, 0, 6.28);
      ctx.fill();
    }

    ctx.globalCompositeOperation = "source-over";
    ctx.restore();
    this.rafId = requestAnimationFrame(this.frame);
  };
}
