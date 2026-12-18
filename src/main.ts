import './style.css';
import jimCarterUrl from '../assets/Jim_Carter_Profile.webp';
import { soundEngine } from './audio';
import {
  AuthState,
  getAuthState,
  initAuth,
  onAuthChange,
  signInWithGoogle,
  signInWithPassword,
  signOut,
  signUpWithPassword,
} from './auth';
import { isAllUnlocked, setAuthUnlockState } from './config';
import {
  applySelectedHelmets,
  HELMET_TIERS,
  isVariantUnlocked,
  LoadedSprites,
  preloadHelmetSprites,
  syncActiveSprites,
  TIER_SLOTS,
} from './helmets';
import { CHAPTER_NAMES, formatObjectiveText, LevelConfig, LEVELS } from './levels';
import { KenneySprites, preloadKenneySprites } from './obstacles';
import { ARENA_HEIGHT, ARENA_WIDTH, MergeEvent, SuikaPhysics } from './physics';
import {
  fetchLeaderboard,
  getSavedPlayerName,
  RankingEntry,
  savePlayerName,
  submitScore,
} from './ranking';
import { getRankMedalByTier11Count } from './ranks';
import { SuikaRenderer } from './renderer';
import { loadProgress, saveProgress, SavedProgress } from './storage';

type ActiveTab = 'game' | 'inventory' | 'ranking' | 'loja';

const boardFrame = document.getElementById('board-frame') as HTMLDivElement;
const stageWrap = document.getElementById('stage-wrap') as HTMLDivElement;
const canvas = document.getElementById('game-canvas') as HTMLCanvasElement;
const ctx = canvas.getContext('2d')!;

const hudScore = document.getElementById('hud-score') as HTMLElement;
const hudBest = document.getElementById('hud-best') as HTMLElement;
const hudNextImg = document.getElementById('hud-next-img') as HTMLImageElement;
const desktopScore = document.getElementById('desktop-score') as HTMLElement;
const desktopBest = document.getElementById('desktop-best') as HTMLElement;
const desktopNextImg = document.getElementById('desktop-next-img') as HTMLImageElement;
const mobileHudPills = document.getElementById('mobile-hud-pills') as HTMLDivElement;

const desktopLadder = document.getElementById('desktop-ladder') as HTMLOListElement;
const mobileEvoStrip = document.getElementById('mobile-evo-strip') as HTMLDivElement;

const viewGame = document.getElementById('view-game') as HTMLElement;
const viewInventory = document.getElementById('view-inventory') as HTMLElement;
const viewRanking = document.getElementById('view-ranking') as HTMLElement;
const viewLoja = document.getElementById('view-loja') as HTMLElement;
const navTabs = Array.from(document.querySelectorAll<HTMLButtonElement>('.nav-tab'));
const backGameBtns = Array.from(document.querySelectorAll<HTMLButtonElement>('.btn-back-game'));

const inventoryList = document.getElementById('inventory-list') as HTMLDivElement;
const rankingList = document.getElementById('ranking-list') as HTMLDivElement;
const btnRefreshRanking = document.getElementById('btn-refresh-ranking') as HTMLButtonElement;

const loadingOverlay = document.getElementById('loading-overlay') as HTMLDivElement;
const gameoverOverlay = document.getElementById('gameover-overlay') as HTMLDivElement;
const confirmOverlay = document.getElementById('confirm-overlay') as HTMLDivElement;
const guideModal = document.getElementById('guide-modal') as HTMLDivElement;
const btnAuth = document.getElementById('btn-auth') as HTMLButtonElement;
const btnAuthLabel = document.getElementById('btn-auth-label') as HTMLSpanElement;
const authModal = document.getElementById('auth-modal') as HTMLDivElement;
const btnCloseAuth = document.getElementById('btn-close-auth') as HTMLButtonElement;
const authNotConfigured = document.getElementById('auth-not-configured') as HTMLDivElement;
const btnGoogleLogin = document.getElementById('btn-google-login') as HTMLButtonElement;
const authGuestPanel = document.getElementById('auth-guest-panel') as HTMLDivElement;
const authUserPanel = document.getElementById('auth-user-panel') as HTMLDivElement;
const btnAuthTabLogin = document.getElementById('btn-auth-tab-login') as HTMLButtonElement;
const btnAuthTabSignup = document.getElementById('btn-auth-tab-signup') as HTMLButtonElement;
const authForm = document.getElementById('auth-form') as HTMLFormElement;
const authNameField = document.getElementById('auth-name-field') as HTMLLabelElement;
const authNameInput = document.getElementById('auth-name-input') as HTMLInputElement;
const authEmailInput = document.getElementById('auth-email-input') as HTMLInputElement;
const authPasswordInput = document.getElementById('auth-password-input') as HTMLInputElement;
const authStatus = document.getElementById('auth-status') as HTMLParagraphElement;
const btnAuthSubmit = document.getElementById('btn-auth-submit') as HTMLButtonElement;
const authUserName = document.getElementById('auth-user-name') as HTMLElement;
const authUserEmail = document.getElementById('auth-user-email') as HTMLElement;
const authRoleBadge = document.getElementById('auth-role-badge') as HTMLElement;
const authUserCoins = document.getElementById('auth-user-coins') as HTMLElement;
const authUserHelmets = document.getElementById('auth-user-helmets') as HTMLElement;
const btnAuthLogout = document.getElementById('btn-auth-logout') as HTMLButtonElement;
const guideGrid = document.getElementById('guide-grid') as HTMLDivElement;
const guideSubtitle = document.getElementById('guide-subtitle') as HTMLElement;
const toastBanner = document.getElementById('toast-banner') as HTMLDivElement;

const goScore = document.getElementById('go-score') as HTMLElement;
const goBest = document.getElementById('go-best') as HTMLElement;
const goMerges = document.getElementById('go-merges') as HTMLElement;
const goCombo = document.getElementById('go-combo') as HTMLElement;
const newRecordBadge = document.getElementById('new-record-badge') as HTMLElement;
const gameoverHelmetImg = document.getElementById('gameover-helmet-img') as HTMLImageElement;
const gameoverHelmetName = document.getElementById('gameover-helmet-name') as HTMLElement;
const gameoverRankBadge = document.getElementById('gameover-rank-badge') as HTMLDivElement;
const gameoverRankImg = document.getElementById('gameover-rank-img') as HTMLImageElement;
const gameoverRankName = document.getElementById('gameover-rank-name') as HTMLElement;
const infiniteRankPill = document.getElementById('infinite-rank-pill') as HTMLDivElement;
const infiniteRankImg = document.getElementById('infinite-rank-img') as HTMLImageElement;
const infiniteRankLabel = document.getElementById('infinite-rank-label') as HTMLElement;
const goRankForm = document.getElementById('go-rank-form') as HTMLFormElement;
const goPlayerName = document.getElementById('go-player-name') as HTMLInputElement;
const btnSaveScore = document.getElementById('btn-save-score') as HTMLButtonElement;
const btnSkipScore = document.getElementById('btn-skip-score') as HTMLButtonElement;
const goSaveStatus = document.getElementById('go-save-status') as HTMLParagraphElement;

