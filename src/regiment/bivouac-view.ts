import { rounds, cardSeat, greenBaize, quietPlot, washStand } from './camp-rounds';
import { visualRank } from './baggage';
import { campHint, paradeHint, projectHint } from './camp-hints';
import { Paint } from './orchard/pigment';
import * as T from 'three';
import {
  campPosts,
  campScale,
  yard,
  expansionSites,
  paradeGround,
  posts,
  campTerrain,
  campExtent,
  hearths,
  campPieces,
  campsKey,
  type CampPost,
} from './camp-model';
import { CampLife, seatAt } from './camp-life';
import { Light } from './light';
import { Weather } from './weather';
import type { Session } from './state';
import type { Battle } from './battle';
import { clamp } from './world';
import { country } from './geography';
import { standing, improvements, type Project } from './baggage';

const campLabels = [...posts, 'parade'] as const;
const def = { x: 4, z: -0.66, yaw: 0.245, pitch: 0.69, zoom: 1 };
const viewKeys = [
  'arrowup',
  'arrowdown',
  'arrowleft',
  'arrowright',
  'w',
  's',
  'a',
  'd',
  'q',
  'e',
  'home',
  '+',
  '-',
  '=',
];
const flat = (a: number, b: number, t: number) => a + (b - a) * t;
// Movement is confined to the paths between posts. Separate doorways from
// clickable yards so the officer can walk up to the staff around a table.
const obstacles = [
  [-15, -11, 7, 2.4],
  [0, -8.64, 3.86, 3.89],
  [0, -3.34, 1.79, 1.02],
  [15, -7.77, 6.7, 5.85],
  [-15, 6.27, 5.77, 2.85],
  [-14.9, 12.6, 6.37, 2.66],
  [0, 6.6, 2.81, 2.92],
  [-4, 10.6, 1.51, 1.72],
  [15, 7, 6.16, 4.22],
  [4.8, 15.69, 2.94, 2.22],
  [-5, 15.69, 2.94, 2.22],
];
export function footway(x: number, z: number, park?: ReturnType<typeof expansionSites>) {
  if (Math.abs(x) > 60 || z < -43 || z > 45) return false;
  if (Math.abs(x - greenBaize.x) < 1.44 && Math.abs(z - greenBaize.z) < 1.45) return false;
  if (park) {
    if (park.ward && Math.abs(x - washStand.x) < 1.65 && Math.abs(z - washStand.z) < 1.5) return false;
    if (park.memorial && Math.abs(x - quietPlot.x) < 2.94 && z > quietPlot.z - 6.17 && z < quietPlot.z + 1.54)
      return false;
    if (park.burial && Math.abs(x - quietPlot.x + 0.6) < 1.24 && Math.abs(z - quietPlot.z - 2.68) < 0.78)
      return false;
    for (const [px, pz] of park.tents) if (Math.abs(px - x) < 1.92 && Math.abs(pz - z) < 1.88) return false;
    for (const { x: px, z: pz, project } of park.buildings) {
      const fence = project === 'walls';
      if (Math.abs(px - x) < (fence ? 2.26 : 2.01) && Math.abs(pz - z) < (fence ? 0.52 : 2.04)) return false;
    }
  }
  if (
    (Math.abs(x) < 2.61 && z < -4.6) ||
    (Math.abs(z - 17.42) < 0.55 && Math.abs(x) > 2.32 && Math.abs(x) < 15)
  )
    return false;
  if (Math.abs(Math.abs(x - paradeGround.x) - 7) < 0.42 && Math.abs(z) < 7 && !(z > -2.22 && z < 2.19))
    return false;
  if (Math.abs(Math.abs(x - paradeGround.x) - 6.3) < 1.68 && Math.abs(z - 10.36) < 1.64) return false;
  if (Math.abs(Math.abs(x) - 7) < 2 && Math.abs(z - 23.5) < 1.97) return false;
  return !obstacles.some(([px, pz, w, d]) => Math.abs(x - px) < w && Math.abs(z - pz) < d);
}
export type CampShot = typeof def;
type Shot = CampShot;
const newRig = (render: T.WebGLRenderer, camera: T.OrthographicCamera) => {
  const scene = new T.Scene(),
    light = new Light(),
    paint = new Paint(render.domElement, { render, world: scene, camera, light }),
    life = new CampLife(scene, light, paint),
    weather = new Weather(scene, light);
  const soil = new T.Mesh(new T.BufferGeometry(), light.landscape);
  const props = new T.Mesh(new T.BufferGeometry(), light.village);
  const ridge = new T.Mesh(new T.BufferGeometry(), light.village);
  scene.add(soil, props, ridge);
  light.uniforms.landSize.value = campExtent;
  hearths.forEach(([x, z], i) => light.lights[i].set(x, 1.185, z));
  for (const [i, [x, z]] of [
    [-2.96, -4.75],
    [2.96, -4.75],
    [16.13, -3.1],
    [-2.35, 17.75],
    [2.35, 17.75],
  ].entries())
    light.lights[6 + i].set(x, 1.77, z);
  return { scene, light, life, weather, paint, soil, props, ridge };
};
type Rig = ReturnType<typeof newRig>;
const mouse = new T.Vector3();
export class CampView {
  private rig?: Rig;
  private ortho = new T.OrthographicCamera(-1, 1, 1, -1, 0.1, 430);
  private foot = new T.PerspectiveCamera(60, 1, 0.08, 185);
  private rigMap = -1;
  private growth = 0;
  private park?: ReturnType<typeof expansionSites>;
  private addition?: { project: Project; index: number; x: number; z: number };
  private last = '';
  private lastBattle?:Battle;
  private labelsAt='';
  private eye = { ...def };
  private want = { ...def };
  private clock = 0;
  private night = 0;
  private visible?: HTMLElement;
  private keys = new Set<string>();
  private span = 52;
  get listener() {
    const {x,z,yaw} = this.eye;
    return {x,z,yaw,width:this.span};
  }
  private rect?: DOMRect;
  private point?: { x: number; z: number };
  private pointers = new Map<number, { x: number; y: number; drag: boolean }>();
  private selected?: CampPost;
  pixelArt = true;
  private camera: T.OrthographicCamera | T.PerspectiveCamera = this.ortho;
  private pace = 0;
  private mouseAt?: { x: number; y: number };
  private state?: Session;
  constructor(
    private draw: T.WebGLRenderer,
    private action: (command: string) => void,
  ) {
    window.addEventListener('keydown', (e) => {
      if (!this.visible?.isConnected || this.state?.arrival || e.altKey || e.metaKey || e.ctrlKey) return;
      const k = e.key.toLowerCase();
      if (!viewKeys.includes(k)) return;
      e.preventDefault();
      if (k === 'home') this.action('tour:home');
      else this.keys.add(k);
    });
    window.addEventListener('keyup', (e) => this.keys.delete(e.key.toLowerCase()));
    window.addEventListener('blur', () => {
      this.keys.clear();
      this.pointers.clear();
    });
  }
  private updateScene(b: Battle, rig: Rig) {
    const { soil, ridge, light, props } = rig;
    if (this.rigMap !== b.map) {
      this.rigMap = b.map;
      const land = campTerrain(b.map);
      soil.geometry.dispose();
      soil.geometry = land.geo;
      ridge.geometry.dispose();
      ridge.geometry = land.grove;
      light.uniforms.groundMap.value?.dispose();
      light.uniforms.groundMap.value = land.tex;
      this.eye = { ...def };
      this.want = { ...def };
      this.selected = undefined;
    }
    if(this.lastBattle===b)return;
    this.lastBattle=b;
    const key = campsKey(b);
    if (key !== this.last) {
      this.park = expansionSites(b.c);
      this.growth = campScale(b.c).size;
      this.last = key;
      props.geometry.dispose();
      props.geometry = campPieces(b);
      light.lights[2].x = standing(b.c, 'forge') ? hearths[2][0] : 999;
      light.bake(this.draw, [props, ridge]);
    }
  }
  // A player may alternate between the field and the order book several
  // times. Retain at most this deployment's scene and release it at Begin.
  hide(deployment?: Battle) {
    if (!this.rig && !this.visible) return;
    // Confirming a detachment rebuilds Battle even on the same field.
    const retain = deployment && this.rigMap === deployment.map;
    if (deployment !== this.lastBattle) this.lastBattle = undefined;
    if (!this.visible && retain) return;
    this.keys.clear();
    this.pointers.clear();
    this.visible = undefined;
    this.state = undefined;
    this.mouseAt = undefined;
    if (!this.rig || retain) return;
    const { soil, ridge, props, weather, light, life } = this.rig;
    this.rigMap = -1;
    this.last = '';
    this.lastBattle=undefined;
    this.labelsAt='';
    this.rig.paint.dispose();
    this.rig = undefined;
    const pt = weather.points;
    for (const item of [soil, ridge, props, pt]) item.geometry.dispose();
    (pt.material as T.Material).dispose();
    light.uniforms.groundMap.value?.dispose();
    light.dispose();
    life.dispose();
  }
  command(g: Session, key: string) {
    if (key === 'rounds' || key === 'forward' || key === 'back') {
      const stops = rounds(g.c);
      if (!stops.length) return;
      const next =
        key === 'rounds'
          ? 0
          : ((g.campRound ?? 0) + stops.length + (key === 'forward' ? 1 : -1)) % stops.length;
      g.campRound = next;
      g.tour = true;
      g.onFoot = false;
      g.campPost = undefined;
      this.selected = undefined;
      this.addition = undefined;
      this.point = undefined;
      const { x, z, yaw, pitch, zoom } = stops[next];
      this.want = { x, z, yaw, pitch, zoom };
      // Cut between distant yards, then settle gently into each scene.
      this.eye = {
        ...this.want,
        zoom: matchMedia('(prefers-reduced-motion: reduce)').matches ? zoom : zoom * 0.91,
      };
      return;
    }
    if (key === 'home' || key === 'walk' || key === 'map') g.campRound = undefined;
    if (key === 'home') {
      this.addition = undefined;
      this.want = { ...def };
      g.campPost = undefined;
      g.onFoot = false;
    }
    if (key === 'map') {
      g.onFoot = false;
      g.tour = !g.tour;
      if (!g.tour) this.want = { ...def };
    }
    if (key === 'walk') {
      g.onFoot = !g.onFoot;
      g.tour = true;
      if (g.onFoot) {
        g.campPost = undefined;
        this.want = { x: 0, z: -0.4, yaw: 0.07, pitch: 0.32, zoom: 1 };
        this.eye = { ...this.want };
        this.point = undefined;
      } else this.want = { ...def };
    }
    if (key === 'night') g.lampLight = !g.lampLight;
    if (key === 'in' || key === 'out') this.zoom(key === 'in' ? 1.42 : 0.7);
    if (key === 'left' || key === 'right') this.want.yaw += key === 'left' ? -0.39 : 0.39;
  }
  visit(k: CampPost, walk = false) {
    const [x, z] = campPosts[k];
    this.addition = undefined;
    this.selected = k;
    const h = k === 'billets' ? -1.7 : k === 'ward' ? -1.56 : k === 'forge' ? -1.27 : 0;
    this.want = {
      ...def,
      x,
      z: z - h,
      yaw: k === 'ward' || k === 'horses' ? -0.28 : 0.34,
      pitch: k === 'fire' ? 0.51 : k === 'forge' ? 0.82 : 0.62,
      zoom: k === 'fire' ? 4.63 : k === 'forge' ? 3.72 : k === 'billets' || k === 'ward' ? 2.31 : 2.94,
    };
    if (walk) this.eye = { ...this.want };
  }
  construction(b: Battle, project: Project, index = visualRank(b.c, project) - 1) {
    const [x, z] = yard(project, index);
    this.addition = { x, z, project, index };
    this.want = { x: x * 0.96, z: z * 0.96, yaw: x > 0 ? -0.24 : 0.24, pitch: 0.72, zoom: 2.13 };
    this.selected = undefined;
  }
  private zoom(scale: number) {
    this.want.zoom = clamp(this.want.zoom * scale, 0.66, this.state?.onFoot ? 2.3 : 6.94);
  }
  private pan(x: number, z: number) {
    const a = this.want.yaw,
      c = Math.cos(a),
      s = Math.sin(a);
    this.want.x = clamp(this.want.x + x * c + z * s, -60, 60);
    this.want.z = clamp(this.want.z + z * c - x * s, -43, 45);
  }
  private spin(dx: number, dy: number) {
    this.want.yaw -= dx * 0.0072;
    this.want.pitch = clamp(this.want.pitch + dy * 0.006, this.state?.onFoot ? -0.039 : 0.36, 1.3);
  }
  private screen(x: number, y: number, z: number) {
    const p = mouse.set(x, y, z).project(this.camera),
      r = this.rect!;
    return { x: (p.x + 1) * r.width * 0.5, y: (1 - p.y) * r.height * 0.5, show: p.z > -1 && p.z < 1 };
  }
  private pixel(px: number, py: number, at = 0) {
    const r = this.rect!,
      ray = new T.Raycaster();
    ray.setFromCamera(
      new T.Vector2(((px - r.left) * 2) / r.width - 1, 1 - ((py - r.top) * 2) / r.height),
      this.camera,
    );
    const pt = ray.ray.intersectPlane(new T.Plane(new T.Vector3(0, 1, 0), -at), new T.Vector3());
    return pt;
  }
  private pick(x: number, y: number) {
    if (!this.rect) return;
    const g = this.state!;
    const p = this.pixel(x, y, 1.32);
    if (!p) return;
    if (g.onFoot && Math.hypot(p.x - this.eye.x, p.z - this.eye.z) > 13) return;
    if (this.eye.zoom > 2 || g.onFoot) {
      const { members, players } = this.rig!.life;
      for (const [i, m] of players.entries()) {
        const s = cardSeat(i),
          q = this.screen(s.x, 1.17, s.z);
        if (
          q.show &&
          Math.hypot(q.x - x + this.rect.left, q.y - y + this.rect.top) <
            clamp((this.rect.width / this.span) * 0.52, 14, 42)
        )
          return 'person:' + m.id;
      }
      for (const [i, m] of members.entries()) {
        const s = seatAt(i),
          q = this.screen(s.x, 1.05, s.z);
        if (
          q.show &&
          Math.hypot(q.x - x + this.rect.left, q.y - y + this.rect.top) <
            clamp((this.rect.width / this.span) * 0.91, 15, 44)
        )
          return 'person:' + m.id;
      }
    }
    if (
      this.park?.memorial &&
      Math.abs(p.x - quietPlot.x) < 2.8 &&
      p.z > quietPlot.z - 5.9 &&
      p.z < quietPlot.z + 1.41
    )
      return 'memorial';
    for (const site of this.park?.buildings ?? []) {
      if (Math.abs(p.x - site.x) < 2.06 && Math.abs(p.z - site.z) < 1.87)
        return 'inspect-yard:' + site.project + '-' + site.index;
    }
    if (Math.abs(p.x - paradeGround.x) < 6.9 && Math.abs(p.z - paradeGround.z) < 6.9) return 'review';
    for (const k of posts) {
      const [u, v, , a, d] = campPosts[k];
      if (Math.abs(u - p.x) < a && Math.abs(v - p.z) < d) return 'inspect:' + k;
    }
  }
  private bind(el: HTMLElement) {
    this.visible = el;
    this.pointers.clear();
    this.mouseAt = undefined;
    const pair = () => {
      const [a, b] = Array.from(this.pointers.values());
      return { length: Math.hypot(b.x - a.x, b.y - a.y), theta: Math.atan2(b.y - a.y, b.x - a.x) };
    };
    el.addEventListener('contextmenu', (e) => e.preventDefault());
    el.addEventListener(
      'wheel',
      (e) => {
        e.preventDefault();
        this.zoom(Math.exp(clamp(-e.deltaY * 0.0017, -0.38, 0.38)));
      },
      { passive: false },
    );
    el.onpointerdown = (e) => {
      this.mouseAt = undefined;
      if ((e.target as HTMLElement).closest('button') || this.pointers.size >= 2) return;
      e.preventDefault();
      el.setPointerCapture(e.pointerId);
      if (this.pointers.size) for (const p of this.pointers.values()) p.drag = true;
      this.pointers.set(e.pointerId, { x: e.clientX, y: e.clientY, drag: !!this.pointers.size });
    };
    el.onpointermove = (e) => {
      const pt = this.pointers.get(e.pointerId);
      if (!pt) {
        if (e.pointerType === 'touch' || (e.target as Element).closest('button')) {
          this.mouseAt = undefined;
          return;
        }
        if (this.rect && this.state) {
          const a = this.pick(e.clientX, e.clientY);
          el.style.cursor = a ? 'pointer' : this.state.onFoot ? 'crosshair' : 'grab';
          this.mouseAt = { x: e.clientX, y: e.clientY };
        }
        return;
      }
      const dx = e.clientX - pt.x,
        dy = e.clientY - pt.y;
      if (!pt.drag && Math.hypot(dx, dy) < 4) return;
      const multi = this.pointers.size === 2,
        old = multi ? pair() : undefined;
      pt.drag = true;
      pt.x = e.clientX;
      pt.y = e.clientY;
      if (old) {
        const q = pair();
        this.zoom(q.length / Math.max(old.length, 1));
        this.want.yaw += q.theta - old.theta;
      } else if (e.buttons !== 1 || e.altKey || this.state?.onFoot) this.spin(dx, dy);
      else {
        const m = this.span / this.rect!.width;
        this.pan(-dx * m, (-dy * m) / Math.sin(this.eye.pitch));
      }
    };
    el.onpointerup = (e) => {
      const pt = this.pointers.get(e.pointerId);
      this.pointers.delete(e.pointerId);
      if (!pt || pt.drag) return;
      if (e.button === 1 || e.button === 2) {
        this.action('tour:home');
        return;
      }
      const a = this.pick(e.clientX, e.clientY);
      if (a) {
        this.action(a);
        return;
      }
      const q = this.pixel(e.clientX, e.clientY);
      if (!q) return;
      if (this.state?.onFoot) this.point = q;
      else {
        this.want.x = clamp(q.x, -60, 60);
        this.want.z = clamp(q.z, -43, 45);
      }
    };
    el.onlostpointercapture = (e) => this.pointers.delete(e.pointerId);
    el.onpointerleave = () => {
      this.mouseAt = undefined;
    };
  }

