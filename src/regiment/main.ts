import { withArmies } from './army-strength';
import { keepScore } from './endless-score';
import {buyCamp} from './endless-camp';
import {lanCamp} from './lan-camp';
import { barrier, endpoint, snapPost } from './engineering';
import { aidLocked } from './regiment';
import { schools, traditions, isTradition } from './traditions';
import { decorate, raisePennant, type Pennant } from './colours';
import { silkTargets } from './colour-book';
import { gearAction } from './gear-book';
import { reviewSection, markRecord, returnTitle, headquartersBookmarks } from './review-books';
import { trophies, strongestSet, bulkSelection } from './spoils';
import { rounds, coverage } from './care';
import { carrying, exchangeColours, setWardOrder } from './baggage';
import { library, runningTime, useRecordings } from './recordings';
import { RedMill, millHash } from './red-mill';
import { MillShow } from './mill-show';
import { openOrchard } from './orchard';
import { currentVolume, volumes } from './war-eras';
import { parade } from './parade';
import { openTitle } from './front';
import { loadLetters } from './lettering';
import { choosePrize } from './field-prizes';
import { memorialPage } from './war-records';
import { guardRoll, openingRoll, russianChapter } from './opening-roll';
import { firstRussian, scrollChart } from './russian-chart';
import { itinerary, isCountry, countryRoute, waterlooDay } from './itinerary';
import { latestHalt, saveEngraving } from './russian-return';
import { services, isService } from './commissions';
import {
  fundService,
  accompany,
  conscript,
  winterIssue,
  standardMarch,
  prediction,
  ordered,
  toggleRoadOrder,
  russianStop,
  closing,
} from './column';
import { CampView } from './bivouac-view';
import { posts, postFor, stationFor } from './camp-model';
import { purge, expandIsolation } from './blight';
import { findStudy, branches as studyBranches } from './studies';
import { damages, validTab } from './camp-office';
import {
  issuePlan,
  conductResearch,
  setStudyOrder,
  appoint,
  addDesk,
  purchase,
  improvements,
  chooseRation,
  packDetail,
  isDetail,
  restore,
  stations,
  standing,
  type Ration,
  type Station,
  type Project,
} from './baggage';
import { positions as staffKinds, type Post as StaffRole } from './quartermaster';
import { jobs as jobNames } from './regiment';
import { specialists } from './attaches';
import { fillPosts } from './staff';
import { isDoctrine } from './defences';
import { pieces, programmeFor, venue } from './music';
import { canShowLeg, closeLeg } from './arrival';
import { anchor, deployLine, selectDuty, setDeployment } from './deployment';
import { trainHere, updateTraining, dismissTraining } from './training';
import { canEnter, inTrial, campaignLength, scene, stageDay, type Trial } from './road';
import { arena, landscape, maps, ranks } from './world';
import { signPostings } from './ranks';
import { exchange, veteran, novice } from './distinctions';
import { isShell, ammunition } from './battery-orders';
import { cardOrder, corps, mounted, type Contract } from './units';
import { buyBanner, bannerOrder, issueBanners, expand, raise, Standard } from './quartermaster';
import '@fontsource/jersey-10/latin-400.css';
import './style.css';
import './hud.css';
import { Table } from './view';
import { Battle, FireMode, fireModes } from './battle';
import { Session, el, Panel, Tool } from './state';
import { berezina, borodino, lastCrossing, waterloo, practiceField } from './scenarios';
import {
  Arm,
  Priority,
  priorities,
  bolster,
  buildRun,
  repair,
  closestBuilding,
  repairPrice,
  commission,
  dismantle,
  expedition,
  Job,
  learn,
  Livery,
  newCampaign,
  newExpedition,
  nextDay,
  canWithdraw,
  withdrawToLoire,
  plan,
  recruit,
  reinforceAll,
  standDown,
  train,
  treat,
  validate,
  wounded,
} from './regiment';
import { RADIUS } from './objectives';
import { Difficulty, dist2, initialOrders, MAX_FILES, order } from './world';
import { arrangeCards, hud, tickHUD } from './hud';
import { panel, updateLedger } from './panels';
import { Field } from './field';
import { openDrill } from './drill-view';
import { openTutorial } from './tutorial';
import { Sound } from './sound';
import { controls } from './controls';
import './pixels.css';
import './cards.css';
import './dispatch.css';
import { openWorkshop } from './workshop';
import { compileAlbum, customArmy } from './workshop-field';
import { readSheet, manualKey, proofKey, trialField, editorExitKey } from './workshop-data';
import { fieldWindows } from './windows';
import './enamel.css';
import './paint.css';
import './touch.css';