const btnGuide = document.getElementById('btn-guide') as HTMLButtonElement;
const btnReport = document.getElementById('btn-report') as HTMLButtonElement;
const reportModal = document.getElementById('report-modal') as HTMLDivElement;
const reportJimImg = document.getElementById('report-jim-img') as HTMLImageElement;
const btnCloseReport = document.getElementById('btn-close-report') as HTMLButtonElement;
const reportForm = document.getElementById('report-form') as HTMLFormElement;
const reportAuthor = document.getElementById('report-author') as HTMLInputElement;
const reportMessage = document.getElementById('report-message') as HTMLTextAreaElement;
const reportImageInput = document.getElementById('report-image') as HTMLInputElement;
const reportPreviewWrap = document.getElementById('report-preview-wrap') as HTMLDivElement;
const reportPreviewImg = document.getElementById('report-preview-img') as HTMLImageElement;
const btnReportRemoveImg = document.getElementById('btn-report-remove-img') as HTMLButtonElement;
const reportStatus = document.getElementById('report-status') as HTMLParagraphElement;
const btnReportSubmit = document.getElementById('btn-report-submit') as HTMLButtonElement;
const welcomeReportModal = document.getElementById('welcome-report-modal') as HTMLDivElement;
const welcomeJimImg = document.getElementById('welcome-jim-img') as HTMLImageElement;
const btnWelcomeOpenReport = document.getElementById('btn-welcome-open-report') as HTMLButtonElement;
const btnWelcomeDismiss = document.getElementById('btn-welcome-dismiss') as HTMLButtonElement;
const btnCloseGuide = document.getElementById('btn-close-guide') as HTMLButtonElement;
const btnSound = document.getElementById('btn-sound') as HTMLButtonElement;
const iconSoundOn = document.getElementById('icon-sound-on') as unknown as SVGElement;
const iconSoundOff = document.getElementById('icon-sound-off') as unknown as SVGElement;
const btnRestart = document.getElementById('btn-restart') as HTMLButtonElement;
const btnPlayAgain = document.getElementById('btn-play-again') as HTMLButtonElement;
const btnConfirmCancel = document.getElementById('btn-confirm-cancel') as HTMLButtonElement;
const btnConfirmOk = document.getElementById('btn-confirm-ok') as HTMLButtonElement;
const btnToggleHaptics = document.getElementById('btn-toggle-haptics') as HTMLButtonElement;

const btnModeInfinite = document.getElementById('btn-mode-infinite') as HTMLButtonElement;
const btnModeLevels = document.getElementById('btn-mode-levels') as HTMLButtonElement;
const btnOpenLevels = document.getElementById('btn-open-levels') as HTMLButtonElement;
const phaseHud = document.getElementById('phase-hud') as HTMLDivElement;
const phaseBadge = document.getElementById('phase-badge') as HTMLElement;
const phaseObjective = document.getElementById('phase-objective') as HTMLElement;
const phaseTotalTimer = document.getElementById('phase-total-timer') as HTMLElement;
const phaseMoveTimer = document.getElementById('phase-move-timer') as HTMLElement;

const levelResultOverlay = document.getElementById('level-result-overlay') as HTMLDivElement;
const levelResultTitle = document.getElementById('level-result-title') as HTMLElement;
const levelResultReason = document.getElementById('level-result-reason') as HTMLElement;
const levelStarsRow = document.getElementById('level-stars-row') as HTMLDivElement;
const levelCriteriaList = document.getElementById('level-criteria-list') as HTMLDivElement;
const lvlResScore = document.getElementById('lvl-res-score') as HTMLElement;
const lvlResMerges = document.getElementById('lvl-res-merges') as HTMLElement;
const btnNextLevel = document.getElementById('btn-next-level') as HTMLButtonElement;
const btnRetryLevel = document.getElementById('btn-retry-level') as HTMLButtonElement;
const btnResultMap = document.getElementById('btn-result-map') as HTMLButtonElement;

const levelsModal = document.getElementById('levels-modal') as HTMLDivElement;
const levelsSubtitle = document.getElementById('levels-subtitle') as HTMLElement;
const chapterTabs = document.getElementById('chapter-tabs') as HTMLDivElement;
const levelsGrid = document.getElementById('levels-grid') as HTMLDivElement;
const btnCloseLevels = document.getElementById('btn-close-levels') as HTMLButtonElement;

let progress: SavedProgress = loadProgress();
let sprites: LoadedSprites | null = null;
let kenneySprites: KenneySprites | null = null;
let physics: SuikaPhysics | null = null;
const renderer = new SuikaRenderer();

let activeTab: ActiveTab = 'game';
let gameMode: 'infinite' | 'levels' = 'infinite';
let currentLevel: LevelConfig = LEVELS[0];
let activeChapter = 1;
let hasEnteredLevels = false;
let reportImageDataUrl: string | null = null;
let canvasCssW = ARENA_WIDTH;
let canvasCssH = ARENA_HEIGHT;
let dpr = Math.min(window.devicePixelRatio || 1, 2.5);
let toastTimer: number | null = null;
let isBeatRecordThisRun = false;
let hasSavedCurrentRun = false;
let lastInfiniteRankId: string | null = null;

// Pointer & keyboard state
let activePointerId: number | null = null;
const keysHeld = new Set<string>();

function showToast(msg: string, durationMs = 2200): void {
  toastBanner.textContent = msg;
  toastBanner.classList.remove('hidden');
  if (toastTimer !== null) {
    window.clearTimeout(toastTimer);
  }
  toastTimer = window.setTimeout(() => {
    toastBanner.classList.add('hidden');
  }, durationMs);
}

function updateSoundUi(): void {
  soundEngine.setMuted(progress.muted);
  soundEngine.setHapticsEnabled(progress.hapticsEnabled);
  iconSoundOn.classList.toggle('hidden', progress.muted);
  iconSoundOff.classList.toggle('hidden', !progress.muted);
  btnToggleHaptics.textContent = `Vibração: ${progress.hapticsEnabled ? 'LIGADA' : 'DESLIGADA'}`;
}

function resizeStage(): void {
  const rect = stageWrap.getBoundingClientRect();
  if (rect.width <= 0 || rect.height <= 0) return;

  const targetRatio = ARENA_WIDTH / ARENA_HEIGHT;
  let w = rect.width;
  let h = w / targetRatio;
  if (h > rect.height) {
    h = rect.height;
    w = h * targetRatio;
  }

  canvasCssW = Math.floor(w);
  canvasCssH = Math.floor(h);
  dpr = Math.min(window.devicePixelRatio || 1, 2.5);

  boardFrame.style.width = `${canvasCssW}px`;
  boardFrame.style.height = `${canvasCssH}px`;
  canvas.width = Math.round(canvasCssW * dpr);
  canvas.height = Math.round(canvasCssH * dpr);
}

function switchTab(tab: ActiveTab): void {
  activeTab = tab;
  for (const btn of navTabs) {
    btn.classList.toggle('is-active', btn.dataset.tab === tab);
  }

  viewGame.classList.toggle('hidden', tab !== 'game');
  viewInventory.classList.toggle('hidden', tab !== 'inventory');
  viewRanking.classList.toggle('hidden', tab !== 'ranking');
  viewLoja.classList.toggle('hidden', tab !== 'loja');
  mobileHudPills.classList.toggle('hidden', tab !== 'game');

  if (tab === 'game') {
    requestAnimationFrame(() => resizeStage());
  } else if (tab === 'inventory') {
    renderInventory();
  } else if (tab === 'ranking') {
    void refreshRankingList();
  }
}