  private travel(g: Session, dt: number, life: CampLife) {
    const k = (a: string, b = a) => Number(this.keys.has(a) || this.keys.has(b));
    let dx = k('d', 'arrowright') - k('a', 'arrowleft'),
      dz = k('s', 'arrowdown') - k('w', 'arrowup');
    this.want.yaw += dt * 1.62 * (k('e') - k('q'));
    if (k('+', '=') || k('-')) this.zoom(Math.exp(dt * 1.74 * (k('+', '=') - k('-'))));
    if (g.onFoot) {
      const p = (life.walker ??= { x: this.want.x, z: this.want.z, pace: 0, face: -this.want.yaw, step: 0 });
      const t = this.want.yaw;
      if (dx || dz) this.point = undefined;
      if (this.point) {
        const d = this.point.x - p.x,
          e = this.point.z - p.z;
        if (Math.hypot(d, e) < 0.22) this.point = undefined;
        else {
          dx = d * Math.cos(t) - e * Math.sin(t);
          dz = e * Math.cos(t) + d * Math.sin(t);
        }
      }
      const norm = Math.hypot(dx, dz);
      const step = (dt * 5.24) / (norm || 1);
      const x = p.x + step * (dx * Math.cos(t) + dz * Math.sin(t)),
        z = p.z + step * (dz * Math.cos(t) - dx * Math.sin(t));
      const oldX = p.x,
        oldZ = p.z;
      if (footway(x, p.z, this.park)) p.x = x;
      if (footway(p.x, z, this.park)) p.z = z;
      const d = Math.hypot(p.x - oldX, p.z - oldZ);
      if (d > 0.00001) {
        p.face = Math.atan2(p.x - oldX, oldZ - p.z);
        p.step += d * 2.81;
      } else if (dt > 0) this.point = undefined;
      this.pace = flat(this.pace, Number(d > 0.00001), 1 - Math.exp(-18 * dt));
      p.pace = this.pace;
      this.want.x = p.x;
      this.want.z = p.z;
    } else {
      life.walker = undefined;
      const m = dt * this.span * 0.66;
      if (dx || dz) this.pan(dx * m, dz * m);
    }
    const smooth = 1 - Math.exp(-dt * (g.onFoot ? 21 : 10));
    for (const key of Object.keys(def) as (keyof Shot)[])
      this.eye[key] = flat(this.eye[key], this.want[key], smooth);
  }
  private setCamera(rig: Rig, b: Battle, onFoot: boolean, rect: Pick<DOMRect, 'width' | 'height'>) {
    const { eye: q } = this,
      aspect = rect.width / rect.height;
    const narrow = aspect < 1;
    const ideal = Math.max(51.6, 34.36 * aspect);
    const overviewMix = this.state ? clamp((1.4 - q.zoom) / 0.4, 0, 1) : 0;
    const factor = 1 + this.growth * 0.66 * overviewMix;
    // Frame the tent streets and the eastern parade on the same ground plan.
    const overview = flat(ideal, Math.max(68, ideal), overviewMix);
    const span = (this.span = onFoot ? 9 : (Math.min(82, overview) * factor) / q.zoom);
    const cam = (this.camera = onFoot ? this.foot : this.ortho);
    this.foot.aspect = aspect;
    if (narrow) this.foot.fov = 72;
    else this.foot.fov = 60;
    this.ortho.left = -span / 2;
    this.ortho.right = span / 2;
    this.ortho.top = span / (2 * aspect);
    this.ortho.bottom = -this.ortho.top;
    const h = onFoot ? 1.51 : 0.89,
      target = rig.light.uniforms.cameraTarget.value.set(q.x, h, q.z);
    // Pull the chase camera forward when a tent or palisade is behind the officer.
    const side = Math.sin(q.yaw),
      fwd = Math.cos(q.yaw);
    let range = 119;
    if (onFoot) {
      range = 5.3 / q.zoom;
      for (let i = 0.45; i < range; i += 0.22)
        if (!footway(q.x + i * side, q.z + i * fwd, this.park)) {
          range = Math.max(1.04, i - 0.29);
          break;
        }
    }
    const xz = range * Math.cos(q.pitch);
    cam.position.set(q.x + xz * side, h + Math.sin(q.pitch) * range, q.z + xz * fwd);
    cam.lookAt(target);
    cam.updateProjectionMatrix();
    cam.updateMatrixWorld();
    const canvas=this.draw.domElement;
    const pixels=rect.width*canvas.width/Math.max(1,canvas.clientWidth);
    rig.life.frame(cam,pixels);
    rig.paint.shadowSize(pixels);
    const u = rig.light.uniforms,
      season = country(b.map)?.season;
    const dusk = season === 'ash' ? 0.46 : season === 'winter' ? 0.26 : 0.085;
    u.night.value = flat(dusk, 0.925, this.night);
    u.warm.value = season === 'winter' ? 0.23 : 0.92;
    u.fogColor.value.set(0.96, 0.813, 0.647).lerp(mouse.set(0.119, 0.162, 0.317), this.night);
    if (season === 'winter') u.fogColor.value.lerp(mouse.set(0.763, 0.813, 0.893), 0.78 * (1 - this.night));
    const sky = (rig.scene.background ??= new T.Color()) as T.Color;
    sky.setRGB(u.fogColor.value.x, u.fogColor.value.y, u.fogColor.value.z, T.SRGBColorSpace);
    u.viewWidth.value = span;
    u.clock.value = this.clock;
    u.mist.value = b.plan.weather === 'Morning mist' ? 1 : 0.24;
    rig.weather.update(b.plan.weather, span / rect.width);
  }