function main() {
  const demo = location.hash === millHash;
  const testing = location.hash === '#proof';
  const custom = location.hash === '#custom' || testing;
  let preview;
  if (custom) {
    const edition = readSheet(testing ? proofKey : manualKey);
    if (!edition) {
      history.replaceState(null, '', '#editor');
      openWorkshop();
      return;
    }
    compileAlbum(edition);
    if (testing) preview = customArmy('regular', trialField(edition));
  }
  fieldWindows();
  const practiceFor = (hash: string) =>
    hash === '#waterloo'
      ? withArmies(waterloo())
      : hash === '#siege'
        ? lastCrossing()
        : hash === '#borodino'
          ? withArmies(borodino())
          : hash === '#berezina'
            ? berezina()
            : practiceField(hash);
  const isMarch = (hash: string) => !['#classic', '#camp'].includes(hash);
  const country = location.hash === '#waterloo' || location.hash === '#battle-waterloo' ? 'belgium' : countryRoute(location.hash);
  const g = new Session(
    demo ? new RedMill() : (preview ?? practiceFor(location.hash)),
    isMarch(location.hash),
    custom || !!country || location.hash === '#grand',
    custom,
    country,
  );
  let show: MillShow | undefined;
  const original = () =>
    demo
      ? '#title'
      : country
        ? '#country-' + country
        : testing
          ? '#editor'
          : custom
            ? '#custom'
            : g.originalGrand
              ? '#grand'
              : g.originalMarch
                ? '#russia'
                : '#classic';
  const canvas = el('world') as HTMLCanvasElement;
  const view = new Table(canvas, g.b);
  view.quality = g.prefs.quality;
  view.resize();
  const markers = new Field(view);
  const village = new CampView(view.render, action);
  const sound = new Sound(g.prefs);
  document.addEventListener('input', (e) => {
    if (!(e.target instanceof HTMLInputElement)) return;
    if (e.target.id==='memorial-query'&&g.panel==='memorial'){
      g.memorialSearch=e.target.value;
      g.memorialPage=0;
      el('memorial-list').innerHTML=memorialPage(g);
      return;
    }
    if (e.target.id === 'record-seek') {
      sound.records?.seek(e.target.valueAsNumber / 1000);
      return;
    }
    if (e.target.id !== 'music-level') return;
    g.prefs.musicLevel = e.target.valueAsNumber;
    el('music-value').textContent = g.prefs.musicLevel + '%';
    g.savePreferences();
  });
  let savedView = { x: 0, z: 0, yaw: view.yaw, pitch: view.pitch, zoom: 1 };
  let returnView = { ...savedView };
  let beforeWatch = { ...savedView };
  let returnRecord: ReturnType<typeof markRecord> | undefined;
  const detach = (restore = false) => {
    if (!g.watch) return;
    g.watch = undefined;
    g.watchReturn = undefined;
    if (restore) Object.assign(view, beforeWatch);
  };
  // Measure the dock only on entering or resizing the overhead view.
  // The second row of cards takes more room on short, wide screens.
  const overview = () => {
    const top = el('orders').getBoundingClientRect().top;
    view.overview(top > 0 ? top : undefined);
  };
  const exitMap = () => {
    if (g.tactical) Object.assign(view, returnView);
    g.tactical = false;
  };
  let remembered = 0;
  let shaking = 0;
  let hintTime = 0;
  let dirty = true;
  const render = (scroll = false) => {
    dirty = true;
    // Camp and parade completely cover the combat UI. Rebuild those
    // cards on the way back to the field, not on every ledger click.
    if ((!g.campReview && g.panel!=='base') || !el('cards').childElementCount) hud(g);
    panel(g, scroll);
    el('tip').hidden = true;
  };
  const bookmarks = headquartersBookmarks(g);
  const open = (name: Panel | null, resume = false) => {
    if (name === 'posting' && (g.fighting || !g.b.party || g.c.status !== 'camp')) return;
    if (name !== 'base' && g.arrival) {
      closeLeg();
      g.arrival = false;
    }
    if (!name || name === 'base') g.atlasFromCamp = false;
    const insideHQ = g.campReview || g.panel === 'base';
    bookmarks.remember();
    if (!name || name === 'base' || name === 'road' || name === 'report') g.reviewDesk = false;
    if (!name && g.c.status !== 'camp') name = 'report';
    if (!name && g.fromCamp && g.routeAvailable) name = 'base';
    if (g.panel === 'base' && name && name !== 'road') g.fromCamp = true;
    if (!name || name === 'base' || name === 'road' || name === 'report') g.fromCamp = false;
    clearTimeout(g.noticeTimer);
    el('notice').classList.remove('up');
    const sheet = (p: Panel | null) => p && ['growth', 'perks', 'equipment', 'banners', 'hire'].includes(p);
    if (!sheet(name) || (!sheet(g.panel) && g.training < 0)) g.selectScope();
    dismissTraining(g);
    g.post = undefined;
    if (g.panel === 'base' && !name) {
      g.campRound = undefined;
      g.onFoot = g.tour = false;
      g.campPost = undefined;
    }
    if (name !== 'banners') g.bannerReview = false;
    if (name === 'equipment' && g.panel !== 'equipment') {
      g.gearAll = g.companyScope === 'Company';
      g.nextPattern = false;
    }
    if (!insideHQ && name === 'identity' && g.panel !== 'person' && g.panel !== 'identity')
      g.coloursPage = 'trophies';
    if (!insideHQ && name === 'staff' && g.panel !== 'person' && g.panel !== 'staff') g.staffMode = 'promote';
    if (name) g.reviewing = g.aimOrder = false;
    // Drafts live only while comparing companies at these headquarters.
    // The confirmed party and the rolling save change together on Deploy.
    if (!name || name === 'road' || name === 'report') {
      g.picking = false;
      g.partyLine = undefined;
    }
    if (name === 'posting' && g.b.party) {
      g.partyBack = insideHQ && g.panel && g.panel !== 'posting' ? g.panel : undefined;
      if (!g.fromCamp && g.routeAvailable) g.reviewDesk = true;
      const ids = g.lineCompanies!;
      if (g.picking && ids.length < g.picks.length)
        g.toast('Detachment adjusted for available troops and supplies');
      g.picks = [...ids];
      g.picking = true;
    }
    if (!name && g.panel && !g.fighting) g.fitSelection();
    // Looking at the previous campaign's journal on the map must not change the desk in camp.
    if ((g.fromCamp || g.reviewDesk) && reviewSection(name) === name) g.book = reviewSection(name)!;
    if (name && (resume || (insideHQ && !sheet(g.panel) && sheet(name)))) bookmarks.resumeScope(name);
    g.panel = name;
    g.preview = [];
    g.marquee = undefined;
    if (name) {
      g.quick = -1;
      el('quick-skills').hidden = true;
      g.camp = false;
      g.placing = undefined;
      g.cinematic = false;
      g.tool = null;
      g.hover = -1;
      g.hoverMan = g.hoverEnemy = g.hoverGate = undefined;
    }
    render();
    bookmarks.restore();
  };
  // An explicit field command exits the whole camp stack. Closing a book normally
  // still returns to the place where it was opened.
  const showField = () => {
    g.campRound = undefined;
    g.fromCamp = g.tour = g.onFoot = false;
    g.campPost = undefined;
    g.camp = false;
    open(null);
  };
  const select = (ids: number[], add = false) => {
    if ((g.b.party || g.b.orders?.relief) && (!g.panel || g.fighting))
      ids = ids.filter((i) => g.b.onField(i));
    if (!ids.length && add) return;
    g.post = undefined;
    dismissTraining(g);
    if (g.selected.length) g.lastSelected = g.selected[0];
    g.aimOrder = false;
    const chosen = add ? Array.from(new Set([...g.selected, ...ids])) : ids;
    if (add && ids.length === 1 && g.selected.includes(ids[0]))
      g.selected = g.selected.filter((i) => i !== ids[0]);
    else g.selected = chosen;
    if (g.watch && (g.selected.length !== 1 || g.id !== g.watch.man.company)) detach();
    if (g.selected.length) g.lastSelected = g.selected[0];
    else g.showSupport = false;
    g.camp = false;
    g.hint = false;
    g.tool = null;
    hud(g);
  };
  const home = () => {
    detach();
    g.tactical = false;
    view.home();
    if (g.fighting && !g.c.route) {
      view.zoom = 0.81;
      view.z = -6;
      view.pitch = 0.718;
      view.yaw = landscape(g.b.map) === 2 ? -0.39 : 0.34;
    }
  };
  if(lanCamp)lanCamp.prepare=()=>{
    if(g.practice||g.c.route?.replay||g.c.status!=='camp'||!g.b.fit)return g.toast('Choose the current day with a fit regiment');
    if(g.panel==='road'&&g.roadDay===g.c.night)g.c.difficulty=g.roadDifficulty;
    lanCamp?.ready(g.c);
  };
  function start() {
    if (g.fighting || g.panel || g.c.status !== 'camp' || !g.b.fit) return;
    if(lanCamp)return lanCamp.prepare?.();
    g.saveDeployment();
    savedView = g.watch
      ? { ...beforeWatch }
      : g.tactical
        ? { ...returnView }
        : { x: view.x, z: view.z, zoom: view.zoom, pitch: view.pitch, yaw: view.yaw };
    g.tool = null;
    g.camp = false;
    g.placing = undefined;
    g.hoverMan = undefined;
    g.paused = false;
    g.cinematic = false;
    g.hint = true;
    hintTime = 0;
    g.fitSelection();
    if (!g.b.begin()) return g.toast('Review your field party and supplies');
    if (g.b.orders?.relief) g.fitSelection();
    render();
  }
  function reset(modeChange = false, between = false) {
    bookmarks.reset();
    closeLeg();
    g.atlasFromCamp = g.animateLeg = g.arrival = false;
    g.reviewDesk = false;
    g.book = 'muster';
    g.picking = false;
    g.partyBack = undefined;
    g.partyLine = undefined;
    g.coloursDraft = undefined;
    returnRecord = undefined;
    g.showOrders = false;
    g.showDuty = false;
    g.instructor = 0;
    g.servicePage = 'officers';
    g.trade = [];
    g.trophyArchive = false;
    g.aimOrder = false;
    g.salvageFocus = 0;
    g.fromCamp = false;
    g.campTab = damages(g.c).length ? 'repairs' : 'train';
    detach();
    g.tactical = g.camp = false;
    g.placing = undefined;
    g.buildAngle = 0;
    g.hoverMan = undefined;
    g.hoverEnemy = g.hoverGate = undefined;
    g.ping = undefined;
    if (g.c.night === 1 && !modeChange) g.groups.clear();
    g.panel = null;
    g.cinematic = false;
    g.paused = false;
    g.tool = null;
    g.preview = [];
    g.showSupport = false;
    g.hover = -1;
    if (!modeChange) {
      g.b = demo ? new RedMill(g.c) : new Battle(g.c);
      g.selected = [
        g.practice && g.b.squads[2].men.length ? 2 : (g.b.squads.find((s) => s.men.length)?.id ?? 0),
      ];
      g.lastSelected = g.selected[0];
    }
    if (g.c.status !== 'camp') g.panel = 'report';
    g.hint = true;
    hintTime = 0;
    if (!modeChange) g.save();
    view.home();
    if (!modeChange && g.routeAvailable && g.c.night <= campaignLength(g.c)) {
      g.pointTo(g.c.night);
      g.animateLeg = g.arrival = between && canShowLeg(g.c);
      open(between ? 'base' : 'road');
    } else {
      if (between && g.routeAvailable) open('base');
      else render();
    }
  }
  window.addEventListener('hashchange', (event) => {
    const hash = location.hash;
    const previous = new URL(event.oldURL).hash;
    if ((!g.practice && g.fighting) || g.replay) {
      history.replaceState(null, '', location.pathname + location.search + previous);
      return;
    }
    if (
      demo ||
      hash === millHash ||
      hash.startsWith('#orchard') ||
      !hash ||
      countryRoute(hash) ||
      hash.startsWith('#chapters') ||
      hash === '#title' ||
      hash === '#battles' ||
      hash === '#tutorial' ||
      custom ||
      hash === '#editor' ||
      hash === '#custom' ||
      hash === '#proof'
    ) {
      location.reload();
      return;
    }
    if (hash === '#drill') {
      history.replaceState({ drillReturn: original() }, '');
      location.reload();
      return;
    }
    const scenario = practiceFor(hash);
    if (scenario) {
      if (g.practice) {
        location.reload();
        return;
      }
      if (!g.enterSiege(scenario)) {
        history.replaceState(null, '', location.pathname + location.search + previous);
        return;
      }
    } else if (
      ((hash === '#grand') !== g.originalGrand && !country) ||
      (country && countryRoute(hash) !== country) ||
      isMarch(hash) !== g.originalMarch ||
      (g.practice && !g.leaveSiege())
    ) {
      location.reload();
      return;
    } else if (!g.practice && !practiceFor(previous)) return;
    sound.mute();
    view.quality = g.prefs.quality;
    view.resize();
    reset(true);
    if (g.routeAvailable && g.c.night <= campaignLength(g.c)) {
      g.pointTo(g.c.night);
      open('road');
    }
  });
  async function importFile() {
    const input = document.createElement('input');
    input.type = 'file';
    input.accept = 'application/json,.json';
    input.onchange = async () => {
      const file = input.files?.[0];
      if (!file) return;
      try {
        if (file.size > (g.originalGrand ? 64e6 : g.originalMarch ? 16e6 : 5e6))
          throw new Error('File too large');
        const data = JSON.parse(await file.text());
        if (!validate(data) || data.status !== 'camp') throw new Error('Invalid campaign');
        if ((isCountry(data.route?.itinerary) ? data.route.itinerary : undefined) !== country) {
          g.toast('Open the matching country in Chapters before importing this save.');
          return;
        }
        if (!!data.route?.custom !== custom) {
          g.toast('Open the matching campaign before importing this save.');
          return;
        }
        if (!!data.route !== g.originalMarch || !!data.route?.grand !== g.originalGrand) {
          g.toast(
            data.route?.grand
              ? 'Open Grand Campaign to load this save.'
              : data.route
                ? 'Open the Russian campaign to load this save.'
                : 'Open Seven nights to load this save.',
          );
          return;
        }
        if (g.fighting || g.practice) return;
        const check = new Battle(data);
        if (!check.fit || !Number.isFinite(check.plan.total)) throw new Error('No soldiers');
        if (!confirm('Replace the current campaign with ' + data.name + ' on day ' + data.night + '?'))
          return;
        g.c = accompany(data);
        g.groups.clear();
        g.checkpoint = undefined;
        reset();
      } catch {
        g.toast('Choose a valid Austerbitz camp save.');
      }
    };
    input.click();
  }
  function lineOrder(id: number) {
    const start = g.c.companies[id].order;
    const atOutpost = dist2(start, g.b.objectiveSite) < RADIUS * RADIUS;
    return {
      id,
      to: {
        ...(g.fighting && !atOutpost
          ? start
          : g.c.route
            ? anchor(g.b.map, id, g.c.companies[id].arm, g.c.deployment)
            : initialOrders[id]),
      },
    };
  }
  if (g.c.route?.survival) window.addEventListener('pagehide', () => keepScore(g.b));
  function reportResult() {
    keepScore(g.b);
    if (g.watch) detach(true);
    show?.update();
    g.paused = false;
    g.cinematic = false;
    g.creditTrial();
    g.save();
    sound.end(g.b.report!.won);
    open('report');
  }
  function action(raw: string, shift = false) {
    const [key, value] = raw.split(':');
    const n = Number(value);
    const { c, b, id } = g;
    const { chapters, dispatchAt, theatre, solo } = itinerary(c);
    if (g.panel === 'road' && (key === 'close' || key === 'escape') && g.atlasFromCamp) return open('base');
    if (g.panel === 'base' && (g.arrival || key === 'leg-open')) {
      if (key === 'escape') {
        const page = el('shade').querySelector<HTMLButtonElement>('.leg-spread.reading .post-expand');
        if (page) return page.click();
      }
      if (key === 'leg-open' || key === 'leg-close' || key === 'escape' || key === 'close') {
        g.arrival = key === 'leg-open' && canShowLeg(c);
        if (!g.arrival) closeLeg();
        return render(true);
      }
      if (key === 'leg-atlas') {
        g.pointTo(c.night);
        g.atlasFromCamp = true;
        g.roadView = 'chapter';
        return open('road');
      }
      if (key === 'leg-duty') {
        if (!selectDuty(c, value === 'other')) return g.toast('No room for the new deployment');
        g.refresh();
        return render(true);
      }
      if (key !== 'camp-deploy') return;
    }
    if (g.panel === 'posting' && g.partyBack && (key === 'close' || key === 'escape'))
      return open(g.partyBack, true);
    if (g.panel === 'memorial' && g.memorialFromCamp && (key === 'close' || key === 'escape')) {
      g.memorialFromCamp = false;
      return open('base');
    }
    if (
      g.campReview &&
      (g.panel === 'memorial' || g.panel === 'transfer') &&
      (key === 'close' || key === 'escape')
    )
      return open('muster');
    if (g.panel === 'banners' && g.bannerReview && ['escape', 'close', 'return-silk'].includes(key)) {
      open('identity');
      g.coloursPage = 'companies';
      return render();
    }
    if (
      (g.panel === 'person' && ['escape', 'close', 'person-back'].includes(key)) ||
      (g.watch && g.watchReturn && !g.panel && key === 'person-back')
    ) {
      const restore = returnRecord;
      returnRecord = undefined;
      detach(true);
      if (restore) return restore(open);
      return open(g.prevPanel);
    }
    if (g.panel === 'opening' && g.register && ['escape', 'close', g.register.from].includes(key)) {
      const { from, id } = g.register;
      g.register = undefined;
      open(from);
      if (id && from === 'army-roll') {
        const back = el('paper').querySelector<HTMLElement>('[data-action="opening:' + id + '"]');
        const names = back?.closest('details');
        if (names) names.open = true;
        back?.focus({ preventScroll: true });
        back?.scrollIntoView({ block: 'nearest' });
      }
      return;
    }
    if (g.panel === 'trace' && ['escape', 'close', g.traceFrom].includes(key)) return open(g.traceFrom);
    if (g.panel === 'plate' && ['escape', 'close', 'report', 'journal'].includes(key))
      return open(g.plateFrom);
    if (g.panel === 'journal' && g.journalFrom === 'road' && ['escape', 'close', 'road'].includes(key))
      return open('road');
    if (g.panel === 'journal' && key === 'filter-journal') {
      if (!c.route?.grand || c.route.custom || !Number.isInteger(n) || n < -1 || n >= chapters.length) return;
      g.journalChapter = n === g.journalChapter ? -1 : n;
      render();
      return;
    }
    if (g.panel === 'army-roll' && ['escape', 'close', 'road', 'plate'].includes(key)) {
      open(g.registerFrom);
      return;
    }
    if (
      g.fighting &&
      !b.hasCamp &&
      [
        'refit',
        'ward-focus',
        'aid-post',
        'hire',
        'enlist',
        'reinforce-group',
        'staff-hire',
        'issue',
        'supply',
        'issue-flag',
        'buy-banner',
        'raise',
      ].includes(key)
    )
      return g.toast('Fixed force · The train stayed behind');
    if (g.practice && ['new', 'newgame', 'import', 'export', 'next'].includes(key)) return;
    if (
      g.fighting &&
      inTrial(c, 'isolated') &&
      [
        'hire',
        'build',
        'defences',
        'post-upgrade',
        'staff-hire',
        'equipment',
        'banners',
        'enlist',
        'issue',
        'supply',
        'issue-flag',
        'reinforce-group',
        'buy-banner',
        'raise',
        'place',
      ].includes(key)
    )
      return g.toast('Cut off · No supplies until the battle ends');
    if (g.fighting && inTrial(c, 'blackout') && ['focus', 'rally'].includes(key))
      return g.toast('Long night · No Surge or Rally');
    if (
      g.fighting &&
      !(key === 'camp' && c.route?.survival) &&
      [
        'camp',
        'camp-tab',
        'camp-buy',
        'camp-study',
        'study-plan',
        'camp-pack',
        'camp-fix',
        'camp-deploy',
        'camp-view',
        'ration',
        'expand',
        'discharge',
        'treat',
        'treat-all',
        'expedition',
        'learn',
        'bolster',
        'recruit',
        'post',
        'appoint',
      ].includes(key)
    )
      return;
    if (c.baggage && !standing(c, 'ward') && ['expand', 'discharge', 'treat', 'treat-all'].includes(key))
      return g.toast('Repair the hospital at camp first');
    const soldier = c.roster.find((m) => m.id === g.person);
    if (key === 'rival-camp' && b.rivalCamp) {
      detach(true);
      exitMap();
      const { flag, gate } = b.rivalCamp.site;
      view.focus({ x: flag.x, z: (flag.z + gate.z) * 0.5 }, 0.77);
      g.ping = { ...b.rivalCamp.site.flag, time: performance.now() };
      g.toast(
        b.rivalCamp.overrun
          ? 'Evacuation route cut'
          : 'Hold the flag with four men for 8s or destroy their hospital or both wagons',
      );
      return;
    }
    if (key === 'ward-focus' && g.fighting && b.hasCamp) {
      detach(true);
      exitMap();
      const h = b.hospital;
      const target = h?.facilities(b).sort((a, b) => b.used + b.inbound - a.used - a.inbound)[0] ?? b.ward;
      view.focus({ x: target.x, z: target.z - 3 }, 1.52);
      g.ping = { x: target.x, z: target.z, time: performance.now() };
      if (h)
        g.toast(
          h.capacity(b) > 0
            ? h.beds.length +
                '/' +
                h.capacity(b) +
                ' beds · ' +
                h.waiting.length +
                ' waiting · ' +
                h.returned +
                ' returned'
            : 'Hospital destroyed · Repair in camp',
        );
      return;
    }
    const pages = [
      'growth',
      'perks',
      'hire',
      'banners',
      'equipment',
      'hospital',
      'command',
      'staff',
      'attaches',
      'service',
      'menu',
      'manual',
      'muster',
      'scout',
      'traditions',
      'campaign',
      'journal',
      'identity',
      'memorial',
      'settings',
      'transfer',
      'withdraw',
      'new',
      'report',
    ];
    if (pages.includes(key)) {
      if (key === 'memorial') {
        g.memorialFromCamp = g.panel === 'base';
        if (g.memorialFromCamp) {
          g.memorialSearch = '';
          g.memorialPage = 0;
        }
      }
      if (key === 'journal') {
        g.journalFrom =
          g.panel === 'report'
            ? 'report'
            : g.panel === 'road'
              ? 'road'
              : g.panel === 'base' || g.fromCamp
                ? 'base'
                : 'campaign';
        g.journalChapter =
          g.panel === 'road' && c.route?.grand && !c.route.custom ? theatre(dispatchAt(g.roadDay)).index : -1;
      }
      if (
        !g.selected.length &&
        [
          'muster',
          'service',
          'command',
          'staff',
          'equipment',
          'growth',
          'hire',
          'banners',
          'perks',
          'campaign',
        ].includes(key)
      )
        select([id]);
      if (
        g.fighting &&
        [
          'hospital',
          'service',
          'staff',
          'attaches',
          'muster',
          'scout',
          'traditions',
          'identity',
          'transfer',
          'memorial',
        ].includes(key)
      ) {
        if (key === 'muster') action('center');
        return;
      }
      open(key as Panel);
      return;
    }
    switch (key) {
      case 'quarters':
        if (g.routeAvailable && g.panel !== 'base') return open('base');
        return;
      case 'leave-camp':
        if (g.routeAvailable) showField();
        return;
      case 'review-ledger':
        if (!g.campReview || !['growth', 'equipment', 'banners', 'hire'].includes(value)) return;
        if (g.panel === value) return;
        if (g.panel === 'person') g.selected = [g.reviewCompany];
        return action(value);
      case 'review-step': {
        if (!g.reviewBookOpen || Math.abs(n) !== 1) return;
        const order = cardOrder(c.companies);
        if (order.length < 2) return;
        const next = order[(order.indexOf(g.reviewCompany) + n + order.length) % order.length];
        return action('review-focus:' + next);
      }
      case 'review-focus':
        if (!g.reviewBookOpen || !c.companies[n]) return;
        // Return from a personal record to its originating book first.
        if (g.panel === 'person') action('person-back');
        bookmarks.remember();
        g.selected = [n];
        g.selectScope();
        if (g.panel === 'equipment') g.gearAll = false;
        render();
        bookmarks.restore();
        return;
      case 'parade-turn':
        if (g.campReview) village.turnParade(value);
        return;
      case 'review-ground':
        if (g.panel === 'base') return action('review');
        return;
      case 'review': {
        if (!g.routeAvailable) return;
        if (!value && g.campReview) return;
        if (!g.panel) g.reviewDesk = true;
        const last = !value && g.panel === 'base' ? bookmarks.returnPage() : undefined;
        if (last && last !== 'person') return open(last, true);
        if (last === 'person' && returnRecord && soldier) return open('person', true);
        const page = value || g.book;
        if (reviewSection(page as Panel) !== page) return;
        if (page === g.panel) return;
        return action(page === 'deployment' ? 'deploy-all' : page);
      }
      case 'attache':
        if (g.panel !== 'attaches' || !specialists[n]) return;
        g.attache = n;
        render(true);
        return;
      case 'attache-buy': {
        const [person, node] = value.split(',').map(Number);
        if (
          g.panel !== 'attaches' ||
          g.fighting ||
          g.practice ||
          person !== g.attache ||
          !appoint(c, person, node)
        )
          return;
        g.refresh();
        g.toast(specialists[person].name + ' · ' + specialists[person].skills[node][1]);
        break;
      }
      case 'attache-desk':
        if (g.panel !== 'attaches' || g.fighting || g.practice || !addDesk(c)) return;
        g.refresh();
        g.toast('New desk available');
        break;
      case 'staff-mode':
        if (g.panel !== 'staff' || g.fighting || !['promote', 'hire', 'detail'].includes(value)) return;
        bookmarks.remember();
        g.staffMode = value as Session['staffMode'];
        render();
        bookmarks.restore();
        return;
      case 'staff-detail':
        if (g.panel !== 'staff' || g.fighting || !c.companies[n]) return;
        g.selected = [n];
        g.staffMode = 'detail';
        render();
        return;
      case 'staff-post': {
        if (
          g.panel !== 'staff' ||
          g.fighting ||
          g.staffMode === 'detail' ||
          !Object.hasOwn(staffKinds, value)
        )
          return;
        const target = raw.split(':')[2];
        const role = value as StaffRole;
        const added = fillPosts(c, g.staffMode, role, target === 'all' ? 'all' : Number(target));
        if (!added.length) return;
        g.refresh();
        g.toast(
          (added.length === 1 ? added[0].name : '+' + added.length + ' appointments') +
            ' · ' +
            jobNames[role],
        );
        break;
      }
      case 'staff-hire': {
        if (
          (g.training !== id && g.panel !== 'growth' && g.panel !== 'perks') ||
          !Object.hasOwn(staffKinds, value)
        )
          return;
        const job = value as StaffRole;
        const added = b.addStaff(g.memberIds, job);
        if (added.length) {
          g.save();
          g.toast(
            (added.length === 1 ? added[0].name : '+' + added.length + ' recruits') + ' · ' + jobNames[job],
          );
        }
        if (g.training >= 0) updateTraining(g, true);
        break;
      }
      case 'field-scope':
        if (g.training !== id || !['Company', 'Infantry', 'Cavalry', 'Artillery'].includes(value)) return;
        g.selectScope(value as Session['companyScope']);
        updateTraining(g, true);
        return;
      case 'field-mass':
        if (
          g.training === id &&
          g.companyScope !== 'Company' &&
          b.trainCorps(g.companyScope, value, g.memberIds, shift).length
        )
          g.save();
        updateTraining(g, true);
        return;
      case 'field-train': {
        const [index, k] = value.split('-');
        if (g.training !== +index || +index !== id) return;
        if (b.trainCompany(id, k, shift)) g.save();
        updateTraining(g, true);
        return;
      }
      case 'train-here':
        if (g.panel || !b.squads[n] || !b.onField(n)) return;
        if (g.training === n) return dismissTraining(g);
        select([n]);
        trainHere(g);
        return;
      case 'dismiss-train':
        dismissTraining(g);
        return;
      case 'post-close':
        g.post = undefined;
        break;
      case 'post-select': {
        const w = g.post;
        if (w) {
          const s = b.tenant(w);
          if (s) select([s.id]);
        }
        return;
      }
      case 'post-enter': {
        const w = g.post;
        if (!w || g.selected.length !== 1) return;
        const result = b.occupy(id, w);
        if (result) g.toast(result);
        else g.save();
        break;
      }
      case 'post-upgrade':
        if (
          g.post &&
          b.improvePost(
            g.post,
            value === 'steps' || value === 'walls' || isDoctrine(value) ? value : undefined,
          )
        )
          g.save();
        break;
      case 'spike': {
        if (!g.fighting || g.panel) return;
        g.aimOrder = false;
        const cancel = g.group.some(s => s.spikeUntil);
        const count = g.group.filter(s => !!s.spikeUntil === cancel && b.guns.spike(s)).length;
        g.toast(cancel ? 'Spiking cancelled' : count ? 'Spiking guns · 4 seconds · Press Spike again to cancel' : 'Halt the guns first');
        break;
      }
      case 'ground':
      case 'blue-torch':
      case 'torch': {
        if (!g.fighting || g.panel) return;
        const mode = key === 'blue-torch' ? 'blue' : key === 'ground' ? 'ground' : 'torch';
        if (mode === 'ground' && !g.group.some(s => b.guns.calibre(s)))
          return g.toast('Select a company with a cannon');
        if (mode !== 'ground' && !b.pyres.equipped(g.group))
          return g.toast('Select infantry equipped with torches under Gear');
        if (mode === 'blue' && !b.pyres.blueEquipped(g.group))
          return g.toast('Research Blue Flame under The outbreak');
        g.aimOrder = g.aimOrder === mode ? false : mode;
        g.tool = null;
        g.placing = undefined;
        g.camp = false;
        g.preview = [];
        render();
        return;
      }
      case 'escape':
        if (g.aimOrder) {
          g.aimOrder = false;
          render();
          return;
        }
        if (g.panel === 'base' && g.tour) return action('tour:map');
        if (g.post) {
          g.post = undefined;
          render();
          return;
        }
        if (g.training >= 0) {
          dismissTraining(g);
          return;
        }
        if (g.panel) {
          open(null);
          return;
        }
        if (g.showDuty && !g.tool && !g.tactical) {
          g.showDuty = false;
          render();
          return;
        }
        if (g.showOrders && !g.tool && !g.tactical) {
          g.showOrders = false;
          render();
          return;
        }
        if (g.camp || g.tool || g.cinematic || g.showSupport || g.tactical) {
          exitMap();
          g.camp = false;
          g.placing = undefined;
          g.tool = null;
          g.cinematic = false;
          g.showSupport = false;
          render();
          return;
        }
        if (g.watch) {
          action('unwatch');
          return;
        }
        open('menu');
        return;
      case 'chart-size':
        if (g.panel === 'road') {
          g.chartFull = !g.chartFull;
          render(true);
        }
        return;
      case 'title':
        if (!g.fighting && !g.practice && !testing) location.hash = 'title';
        return;
      case 'close':
        open(null);
        return;
      case 'audio':
        g.prefs.sound = !g.prefs.sound;
        sound.wake();
        sound.mute();
        g.savePreferences();
        break;
      case 'effects':
        g.prefs.effects = !g.prefs.effects;
        if (g.prefs.effects) g.prefs.sound = true;
        sound.wake();
        sound.mute();
        g.savePreferences();
        break;
      case 'record':
      case 'record-step':
      case 'record-loop':
      case 'score-type': {
        if (!library || g.panel !== 'settings') return;
        const p = g.prefs;
        p.localPlaylist = key !== 'score-type' || value === 'local';
        if (key === 'record-loop') p.repeat = !p.repeat;
        p.music = p.sound = true;
        if (!p.musicLevel) p.musicLevel = 65;
        sound.wake();
        const player = sound.records;
        if (player) {
          if (key === 'record' && library.tracks[n]) player.select(n);
          if (key === 'record-step' && Math.abs(n) === 1)
            player.select((player.index + n + library.sequence) % library.sequence);
        }
        sound.mute();
        g.savePreferences();
        break;
      }
      case 'music-step':
        if (g.panel !== 'settings' || ![-1, 0, 1].includes(n) || useRecordings(g.prefs)) return;
        sound.stepMusic(n);
        g.savePreferences();
        break;
      case 'piece':
        if (!Number.isInteger(n) || n < -1 || n >= pieces.length) return;
        g.prefs.localPlaylist = false;
        g.prefs.piece = n;
        g.prefs.music = g.prefs.sound = true;
        if (!g.prefs.musicLevel) g.prefs.musicLevel = 65;
        sound.wake();
        sound.mute();
        g.savePreferences();
        break;
      case 'music':
        g.prefs.music = !g.prefs.music;
        if (g.prefs.music) g.prefs.sound = true;
        sound.wake();
        sound.mute();
        g.savePreferences();
        break;
      case 'badges':
      case 'edge':
      case 'pixelArt':
      case 'teamInk':
      case 'gore':
      case 'shake':
        g.prefs[key] = !g.prefs[key];
        g.savePreferences();
        break;
      case 'quality':
        g.prefs.quality = g.prefs.quality === 1 ? 1.35 : g.prefs.quality > 1 ? 0.74 : 1;
        view.quality = g.prefs.quality;
        view.resize();
        g.savePreferences();
        break;
      case 'road':
        if (g.routeAvailable) {
          g.atlasFromCamp = g.panel === 'base';
          g.pointTo(c.night);
          open('road');
        }
        return;
      case 'chapters':
        if (!g.fighting && !g.practice)
          location.hash = 'chapters-' + (country ?? itinerary(c).dispatchAt(g.roadDay).chapter);
        return;
      case 'war-era': {
        if (solo) return;
        if (g.panel !== 'road' || !c.route?.grand || c.route.custom) return;
        const volume = volumes(chapters).find((e) => e.key === value);
        if (!volume && value !== 'all') return;
        g.wholeWar = !volume;
        if (volume && currentVolume(chapters, g.roadDay).key !== volume.key) {
          g.pointTo(c.night >= volume.first && c.night <= volume.last ? c.night : volume.first);
        }
        g.roadView = volume?.campaigns.length === 1 ? 'chapter' : 'world';
        break;
      }
      case 'map-mode':
        if (
          g.panel !== 'road' ||
          !c.route ||
          c.route.custom ||
          ((!c.route.grand || solo) && value === 'world') ||
          !(value === 'world' || value === 'chapter' || value === 'terrain')
        )
          return;
        if (value === 'world' && currentVolume(chapters, g.roadDay).campaigns.length === 1) g.wholeWar = true;
        g.roadView = value;
        break;
      case 'map-chapter':
        if (g.panel !== 'road' || !c.route?.grand || !Number.isInteger(n) || n < 1 || n > campaignLength(c))
          return;
        g.pointTo(n);
        g.roadView = 'chapter';
        break;
      case 'preview-finale':
        if (g.panel !== 'road' || !waterlooDay(c) || g.roadDay !== campaignLength(c) || g.roadDay <= c.night)
          return;
        g.previewParis = value === 'paris';
        g.roadView = 'terrain';
        break;
      case 'road-stage':
        if (g.panel !== 'road' || !Number.isInteger(n) || n < 1 || n > campaignLength(g.c)) return;
        g.pointTo(n);
        break;
      case 'road-level':
        if (g.panel !== 'road' || !canEnter(c, g.roadDay, value as Difficulty, 'standard')) return;
        g.roadDifficulty = value as Difficulty;
        break;
      case 'road-trial':
        if (g.panel !== 'road' || !canEnter(c, g.roadDay, g.roadDifficulty, value as Trial)) return;
        g.roadTrial = value as Trial;
        break;
      case 'inspect-ground': {
        if (
          g.panel !== 'road' ||
          g.roadView !== 'terrain' ||
          g.roadDay !== c.night ||
          !c.route ||
          c.route.custom
        )
          return;
        const [x, z] = value.split(',').map(Number);
        const { left, right, front, rear } = arena(b.map);
        if (!Number.isFinite(x) || !Number.isFinite(z) || x < left || x > right || z < front || z > rear + 8)
          return;
        if (g.deployStage()) {
          reset(true);
          view.focus({ x, z }, 1.42);
          g.ping = { x, z, time: performance.now() };
        }
        return;
      }
      case 'field-party':
        return open('posting');
      case 'pick':
      case 'pick-auto':
      case 'pick-clear':
      case 'pick-keep':
      case 'pick-apply': {
        const party = b.party;
        if (g.panel !== 'posting' || g.fighting || !party) return;
        if (key === 'pick-apply') {
          if (!party.valid(g.picks)) return g.toast('Select a company first');
          const reinforcements = g.picks.filter((i) => !b.onField(i));
          if (g.partyLine && !setDeployment(c, g.partyLine, g.picks))
            return g.toast('No room for this formation · Choose another line');
          c.detail = { day: stageDay(c), ids: [...g.picks] };
          if (!g.partyLine && reinforcements.length) deployLine(c, reinforcements);
          g.refresh();
          showField();
          home();
          return;
        }
        if (key === 'pick' && g.campReview && party.ready.includes(n)) g.selected = [n];
        if (key === 'pick-keep') g.partyLine = undefined;
        else if (key === 'pick-auto') g.picks = [...party.recommended];
        else if (key === 'pick-clear') g.picks = [];
        else if (g.picks.includes(n)) g.picks = g.picks.filter((i) => i !== n);
        else if (party.valid([...g.picks, n])) g.picks.push(n);
        render(true);
        el('shade')
          .querySelector<HTMLButtonElement>('[data-action="' + raw + '"]')
          ?.focus({ preventScroll: true });
        return;
      }
      case 'road-go':
        if (g.panel === 'road' && g.deployStage()) {
          reset(true);
          if (g.b.party) open('posting');
        }
        return;
      case 'editor':
        if (!g.fighting || testing) {
          if (!testing)
            try {
              sessionStorage.setItem(editorExitKey, original());
            } catch {
              /* Optional return link. */
            }
          location.hash = 'editor';
        }
        return;
      case 'grand':
      case 'classic':
      case 'russia':
      case 'siege':
      case 'drill':
      case 'waterloo':
      case 'berezina':
      case 'borodino':
        if (!g.fighting && !g.practice && c.status === 'camp') location.hash = key;
        return;
      case 'leave-siege':
        if (c.route?.survival) { location.hash='battles'; return; }
        if (g.replay) {
          const day = g.replay.day;
          if (g.leaveSiege()) {
            reset(true);
            g.pointTo(day);
            open('road');
          }
        } else if (g.practice) location.hash = location.hash.startsWith('#battle-') ? '#battles' : original();
        return;
      case 'export': {
        const link = document.createElement('a');
        link.download = 'austerbitz-day-' + c.night + '.json';
        const url = URL.createObjectURL(
          new Blob([JSON.stringify(g.rollingSave)], { type: 'application/json' }),
        );
        link.href = url;
        link.click();
        setTimeout(() => URL.revokeObjectURL(url), 5000);
        return;
      }
      case 'import':
        void importFile();
        return;
      case 'newgame':
        if (g.fighting || (c.route && value === 'imperial')) return;
        g.c = custom
          ? customArmy(value as Difficulty)
          : c.route
            ? withArmies(newExpedition(
                undefined,
                value as Difficulty,
                !!c.route.grand,
                c.route.grand ? (country ?? 'europe') : undefined,
              ))
            : newCampaign(undefined, value as Difficulty);
        g.checkpoint = undefined;
        reset();
        sound.bell();
        return;
      case 'guard-roll': {
        if (
          g.practice ||
          g.fighting ||
          !c.guard ||
          !(g.panel === 'road' || g.panel === 'base' || g.panel === 'journal' || g.panel === 'report')
        )
          return;
        const book = guardRoll(c);
        if (!book) return;
        g.register = { book, from: g.panel };
        open('opening');
        return;
      }
      case 'opening': {
        if (g.practice || g.fighting || (g.panel !== 'army-roll' && g.panel !== 'journal')) return;
        const book = openingRoll(c, g.panel === 'army-roll' ? russianChapter(c) : g.journalChapter);
        if (!book) return;
        g.register = { book, from: g.panel, id: n > 0 ? n : undefined };
        open('opening');
        return;
      }
      case 'army-roll': {
        if (g.practice || (g.panel !== 'road' && g.panel !== 'plate')) return;
        const selected = g.panel === 'road' ? g.roadDay : latestHalt(c, c.night);
        if (russianStop(c, selected) < 0) return;
        g.registerCompany = undefined;
        g.registerDay = latestHalt(c, selected);
        g.registerFrom = g.panel;
        open('army-roll');
        return;
      }
      case 'by-company':
        if (g.panel !== 'army-roll' || !Number.isInteger(n) || n < -1 || n >= c.companies.length) return;
        g.registerCompany = n === -1 ? undefined : n;
        render();
        return;
      case 'halt-roll':
        if (g.panel !== 'army-roll' || !Number.isInteger(n) || n > c.night || russianStop(c, n) < 0) return;
        g.registerDay = n;
        render(true);
        if (innerWidth <= 840) el('paper').scrollTop = 0;
        return;
      case 'trace':
        if (g.panel === 'army-roll' || g.panel === 'plate') {
          g.traceFrom = g.panel;
          open('trace');
        }
        return;
      case 'save-map':
        if (g.panel === 'plate' || g.panel === 'army-roll')
          saveEngraving(c, g.panel === 'plate' ? undefined : g.registerCompany);
        return;
      case 'plate':
        if (
          g.practice ||
          g.fighting ||
          !c.route ||
          c.route.custom ||
          c.night < firstRussian(c) ||
          (g.panel !== 'journal' && g.panel !== 'report')
        )
          return;
        g.plateFrom = g.panel;
        open('plate');
        return;
      case 'ordnance':
        if(!g.practice&&g.panel==='report'&&choosePrize(c,n,raw.split(':')[2])){
          g.save();
          render(true);
        }
        return;
      case 'march-orders':
        if (g.practice || !ordered(c)) return;
        g.itinerary = standardMarch();
        g.comparison = undefined;
        open('march');
        return;
      case 'compare-march':
        if (g.panel !== 'march' || !ordered(c) || russianStop(c) < 0 || russianStop(c, c.night + 1) < 0)
          return;
        if (value === 'use' && g.comparison) g.itinerary = { ...g.comparison };
        else if (value === 'clear') g.comparison = undefined;
        else if (value === 'pin' && prediction(c, g.itinerary).affordable) g.comparison = { ...g.itinerary };
        render(true);
        return;
      case 'march-set': {
        if (g.panel !== 'march' || !ordered(c)) return;
        const it = g.itinerary;
        if (value === 'coats') it.coats = !it.coats;
        else if (value === 'steady' || value === 'rest' || value === 'forced') {
          it.pace = value;
          if (value !== 'rest') delete it.quarters;
        } else if (value === 'relief' || value === 'patients' || value === 'stores' || value === 'balanced')
          it.load = value;
        else if (!toggleRoadOrder(c, it, value)) return;
        render(true);
        return;
      }
      case 'next':
        if (ordered(c) && g.panel !== 'march') return action('march-orders');
        if(lanCamp){
          const next=structuredClone(c);
          if(nextDay(next,g.panel==='march'?structuredClone(g.itinerary):undefined))lanCamp.ready(next,true);
          else g.toast('Review march orders before advancing');
          return;
        }
        if (nextDay(c, g.panel === 'march' ? g.itinerary : undefined)) {
          g.checkpoint = undefined;
          reset(false, !!c.route);
          if (c.dispatch) g.toast(c.dispatch);
        }
        return;
      case 'loire':
        if (g.panel !== 'report' || g.practice || !canWithdraw(c)) return;
        if (
          !confirm(
            'Accept defeat at Waterloo? This keeps your losses and replaces the retry with the last stand on the Loire.',
          )
        )
          return;
        if (withdrawToLoire(c)) {
          g.checkpoint = undefined;
          reset(false, true);
          g.toast(c.dispatch);
        }
        return;
      case 'refit-retry':
      case 'retry':
        if (demo || c.route?.survival) {
          location.reload();
          return;
        }
        if (g.retry()) {
          reset();
          if (key === 'refit-retry') {
            if (g.routeAvailable) open('base');
            else {
              g.camp = true;
              render();
            }
          } else {
            if (g.routeAvailable) showField();
            Object.assign(view, savedView);
          }
        }
        return;
      case 'begin':
        start();
        return;
      case 'pause':
        if (g.fighting) g.paused = !g.paused;
        break;
      case 'speed':
        if (![0.5, 1, 2].includes(n)) return;
        g.prefs.speed = n;
        g.paused = false;
        g.savePreferences();
        break;
      case 'duty':
        if (!b.orders || !g.selected.length) return;
        g.showDuty = !g.showDuty;
        break;
      case 'kit-reserve': {
        const s = g.squad;
        if (!b.orders || s.order.station || !s.men.length) return;
        if (g.fighting) {
          if (!b.duty?.reserve(id)) return;
        } else {
          s.kit.reserve = !s.kit.reserve;
          c.companies[id].reserve = s.kit.reserve;
          g.save();
        }
        g.toast(
          c.companies[id].name +
            (s.kit.reserve ? ' · Will relieve a tired company' : ' · Reserve duty cancelled'),
        );
        break;
      }
      case 'kit-cart': {
        const w = b.duty?.travelling(id);
        if (w) {
          detach();
          exitMap();
          view.focus(w.ride, 1.05);
        } else if (b.duty?.request(id))
          g.toast(g.squad.kit.priority ? 'First in line for supplies' : 'Normal priority');
        break;
      }
      case 'mission-drop':
      case 'kit-salvage': {
        if (!b.duty?.drops.length) return;
        const order = b.duty.drops
          .filter((p) => key !== 'mission-drop' || !!p.colours === (b.objectiveSite.kind === 'colours'))
          .sort(
            (a, d) =>
              Number(!!d.colours) - Number(!!a.colours) || dist2(a, g.squad.at) - dist2(d, g.squad.at),
          );
        if (!order.length) return g.toast('Nothing to collect here yet');
        if (key === 'mission-drop') open(null);
        const next = order[(order.findIndex((t) => t.mark === g.salvageFocus) + 1) % order.length];
        g.salvageFocus = next.mark;
        detach();
        exitMap();
        view.focus(next, 1.18);
        g.toast(
          next.colours
            ? next.name + ' · Keep troops in the ring for 4s · Marching counts'
            : next.name + ' · Pass through to collect +' + next.supplies + ' supplies',
        );
        break;
      }
      case 'find-source':
      case 'seal': {
        const site = b.blight?.signal;
        if (!site || !g.fighting) return;
        if (key === 'seal') {
          const s = g.squad;
          if (!g.selected.length || !s.men.length || s.routing) return;
          const f = order(
            site,
            { ...s.order, station: false, files: Math.max(5, Math.min(14, s.men.length)) },
            undefined,
            s.men.length,
            b.map,
          );
          if (!b.move(id, f, shift)) return g.toast('No path to this site');
          site.sent = id;
          g.toast('Hold the violet circle for five seconds');
        }
        detach();
        exitMap();
        view.focus(site, Math.min(1.2, view.zoom));
        break;
      }
      case 'aid-send':
      case 'aid-stores':
      case 'aid-pass':
      case 'aid-find': {
        const cmd = b.command,
          r = cmd?.request;
        if (!cmd || !r || !g.fighting) return;
        if (key === 'aid-stores' || key === 'aid-pass') {
          const paid = key === 'aid-stores';
          if (cmd.answer(paid ? 'stores' : 'pass'))
            g.toast(paid ? 'Supplies sent to ' + r.wing.name : 'Relief declined');
          break;
        }
        if (key === 'aid-send') {
          if (!g.selected.length || g.squad.routing || !g.squad.men.length) return;
          const s = g.squad;
          const f = order(
            r,
            { ...s.order, files: Math.max(5, Math.min(16, s.men.length)), station: false },
            undefined,
            s.men.length,
            b.map,
          );
          if (!b.move(id, f, shift)) return g.toast('No path to the rendezvous');
          r.sent = id;
          g.toast('Hold the turquoise circle for 4 seconds');
        }
        detach();
        exitMap();
        view.focus(r, Math.min(1.2, view.zoom));
        break;
      }
      case 'headquarters':
        g.showOrders = !g.showOrders;
        break;
      case 'field-signal': {
        if (!g.fighting) return;
        const at = b.orders?.actionPlan?.command?.(n);
        if (!at) return g.toast('No formation can reach that post');
        sound.bell();
        g.ping = { ...at, time: performance.now() };
        break;
      }
      case 'guard-go':
      case 'guard-find': {
        const force = b.orders?.imperial;
        if (!g.fighting || !force) return;
        if (key === 'guard-go') {
          const ids = force.send(n);
          if (!ids) return g.toast('Guard cannot reach the sector · Check its route and readiness');
          select(ids);
          sound.bell();
        }
        if (force.at) {
          detach();
          exitMap();
          view.focus(force.at, Math.min(view.zoom, 1.2));
          g.ping = { ...force.at, time: performance.now() };
        }
        break;
      }
      case 'march-find':
      case 'march-scout': {
        const march = b.orders?.march;
        if (!march) return;
        const at = march.indicator ?? march.route.junction;
        if (key === 'march-scout') {
          const s = g.squad;
          if (
            !g.fighting ||
            march.confirmed ||
            !g.selected.length ||
            !s.men.length ||
            s.routing ||
            !b.move(
              s.id,
              order(at, { ...s.order, files: 12, station: false }, undefined, s.men.length, b.map),
              shift,
            )
          )
            return g.toast('Company unavailable');
          g.toast('Scout ' + at.name + ' · Halt for 3 seconds');
        }
        detach();
        exitMap();
        view.focus(at, Math.min(view.zoom, 1));
        g.ping = { ...at, time: performance.now() };
        break;
      }
      case 'relief-order':
        if (!b.orders?.relief?.choose(n, g.id))
          return g.toast(b.orders?.relief?.landing ? 'Choose a deployed infantry company outside the works' : 'Select a deployed infantry or cavalry company outside the works');
        g.save();
        sound.bell();
        break;
      case 'posting':
        if (!b.orders?.pick(n) || !c.route) return;
        c.route.posting = n;
        g.save();
        view.focus(b.orders.sites.seat, Math.min(view.zoom, 1));
        break;
      case 'cover-pair': {
        if (!g.fighting || !b.orders || !g.showOrders) return;
        const ids = value.split(',').map(Number);
        if (!b.orders.dispatchPair(ids)) return g.toast('Posts changed or route blocked · Check the order');
        detach();
        exitMap();
        select(ids);
        const [a, z] = b.orders.marks;
        view.focus({ x: (a.x + z.x) * 0.5, z: (a.z + z.z) * 0.5 }, Math.min(view.zoom, 0.85));
        break;
      }
      case 'find-order':
      case 'detail-order': {
        const o = b.orders;
        if (!o) return;
        const target = Number.isInteger(n)
          ? o.marks[n]
          : o.marks.find((p) => p.contested) || o.marks.find((p) => p.progress < 1) || o.marks[0];
        if (!target) return;
        detach();
        exitMap();
        if (key === 'detail-order') {
          const s = b.squads[Number(raw.split(':')[2])] ?? g.squad;
          if (!o.eligible(s)) {
            g.toast(o.march?.instruction ?? o.rearGuard?.instruction ?? 'This duty needs a captain or a flag bearer');
            return;
          }
          const id = s.id;
          const files =
            o.step?.special === 'square'
              ? Math.max(5, Math.ceil(Math.sqrt(s.men.length)))
              : Math.max(5, Math.min(18, s.men.length));
          if (
            o.waiting ||
            !s.men.length ||
            s.routing ||
            !b.move(
              id,
              order(
                o.destination(target),
                {
                  ...s.order,
                  files,
                  station: false,
                  angle: o.march ? Math.atan2(target.x - s.at.x, s.at.z - target.z) : s.order.angle,
                },
                undefined,
                s.men.length,
                b.map,
              ),
              shift,
            )
          ) {
            g.toast('Company unavailable');
            return;
          }
          const leavingLine = !g.fighting && dist2(s.order, target) > target.radius ** 2;
          g.toast(
            leavingLine
              ? 'Deployed to the edge · Send again after the signal'
              : c.companies[id].name + ' · ' + target.name,
          );
          g.save();
          g.selected = [id];
        }
        view.focus(target, Math.min(1.15, view.zoom));
        break;
      }
      case 'find-invasion': {
        const entry=b.blight?.unrest.wave;
        if (entry) view.focus(entry, Math.min(1.15, view.zoom));
        break;
      }
      case 'cease-fire':
      case 'refuse-flag':
        if (!b.blight?.unrest.respond(key==='cease-fire'))return;
        break;
      case 'agree':
      case 'decline':
        if (!b.orders?.respond(key === 'agree')) return;
        g.showOrders = false;
        break;
      case 'end-field':
        if (!g.panel && b.conclude()) reportResult();
        return;
      case 'retire-army':
        if (b.withdraw()) {
          keepScore(b);
          g.paused = false;
          g.cinematic = false;
          g.save();
          sound.end(false);
          open('report');
        }
        return;
      case 'mission':
        if (g.fighting && b.objective === 'held' && b.heldBy >= 0) {
          if (b.moveGroup([lineOrder(b.heldBy)])) {
            select([b.heldBy]);
            g.toast(c.companies[b.heldBy].name + ' returning to the line');
          } else g.toast('This company cannot take orders');
        } else if (g.fighting && b.sortie.escort >= 0 && b.objective === 'open') action('dispatch');
        else if (g.fighting) open('campaign');
        return;
      case 'dispatch': {
        detach();
        exitMap();
        if (b.orders?.march) return action(g.fighting ? 'march-scout' : 'march-find');
        if (!b.sortie.marked) return;
        const target = b.sortie.target;
        const s = b.sortie.escort >= 0 ? b.squads[b.sortie.escort] : g.squad;
        if (!s.men.length || s.routing || !['waiting', 'open'].includes(b.objective)) return;
        const ok = b.move(s.id, order(target, s.order, undefined, s.men.length, b.map));
        if (ok) {
          g.selected = [s.id];
          g.save();
          open(null);
          view.focus(target, Math.min(view.zoom, 1.5));
          g.toast(
            c.companies[s.id].name +
              (b.sortie.escort >= 0 ? ' escorting the party home' : ' assigned to the star'),
          );
        } else
          g.toast(g.fighting ? 'No route to the star' : 'Outside deployment · Send again after the signal');
        return;
      }
      case 'focus':
        if (g.fighting) {
          let changed = false;
          for (const s of g.group) {
            const mode = s.fireMode;
            if (b.focus(s.id) && mode !== s.fireMode) changed = true;
          }
          if (g.panel === 'command') render(true);
          else if (changed) hud(g);
        }
        return;
      case 'rally':
        if (g.fighting && b.soundRally() && g.panel === 'command') render(true);
        return;
      case 'select':
        select([n], shift);

        return;
      case 'company':
        g.selectScope();
        if (g.watch && g.id !== n) detach();
        g.selected = [n];
        render();
        return;
      case 'watch': {
        const man = c.roster.find((p) => p.id === n);
        if (!man || b.state === 'over') return;
        const p = b.squads[man.company].men.find((q) => q.man.id === n);
        if (!p || p.hp <= 0)
          return g.toast(
            b.onField(man.company) ? 'No longer on the field' : 'This company is in reserve at camp',
          );
        exitMap();
        const saved = g.watch
          ? beforeWatch
          : { x: view.x, z: view.z, zoom: view.zoom, yaw: view.yaw, pitch: view.pitch };
        const book = g.panel === 'person' && returnRecord ? returnTitle(g.prevPanel) : undefined;
        if (g.panel) showField();
        select([man.company]);
        g.watchReturn = book;
        beforeWatch = saved;
        g.showSupport = false;
        g.watch = p;
        g.hoverMan = g.hoverEnemy = g.hoverGate = undefined;
        view.pitch = Math.max(0.4, Math.min(0.68, view.pitch));
        view.focus(p, Math.max(view.zoom, view.w < 650 ? 3.65 : 3.05));
        view.track(p, 0);
        break;
      }
      case 'unwatch':
      case 'detach':
        detach(key === 'unwatch');
        break;
      case 'redistribute':
        if (!c.route || g.fighting || c.status !== 'camp') return;
        g.servicePage = 'ranks';
        g.detail = 'fill';
        open('service');
        return;
      case 'detail':
        if (g.panel !== 'service' || g.servicePage !== 'ranks' || (value !== 'fill' && value !== 'even'))
          return;
        g.detail = value;
        break;
      case 'post-men': {
        if (g.panel !== 'service' || g.servicePage !== 'ranks' || g.fighting) return;
        const count = signPostings(c, id, g.detail);
        if (!count) return;
        g.refresh();
        g.toast(count + ' reassigned · Army strength unchanged');
        break;
      }
      case 'decorate':
        if (g.panel !== 'identity' || g.coloursPage !== 'standard' || g.fighting || !decorate(c)) return;
        g.refresh();
        g.toast('Battle honour raised · ' + c.standardRank);
        break;
      case 'silk-scope':
        if (g.panel !== 'identity' || !['Army', 'Infantry', 'Cavalry', 'Artillery'].includes(value)) return;
        g.silkScope = value as typeof g.silkScope;
        return render();
      case 'company-colour': {
        if (g.panel !== 'identity' || g.coloursPage !== 'companies') return;
        const first = silkTargets(g)[0];
        if (first === undefined) return;
        const company = value === 'all' ? first : n;
        if (!c.companies[company]) return;
        g.selected = [company];
        g.bannerReview = !g.campReview;
        open('banners');
        if (value === 'all' && g.silkScope !== 'Army') {
          g.selectScope(g.silkScope);
          render();
        }
        return;
      }
      case 'pennant': {
        if (g.panel !== 'identity' || g.coloursPage !== 'companies' || g.fighting) return;
        const [target, flag] = value.split('-');
        const ids = silkTargets(g).filter((i) => target === 'all' || i === +target);
        if (!raisePennant(c, ids, flag as Pennant)) return;
        if (target !== 'all') g.selected = ids;
        g.refresh();
        g.toast('Pennant raised');
        break;
      }
      case 'colours-page':
        if (g.panel !== 'identity' && !(g.campReview && g.panel === 'banners')) return;
        if (!['trophies', 'standard', 'companies'].includes(value)) return;
        bookmarks.remember();
        g.coloursPage = value as typeof g.coloursPage;
        if (g.panel === 'banners') return open('identity');
        render();
        bookmarks.restore();
        return;
      case 'spoils':
        if (!c.route || g.fighting) return;
        g.coloursPage = 'trophies';
        open('identity');
        return;
      case 'trade-flag':
      case 'trade-best':
      case 'trade-max':
      case 'trade-history':
      case 'trade-clear':
      case 'trade-set': {
        if (g.fighting || g.panel !== 'identity' || g.coloursPage !== 'trophies') return;
        const flags = trophies(c);
        if (key === 'trade-history') g.trophyArchive = !g.trophyArchive;
        else if (key === 'trade-clear') g.trade = [];
        else if (key === 'trade-flag' && flags[n] && !flags[n].exchanged) {
          if (g.trade.includes(n)) g.trade = g.trade.filter((k) => k !== n);
          else g.trade.push(n);
        } else if (key === 'trade-best') {
          g.trade = strongestSet(flags).map((f) => flags.indexOf(f));
        } else if (key === 'trade-max') {
          g.trade = bulkSelection(flags, carrying(c) - (c.baggage?.supplies ?? 0));
        } else if (key === 'trade-set') {
          const before = c.stores,
            sold = g.trade.length;
          const payment = exchangeColours(c, g.trade);
          if (!payment) return;
          g.trade = [];
          g.refresh();
          g.toast(sold + ' colours sold · +' + payment + ' supplies · +' + (c.stores - before) + ' crowns');
        }
        render(true);
        return;
      }
      case 'service-page':
        if (g.panel !== 'service' || !['officers', 'cadre', 'ranks', 'honours'].includes(value)) return;
        bookmarks.remember();
        g.servicePage = value as typeof g.servicePage;
        render();
        bookmarks.restore();
        return;
      case 'vacancy':
        if (g.panel !== 'service' || !c.companies[n]) return;
        select([n]);
        open('staff');
        return;
      case 'offer': {
        if (g.panel !== 'person' || g.fighting || !soldier || n !== soldier.id || !veteran(c, soldier))
          return;
        const arm = corps(c.companies[soldier.company].arm);
        const destination = c.companies.findIndex(
          (co, i) => i !== soldier.company && corps(co.arm) === arm && !!novice(c, i),
        );
        if (destination < 0) return g.toast('No eligible recruit in another ' + arm + ' company');
        select([destination]);
        g.instructor = n;
        g.servicePage = 'cadre';
        open('service');
        return;
      }
      case 'instructor':
        if (g.panel !== 'service') return;
        g.instructor = n;
        break;
      case 'exchange': {
        if (g.panel !== 'service' || g.fighting || !exchange(c, n, id)) return;
        const m = c.roster.find((p) => p.id === n)!;
        g.instructor = 0;
        g.refresh();
        g.toast(m.name + ' will teach in ' + c.companies[id].name);
        break;
      }
      case 'memorial-page':
        if(g.panel==='memorial'&&Number.isInteger(n)&&n>=0){
          g.memorialPage=n;
          el('memorial-list').innerHTML=memorialPage(g);
          el('paper').scrollTop=0;
        }
        return;
      case 'person':
        if (!c.roster.some((m) => m.id === n)) return;
        if(g.panel==='person'){
          g.person=n;
          open('person');
          el('paper').scrollTop=0;
          return;
        }
        returnRecord = markRecord(g, document.getElementById('paper'));
        g.person = n;
        g.prevPanel = g.panel || 'muster';
        open('person');
        return;
      case 'rename': {
        const name = prompt('Company name', c.companies[id].name)?.trim();
        if (name) {
          c.companies[id].name = name.slice(0, 23);
          g.save();
        }
        break;
      }
      case 'support':
        detach(true);
        g.showSupport = !g.showSupport;
        if (g.panel) showField();
        else render();
        return;
      case 'stand-down':
        if (soldier && standDown(c, soldier)) {
          g.refresh();
          g.toast(soldier.name + ' returned to the ranks');
        }
        break;
      case 'post': {
        const [, job, id] = raw.split(':');
        const chosen = c.roster.find((m) => m.id === Number(id));
        if (chosen && chosen.company === g.id && commission(c, chosen, job as Job)) {
          g.refresh();
          g.toast(chosen.name + ' · ' + jobNames[chosen.role]);
        }
        break;
      }
      case 'appoint':
        if (soldier && commission(c, soldier, value as Job)) {
          g.refresh();
          g.toast('Appointment entered in the roll');
        }
        break;
      case 'mass': {
        if (g.panel !== 'growth' || g.companyScope === 'Company') return;
        const ids = b.trainCorps(g.companyScope, value, g.memberIds, shift);
        if (ids.length) g.save();
        break;
      }
      case 'issue-flag': {
        if (g.panel !== 'banners' || g.companyScope === 'Company') return;
        const ids = g.memberIds,
          kind = value as Standard,
          q = bannerOrder(c, ids, kind);
        if (q && b.equip(ids[0], () => issueBanners(c, ids, kind))) {
          if (!g.fighting) g.refresh();
          g.toast('Standards raised · ' + q.changes.length + ' companies · ' + q.cost + ' crowns');
        }
        break;
      }
      case 'reinforce-group': {
        if (g.panel !== 'hire' || g.companyScope === 'Company') return;
        const count = b.reinforceGroup(g.memberIds);
        if (count) {
          if (!g.fighting) g.refresh();
          g.toast(count + ' recruits joined the ' + g.companyScope.toLowerCase());
        }
        break;
      }
      case 'quick': {
        const [index, k] = value.split('-');
        if (+index === g.quick && b.trainCompany(+index, k, shift)) g.save();
        return;
      }
      case 'sheet': {
        if (n !== g.quick || !b.squads[n]) return;
        select([n]);
        open('growth');
        return;
      }
      case 'improve':
        if (b.trainCompany(id, value, shift)) g.save();
        break;
      case 'enlist': {
        if (value !== 'reinforce' && (g.fighting || g.panel !== 'hire' || (c.route && !g.campReview))) return;
        const before = c.roster.length;
        const index = b.hire(id, value as Contract | 'reinforce');
        if (index < 0) return;
        g.selected = [index];
        g.lastSelected = index;
        detach(true);
        if (!g.fighting) g.refresh();
        if (!g.fighting && g.b.party && !g.b.onField(index)) {
          if (!g.campReview) open('posting');
          g.toast(c.companies[index].name + (value === 'reinforce' ? ' reinforced in reserve' : ' joined the reserve'));
          break;
        }
        g.toast(c.roster.length - before + ' joined ' + c.companies[index].name);
        break;
      }
      case 'scope':
        if (!g.panel || !['Company', 'Infantry', 'Cavalry', 'Artillery'].includes(value)) return;
        g.selectScope(value as Session['companyScope']);
        break;
      case 'include':
        if (!g.panel || g.companyScope === 'Company' || !g.recipients().some((s) => s.id === n)) return;
        if (g.omitted.has(n)) g.omitted.delete(n);
        else g.omitted.add(n);
        break;
      case 'gear-order':
      case 'gear-scope':
      case 'gear-mode':
      case 'gear-detail':
        gearAction(g, key, value);
        if (key !== 'gear-order') return render();
        break;
      case 'buy-banner':
      case 'raise':
        if (b.equip(id, () => (key === 'buy-banner' ? buyBanner : raise)(c, id, value as Standard))) {
          if (!g.fighting) g.refresh();
          g.toast('Company standard changed');
        }
        break;
      case 'expand':
        if (expand(c)) {
          g.refresh();
          g.toast('Hospital upgraded');
        }
        break;
      case 'treat': {
        const man = c.roster.find((m) => m.id === n);
        if (man && treat(c, man)) {
          g.refresh();
          g.toast(man.name + ' returned to duty');
        }
        break;
      }
      case 'discharge': {
        const group = wounded(c).sort((a, b) => rounds(c, a, b));
        const count = group.filter((m) => treat(c, m)).length;
        if (count) {
          g.refresh();
          g.toast(count + ' returned to duty');
        }
        break;
      }
      case 'recruit-all': {
        if (g.fighting || g.panel !== 'muster' || c.status !== 'camp') return;
        const draft = reinforceAll(c);
        if (!draft.count) return;
        g.refresh();
        g.toast(
          'Reinforced ' +
            draft.orders.length +
            (draft.orders.length === 1 ? ' company' : ' companies') +
            ' · +' +
            draft.count +
            ' · −' +
            draft.cost +
            ' crowns',
        );
        break;
      }
      case 'recruit': {
        const added = recruit(c, id);
        if (added) {
          g.refresh();
          g.toast(added + ' joined ' + c.companies[id].name);
        }
        break;
      }
      case 'train':
        if (train(c, id, value as Arm)) {
          g.refresh();
          open('muster');
          return;
        }
        break;
      case 'heal':
        if (soldier && treat(c, soldier)) {
          g.refresh();
          g.toast('Returned to duty');
        }
        break;
      case 'treat-all': {
        const group = wounded(c)
          .filter((p) => p.company === id)
          .sort((a, b) => rounds(c, a, b));
        const count = group.filter((m) => treat(c, m)).length;
        if (count) {
          g.refresh();
          g.toast(count + ' returned to duty');
        }
        break;
      }
      case 'school':
        if (g.panel === 'traditions' && schools[n]) {
          g.school = n;
          g.tradition = schools[n].nodes[0];
          render(true);
        }
        return;
      case 'study':
        if (g.panel === 'traditions' && isTradition(value)) {
          const next = schools.findIndex((s) => s.nodes.includes(value));
          const moved = next !== g.school;
          g.school = next;
          g.tradition = value;
          render(!moved);
          if (moved) el('paper').scrollTop = 0;
        }
        return;
      case 'learn':
        if (g.panel === 'traditions' && isTradition(value) && g.tradition === value && learn(c, value)) {
          g.refresh();
          g.toast(traditions[value].name + ' · Rank ' + c.tech[value]);
        }
        break;
      case 'expedition':
        if (expedition(c, n)) {
          g.refresh();
          g.toast(c.dispatch);
        }
        break;
      case 'bolster':
        if (bolster(c)) {
          g.refresh();
          g.toast('Convoy restored');
        }
        break;
      case 'tour':
        if (g.panel !== 'base') return;
        village.command(g, value);
        if (!['out', 'in', 'left', 'right'].includes(value)) render(true);
        return;
      case 'inspect-yard': {
        if (g.panel !== 'base' || !c.baggage) return;
        const [name, index] = value.split('-'),
          k = name as Project;
        if (
          !Object.hasOwn(improvements, k) ||
          !Number.isInteger(+index) ||
          +index < 0 ||
          +index >= c.baggage.rank[k]
        )
          return;
        action('inspect:' + postFor(k));
        if (isDetail(k)) {
          g.campTab = 'support';
          render();
        }
        village.construction(b, k, +index);
        const row = el('camp-orders').querySelector('[data-project="' + k + '"]');
        row?.scrollIntoView({ block: 'nearest' });
        return;
      }
      case 'inspect': {
        const p = posts.find((k) => k === value);
        if (!p || g.panel !== 'base') return;
        const k = stationFor(p);
        const walk = g.onFoot;
        g.campRound = undefined;
        g.campPost = p;
        g.onFoot = g.tour = false;
        village.visit(p, walk);
        g.campTab =
          k && !standing(c, k) ? 'repairs' : p === 'guard' ? 'defences' : p === 'ward' ? 'hospital' : 'train';
        render();
        const q = el('camp-orders');
        const row = q.querySelector<HTMLElement>('.visiting');
        if (row)
          q.scrollTop = Math.max(0, row.getBoundingClientRect().top - q.getBoundingClientRect().top - 46);
        return;
      }
      case 'camp-tab':
        if (g.panel !== 'base' || !validTab(value)) return;
        bookmarks.remember();
        g.campPost = undefined;
        g.campTab = value;
        render();
        bookmarks.restore();
        if (matchMedia('(max-width:820px),(max-height:510px)').matches)
          el('camp-body').scrollTop =
            el('camp-body').querySelector<HTMLElement>('.camp-picture')!.offsetHeight + 3;
        return;
      case 'fund-service': {
        if (
          g.panel !== 'base' ||
          g.campTab !== 'march' ||
          g.fighting ||
          !isService(value) ||
          !fundService(c, value)
        )
          return;
        g.refresh();
        g.toast(services[value].name + ' · Rank ' + c.column!.commission!.rank + ' for this chapter');
        break;
      }
      case 'conscript':
      case 'winter-issue':
        if (g.panel !== 'base' || g.fighting || !(key === 'conscript' ? conscript(c) : winterIssue(c)))
          return;
        g.refresh();
        g.toast(
          key === 'conscript'
            ? '96 more recruits available · Hire from the company sheet'
            : 'Winter kit · Level ' + c.column!.winter,
        );
        break;
      case 'isolate':
        if (g.panel !== 'base' || g.fighting || !expandIsolation(c)) return;
        g.refresh();
        g.toast('Isolation tents expanded');
        break;
      case 'purge': {
        if (g.fighting || !['base', 'hospital'].includes(g.panel ?? '')) return;
        const n = purge(c);
        if (!n) return;
        g.refresh();
        g.toast(n + ' cleared of black fever');
        break;
      }
      case 'camp-pack':
        if (g.panel !== 'base' || !isDetail(value) || !packDetail(c, value, b.party?.cost)) return;
        b.issue = issuePlan(c, b.party?.cost);
        g.save();
        break;
      case 'medical-research':
        if (g.panel !== 'base' || g.fighting) return;
        g.studyBranch = 1;
        return action('camp-tab:research');
      case 'ward-order':
        if (!['base', 'hospital'].includes(g.panel ?? '') || !setWardOrder(c, value)) return;
        g.save();
        break;
      case 'aid-cover': {
        if (
          g.panel !== 'base' ||
          g.campTab !== 'hospital' ||
          g.fighting ||
          !b.hospital?.assign(b, value === 'none' ? undefined : n)
        )
          return;
        g.save();
        break;
      }
      case 'aid-post': {
        if (g.panel || g.selected.length !== 1 || !b.hospital) return;
        const current = g.fighting ? b.hospital.post?.company : c.baggage?.care?.company;
        const target = current === id ? undefined : id;
        if (!b.hospital.assign(b, target)) return;
        if (!g.fighting) g.save();
        g.toast(
          target === undefined
            ? 'Stretcher post cleared'
            : 'Stretcher post · ' + ranks[id] + ' · ' + coverage + ' m priority area',
        );
        break;
      }
      case 'research-desk':
        if (g.panel !== 'base' && !g.campReview) return;
        if (g.panel !== 'base') open('base');
        g.campRound = undefined;
        g.onFoot = g.tour = false;
        return action('camp-tab:research');
      case 'research-branch':
        if (g.panel !== 'base' || g.campTab !== 'research' || !studyBranches[n]) return;
        g.studyBranch = n;
        render(true);
        return;
      case 'study-plan': {
        const [k, i] = value.split(',');
        if (g.panel !== 'base' || g.campTab !== 'research' || !setStudyOrder(c, k, Number(i))) return;
        g.refresh();
        break;
      }
      case 'camp-study':
        if (g.panel !== 'base' || g.campTab !== 'research' || !conductResearch(c, value)) return;
        g.refresh();
        g.toast(findStudy(value)!.name + ' · Researched');
        break;
      case 'camp-buy':
        if (g.panel !== 'base' || !purchase(c, value as Project)) return;
        g.campPost = postFor(value as Project);
        village.construction(b, value as Project);
        g.refresh();
        g.toast(improvements[value as Project].name + ' · Level ' + c.baggage!.rank[value as Project]);
        break;
      case 'camp-fix':
        if (g.panel !== 'base' || !restore(c, value as Station)) return;
        g.refresh();
        g.toast(stations[value as Station] + ' restored');
        break;
      case 'ration':
        if (g.panel !== 'base' || !chooseRation(c, value as Ration)) return;
        b.issue = issuePlan(c, b.party?.cost);
        g.save();
        break;
      case 'camp-view':
      case 'camp-deploy':
        if ((g.panel !== 'base' && !g.campReview) || !g.routeAvailable) return;
        if (key === 'camp-deploy' && g.b.party) return open('posting');
        showField();
        if (key === 'camp-view') view.focus({ x: 0, z: b.ward.z - 3 }, 1.04);
        else home();
        return;
      case 'raise-camp':
        if (g.panel === 'field-camp' && buyCamp(b,n)) render(true);
        return;
      case 'camp':
        if (c.route?.survival) return open('field-camp');
        if (g.routeAvailable) {
          if (g.panel === 'road' && g.roadDay === g.c.night && g.c.difficulty !== g.roadDifficulty)
            g.deployStage();
          g.campTab = damages(c).length ? 'repairs' : 'train';
          open('base');
          return;
        }
        if (!g.fighting) {
          g.tool = null;
          g.camp = !g.camp;
        }
        break;
      case 'map':
        detach(true);
        if (g.tactical) exitMap();
        else {
          returnView = { x: view.x, z: view.z, zoom: view.zoom, pitch: view.pitch, yaw: view.yaw };
          g.tactical = true;
          view.pitch = 1.43;
          view.yaw = 0;
          overview();
        }
        break;
      case 'refit': {
        if (!standing(c, 'ward')) return g.toast('Hospital destroyed · Repair in camp');
        if (!g.fighting || !g.group.length) return;
        const ids = g.group.map((s) => s.id);
        const n = b.sendToWard(ids, shift);
        dismissTraining(g);
        if (n) {
          g.ping = { ...b.ward, time: performance.now() };
          g.camp = false;
          g.post = undefined;
          const waiting = ids.filter((id) => b.wardQueue.has(id)).length;
          g.toast(
            (waiting ? n - waiting + ' refitting · ' + waiting + ' waiting' : 'Heal and return') +
              (closing(c) ? ' · No replacements in Russia' : ' · ' + b.reserves + ' reserve points'),
          );
        } else
          g.toast(
            ids.length > 1
              ? closing(c)
                ? 'No eligible patients · No drafts in Russia'
                : 'No eligible patients · Check vacancies and reserves'
              : 'Unable to return · Check route or rally',
          );
        break;
      }
      case 'melee': {
        if (!g.fighting || g.tool) return;
        const on = b.toggleMelee(g.group.map((s) => s.id));
        g.toast(
          on === undefined
            ? 'Select steady infantry'
            : on
              ? 'Bayonets fixed · Reloads take 20% longer'
              : 'Bayonets removed',
        );
        break;
      }
      case 'bayonet':
      case 'brace': {
        if (!g.fighting) return;
        const foot = g.group.filter((s) => corps(c.companies[s.id].arm) === 'Infantry' && !s.routing);
        if (!foot.length) return g.toast('Select steady infantry');
        const n = b.orderSteel(
          foot.map((s) => s.id),
          key === 'brace' ? 'brace' : 'charge',
        );
        if (!n) {
          const wait = Math.min(...foot.map((s) => (s.chargeReady ?? 0) - b.time));
          g.toast(
            wait > 0
              ? 'Charge ready in ' + Math.ceil(wait) + ' s'
              : foot.every((s) => s.kit.fatigue >= 90)
                ? 'Infantry exhausted · Rest before charging'
                : 'Mark an enemy within 40 m · Check the route',
          );
        } else
          g.toast(
            key === 'brace'
              ? foot.some((s) => s.steel?.mode === 'brace')
                ? 'Bracing · Fire suspended'
                : 'Stand down · Fire orders restored'
              : 'Bayonet charge · ' + n + ' of ' + foot.length + ' · Backspace to halt',
          );
        break;
      }
      case 'pace': {
        if (!g.fighting || g.panel) return;
        const run = b.togglePace(g.selected);
        if (run === undefined) return g.toast('Select infantry or cavalry');
        g.toast(run ? 'Run · Faster fatigue' : 'Walk · Regular pace');
        break;
      }
      case 'halt':
        if (g.fighting) {
          const cancel = g.group.some((s) => s.refit || b.wardQueue.has(s.id));
          for (const s of g.group) b.halt(s.id);
          if (cancel) g.toast('Refit cancelled · Holding here');
        }
        break;
      case 'priority': {
        const rules = Object.keys(priorities) as Priority[];
        const rule = (value as Priority) || rules[(rules.indexOf(g.squad.priority) + 1) % rules.length];
        const group = value ? [g.squad] : g.group;
        if (!group.length) return;
        for (const s of group) b.prioritize(s.id, rule);
        g.save();
        if (!value) g.toast('Target priority · ' + priorities[rule]);
        break;
      }
      case 'shell': {
        if (!isShell(value)) return;
        for (const s of g.group) b.setShell(s.id, value);
        g.save();
        g.toast(ammunition[value].name + ' · ' + ammunition[value].hint);
        break;
      }
      case 'fire': {
        const keys: FireMode[] = g.group.every((s) => mounted(c.companies[s.id].arm))
          ? ['free', 'hold']
          : (Object.keys(fireModes) as FireMode[]);
        const order = (value as FireMode) || keys[(keys.indexOf(g.squad.fireMode) + 1) % keys.length];
        for (const s of g.group) b.setFire(s.id, order);
        g.save();
        break;
      }
      case 'commission-tent':
        if (c.route) {
          if (g.routeAvailable) {
            open('base');
            if (c.baggage?.condition.billets === 0) return action('camp-tab:repairs');
            action('inspect:billets');
            el('camp-orders')
              .querySelector('[data-project="billets"]')
              ?.closest('.camp-item')
              ?.scrollIntoView({ block: 'nearest' });
          }
          return;
        }
        if (g.fighting && inTrial(c, 'isolated')) return;
        open(null);
        g.defences = false;
        g.tool = 'barracks';
        g.camp = false;
        break;
      case 'defences':
      case 'build': {
        g.aimOrder = false;
        detach(true);
        dismissTraining(g);
        g.post = undefined;
        const defence = key === 'defences';
        g.placing = undefined;
        g.camp = false;
        g.tool = g.tool && g.defences === defence ? null : defence ? 'barricade' : 'gate';
        g.defences = defence;
        break;
      }
      case 'work':
        if (value === 'aid' && aidLocked(c)) return;
        if (c.route && value === 'barracks') return;
        g.aimOrder = false;
        g.tool = value as Tool;
        g.placing = undefined;
        break;
      case 'rotate':
        if (g.tool && !barrier(g.tool))
          g.buildAngle = (g.buildAngle + ((shift ? -1 : 1) * Math.PI) / 12) % (2 * Math.PI);
        return;
      case 'place': {
        if (!g.pointer || !g.tool) return;
        if (barrier(g.tool) && !g.placing) {
          g.placing = snapPost(c.works, g.pointer);
          break;
        }
        if (g.tool === 'remove' || g.tool === 'repair') {
          if (g.fighting) {
            const message = b.maintain(g.pointer, g.tool);
            if (message) g.toast(message);
            break;
          }
          const w = closestBuilding(c, g.pointer);
          if (!w) return g.toast('Choose a field work');
          if (g.tool === 'repair') {
            if (w.life === w.max) return g.toast('Already at full strength');
            if (!repair(c, g.pointer)) return g.toast('Repair costs ' + repairPrice(w) + ' crowns');
          } else if (!dismantle(c, g.pointer)) return g.toast('Barracks still in use');
        } else {
          const sites = g.construction;
          if (!sites.length) return g.toast('Place the next post at least 2 m away');
          if (g.fighting) {
            const reason = b.build(sites);
            if (reason) return g.toast(reason);
          } else {
            const { reason } = plan(c, sites, b.men);
            if (reason) return g.toast(reason);
            if (!buildRun(c, sites, b.men)) return;
          }
          if (barrier(g.tool)) g.placing = endpoint(sites[sites.length - 1]);
        }
        if (!g.fighting) g.refresh();
        break;
      }
      case 'line':
      case 'column':
      case 'narrower':
      case 'wider':
      case 'square':
        b.moveGroup(
          g.group.map((s) => {
            const files =
              key === 'column' ? 1
              : key === 'narrower' ? Math.max(1, s.order.files - 1)
              : key === 'wider' ? Math.min(MAX_FILES, s.order.files + 1)
              : key === 'line'
                ? s.men.length > 64
                  ? Math.ceil(s.men.length / 5)
                  : 10
                : Math.max(5, Math.ceil(Math.sqrt(s.men.length)));
            return { id: s.id, to: order(s.order, { ...s.order, files }, undefined, s.men.length, b.map) };
          }),
        );
        if (g.selected.length === 1 && g.squad.men.length) {
          const files = Math.min(g.squad.order.files, g.squad.men.length);
          g.toast(files + (files === 1 ? ' file' : ' files') + ' × ' + Math.ceil(g.squad.men.length / files) + ' ranks');
        }
        g.save();
        break;
      case 'in':
      case 'out':
        view.magnify(key === 'in' ? 1.29 : 1 / 1.29, view.w / 2, view.h / 2);
        return;
      case 'director':
        show?.watch();
        return;
      case 'camera':
        g.cinematic = !g.cinematic;
        break;
      case 'home':
        home();
        break;
      case 'center': {
        detach(true);
        const units = g.group;
        if (!units.length) return;
        exitMap();
        const x = units.reduce((v, s) => v + s.at.x, 0) / units.length,
          z = units.reduce((v, s) => v + s.at.z, 0) / units.length;
        const span = Math.max(...units.map((s) => Math.hypot(s.at.x - x, s.at.z - z)));
        view.focus(
          { x, z },
          units.length === 1 ? Math.max(view.zoom, 1.7) : Math.min(1.32, 24 / (12 + span)),
        );
        render();
        return;
      }
      case 'select-arm': {
        const ids = cardOrder(c.companies).filter(
          (i) =>
            b.onField(i) &&
            b.squads[i]?.men.some((p) => p.hp > 0 && !p.fled) &&
            corps(c.companies[i].arm) === value,
        );
        if (!ids.length) return g.toast('No ' + value.toLowerCase() + ' on the field');
        select(ids);
        return;
      }
      case 'all':
        select(b.squads.filter((s) => s.men.length).map((s) => s.id));
        return;
      case 'deploy-layout':
        if (g.panel !== 'deployment' || g.fighting) return;
        if (g.b.party && (value === 'reserve' || value === 'wide')) {
          g.partyLine = value;
          return open('posting');
        }
        if (!setDeployment(c, value)) return g.toast('No room for the full line · Make space first');
        g.refresh();
        showField();
        home();
        g.toast((value === 'wide' ? 'Wide front' : 'Reserve line') + ' · ' + maps[b.map].name);
        return;
      case 'deploy-all':
      case 'restore-line':
        if (!g.fighting && c.route) {
          if (key === 'deploy-all') return open('deployment');
          const ids = g.group.map((s) => s.id);
          if (!deployLine(c, ids)) return g.toast('No room for the full line · Make space first');
          g.camp = false;
          g.refresh();
          dismissTraining(g);
          g.post = undefined;
          g.toast('Formed up for ' + maps[b.map].name);
          if (g.panel === 'base') {
            open(null);
            home();
            return;
          }
        } else if (key === 'restore-line') {
          b.moveGroup(g.group.map((s) => lineOrder(s.id)));
          g.save();
        }
        break;
    }
    render(true);
  }
  document.addEventListener('change', (e) => {
    const select = e.target;
    if (select instanceof HTMLSelectElement && select.dataset.study)
      action('study-plan:' + select.dataset.study + ',' + select.value);
  });
  // Switching books should not publish or discard unfinished changes.
  document.addEventListener('input', (e) => {
    const input = e.target;
    if (!(input instanceof HTMLInputElement) || input.form?.id !== 'identity') return;
    g.coloursDraft = {
      name: (el('rname') as HTMLInputElement).value,
      motto: (el('motto') as HTMLInputElement).value,
      livery: new FormData(input.form).get('livery') as Livery,
    };
  });
  document.addEventListener('submit', (e) => {
    e.preventDefault();
    const form = e.target as HTMLFormElement;
    if (form.id === 'identity' && !g.fighting) {
      g.c.name = (el('rname') as HTMLInputElement).value.trim() || g.c.name;
      g.c.motto = (el('motto') as HTMLInputElement).value.trim() || g.c.motto;
      g.c.livery = new FormData(form).get('livery') as Livery;
      g.coloursDraft = undefined;
      g.refresh();
      render(true);
      g.toast('Regimental colours raised');
    }
  });
  const move = controls(g, view, sound, action, select, () => render());
  matchMedia('(pointer: coarse) and (min-width: 720px)').addEventListener('change', () => hud(g));
  window.addEventListener('resize', () => {
    view.resize();
    markers.resize();
    const map = el('shade').querySelector<HTMLElement>('.russian-scroll');
    if (map) scrollChart(map);
    arrangeCards(g.b.party?.ids.length ?? g.c.companies.length);
    if (g.tactical) overview();
    dirty = true;
  });
  document.addEventListener('visibilitychange', () => {
    dirty = true;
    sound.visibility();
    remembered = performance.now();
  });

  let paradeTime = 0,
    lastParade = 0;
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  let hudClock = 0,
    campIdle = 0;
  function frame(now: number) {
    const dt = remembered ? Math.min(0.12, (now - remembered) / 1000) : 0;
    remembered = now;
    const dispatch = scene(g.b.map)?.field;
    const score = programmeFor(venue(g,dispatch),stageDay(g.c),dispatch);
    sound.score(score,g.frozen);
    sound.landscape(g.b, view, score.where === 'Camp' ? village.listener : undefined);
    if (g.panel === 'settings') {
      const label = el('playing');
      const title = sound.currentTrack;
      if (!useRecordings(g.prefs)) {
        const source=el('programme-name');
        const description=g.prefs.piece<0?score.where+' · '+score.tracks.length+' pieces':'Repeat one';
        if(source && source.textContent!==description)source.textContent=description;
      }
      if (label && label.dataset.track !== (title ?? '')) {
        label.dataset.track = title ?? '';
        el('playing-caption').hidden = !title;
        for (const row of document.querySelectorAll<HTMLElement>('.bandstand .piece')) {
          if (title && row.dataset.track === title) row.setAttribute('aria-current', 'true');
          else row.removeAttribute('aria-current');
        }
      }
      if (label && label.textContent !== sound.nowPlaying) label.textContent = sound.nowPlaying;
      const player = sound.records;
      if (player && useRecordings(g.prefs)) {
        const seek = el('record-seek') as HTMLInputElement | null;
        if (seek && !seek.matches(':active') && player.duration) {
          const current = runningTime(player.time);
          if (el('record-time').textContent !== current) el('record-time').textContent = current;
          const pos = Math.round((player.time * 1000) / player.duration);
          if (pos !== seek.valueAsNumber) seek.valueAsNumber = pos;
          const list = el('record-list');
          const track = String(player.index);
          if (list.dataset.active !== track) {
            list.dataset.active = track;
            for (const a of list.querySelectorAll('button'))
              a.setAttribute('aria-pressed', String(a.dataset.action === 'record:' + track));
          }
          const failure = el('record-fallback');
          failure.hidden = !player.failed;
        }
      }
    }
    if (g.parade) {
      // Leave the battlefield camera, army and campaign clock alone.
      // Repaint at 24 fps while browsing. A reduced-motion user sees a still.
      if (dirty || (!reduced.matches && now - lastParade >= 40)) {
        if (lastParade && !reduced.matches) paradeTime += Math.min(0.12, (now - lastParade) / 1000);
        lastParade = now;
        const map = g.panel === 'road';
        const subject = g.b.c.baggage?.condition.billets === 0 ? 1 : 0;
        parade(village, g.b, paradeTime, subject, map ? 0.105 : 0.33, map ? 1.55 : 1.07, 0.51);
        dirty = false;
      }
      requestAnimationFrame(frame);
      return;
    }
    if (lastParade) {
      dirty = true;
      lastParade = 0;
    }
    if (g.panel === 'base' || g.campReview) {
      // Only the map marker moves behind the field notes. Its CSS animation
      // has its own clock, so the full bivouac needs just one still frame.
      if (g.arrival && !dirty) {
        requestAnimationFrame(frame);
        return;
      }
      if (village.resting(g) && dt + campIdle < 0.032) {
        campIdle += dt;
        requestAnimationFrame(frame);
        return;
      }
      village.pixelArt = g.prefs.pixelArt;
      if (g.campReview) village.review(g, dt);
      else village.paint(g, Math.min(0.12, dt + campIdle));
      campIdle = 0;
      dirty = !g.arrival;
      requestAnimationFrame(frame);
      return;
    }
    campIdle = 0;
    if (!g.fromCamp) village.hide(g.b.state === 'deploy' && g.routeAvailable ? g.b : undefined);
    // Keep the 3D view still behind open books. Repaint on a change or resize.
    if (g.panel && (!g.fighting || g.frozen) && !dirty && shaking <= 0) {
      requestAnimationFrame(frame);
      return;
    }
    dirty = false;
    if (!g.panel && !show?.active) move(dt);
    const { b } = g;
    const was = g.fighting;
    if (!g.frozen) {
      show?.orders();
      if (was) {
        const revision = b.guns.revision;
        b.step(dt * g.prefs.speed);
        if (b.guns.revision !== revision && !g.panel && g.fighting) {
          if (g.aimOrder === 'ground' && !g.group.some(s => b.guns.calibre(s))) g.aimOrder = false;
          hud(g);
        }
      }
      hintTime += dt;
      if (hintTime > 10) g.hint = false;
    }
    if (g.watch) {
      const p = g.watch;
      if (p.hp <= 0 || b.state === 'over') {
        detach(true);
        if (p.hp <= 0)
          g.toast(
            p.man.name +
              (p.fled ? ' fled the field' : b.hurt.includes(p.man.id) ? ' was wounded' : ' fell in battle'),
          );
        hud(g);
      } else view.track(p, dt);
    }
    show?.update();
    if (was && !g.fighting) reportResult();
    if (g.prefs.shake && b.effects.some((e) => e.kind === 'breach')) shaking = 0.26;
    if (shaking > 0) {
      shaking = Math.max(0, shaking - dt);
      canvas.style.transform = shaking
        ? 'translate(' +
          Math.sin(now * 0.1) * shaking * 12 +
          'px,' +
          Math.cos(now * 0.16) * shaking * 9 +
          'px)'
        : '';
    }
    sound.play(b.effects, b, g.frozen, view);
    view.pixelArt = g.prefs.pixelArt;
    view.teamInk = g.prefs.teamInk;
    view.gore = g.prefs.gore;
    view.draw(b, g.frozen ? 0 : dt, g.cinematic || g.panel ? undefined : g);
    b.effects.length = 0;
    hudClock += dt;
    if (hudClock > 0.088) {
      tickHUD(g);
      updateLedger(g, now);
      updateTraining(g);
      hudClock = 0;
    }
    markers.render(g);
    requestAnimationFrame(frame);
  }
  if (demo) {
    start();
    show = new MillShow(g, view, sound, () => render());
  } else render();
  g.save();
  frame(performance.now());
  el('boot').remove();
}
void loadLetters().then(() => {
  try {
    if(lanCamp)document.addEventListener('click',e=>{
      const a=(e.target as Element).closest('a');
      if(!a?.hash||a.hash.startsWith('#chapters'))return;
      e.preventDefault();e.stopImmediatePropagation();lanCamp?.choose(a.hash);
    },true);
    if (
      !location.hash ||
      location.hash === '#title' ||
      location.hash === '#battles' ||
      location.hash.startsWith('#chapters')
    )
      openTitle();
    else if (location.hash === '#editor') openWorkshop();
    else if (location.hash === '#tutorial' && !lanCamp) openTutorial();
    else if (location.hash === '#drill') openDrill();
    else if (location.hash.startsWith('#orchard')) openOrchard();
    else main();
  } catch (e) {
    console.error(e);
    el('boot').innerHTML =
      '<div>Unable to open the battlefield.<br><small>Enable WebGL 2 in your browser and reload.</small></div>';
  }
});