function selectHelmetVariant(tier: number, variantId: string): void {
  if (!sprites) return;
  progress.selectedVariants[tier] = variantId;
  saveProgress(progress);
  applySelectedHelmets(progress.selectedVariants);
  syncActiveSprites(sprites);
  renderInventory();
  syncHud();
  showToast(`EQUIPADO: ${HELMET_TIERS[tier].name.toUpperCase()}!`, 1800);
}

function renderInventory(): void {
  if (!sprites) return;
  inventoryList.innerHTML = '';

  for (const slot of TIER_SLOTS) {
    const equipped = HELMET_TIERS[slot.tier];
    const card = document.createElement('div');
    card.className = `inv-tier-card ${slot.tier === 10 ? 'is-special' : ''}`;

    const row = document.createElement('div');
    row.className = 'inv-variants-row';

    for (const variant of slot.variants) {
      const unlocked = isVariantUnlocked(variant);
      const isSelected = unlocked && equipped.id === variant.id;
      const thumbUrl = sprites.byVariantId.get(variant.id)?.dataUrl ?? '';
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = `inv-variant-btn ${isSelected ? 'is-selected' : ''} ${!unlocked ? 'is-locked-variant' : ''}`;
      btn.disabled = !unlocked;
      btn.title = unlocked ? variant.name : `${variant.name} (Em breve na Loja)`;
      btn.setAttribute('aria-label', unlocked ? variant.name : `${variant.name} bloqueado`);
      btn.innerHTML = `<img src="${thumbUrl}" alt="${escapeHtml(variant.name)}" />`;
      if (unlocked) {
        btn.addEventListener('click', () => selectHelmetVariant(slot.tier, variant.id));
      }
      row.appendChild(btn);
    }

    card.appendChild(row);
    inventoryList.appendChild(card);
  }
}

function escapeHtml(text: string): string {
  return text
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;');
}

function renderRankingEntries(entries: RankingEntry[]): void {
  if (entries.length === 0) {
    rankingList.innerHTML =
      '<div class="ranking-empty">Nenhuma pontuação registrada ainda.<br/>Jogue uma partida e registre seu nome ao final!</div>';
    return;
  }

  rankingList.innerHTML = entries
    .map((entry, idx) => {
      const pos = idx + 1;
      const topClass = pos === 1 ? 'is-top1' : pos === 2 ? 'is-top2' : pos === 3 ? 'is-top3' : '';
      const medal = pos === 1 ? '🥇' : pos === 2 ? '🥈' : pos === 3 ? '🥉' : `#${pos}`;
      const tierSpec = HELMET_TIERS[entry.maxTier] ?? HELMET_TIERS[0];
      const thumbSrc = sprites?.dataUrls[tierSpec.tier] ?? '';
      const rankMedal = getRankMedalByTier11Count(entry.tier11Count ?? 0);
      const rankText = rankMedal
        ? `${rankMedal.label} (${entry.tier11Count}× T11) • `
        : '';
      const dateStr = new Date(entry.createdAt).toLocaleDateString('pt-BR', {
        day: '2-digit',
        month: '2-digit',
      });

      return `
        <div class="ranking-row ${topClass}">
          <span class="ranking-pos">${medal}</span>
          ${rankMedal ? `<img class="ranking-rank-medal" src="${rankMedal.iconSrc}" alt="${escapeHtml(rankMedal.label)}" title="${escapeHtml(rankMedal.label)} (${entry.tier11Count}× Tier 11)" />` : ''}
          ${thumbSrc ? `<img class="ranking-helmet" src="${thumbSrc}" alt="${escapeHtml(tierSpec.name)}" />` : ''}
          <div class="ranking-info">
            <span class="ranking-name">${escapeHtml(entry.name)}</span>
            <span class="ranking-meta">${escapeHtml(rankText)}${escapeHtml(tierSpec.name)} • ${entry.merges} fusões • ${dateStr}</span>
          </div>
          <strong class="ranking-score">${entry.score.toLocaleString('pt-BR')}</strong>
        </div>
      `;
    })
    .join('');
}

async function refreshRankingList(): Promise<void> {
  rankingList.innerHTML = '<div class="ranking-empty">Carregando ranking...</div>';
  const entries = await fetchLeaderboard();
  renderRankingEntries(entries);
}

function buildEvolutionViews(): void {
  if (!sprites) return;
  const unlockedSet = new Set(progress.unlockedTiers);
  const currentTier = physics?.currentTier ?? 0;
  const nextTier = physics?.nextTier ?? 0;

  guideSubtitle.textContent = `Desbloqueados: ${unlockedSet.size} de ${HELMET_TIERS.length} capacetes`;

  desktopLadder.innerHTML = '';
  mobileEvoStrip.innerHTML = '';
  guideGrid.innerHTML = '';

  for (const h of HELMET_TIERS) {
    const unlocked = unlockedSet.has(h.tier);
    const thumbSrc = sprites.dataUrls[h.tier];

    const li = document.createElement('li');
    li.className = 'ladder-item';
    if (!unlocked) li.classList.add('is-locked');
    if (h.tier === currentTier) li.classList.add('is-current');
    else if (h.tier === nextTier) li.classList.add('is-next');

    li.innerHTML = `
      <span class="ladder-rank">${h.tier + 1}</span>
      <img class="ladder-thumb" src="${thumbSrc}" alt="${h.name}" />
      <div class="ladder-meta">
        <span class="ladder-name">${h.name}</span>
        <span class="ladder-sub">${h.series} (${h.year})</span>
      </div>
      <span class="ladder-pts">+${h.mergePoints}</span>
    `;
    desktopLadder.appendChild(li);

    const chip = document.createElement('div');
    chip.className = 'evo-chip';
    if (!unlocked) chip.classList.add('is-locked');
    if (h.tier === currentTier) chip.classList.add('is-current');
    else if (h.tier === nextTier) chip.classList.add('is-next');
    chip.title = `${h.tier + 1}. ${h.name} (${h.series})`;
    chip.innerHTML = `
      <img src="${thumbSrc}" alt="${h.name}" />
      <span>${h.tier + 1}</span>
    `;
    chip.addEventListener('click', () => openGuideModal());
    mobileEvoStrip.appendChild(chip);

    const card = document.createElement('div');
    card.className = `guide-card ${unlocked ? 'is-unlocked' : 'is-locked'}`;
    card.innerHTML = `
      <img src="${thumbSrc}" alt="${h.name}" />
      <div class="guide-info">
        <span class="guide-tier">NÍVEL ${h.tier + 1} ${unlocked ? '★' : ''}</span>
        <span class="guide-name">${h.name}</span>
        <span class="guide-series">${h.series} • ${h.year}</span>
        <span class="guide-pts">+${h.mergePoints} pts</span>
      </div>
    `;
    guideGrid.appendChild(card);
  }
}