  // The parade ground and the route windows use the very same 3D camp.
  // A shot has no input surface and never steps the player's battle.
  backdrop(b: Battle, eye: CampShot, clock: number, night = 0) {
    const rig = (this.rig ??= newRig(this.draw, this.ortho));
    this.updateScene(b, rig);
    this.visible = undefined;
    this.state = undefined;
    this.eye = { ...eye };
    this.want = { ...def };
    this.selected = undefined;
    this.keys.clear();
    this.pointers.clear();
    this.clock = clock;
    this.night = night;
    rig.life.walker = undefined;
    const canvas = this.draw.domElement;
    this.setCamera(rig, b, false, { width: canvas.clientWidth, height: canvas.clientHeight });
    rig.life.update(b, clock, true);
    rig.paint.sunlight(clock);
    this.draw.setViewport(0, 0, canvas.width, canvas.height);
    if (this.pixelArt) rig.paint.camp(this.camera, canvas.width, canvas.height, this.span);
    else this.draw.render(rig.scene, this.camera);
  }
  private labels(el: HTMLElement, g: Session, r: DOMRect) {
    // Settled tags do not need repeated DOM writes. Batch width reads
    // before positioning labels and move them without a layout pass.
    const q=this.eye;
    const stamp=[q.x,q.z,q.zoom,q.yaw,q.pitch,r.left,r.top,r.width,r.height,
      this.mouseAt?.x,this.mouseAt?.y,g.campPost,g.onFoot,g.tour,this.pointers.size].join(',');
    if (stamp===this.labelsAt) return;
    this.labelsAt=stamp;
    const small = r.width < 640 || r.height < 290;
    const hover = this.mouseAt ? this.pick(this.mouseAt.x, this.mouseAt.y) : undefined;
    const info = el.querySelector<HTMLElement>('.camp-hover');
    if (info) {
      if (!this.mouseAt || !hover || hover.startsWith('person:') || this.pointers.size) {
        info.hidden = true;
      } else {
        if (info.dataset.key !== hover) {
          info.dataset.key = hover;
          info.textContent = hover === 'memorial' ? 'Visit the roll of honour' : hover === 'review' ? paradeHint :
            hover.startsWith('inspect-yard:') ? projectHint(g.c, hover.split(':')[1].split('-')[0] as Project)
              : campHint(g.c, hover.slice(8) as CampPost);
        }
        info.hidden = false;
        const x = this.mouseAt.x - r.left, y = this.mouseAt.y - r.top;
        const w = info.offsetWidth, h = info.offsetHeight;
        info.style.left = clamp(x + w + 22 < r.width ? x + 16 : x - w - 16, 6, r.width - w - 6) + 'px';
        info.style.top = clamp(y - h / 2, 6, r.height - h - 6) + 'px';
      }
    }
    const busy: [number, number, number][] = [];
    const tags=campLabels.map(k=>{
      const action = k === 'parade' ? 'review-ground' : 'inspect:' + k;
      const tag = el.querySelector<HTMLButtonElement>('[data-action="' + action + '"]');
      return {k,action,tag,radius:small ? 18 : (tag?.offsetWidth??0)*.5||51};
    });
    for (const {k,action,tag,radius} of tags) {
      if(!tag)continue;
      const [x, z, h] = k === 'parade' ? [paradeGround.x, paradeGround.z, 4.5] : campPosts[k];
      const d = Math.hypot(x - this.eye.x, z - this.eye.z);
      const focus = k === this.selected && g.campPost === k;
      const p = this.screen(x, h + 0.2, z);
      const selected = hover === (k === 'parade' ? 'review' : action);
      tag.classList.toggle('near', selected);
      const free =
        p.show && p.x > radius + 4 && p.x < r.width - radius - 4 && p.y > 40 && p.y < r.height - 37;
      const hide =
        !free ||
        (!selected &&
          ((g.onFoot && d > 12) ||
            (g.tour && !g.onFoot) ||
            (this.eye.zoom > 2.3 && (focus || this.eye.zoom > 3.2)) ||
            busy.some(([x, y, w]) => Math.abs(x - p.x) < radius + w + 4 && Math.abs(y - p.y) < 32)));
      tag.style.visibility = hide ? 'hidden' : 'visible';
      if (!hide) {
        busy.push([p.x, p.y, radius]);
        tag.style.transform = 'translate('+Math.round(p.x)+'px,'+Math.round(p.y)+'px)';
      }
    }
    const marker = el.querySelector<HTMLElement>('.project-marker');
    const site = this.addition;
    if (marker) {
      if (!site || !g.campPost || g.onFoot) marker.hidden = true;
      else {
        const p = this.screen(site.x, 3.66, site.z);
        marker.hidden = !p.show || p.x < 60 || p.x > r.width - 60 || p.y < 37 || p.y > r.height - 20;
        marker.style.transform = 'translate('+Math.round(p.x)+'px,'+Math.round(p.y)+'px)';
        const text = improvements[site.project].name + ' · Level ' + g.c.baggage!.rank[site.project];
        if (marker.textContent !== text) marker.textContent = text;
      }
    }
    const hint = el.querySelector<HTMLElement>('.camp-hint');
    if (hint) {
      const n = hover?.startsWith('person:') ? Number(hover.slice(7)) : 0;
      const m = n
        ? (this.rig?.life.members.find((s) => s.id === n) ?? this.rig?.life.players.find((s) => s.id === n))
        : undefined;
      const key = hover?.startsWith('inspect:') ? (hover.slice(8) as CampPost) : undefined;
      const text = hover==='memorial'?'Read the roll of honour':hover?.startsWith('inspect-yard:')
        ? 'Visit ' + improvements[hover.split(':')[1].split('-')[0] as Project].name
        : hover === 'review'
          ? 'Review the regiment'
          : m
            ? m.name + ' · ' + m.xp + ' XP · Open record'
            : key
              ? 'Visit ' + campPosts[key][5]
              : g.onFoot
                ? 'WASD to walk · Drag to look · Click a post'
                : this.eye.zoom > 2.1 && g.campPost === 'fire'
                  ? 'Select a veteran to read his record'
                  : 'Drag to pan · Middle drag to turn · Wheel to zoom';
      if (text !== hint.textContent) hint.textContent = text;
    }
  }
  private bindParade(host: HTMLElement) {
    const pointers = new Map<number, { x: number; y: number }>();
    host.onpointerdown = (e) => {
      if ((e.target as Element).closest('button') || e.button === 2 || pointers.size >= 2) return;
      e.preventDefault();
      pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
      host.setPointerCapture(e.pointerId);
      host.classList.add('turning');
    };
    host.onpointermove = (e) => {
      const point = pointers.get(e.pointerId);
      if (!point) return;
      const dx = e.clientX - point.x;
      if (pointers.size === 2) {
        const other = Array.from(pointers.values()).find((p) => p !== point)!;
        const start = Math.hypot(point.x - other.x, point.y - other.y);
        const end = Math.hypot(e.clientX - other.x, e.clientY - other.y);
        if (start > 6) this.paradeZoom = clamp((this.paradeZoom * end) / start, 0.5, 2.7);
      } else this.paradeYaw -= dx * 0.009;
      point.x = e.clientX;
      point.y = e.clientY;
    };
    host.onlostpointercapture = (e) => {
      pointers.delete(e.pointerId);
      if (!pointers.size) host.classList.remove('turning');
    };
    host.ondblclick = (e) => {
      if (!(e.target as Element).closest('button')) this.turnParade('reset');
    };
    host.onwheel = (e) => {
      e.preventDefault();
      this.paradeZoom = clamp(this.paradeZoom * Math.exp(clamp(-e.deltaY * 0.0017, -0.38, 0.38)), 0.5, 2.7);
    };
  }
  private arrival = 1;
  private paradeYaw = -0.48;
  private paradeZoom = 1;
  private paradeAngle = this.paradeYaw;
  private paradeScale = 1;
  turnParade(key: string) {
    if (key === 'reset') {
      this.paradeYaw = -0.48 + Math.round((this.paradeAngle + 0.48) / (2 * Math.PI)) * Math.PI * 2;
      this.paradeZoom = 1;
    } else if (key === 'left' || key === 'right')
      this.paradeYaw += key === 'left' ? -Math.PI / 4 : Math.PI / 4;
    else this.paradeZoom = clamp(this.paradeZoom * (key === 'in' ? 1.35 : 1 / 1.35), 0.5, 2.7);
  }
  review(g: Session, dt: number) {
    const host = document.getElementById('review-art');
    if (!host) return;
    if (!host.onpointerdown) this.bindParade(host);
    const rect = host.getBoundingClientRect(),
      render = this.draw;
    if (rect.width < 1 || rect.height < 1) return;
    const rig = (this.rig ??= newRig(render, this.ortho));
    this.updateScene(g.b, rig);
    if (this.visible) {
      this.arrival = matchMedia('(prefers-reduced-motion: reduce)').matches ? 1 : 0;
      this.visible = undefined;
      this.keys.clear();
      this.pointers.clear();
      this.state = undefined;
    }
    this.clock += dt;
    this.night = flat(this.night, g.lampLight ? 1 : 0, 1 - Math.exp(-dt * 3.62));
    const previous = this.eye;
    this.paradeAngle = flat(this.paradeAngle, this.paradeYaw, 1 - Math.exp(-dt * 9));
    this.paradeScale = flat(this.paradeScale, this.paradeZoom, 1 - Math.exp(-dt * 9));
    const aspect = rect.width / rect.height,
      span = Math.max(13.8, 14.6 * aspect);
    // Ease the last few paces onto the square only when arriving from Camp.
    // Page turns and company changes keep the player's inspection angle.
    this.arrival = Math.min(1, this.arrival + dt / 0.38);
    const distance = (1 - this.arrival) ** 3;
    this.eye = {
      x: paradeGround.x - distance * 4,
      z: paradeGround.z + 0.4,
      yaw: this.paradeAngle + distance * 0.2,
      pitch: 0.48 + 0.15 * distance,
      zoom:
        (Math.min(82, Math.max(51.6, 34.36 * aspect)) * this.paradeScale) / (span * (1 + 0.64 * distance)),
    };
    this.setCamera(rig, g.b, false, rect);
    this.eye = previous;
    rig.life.walker = undefined;
    rig.life.update(g.b, this.clock, false, g.reviewCompany);
    rig.paint.sunlight(this.clock, this.ortho.right * 2);
    this.renderRect(rig, rect);
  }
  // A small inset next to the ledger can play at half rate while the
  // camera is stationary. Input, travel and full-screen tours stay live.
  resting(g: Session) {
    if (g.tour || g.arrival || g.campReview || this.pointers.size || this.keys.size ||
        this.lastBattle !== g.b || !this.visible?.isConnected || this.pixelArt !== g.prefs.pixelArt ||
        Math.abs(this.night - Number(g.lampLight)) > 0.003) return false;
    const a = this.eye, b = this.want;
    return Math.abs(a.x-b.x)+Math.abs(a.z-b.z)+Math.abs(a.zoom-b.zoom)+Math.abs(a.yaw-b.yaw)+Math.abs(a.pitch-b.pitch)<0.001;
  }
  paint(g: Session, dt: number) {
    const host = document.getElementById('camp-art');
    if (!host) return;
    this.state = g;
    const rect = (this.rect = host.getBoundingClientRect());
    if (rect.width < 2 || rect.height < 2) return;
    this.clock += dt;
    this.night = flat(this.night, g.lampLight ? 1 : 0, 1 - Math.exp(-dt * 3.62));
    const rig = (this.rig ??= newRig(this.draw, this.ortho));
    this.updateScene(g.b, rig);
    if (this.visible !== host) {
      this.labelsAt='';
      this.bind(host);
    }
    this.draw.info.reset();
    this.travel(g, dt, rig.life);
    this.setCamera(rig, g.b, g.onFoot, rect);
    rig.life.update(g.b, this.clock, false, g.reviewCompany);
    rig.paint.sunlight(this.clock, g.onFoot ? 48 : this.ortho.right * 2);
    this.labels(host, g, rect);
    this.renderRect(rig, rect);
  }
  private renderRect(rig: Rig, rect: DOMRect) {
    const render = this.draw,
      canvas = render.domElement;
    const sx = canvas.width / canvas.clientWidth,
      sy = canvas.height / canvas.clientHeight;
    render.setViewport(
      Math.round(rect.left * sx),
      Math.round(canvas.height - rect.bottom * sy),
      Math.round(rect.width * sx),
      Math.round(rect.height * sy),
    );
    if (this.pixelArt)
      rig.paint.camp(this.camera, Math.round(rect.width * sx), Math.round(rect.height * sy), this.span);
    else render.render(rig.scene, this.camera);
    render.setViewport(0, 0, canvas.width, canvas.height);
  }
}
