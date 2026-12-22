import { opening } from './opening-view';
import { paintKits } from './night-watch';
import { drawRepairs } from './field-repairs-art';
import { Charring } from './charring';
import { roofScale, type Structure } from './building-fire';
import { fieldLitters } from './litter';
import { Paint } from './orchard/pigment';
import { CompanyCast } from './orchard/cast';
import { displayField } from './orchard/field';
import { cellSize, type Conditions } from './conditions';
import { scene } from './road';
import { fieldYard } from './camp-model';
import { drawBase, campKey } from './rear-art';
import { medicalTent } from './camp';
import { GunboatView } from './gunboat-view';
import { BoatView } from './boat-view';
import { sails } from './windmill';
import { country } from './geography';
import { arena, extent, landscape } from './world';
import { gateTravel } from './engineering';
import { drawOutpost } from './outpost';
import type { Building } from './regiment';
import { drawWorks, damageStage, gateLeaf } from './forts';
import * as T from 'three';
import { Effects } from './effects';
import { Battle } from './battle';
import { Light } from './light';
import { Setting, village } from './terrain';
import { People, Highlight } from './people';
import { clamp, ground, Point } from './world';
import { Sculpt } from './mesh';

export class Table {
  readonly render: T.WebGLRenderer;
  private scene = new T.Scene();
  private camera = new T.OrthographicCamera(-1, 1, 1, -1, 0.5, 1380);
  private light = new Light();
  private people: People;
  private paint: Paint;
  private cast: CompanyCast;
  private effects: Effects;
  private map = -1;
  private campOnMap = true;
  private fieldAir?: Conditions;
  private trafficRev = 0;
  private fieldWear(air?: Conditions) {
    const { footfall, footBounds, wet } = this.light.uniforms;
    if (air !== this.fieldAir) {
      this.fieldAir = air;
      this.trafficRev = -1;
      footfall.value?.dispose();
      footfall.value = null;
      if (air) {
        footBounds.value.set(air.left, air.front, air.width * cellSize, air.depth * cellSize);
        const tex = new T.DataTexture(air.wear, air.width, air.depth, T.RedFormat);
        tex.minFilter = tex.magFilter = T.LinearFilter;
        tex.unpackAlignment = 1;
        footfall.value = tex;
      }
    }
    wet.value = air?.wet ?? 0;
    if (air && footfall.value && this.trafficRev !== air.rev) {
      footfall.value.needsUpdate = true;
      this.trafficRev = air.rev;
    }
  }
  private set!: Setting;
  private terrain!: T.Mesh;
  private props!: T.Mesh;
  private gates = new Map<Building, T.Mesh>();
  private works!: T.Mesh;
  private worksKey = '';
  private repairs?: T.Mesh;
  private repairKey = '';
  private repairStamp = -1;
  private strikes = -1;
  private spans = new Map<Structure, [number, number]>();
  private charring = new Charring();
  private postFlag?: T.Mesh;
  private boats = new BoatView();
  private naval = new GunboatView();
  private mills: T.Mesh[] = [];
  private clock = 0;
  private darkness = 0;
  private sky = new T.Color();
  private target = new T.Vector3();
  private v = new T.Vector3();
  private origin = new T.Vector3();
  private ray = new T.Vector3();
  yaw = 0.48;
  gore = true;
  pixelArt = true;
  teamInk = true;
  ownCompanies?: readonly number[];
  studio = false;
  pitch = 0.625;
  x = 0;
  z = 1;
  width = 70;
  zoom = 1;
  quality = 1;
  w = 1;
  h = 1;
  constructor(
    readonly canvas: HTMLCanvasElement,
    b: Battle,
  ) {
    this.render = new T.WebGLRenderer({
      canvas,
      antialias: false,
      powerPreference: 'high-performance',
      alpha: false,
    });
    this.paint = new Paint(canvas, {
      render: this.render,
      world: this.scene,
      camera: this.camera,
      light: this.light,
    });
    this.cast = new CompanyCast(this.paint);
    this.people = new People(this.scene, this.light);
    this.effects = new Effects(this.scene, this.light);
    this.resize();
    this.change(b);
    this.home();
  }
  resize() {
    this.w = this.canvas.clientWidth;
    this.h = this.canvas.clientHeight;
    const pixel = clamp(this.quality * Math.min(1, 1280 / Math.max(this.w, this.h)), 0.46, 1.5);
    this.paint.size(Math.max(1, Math.round(this.w * pixel)), Math.max(1, Math.round(this.h * pixel)));
    this.updateCamera();
  }
  home() {
    this.x = landscape(this.map) === 0 ? 1.5 : landscape(this.map) === 1 ? -2 : 0;
    this.z = landscape(this.map) === 2 ? 1 : -1.4;
    this.yaw = [0.48, 0.36, -0.49][this.map] ?? 0.48;
    this.pitch = landscape(this.map) === 2 ? 0.69 : 0.625;
    this.zoom = this.w / this.h < 0.8 ? 1 : landscape(this.map) === 0 ? 0.924 : 0.866;
    if (this.map >= 3) {
      this.yaw = 0.19;
      this.x = 0;
      this.z = -5;
      this.pitch = 0.704;
      this.zoom = this.w / this.h < 0.83 ? 0.72 : 0.5;
      const plan=country(this.map)?.district;
      const stage=scene(this.map);
      if (plan && stage && !stage.design) {
        const aspect=this.w/this.h;
        const frame=opening(stage,plan,aspect);
        this.x=frame.x;
        this.z=frame.z;
        this.yaw=frame.yaw;
        this.pitch=frame.pitch;
        this.zoom=clamp(40*aspect,58,102) / frame.span;
      }
    }
    this.updateCamera();
  }
  private updateCamera() {
    const aspect = this.w / this.h;
    this.width = clamp((66 * aspect) / 1.65, 58, 102) / this.zoom;
    const h = this.width / aspect;
    this.camera.left = -this.width * 0.5;
    this.camera.right = this.width * 0.5;
    this.camera.top = h * 0.5;
    this.camera.bottom = -h * 0.5;
    this.camera.updateProjectionMatrix();
    const p = this.pitch,
      a = this.yaw;
    this.target.set(this.x, 0, this.z);
    const distance = this.map >= 15 ? 580 : this.map >= 3 ? 248 : 95;
    this.camera.position.set(
      this.x + Math.cos(p) * Math.sin(a) * distance,
      Math.sin(p) * distance,
      this.z + Math.cos(p) * Math.cos(a) * distance,
    );
    this.camera.lookAt(this.target);
    this.camera.updateMatrixWorld();
    this.light.uniforms.cameraTarget.value.copy(this.target);
  }
  pan(dx: number, dy: number) {
    const x = (dx * this.width) / this.w;
    const z = (dy * this.width) / this.w / Math.sin(this.pitch);
    this.x = clamp(
      this.x + x * Math.cos(this.yaw) + z * Math.sin(this.yaw),
      arena(this.map).left - 2,
      arena(this.map).right + 2,
    );
    this.z = clamp(
      this.z + z * Math.cos(this.yaw) - x * Math.sin(this.yaw),
      arena(this.map).front - (this.map >= 3 ? 22 : 12),
      arena(this.map).rear + (this.map >= 3 ? 35 : 14.5),
    );
    this.updateCamera();
  }
  ordersTop = Infinity;
  overview(ordersTop = this.h - 239) {
    this.ordersTop = ordersTop;
    const aspect = this.w / this.h;
    const base = clamp(40 * aspect, 58, 102);
    if (this.map >= 3) {
      // Leave room for the orders and cards beneath the convoy. A tall
      // battlefield still fits from the entry line to the rear road.
      const { front, rear, right } = arena(this.map);
      const top = clamp(104 / this.h, 0.095, 0.19);
      const bottom = clamp((this.h - ordersTop + 7) / this.h, 0.19, 0.54);
      const span = Math.max((right * 2 + 31) / aspect, (rear - front + 14) / (1 - top - bottom));
      this.zoom = base / (aspect * span);
      this.x = 0;
      this.z = (front + rear + (bottom - top) * span) * 0.5;
    } else {
      this.zoom = base / Math.max(147, aspect * (this.h < 540 ? 130 : 124));
      this.x = 0;
      this.z = -19;
    }
    this.yaw = 0;
    this.pitch = 1.43;
    this.updateCamera();
  }
  orbit(angle: number, pitch = 0) {
    this.yaw += angle;
    this.pitch = clamp(this.pitch + pitch, 0.072, 1.49);
    this.updateCamera();
  }
  focus(p: Point, zoom = this.zoom) {
    this.zoom = clamp(
      zoom,
      this.map >= 3
        ? clamp((40 * this.w) / this.h, 58, 102) /
            Math.max(
              345,
              arena(this.map).right * 2 + 56,
              (this.w / this.h) * (arena(this.map).rear - arena(this.map).front + 140),
            )
        : 0.39,
      5,
    );
    this.x = clamp(p.x, arena(this.map).left - 2, arena(this.map).right + 2);
    this.z = clamp(
      p.z,
      arena(this.map).front - (this.map >= 3 ? 22 : 12),
      arena(this.map).rear + (this.map >= 3 ? 35 : 14.5),
    );
    this.updateCamera();
  }
  // Compose in ground coordinates. The same projection is used for
  // handoff to the player, including the height of the local slope.
  compose(p: Point, span: number, yaw: number, pitch: number, lift = 1.12, centre = 0.5, up = 0.5) {
    const aspect = this.w / this.h;
    this.zoom = clamp(40 * aspect, 58, 102) / (span * Math.min(1, aspect / 1.53));
    this.pitch = pitch;
    this.yaw = yaw;
    const width = span * Math.min(1, aspect / 1.53);
    const back =
      (ground(p.x, p.z, this.map) + lift) / Math.tan(pitch) +
      ((up - 0.5) * width) / (aspect * Math.sin(pitch));
    const shift = (0.5 - centre) * width;
    this.x = p.x - Math.sin(yaw) * back + Math.cos(yaw) * shift;
    this.z = p.z - Math.cos(yaw) * back - Math.sin(yaw) * shift;
    this.updateCamera();
  }
  // Keep a followed soldier just below centre, even on a slope. The camera
  // retains its yaw so a soldier switching targets never spins the whole scene.
  track(p: Point, dt: number) {
    const back = clamp(
      ((ground(p.x, p.z, this.map) + 1.15) * Math.cos(this.pitch) +
        ((this.width * this.h) / this.w) * (this.w < 651 ? -0.026 : 0.054)) /
        Math.sin(this.pitch),
      -2,
      13,
    );
    const f = dt ? 1 - Math.exp(-17 * dt) : 1;
    this.focus({
      x: this.x + f * (p.x - Math.sin(this.yaw) * back - this.x),
      z: this.z + f * (p.z - Math.cos(this.yaw) * back - this.z),
    });
  }
  magnify(amount: number, mx: number, my: number) {
    const before = this.pick(mx, my);
    this.zoom = clamp(
      this.zoom * amount,
      this.map >= 3
        ? clamp((40 * this.w) / this.h, 58, 102) /
            Math.max(
              345,
              arena(this.map).right * 2 + 56,
              (this.w / this.h) * (arena(this.map).rear - arena(this.map).front + 140),
            )
        : 0.39,
      5,
    );
    this.updateCamera();
    const after = this.pick(mx, my);
    this.focus({ x: this.x + before.x - after.x, z: this.z + before.z - after.z });
  }
  screen(x: number, z: number, y = 0) {
    return this.projectAt(x, z, ground(x, z, this.map) + y);
  }
  projectAt(x: number, z: number, height: number) {
    this.v.set(x, height, z).project(this.camera);
    return { x: (1 + this.v.x) * 0.5 * this.w, y: (1 - this.v.y) * 0.5 * this.h };
  }
  pick(x: number, y: number, height = 0): Point {
    const from = this.origin.set((x * 2) / this.w - 1, 1 - (y * 2) / this.h, -1).unproject(this.camera);
    const dir = this.camera.getWorldDirection(this.ray);
    let e = 0,
      u = 0,
      v = 0;
    for (let i = 0; i < 6; i++) {
      const t = (e - from.y) / dir.y;
      u = from.x + t * dir.x;
      v = from.z + t * dir.z;
      e = ground(u, v, this.map) + height;
    }
    return { x: u, z: v };
  }
  private gateBattle?: Battle;
  private change(b: Battle) {
    if (this.map !== b.map || this.campOnMap !== b.hasCamp) {
      this.campOnMap = b.hasCamp;
      if (this.set) {
        for (const item of this.mills) item.parent?.removeFromParent();
        for (const item of [this.props, this.terrain, ...this.mills])
          if (item) {
            item.removeFromParent();
            item.geometry.dispose();
          }
        this.set.land.tex.dispose();
        this.mills.length = 0;
      }
      this.darkness = b.sun ? 1 - b.daylight : 0;
      this.map = b.map;
      this.home();
      this.set = village(b.map, b.hasCamp);
      this.terrain = new T.Mesh(this.set.land.geo, this.light.landscape);
      this.light.uniforms.groundMap.value = this.set.land.tex;
      this.light.uniforms.landSize.value = extent(this.map) * 2;
      this.props = new T.Mesh(this.set.geometry, this.light.village);
      this.scene.add(this.terrain, this.props);
      this.worksKey = '';
      for (const { x, y, z, yaw, scale } of this.set.mills) {
        const base = new T.Group();
        base.position.set(
          x + Math.sin(yaw) * 5.024 * scale,
          y + 8 * scale,
          z + Math.cos(yaw) * 5.024 * scale,
        );
        base.rotation.y = yaw;
        base.scale.setScalar(scale);
        const wheel = new T.Mesh(sails(), this.light.village);
        this.mills.push(wheel);
        base.add(wheel);
        this.scene.add(base);
      }
    }
    if (this.gateBattle !== b) {
      this.charring.reset();
      this.repairKey = '';
      this.repairStamp = this.strikes = -1;
      this.worksKey = '';
    }
    const signal = b.sortie.marked;
    const camp = b.orders?.movements?.bedding;
    const empty = camp && b.time >= camp.after;
    const key =
      b.c.works
        .map((w) =>
          [w.kind, w.x, w.z, w.angle, w.span, w.tier, w.steps, w.masonry, w.path, w.wing, damageStage(w)].join(),
        )
        .join(';') +
      '/' +
      b.pyres.buildings.ashes.size + '/' + campKey(b) + '/' + b.ruins.size +
      '/' +
      b.c.hospital +
      '/' +
      b.c.night +
      (empty ? '/kits/' : '/') +
      (signal ? (b.sortie.second ? 'next' : 'post') : 'none');
    if (key === this.worksKey && ((!this.gates.size && !b.ruins.size) || b === this.gateBattle)) return;
    for (const mesh of this.gates.values()) {
      mesh.removeFromParent();
      mesh.geometry.dispose();
    }
    this.gates.clear();
    this.gateBattle = b;
    for (const w of b.gates.keys())
      if (w.life > 0) {
        const leaf = new Sculpt();
        gateLeaf(leaf, w, b.map);
        const mesh = new T.Mesh(leaf.geometry(), this.light.village);
        this.gates.set(w, mesh);
        this.scene.add(mesh);
      }
    this.worksKey = key;
    this.set.clearSites(b.c.works, b.ruins, b.engineering);
    this.mills.forEach((wheel, i) => {
      const pos = this.set.mills[i];
      wheel.visible = ![...b.ruins].some(f => f.x === pos.x && f.z === pos.z);
    });
    if (this.works) {
      this.scene.remove(this.works);
      this.works.geometry.dispose();
    }
    const a = new Sculpt();
    this.spans.clear();
    if (camp && empty) paintKits(a, camp, b);
    for (const f of b.ruins) {
      if (b.pyres.buildings.ashes.has(f)) continue;
      const y = ground(f.x, f.z, b.map);
      for (let i = 0; i < 24; i++)
        a.box(f.x + Math.sin(i * 5) * f.w, y + 0.08, f.z + Math.cos(i * 3) * f.d,
          1.2, 0.29, 0.48, i % 2 ? 0x40312a : 0x282122, i);
    }
    for (const w of b.c.works) {
      if (b.pyres.buildings.ashes.has(w)) continue;
      const first = a.vertexCount;
      drawWorks(a, w, b.map);
      this.spans.set(w, [first, a.vertexCount]);
    }
    if (signal)
      drawOutpost(
        a,
        b.sortie.rescue ? {...b.objectiveSite,...b.sortie.rescue.shelter} :
        b.sortie.second
          ? {
              ...b.objectiveSite,
              x: b.sortie.target.x,
              z: b.sortie.target.z,
              prop: b.sortie.escort >= 0 ? 'wheel' : 'patrol',
            }
          : b.objectiveSite,
        b.map,
      );
    // The medical detachment grows with the field hospital.
    if (b.c.baggage) {
      drawBase(a, b, this.spans);
      fieldYard(a, b);
    } else
      for (let i = 0; i <= b.c.hospital; i++) {
        const { x, z, angle } = medicalTent(this.map, i),
          y = ground(x, z, this.map);
        a.local(x, y, z, angle, () => {
          a.box(0, 2.02, 2.39, 1.13, 1.12, 0.1, 0xffefd2);
          a.box(0, 2.02, 2.46, 0.28, 0.92, 0.05, 0xa62620);
          a.box(0, 2.02, 2.46, 0.91, 0.28, 0.054, 0xa62620);
          if (b.c.hospital) {
            a.box(0, 3.71, 0, 0.069, 2.2, 0.067, 0x45372e);
            a.box(-0.7, 4.27, 0, 1.41, 0.96, 0.069, 0xfff9df);
            a.box(-0.7, 4.27, 0, 0.26, 0.77, 0.09, 0xbb2822);
            a.box(-0.7, 4.27, 0, 0.77, 0.24, 0.093, 0xbb2822);
          }
        });
      }
    this.light.updateLights(this.map, b.c.works, b.hasCamp);
    this.works = new T.Mesh(a.geometry(), this.light.village);
    this.scene.add(this.works);
    this.light.bake(this.render, [this.props, this.works]);
  }
  private changes(b:Battle) {
    const e=b.engineering;
    const key=e.version+'|'+e.deckKey;
    if(this.repairKey===key || this.repairStamp>b.time) return;
    this.repairKey=key;
    this.repairStamp=b.time+.35;
    if(this.strikes!==e.version){
      this.set.clearSites(b.c.works,b.ruins,e);
      this.strikes=e.version;
    }
    if(this.repairs){
      this.repairs.removeFromParent();
      this.repairs.geometry.dispose();
      this.repairs=undefined;
    }
    if(!e.gate&&!e.closed&&!e.hits.size&&!e.shutters.size&&!b.pyres.woods.stumps.length&&!b.squads.some(s=>s.house||s.escalade?.raised))return;
    const a=new Sculpt();
    drawRepairs(a,b);
    if(!a.vertexCount)return;
    this.repairs=new T.Mesh(a.geometry(),this.light.village);
    this.scene.add(this.repairs);
  }
  draw(b: Battle, dt: number, selection?: Highlight) {
    this.change(b);
    this.naval.update(this.scene,this.light.village,b.orders?.actionPlan?.fleet,b.time);
    this.boats.update(this.scene,this.light.village,b.orders?.relief?.landing,b.time);
    this.changes(b);
    for(const f of b.pyres.buildings.cooled) {
      const span=this.set.structures.get(f);
      if(span) this.charring.update(f,this.set.geometry,span,.16,ground(f.x,f.z,b.map));
    }
    for (const t of b.pyres.woods.flames) {
      const span=this.set.trunks.get(t.trunk);
      if(span)this.charring.update(t,this.set.geometry,span,clamp((b.time-t.since)/(t.until-t.since),0,1),ground(t.x,t.z,b.map));
    }
    for (const t of b.pyres.buildings.burning.keys()) {
      const site = 'height' in t;
      const span = site ? this.set.structures.get(t) : this.spans.get(t);
      if (span) this.charring.update(t, site ? this.set.geometry : this.works.geometry,
        span, b.pyres.buildings.progress(t, b.time), ground(t.x, t.z, b.map));
    }
    // Keep the movable pennant out of the static scenery and its shadow bake.
    const post = b.hospital?.marker(b);
    if (post) {
      if (!this.postFlag) {
        const pole = new Sculpt();
        pole.box(0, 1.91, 0, 0.09, 3.92, 0.09, 0x553727);
        pole.box(0, 3.91, 0, 0.14, 0.15, 0.14, 0xf9c558);
        pole.box(-0.84, 3.14, 0, 1.64, 1.12, 0.065, 0xfff7dd);
        pole.box(-0.84, 3.14, 0, 0.27, 0.94, 0.09, 0xbb2622);
        pole.box(-0.84, 3.14, 0, 0.94, 0.27, 0.093, 0xbb2622);
        this.postFlag = new T.Mesh(pole.geometry(), this.light.village);
        this.scene.add(this.postFlag);
      }
      this.postFlag.visible = true;
      this.postFlag.position.set(post.x, ground(post.x, post.z, b.map), post.z);
    } else if (this.postFlag) this.postFlag.visible = false;
    this.fieldWear(b.duty?.air);
    this.updateCamera();
    this.clock += dt;
    this.mills.forEach((m, i) => {
      const site = this.set.mills[i];
      const mill = [...b.pyres.buildings.burning.keys()].find(t => t.x === site.x && t.z === site.z);
      const scale = mill ? roofScale(b.pyres.buildings.progress(mill, b.time)) : 1;
      m.rotation.z = this.clock * (0.32 + 0.046 * i) + 0.57 + i * 1.26;
      m.parent!.position.y = site.y + 8 * scale;
      m.parent!.rotation.x = (1 - scale) * Math.PI / 2;
      m.scale.setScalar(Math.min(1, 2 * scale));
    });
    this.darkness += ((b.state === 'fight' || b.sun ? 1 - b.daylight : 0) - this.darkness) * Math.min(1, dt * 1.07);
    const u = this.light.uniforms;
    u.clock.value = this.clock;
    const season = country(this.map);
    u.broad.value = season ? 1 : 0;
    u.viewWidth.value = this.width;
    u.warm.value = season && season.season !== 'winter' ? (season.season === 'ash' ? 1.6 : 1) : 0;
    u.night.value = this.darkness;
    u.mist.value = b.weather.mist;
    const gold = u.amber.value = (b.sun?.amber ?? 0) * (1 - .6 * b.weather.rain);
    u.bankMist.value = b.sun && (b.plan.weather === 'Morning mist' || b.plan.weather === 'Freezing fog')
      ? Math.max(0,(b.weather.mist - .12) * 1.47) : 0;
    if (b.orders?.step?.special === 'fog' && !b.orders.waiting)
      u.mist.value += 2.6 * clamp(1 - b.orders.ratio ** 4, 0, 1);
    u.fogColor.value.set(
      Math.min(1,(season?.sky[0] ?? 0.74) + .196 * gold) * (1 - 0.69 * this.darkness),
      ((season?.sky[1] ?? 0.78) - .059 * gold) * (1 - 0.65 * this.darkness),
      ((season?.sky[2] ?? 0.88) - .152 * gold) * (1 - 0.51 * this.darkness),
    );
    this.sky.setRGB(u.fogColor.value.x, u.fogColor.value.y, u.fogColor.value.z, T.SRGBColorSpace);
    this.render.setClearColor(this.sky);
    for (const [w, mesh] of this.gates) mesh.position.y = (b.gates.get(w)?.lift ?? 0) * gateTravel;
    this.paint.economy = this.quality < 0.8;
    this.paint.u.sky.value = u.mist.value >= 0.63 ? 2 : 0;
    const litters = fieldLitters(b);
    displayField(this.cast, b, this.gore, 0, litters, selection?.selected, this.ownCompanies);
    this.people.update(b, selection, litters);
    if (!this.studio) {
      const r = this.paint.resolve;
      r.inks.value = this.teamInk ? 1 : 0;
      r.cut.value = this.pixelArt ? 0 : 1;
      r.block.value = this.zoom > 1.25 ? 2 : 1;
      r.lowView.value = Math.min(1, Math.max(0, (.47-this.pitch)/.29));
      r.focal.value = this.camera.position.distanceTo(this.target)-this.camera.near;
    }
    this.effects.update(
      b,
      this.set,
      this.clock,
      this.darkness,
      dt,
      this.gore,
      this.width / this.render.domElement.width,
      this.paint.resolve.cut.value === 1 ? 1 : this.paint.resolve.block.value,
    );
    this.paint.u.fieldWind.value = b.duty?.air.wind ?? 0.68;
    this.paint.draw(this.clock);
  }
}