function updatePhaseTimers(): void {
  if (gameMode !== 'levels' || !physics?.level) return;

  if (physics.totalTimeLeft !== null) {
    phaseTotalTimer.classList.remove('hidden');
    phaseTotalTimer.textContent = `⏱ ${Math.ceil(physics.totalTimeLeft)}s`;
    phaseTotalTimer.classList.toggle('is-low', physics.totalTimeLeft <= 10);
  } else {
    phaseTotalTimer.classList.add('hidden');
  }

  if (physics.moveTimeLeft !== null) {
    phaseMoveTimer.classList.remove('hidden');
    phaseMoveTimer.textContent = `⚡ ${physics.moveTimeLeft.toFixed(1)}s`;
    phaseMoveTimer.classList.toggle('is-low', physics.moveTimeLeft <= 1.8);
  } else {
    phaseMoveTimer.classList.add('hidden');
  }
}

function updatePhaseHud(): void {
  if (gameMode !== 'levels' || !physics?.level) {
    phaseHud.classList.add('hidden');
    return;
  }

  phaseHud.classList.remove('hidden');
  phaseBadge.textContent = `FASE ${physics.level.id}`;
  const objText = formatObjectiveText(physics.level.objective);
  const progLabel = physics.getObjectiveProgressLabel();
  phaseObjective.textContent = progLabel ? `${objText} • ${progLabel}` : objText;
  updatePhaseTimers();
}

function syncHud(): void {
  if (!physics || !sprites) return;

  if (gameMode === 'infinite' && physics.score > progress.bestScore) {
    progress.bestScore = physics.score;
    if (!isBeatRecordThisRun && progress.gamesPlayed > 0) {
      isBeatRecordThisRun = true;
      showToast('NOVO RECORDE ALCANÇADO!');
    }
    saveProgress(progress);
  }

  const scoreStr = physics.score.toLocaleString('pt-BR');
  const bestStr = progress.bestScore.toLocaleString('pt-BR');
  hudScore.textContent = scoreStr;
  hudBest.textContent = bestStr;
  desktopScore.textContent = scoreStr;
  desktopBest.textContent = bestStr;

  const nextSpec = HELMET_TIERS[physics.nextTier];
  const nextUrl = sprites.dataUrls[physics.nextTier];
  hudNextImg.src = nextUrl;
  hudNextImg.alt = nextSpec.name;
  desktopNextImg.src = nextUrl;
  desktopNextImg.alt = nextSpec.name;

  buildEvolutionViews();
  updatePhaseHud();

  if (gameMode === 'infinite') {
    const tier11Count = physics.forgedCounts[10] ?? 0;
    const rankMedal = getRankMedalByTier11Count(tier11Count);
    if (rankMedal) {
      infiniteRankImg.src = rankMedal.iconSrc;
      infiniteRankImg.alt = rankMedal.label;
      infiniteRankLabel.textContent = `${rankMedal.label} • ${tier11Count}× T11`;
      infiniteRankPill.classList.remove('hidden');
    } else {
      infiniteRankPill.classList.add('hidden');
    }
  } else {
    infiniteRankPill.classList.add('hidden');
  }
}

function handleMerge(ev: MergeEvent): void {
  if (!sprites) return;

  renderer.spawnMergeFX(ev.x, ev.y, ev.toTier, ev.points, ev.combo, ev.isNewUnlock);

  if (ev.toTier === null) {
    soundEngine.playSupremeFinisher();
    showToast('HENSHIN SUPREMO! +1500 PTS!', 2800);
  } else {
    soundEngine.playMerge(ev.toTier, ev.combo);
    if (gameMode === 'infinite' && ev.toTier === 10 && physics) {
      const tier11Count = physics.forgedCounts[10] ?? 0;
      const rankMedal = getRankMedalByTier11Count(tier11Count);
      if (rankMedal && rankMedal.id !== lastInfiniteRankId) {
        lastInfiniteRankId = rankMedal.id;
        showToast(`PATENTE: ${rankMedal.label.toUpperCase()} (${tier11Count}× T11)!`, 2600);
      }
    }
    if (ev.isNewUnlock) {
      const tierSpec = HELMET_TIERS[ev.toTier];
      if (!progress.unlockedTiers.includes(ev.toTier)) {
        progress.unlockedTiers.push(ev.toTier);
        progress.unlockedTiers.sort((a, b) => a - b);
      }
      if (ev.toTier > progress.maxTierReached) {
        progress.maxTierReached = ev.toTier;
      }
      saveProgress(progress);
      showToast(`DESBLOQUEADO: ${tierSpec.name.toUpperCase()}!`, 2400);
    }
  }

  if (physics && physics.bestSessionCombo > progress.bestCombo) {
    progress.bestCombo = physics.bestSessionCombo;
    saveProgress(progress);
  }
}

function handleGameOver(): void {
  if (!physics || !sprites) return;

  soundEngine.playGameOver();
  progress.gamesPlayed += 1;
  if (physics.score >= progress.bestScore && physics.score > 0) {
    progress.bestScore = physics.score;
  }
  saveProgress(progress);

  const topSpec = HELMET_TIERS[physics.maxSessionTier];
  gameoverHelmetImg.src = sprites.dataUrls[topSpec.tier];
  gameoverHelmetName.textContent = `Maior: ${topSpec.name} (${topSpec.series})`;

  const tier11Count = gameMode === 'infinite' ? (physics.forgedCounts[10] ?? 0) : 0;
  const rankMedal = getRankMedalByTier11Count(tier11Count);
  if (rankMedal) {
    gameoverRankImg.src = rankMedal.iconSrc;
    gameoverRankImg.alt = rankMedal.label;
    gameoverRankName.textContent = `${rankMedal.label} (${tier11Count}× Tier 11)`;
    gameoverRankBadge.classList.remove('hidden');
  } else {
    gameoverRankBadge.classList.add('hidden');
  }
  goScore.textContent = physics.score.toLocaleString('pt-BR');
  goBest.textContent = progress.bestScore.toLocaleString('pt-BR');
  goMerges.textContent = String(physics.mergesCount);
  goCombo.textContent = `x${Math.max(1, physics.bestSessionCombo)}`;
  newRecordBadge.classList.toggle('hidden', !isBeatRecordThisRun);

  hasSavedCurrentRun = false;
  goPlayerName.value = getSavedPlayerName();
  goPlayerName.disabled = false;
  btnSaveScore.disabled = false;
  btnSaveScore.textContent = 'REGISTRAR';
  goSaveStatus.classList.add('hidden');
  goRankForm.classList.toggle('hidden', physics.score <= 0);

  gameoverOverlay.classList.remove('hidden');
}

function startLevel(levelId: number): void {
  if (!physics) return;
  const clamped = Math.max(1, Math.min(LEVELS.length, levelId));
  const lvl = LEVELS[clamped - 1];
  currentLevel = lvl;
  activeChapter = lvl.chapter;
  hasEnteredLevels = true;
  gameMode = 'levels';

  btnModeInfinite.classList.remove('is-active');
  btnModeLevels.classList.add('is-active');
  btnOpenLevels.classList.remove('hidden');

  isBeatRecordThisRun = false;
  lastInfiniteRankId = null;
  hasSavedCurrentRun = false;
  confirmOverlay.classList.add('hidden');
  gameoverOverlay.classList.add('hidden');
  levelResultOverlay.classList.add('hidden');
  levelsModal.classList.add('hidden');

  renderer.clearEffects();
  physics.reset(progress.unlockedTiers, lvl);
  syncHud();
  requestAnimationFrame(() => resizeStage());
  showToast(`FASE ${lvl.id}: ${lvl.title.toUpperCase()}`, 2100);
}

function switchGameMode(mode: 'infinite' | 'levels'): void {
  if (!physics) return;
  if (mode === 'levels') {
    const targetId = hasEnteredLevels
      ? currentLevel.id
      : Math.min(progress.highestUnlockedLevel, LEVELS.length);
    startLevel(targetId);
    return;
  }

  gameMode = 'infinite';
  btnModeInfinite.classList.add('is-active');
  btnModeLevels.classList.remove('is-active');
  btnOpenLevels.classList.add('hidden');
  phaseHud.classList.add('hidden');

  isBeatRecordThisRun = false;
  lastInfiniteRankId = null;
  hasSavedCurrentRun = false;
  confirmOverlay.classList.add('hidden');
  gameoverOverlay.classList.add('hidden');
  levelResultOverlay.classList.add('hidden');
  levelsModal.classList.add('hidden');

  renderer.clearEffects();
  physics.reset(progress.unlockedTiers, null);
  syncHud();
  requestAnimationFrame(() => resizeStage());
}

function handleLevelComplete(won: boolean, reason: string): void {
  if (!physics || !physics.level) return;
  const lvl = physics.level;

  const noDanger = !physics.hadDangerWarning;
  const hasCombo = physics.bestSessionCombo >= 2;
  let earnedStars = 0;
  if (won) {
    earnedStars = 1 + (noDanger ? 1 : 0) + (hasCombo ? 1 : 0);
    const prevStars = progress.levelStars[lvl.id] ?? 0;
    if (earnedStars > prevStars) {
      progress.levelStars[lvl.id] = earnedStars;
    }
    if (lvl.id >= progress.highestUnlockedLevel && lvl.id < LEVELS.length) {
      progress.highestUnlockedLevel = lvl.id + 1;
    }
    saveProgress(progress);
    soundEngine.playSupremeFinisher();
  } else {
    soundEngine.playGameOver();
  }

  levelResultTitle.textContent = won ? `FASE ${lvl.id} CONCLUÍDA!` : `FASE ${lvl.id} FALHOU`;
  levelResultTitle.style.color = won ? '#ffd23f' : '#ff4f64';
  levelResultReason.textContent = reason;

  levelCriteriaList.innerHTML = [
    { met: won, label: 'Objetivo da fase concluído' },
    { met: won && noDanger, label: 'Câmara limpa (sem alerta de perigo)' },
    { met: won && hasCombo, label: 'Combo x2+ na partida' },
  ]
    .map(
      (c) =>
        `<div class="level-criterion ${c.met ? 'is-met' : ''}">${c.met ? '★' : '☆'} ${c.label}</div>`
    )
    .join('');

  levelStarsRow.innerHTML = '';
  const starSrc = kenneySprites?.starGoldSrc ?? '';
  for (let i = 1; i <= 3; i++) {
    if (starSrc) {
      const img = document.createElement('img');
      img.src = starSrc;
      img.alt = i <= earnedStars ? 'Estrela conquistada' : 'Estrela vazia';
      img.className = `level-star-icon ${i <= earnedStars ? '' : 'is-empty'}`;
      levelStarsRow.appendChild(img);
    } else {
      const span = document.createElement('span');
      span.textContent = i <= earnedStars ? '★' : '☆';
      span.style.fontSize = '1.8rem';
      span.style.color = i <= earnedStars ? '#ffd23f' : '#4a5578';
      levelStarsRow.appendChild(span);
    }
  }

  lvlResScore.textContent = physics.score.toLocaleString('pt-BR');
  lvlResMerges.textContent = String(physics.mergesCount);
  btnNextLevel.classList.toggle('hidden', !won || lvl.id >= LEVELS.length);
  levelResultOverlay.classList.remove('hidden');
}

function renderLevelsModal(chapter = activeChapter): void {
  activeChapter = chapter;
  const maxUnlocked = isAllUnlocked() ? LEVELS.length : progress.highestUnlockedLevel;
  const totalStars = Object.values(progress.levelStars).reduce((sum, s) => sum + s, 0);
  levelsSubtitle.textContent = `Desbloqueadas: ${maxUnlocked}/${LEVELS.length} • Estrelas: ${totalStars}/${LEVELS.length * 3}`;

  chapterTabs.innerHTML = '';
  CHAPTER_NAMES.forEach((name, idx) => {
    const chNum = idx + 1;
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = `chapter-tab ${chNum === chapter ? 'is-active' : ''}`;
    btn.textContent = name;
    btn.addEventListener('click', () => renderLevelsModal(chNum));
    chapterTabs.appendChild(btn);
  });

  levelsGrid.innerHTML = '';
  const starSrc = kenneySprites?.starGoldSrc ?? '';
  const chapterLevels = LEVELS.filter((l) => l.chapter === chapter);

  for (const lvl of chapterLevels) {
    const unlocked = lvl.id <= maxUnlocked;
    const stars = progress.levelStars[lvl.id] ?? 0;
    const isCurrent = gameMode === 'levels' && lvl.id === currentLevel.id;

    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = `level-tile ${unlocked ? '' : 'is-locked'} ${isCurrent ? 'is-current' : ''} ${stars > 0 ? 'is-completed' : ''}`;
    btn.disabled = !unlocked;
    btn.title = unlocked ? `Fase ${lvl.id}: ${lvl.title}` : `Fase ${lvl.id} bloqueada`;

    const numSpan = document.createElement('span');
    numSpan.className = 'level-tile-num';
    numSpan.textContent = String(lvl.id);
    btn.appendChild(numSpan);

    if (unlocked) {
      const starsDiv = document.createElement('div');
      starsDiv.className = 'level-tile-stars';
      for (let s = 1; s <= 3; s++) {
        if (starSrc) {
          const img = document.createElement('img');
          img.src = starSrc;
          img.alt = '';
          if (s > stars) img.classList.add('is-empty');
          starsDiv.appendChild(img);
        } else {
          const st = document.createElement('span');
          st.textContent = s <= stars ? '★' : '☆';
          st.style.fontSize = '0.68rem';
          st.style.color = s <= stars ? '#ffd23f' : '#4a5578';
          starsDiv.appendChild(st);
        }
      }
      btn.appendChild(starsDiv);
      btn.addEventListener('click', () => startLevel(lvl.id));
    } else {
      const lockSpan = document.createElement('span');
      lockSpan.className = 'level-tile-lock';
      lockSpan.textContent = '🔒';
      btn.appendChild(lockSpan);
    }

    levelsGrid.appendChild(btn);
  }
}

function openLevelsModal(): void {
  renderLevelsModal(activeChapter);
  levelsModal.classList.remove('hidden');
}

function closeLevelsModal(): void {
  levelsModal.classList.add('hidden');
}

function restartGame(): void {
  if (!physics) return;
  if (gameMode === 'levels' && physics.level) {
    startLevel(physics.level.id);
    return;
  }
  isBeatRecordThisRun = false;
  lastInfiniteRankId = null;
  hasSavedCurrentRun = false;
  confirmOverlay.classList.add('hidden');
  gameoverOverlay.classList.add('hidden');
  levelResultOverlay.classList.add('hidden');
  renderer.clearEffects();
  physics.reset(progress.unlockedTiers, null);
  syncHud();
}

function openGuideModal(): void {
  guideModal.classList.remove('hidden');
}

function closeGuideModal(): void {
  guideModal.classList.add('hidden');
}

let authFormMode: 'login' | 'signup' = 'login';

function setAuthStatus(message: string, kind: 'error' | 'ok' | 'clear'): void {
  if (kind === 'clear' || !message) {
    authStatus.textContent = '';
    authStatus.className = 'auth-status hidden';
    return;
  }
  authStatus.textContent = message;
  authStatus.className = `auth-status ${kind === 'error' ? 'is-error' : 'is-ok'}`;
}

function setAuthFormMode(mode: 'login' | 'signup'): void {
  authFormMode = mode;
  btnAuthTabLogin.classList.toggle('is-active', mode === 'login');
  btnAuthTabSignup.classList.toggle('is-active', mode === 'signup');
  authNameField.classList.toggle('hidden', mode !== 'signup');
  authPasswordInput.autocomplete = mode === 'login' ? 'current-password' : 'new-password';
  btnAuthSubmit.textContent = mode === 'login' ? 'ENTRAR' : 'CRIAR CONTA';
  setAuthStatus('', 'clear');
}

function syncHeaderModePill(): void {
  const brandH1 = document.querySelector('.brand-text h1');
  if (!brandH1) return;
  const existing = brandH1.querySelector('.env-pill');
  const showAdm = isAllUnlocked();

  if (showAdm) {
    if (!existing) {
      const modePill = document.createElement('span');
      modePill.className = 'env-pill env-pill-adm';
      modePill.textContent = 'ADM';
      brandH1.appendChild(modePill);
    }
  } else if (existing) {
    existing.remove();
  }
}

function renderAuthUi(state: AuthState): void {
  btnAuth.classList.toggle('is-logged', state.isLoggedIn && !state.isAdmin);
  btnAuth.classList.toggle('is-adm', state.isAdmin);

  if (state.isLoggedIn && state.profile) {
    const shortName = state.profile.displayName.slice(0, 12);
    btnAuthLabel.textContent = state.isAdmin ? `ADM · ${shortName}` : shortName;
  } else {
    btnAuthLabel.textContent = 'ENTRAR';
  }

  authNotConfigured.classList.toggle('hidden', state.isConfigured);
  authGuestPanel.classList.toggle('hidden', !state.isConfigured || state.isLoggedIn);
  authUserPanel.classList.toggle('hidden', !state.isConfigured || !state.isLoggedIn);

  if (state.isLoggedIn && state.profile) {
    authUserName.textContent = state.profile.displayName;
    authUserEmail.textContent = state.profile.email;
    authRoleBadge.textContent = state.isAdmin ? 'ADM (TUDO LIBERADO)' : 'JOGADOR';
    authRoleBadge.classList.toggle('is-adm', state.isAdmin);
    authUserCoins.textContent = state.profile.coins.toLocaleString('pt-BR');
    authUserHelmets.textContent = state.isAdmin
      ? 'Todos'
      : String(state.profile.unlockedHelmets.length);
  }
}

function applyAuthStateToApp(state: AuthState): void {
  setAuthUnlockState(state.isAdmin, state.profile?.unlockedHelmets ?? []);
  syncHeaderModePill();
  renderAuthUi(state);

  if (state.profile?.displayName && !getSavedPlayerName()) {
    savePlayerName(state.profile.displayName);
  }

  applySelectedHelmets(progress.selectedVariants);
  if (sprites) {
    syncActiveSprites(sprites);
    syncHud();
    if (activeTab === 'inventory') {
      renderInventory();
    }
  }
  if (!levelsModal.classList.contains('hidden')) {
    renderLevelsModal(activeChapter);
  }
}

function openAuthModal(): void {
  setAuthStatus('', 'clear');
  renderAuthUi(getAuthState());
  authModal.classList.remove('hidden');
}

function closeAuthModal(): void {
  authModal.classList.add('hidden');
}

function setReportStatus(msg: string, kind: 'ok' | 'error' | 'clear'): void {
  if (kind === 'clear' || !msg) {
    reportStatus.textContent = '';
    reportStatus.className = 'report-status hidden';
    return;
  }
  reportStatus.textContent = msg;
  reportStatus.className = `report-status ${kind === 'ok' ? 'is-ok' : 'is-error'}`;
}

function clearReportImage(): void {
  reportImageDataUrl = null;
  reportImageInput.value = '';
  reportPreviewImg.removeAttribute('src');
  reportPreviewWrap.classList.add('hidden');
}

async function compressReportImage(file: File): Promise<string> {
  const dataUrl = await new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result ?? ''));
    reader.onerror = () => reject(new Error('Não foi possível ler a imagem.'));
    reader.readAsDataURL(file);
  });

  const img = await new Promise<HTMLImageElement>((resolve, reject) => {
    const el = new Image();
    el.onload = () => resolve(el);
    el.onerror = () => reject(new Error('Arquivo de imagem inválido.'));
    el.src = dataUrl;
  });

  const maxDim = 1280;
  const scale = Math.min(1, maxDim / Math.max(img.width, img.height));
  const w = Math.max(1, Math.round(img.width * scale));
  const h = Math.max(1, Math.round(img.height * scale));

  const offscreen = document.createElement('canvas');
  offscreen.width = w;
  offscreen.height = h;
  const offCtx = offscreen.getContext('2d');
  if (!offCtx) return dataUrl;
  offCtx.drawImage(img, 0, 0, w, h);

  const compressed = offscreen.toDataURL('image/jpeg', 0.85);
  return compressed.length < dataUrl.length ? compressed : dataUrl;
}

async function attachReportImageFile(file: File): Promise<void> {
  if (!file.type.startsWith('image/')) {
    setReportStatus('Selecione um arquivo de imagem válido (PNG, JPG, WEBP).', 'error');
    return;
  }
  try {
    setReportStatus('', 'clear');
    const dataUrl = await compressReportImage(file);
    reportImageDataUrl = dataUrl;
    reportPreviewImg.src = dataUrl;
    reportPreviewWrap.classList.remove('hidden');
  } catch (err) {
    setReportStatus(err instanceof Error ? err.message : 'Erro ao processar imagem.', 'error');
  }
}

function openReportModal(): void {
  setReportStatus('', 'clear');
  if (!reportAuthor.value.trim()) {
    reportAuthor.value = getSavedPlayerName();
  }
  reportModal.classList.remove('hidden');
}

function closeReportModal(): void {
  reportModal.classList.add('hidden');
}

function closeWelcomeReportModal(): void {
  welcomeReportModal.classList.add('hidden');
}

function clientToArenaX(clientX: number): number {
  const rect = canvas.getBoundingClientRect();
  if (rect.width <= 0) return ARENA_WIDTH / 2;
  return ((clientX - rect.left) / rect.width) * ARENA_WIDTH;
}

function canAcceptBoardInput(): boolean {
  return Boolean(
    activeTab === 'game' &&
      physics &&
      !physics.isGameOver &&
      !physics.levelFinished &&
      gameoverOverlay.classList.contains('hidden') &&
      levelResultOverlay.classList.contains('hidden') &&
      confirmOverlay.classList.contains('hidden') &&
      guideModal.classList.contains('hidden') &&
      levelsModal.classList.contains('hidden') &&
      authModal.classList.contains('hidden') &&
      reportModal.classList.contains('hidden') &&
      welcomeReportModal.classList.contains('hidden')
  );
}

function bindEvents(): void {
  const ro = new ResizeObserver(() => resizeStage());
  ro.observe(stageWrap);
  window.addEventListener('resize', resizeStage);

  for (const tabBtn of navTabs) {
    tabBtn.addEventListener('click', () => {
      const target = tabBtn.dataset.tab as ActiveTab | undefined;
      if (target) switchTab(target);
    });
  }

  for (const backBtn of backGameBtns) {
    backBtn.addEventListener('click', () => switchTab('game'));
  }

  btnRefreshRanking.addEventListener('click', () => {
    void refreshRankingList();
  });

  goRankForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    if (!physics || hasSavedCurrentRun) return;
    btnSaveScore.disabled = true;
    btnSaveScore.textContent = 'SALVANDO...';
    const { entries, savedEntry, updated } = await submitScore({
      name: goPlayerName.value,
      score: physics.score,
      maxTier: physics.maxSessionTier,
      merges: physics.mergesCount,
      tier11Count: gameMode === 'infinite' ? (physics.forgedCounts[10] ?? 0) : 0,
    });
    hasSavedCurrentRun = true;
    goPlayerName.disabled = true;
    btnSaveScore.textContent = 'REGISTRADO ✓';
    goSaveStatus.textContent = updated
      ? 'Pontuação salva no Ranking Mundial!'
      : `Seu recorde anterior (${savedEntry.score.toLocaleString('pt-BR')} pts) foi mantido!`;
    goSaveStatus.classList.remove('hidden');
    renderRankingEntries(entries);
  });

  btnSkipScore.addEventListener('click', () => {
    hasSavedCurrentRun = true;
    goRankForm.classList.add('hidden');
    goSaveStatus.textContent = 'Pontuação não registrada no ranking.';
    goSaveStatus.classList.remove('hidden');
  });

  // Unified pointer aiming & dropping (touch + mouse)
  canvas.addEventListener('pointerdown', (e) => {
    if (!canAcceptBoardInput() || !physics) return;
    e.preventDefault();
    soundEngine.unlock();
    activePointerId = e.pointerId;
    try {
      canvas.setPointerCapture(e.pointerId);
    } catch {
      // Ignore if pointer capture is unavailable
    }
    physics.setAimX(clientToArenaX(e.clientX));
  });

  canvas.addEventListener('pointermove', (e) => {
    if (!canAcceptBoardInput() || !physics) return;
    if (e.pointerType === 'mouse' || activePointerId === e.pointerId) {
      physics.setAimX(clientToArenaX(e.clientX));
    }
  });

  canvas.addEventListener('pointerup', (e) => {
    if (activePointerId !== e.pointerId) return;
    activePointerId = null;
    if (!canAcceptBoardInput() || !physics) return;
    physics.setAimX(clientToArenaX(e.clientX));
    if (physics.dropCurrent()) {
      soundEngine.playDrop();
    }
  });

  canvas.addEventListener('pointercancel', (e) => {
    if (activePointerId === e.pointerId) {
      activePointerId = null;
    }
  });

  // Keyboard support for desktop
  window.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') {
      closeGuideModal();
      closeLevelsModal();
      closeAuthModal();
      closeReportModal();
      closeWelcomeReportModal();
      confirmOverlay.classList.add('hidden');
      return;
    }

    if (
      document.activeElement === goPlayerName ||
      !authModal.classList.contains('hidden') ||
      !reportModal.classList.contains('hidden')
    ) {
      return;
    }

    if (!canAcceptBoardInput() || !physics) {
      if (
        activeTab === 'game' &&
        (e.key === ' ' || e.key === 'Enter') &&
        !gameoverOverlay.classList.contains('hidden')
      ) {
        e.preventDefault();
        restartGame();
      }
      return;
    }

    if (e.key === 'ArrowLeft' || e.key === 'a' || e.key === 'A') {
      keysHeld.add('left');
      e.preventDefault();
    } else if (e.key === 'ArrowRight' || e.key === 'd' || e.key === 'D') {
      keysHeld.add('right');
      e.preventDefault();
    } else if (e.key === ' ' || e.key === 'Enter' || e.key === 'ArrowDown') {
      e.preventDefault();
      soundEngine.unlock();
      if (physics.dropCurrent()) {
        soundEngine.playDrop();
      }
    }
  });

  window.addEventListener('keyup', (e) => {
    if (e.key === 'ArrowLeft' || e.key === 'a' || e.key === 'A') {
      keysHeld.delete('left');
    } else if (e.key === 'ArrowRight' || e.key === 'd' || e.key === 'D') {
      keysHeld.delete('right');
    }
  });

  btnSound.addEventListener('click', () => {
    progress.muted = !progress.muted;
    saveProgress(progress);
    updateSoundUi();
    if (!progress.muted) {
      soundEngine.unlock();
      soundEngine.playDrop();
    }
  });

  btnToggleHaptics.addEventListener('click', () => {
    progress.hapticsEnabled = !progress.hapticsEnabled;
    saveProgress(progress);
    updateSoundUi();
    if (progress.hapticsEnabled) {
      soundEngine.vibrate(18);
    }
  });

  btnGuide.addEventListener('click', openGuideModal);
  btnCloseGuide.addEventListener('click', closeGuideModal);
  guideModal.addEventListener('click', (e) => {
    if (e.target === guideModal) closeGuideModal();
  });

  btnReport.addEventListener('click', openReportModal);
  btnCloseReport.addEventListener('click', closeReportModal);
  reportModal.addEventListener('click', (e) => {
    if (e.target === reportModal) closeReportModal();
  });
  btnWelcomeDismiss.addEventListener('click', closeWelcomeReportModal);
  btnWelcomeOpenReport.addEventListener('click', () => {
    closeWelcomeReportModal();
    openReportModal();
  });
  welcomeReportModal.addEventListener('click', (e) => {
    if (e.target === welcomeReportModal) closeWelcomeReportModal();
  });
  reportImageInput.addEventListener('change', () => {
    const file = reportImageInput.files?.[0];
    if (file) {
      void attachReportImageFile(file);
    }
  });
  btnReportRemoveImg.addEventListener('click', clearReportImage);
  reportModal.addEventListener('paste', (e) => {
    const items = e.clipboardData?.items;
    if (!items) return;
    for (const item of items) {
      if (item.type.startsWith('image/')) {
        const file = item.getAsFile();
        if (file) {
          e.preventDefault();
          void attachReportImageFile(file);
          break;
        }
      }
    }
  });
  reportForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    const message = reportMessage.value.trim();
    if (!message) {
      setReportStatus('Escreva a descrição do bug ou sugestão.', 'error');
      return;
    }

    btnReportSubmit.disabled = true;
    btnReportSubmit.textContent = 'ENVIANDO...';
    setReportStatus('', 'clear');

    const modeLabel =
      gameMode === 'levels' && physics?.level ? `Fase ${physics.level.id}` : 'Infinito';
    const scoreLabel = physics ? `${physics.score} pts` : '0 pts';
    const context = `${modeLabel} • ${scoreLabel} • ${window.innerWidth}x${window.innerHeight}`;

    try {
      const res = await fetch('/api/report', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          author: reportAuthor.value.trim(),
          message,
          context,
          imageDataUrl: reportImageDataUrl ?? undefined,
        }),
      });
      const data = (await res.json().catch(() => ({}))) as { ok?: boolean; error?: string };
      if (!res.ok || !data.ok) {
        throw new Error(data.error || 'Não foi possível enviar sua mensagem.');
      }

      reportMessage.value = '';
      clearReportImage();
      setReportStatus('Recebido! Jim Carter já levou sua mensagem para nossa equipe.', 'ok');
      showToast('MENSAGEM ENVIADA COM SUCESSO!', 2400);
    } catch (err) {
      setReportStatus(err instanceof Error ? err.message : 'Erro ao enviar mensagem.', 'error');
    } finally {
      btnReportSubmit.disabled = false;
      btnReportSubmit.textContent = 'ENVIAR';
    }
  });

  btnAuth.addEventListener('click', openAuthModal);
  btnCloseAuth.addEventListener('click', closeAuthModal);
  authModal.addEventListener('click', (e) => {
    if (e.target === authModal) closeAuthModal();
  });
  btnAuthTabLogin.addEventListener('click', () => setAuthFormMode('login'));
  btnAuthTabSignup.addEventListener('click', () => setAuthFormMode('signup'));
  btnGoogleLogin.addEventListener('click', () => {
    setAuthStatus('', 'clear');
    signInWithGoogle();
  });

  authForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    const email = authEmailInput.value.trim();
    const password = authPasswordInput.value;
    if (!email || !password) return;

    btnAuthSubmit.disabled = true;
    btnAuthSubmit.textContent = authFormMode === 'login' ? 'ENTRANDO...' : 'CRIANDO...';
    setAuthStatus('', 'clear');

    try {
      if (authFormMode === 'login') {
        await signInWithPassword(email, password);
        authPasswordInput.value = '';
        closeAuthModal();
      } else {
        const result = await signUpWithPassword(email, password, authNameInput.value);
        authPasswordInput.value = '';
        if (result.needsEmailConfirmation) {
          setAuthStatus(
            'Conta criada! Verifique seu e-mail para confirmar o cadastro e depois faça login.',
            'ok'
          );
          setAuthFormMode('login');
        } else {
          closeAuthModal();
        }
      }
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Erro ao autenticar.';
      setAuthStatus(msg, 'error');
    } finally {
      btnAuthSubmit.disabled = false;
      btnAuthSubmit.textContent = authFormMode === 'login' ? 'ENTRAR' : 'CRIAR CONTA';
    }
  });

  btnAuthLogout.addEventListener('click', async () => {
    btnAuthLogout.disabled = true;
    await signOut();
    btnAuthLogout.disabled = false;
    closeAuthModal();
  });

  btnRestart.addEventListener('click', () => {
    if (activeTab !== 'game') {
      switchTab('game');
    }
    if (!physics) return;
    if (physics.entities.size >= 4 && !physics.isGameOver) {
      confirmOverlay.classList.remove('hidden');
    } else {
      restartGame();
    }
  });

  btnConfirmCancel.addEventListener('click', () => {
    confirmOverlay.classList.add('hidden');
  });

  btnConfirmOk.addEventListener('click', restartGame);
  btnPlayAgain.addEventListener('click', restartGame);

  btnModeInfinite.addEventListener('click', () => switchGameMode('infinite'));
  btnModeLevels.addEventListener('click', () => switchGameMode('levels'));
  btnOpenLevels.addEventListener('click', openLevelsModal);
  btnCloseLevels.addEventListener('click', closeLevelsModal);
  levelsModal.addEventListener('click', (e) => {
    if (e.target === levelsModal) closeLevelsModal();
  });

  btnNextLevel.addEventListener('click', () => {
    if (physics?.level && physics.level.id < LEVELS.length) {
      startLevel(physics.level.id + 1);
    }
  });
  btnRetryLevel.addEventListener('click', () => {
    if (physics?.level) {
      startLevel(physics.level.id);
    }
  });
  btnResultMap.addEventListener('click', () => {
    levelResultOverlay.classList.add('hidden');
    openLevelsModal();
  });
}

async function init(): Promise<void> {
  reportJimImg.src = jimCarterUrl;
  welcomeJimImg.src = jimCarterUrl;
  syncHeaderModePill();
  onAuthChange(applyAuthStateToApp);
  void initAuth().then((state) => {
    if (state.oauthError) {
      openAuthModal();
      setAuthStatus(state.oauthError, 'error');
    }
  });

  updateSoundUi();
  resizeStage();
  bindEvents();

  try {
    applySelectedHelmets(progress.selectedVariants);
    const [loadedHelmets, loadedKenney] = await Promise.all([
      preloadHelmetSprites(),
      preloadKenneySprites(),
    ]);
    sprites = loadedHelmets;
    kenneySprites = loadedKenney;
    physics = new SuikaPhysics(
      {
        onMerge: handleMerge,
        onBounce: (ev) => soundEngine.playBounce(ev.intensity),
        onUnfreeze: (x, y) => {
          renderer.spawnUnfreezeFX(x, y);
          soundEngine.playMerge(3, 1);
        },
        onAutoDrop: () => soundEngine.playDrop(),
        onStateChange: syncHud,
        onGameOver: handleGameOver,
        onLevelComplete: handleLevelComplete,
      },
      progress.unlockedTiers
    );

    syncHud();
    loadingOverlay.classList.add('hidden');
    welcomeReportModal.classList.remove('hidden');

    let lastTime = performance.now();
    const tick = (now: number) => {
      const deltaMs = now - lastTime;
      lastTime = now;
      const dtSec = Math.min(0.05, deltaMs / 1000);

      if (physics && sprites && activeTab === 'game') {
        if (canAcceptBoardInput()) {
          const moveSpeed = 290;
          if (keysHeld.has('left')) physics.setAimX(physics.aimX - moveSpeed * dtSec);
          if (keysHeld.has('right')) physics.setAimX(physics.aimX + moveSpeed * dtSec);
        }

        const { dangerFraction } = physics.step(deltaMs);
        if (gameMode === 'levels') {
          updatePhaseTimers();
        }
        if (dangerFraction > 0.35 && !physics.isGameOver && !physics.levelFinished) {
          soundEngine.playDangerPulse();
        }
        renderer.updateEffects(dtSec);
        renderer.render(
          ctx,
          canvasCssW,
          canvasCssH,
          dpr,
          physics,
          sprites,
          kenneySprites,
          dangerFraction,
          now / 1000
        );
      }

      requestAnimationFrame(tick);
    };

    requestAnimationFrame(tick);
  } catch (err) {
    loadingOverlay.innerHTML = `
      <div class="overlay-card">
        <h2 style="color:#ff2e43;margin:0 0 8px;">Erro ao carregar</h2>
        <p style="margin:0;font-size:0.85rem;color:#cbd5f5;">${err instanceof Error ? err.message : 'Tente recarregar a página.'}</p>
      </div>
    `;
  }
}

void init();
