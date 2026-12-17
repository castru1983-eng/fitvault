(() => {
  'use strict';

  const STORAGE_KEY = 'fitvault_data_v1';
  const SYNC_STORAGE_KEY = 'fitvault_sync_v1';
  const GIST_FILENAME = 'fitvault-data.json';

  const BODY_PARTS = [
    '胸',
    '背',
    '腿',
    '肩',
    '手臂',
    '核心',
    '全身/有氧',
    '伸展/恢復'
  ];

  const DANCE_STYLES = [
    'K-Pop',
    'Hip-Hop',
    'Choreography 排舞',
    '基本功 / 律動',
    'Popping',
    'Locking',
    'Waacking',
    'Jazz / Heels',
    'House',
    'Breaking',
    '其他'
  ];

  const DAYS = [
    { key: 'mon', name: '週一' },
    { key: 'tue', name: '週二' },
    { key: 'wed', name: '週三' },
    { key: 'thu', name: '週四' },
    { key: 'fri', name: '週五' },
    { key: 'sat', name: '週六' },
    { key: 'sun', name: '週日' }
  ];

  const DEMO_VIDEOS = [
    {
      id: 'demo-1',
      url: 'https://www.youtube.com/watch?v=IODxDxX7oi4',
      title: '標準伏地挺身與胸肌發力技巧',
      channel: 'Calisthenicmovement',
      parts: ['胸', '手臂'],
      equipment: '徒手',
      notes: '手肘不要外張超過 45 度，核心全程收緊。',
      createdAt: Date.now() - 600000
    },
    {
      id: 'demo-2',
      url: 'https://www.youtube.com/watch?v=eGo4IYlbE5g',
      title: '完美引體向上 / 背部下拉動作解析',
      channel: 'Jeff Nippard',
      parts: ['背', '手臂'],
      equipment: '單槓/雙槓',
      notes: '先做肩胛骨下沉再拉起，避免斜方肌過度代償。',
      createdAt: Date.now() - 500000
    },
    {
      id: 'demo-3',
      url: 'https://www.youtube.com/watch?v=ultWZbUMPL8',
      title: '深蹲與下肢訓練常見錯誤修正',
      channel: 'Squat University',
      parts: ['腿', '核心'],
      equipment: '槓鈴',
      notes: '重心平均踩在腳掌，膝蓋順著腳尖方向推出。',
      createdAt: Date.now() - 400000
    },
    {
      id: 'demo-4',
      url: 'https://www.youtube.com/watch?v=2yjwXTZQDDI',
      title: '啞鈴肩推與側平舉：打造立體肩膀',
      channel: 'Peeta 葛格',
      parts: ['肩'],
      equipment: '啞鈴',
      notes: '側平舉時手肘微彎、小拇指不要刻意高過大拇指。',
      createdAt: Date.now() - 300000
    },
    {
      id: 'demo-5',
      url: 'https://www.youtube.com/watch?v=DHD1-2P94DI',
      title: '10 分鐘核心穩定與腹肌訓練',
      channel: 'FitnessBlender',
      parts: ['核心', '全身/有氧'],
      equipment: '瑜珈墊',
      notes: '下背貼緊地面，呼吸配合發力吐氣。',
      createdAt: Date.now() - 200000
    },
    {
      id: 'demo-6',
      url: 'https://www.youtube.com/watch?v=g_tea8ZNk5A',
      title: '練後全身伸展與髖關節放鬆流程',
      channel: 'Mady Morrison',
      parts: ['伸展/恢復'],
      equipment: '瑜珈墊',
      notes: '每個動作停留 30-45 秒，保持深呼吸。',
      createdAt: Date.now() - 100000
    }
  ];

  // App State
  let state = {
    videos: [],
    danceVideos: [],
    plan: {},
    settings: {
      daysPerWeek: 4,
      splitStyle: 'balanced',
      focusPart: '胸'
    },
    updatedAt: 0
  };

  let syncConfig = {
    token: '',
    gistId: '',
    autoSync: true,
    lastSyncedAt: 0
  };

  let syncInProgress = false;
  let autoPushTimer = null;
  let currentTab = 'library';

  let activePartFilter = 'all';
  let activePlatformFilter = 'all';
  let activeChannelFilter = 'all';
  let searchQuery = '';

  let activeDanceStyleFilter = 'all';
  let activeDancePlatformFilter = 'all';
  let activeDanceChannelFilter = 'all';
  let danceSearchQuery = '';

  // DOM References
  const els = {
    navBtns: document.querySelectorAll('.nav-btn, .mobile-nav-btn'),
    tabPanels: document.querySelectorAll('.tab-panel'),
    headerAddBtn: document.getElementById('headerAddBtn'),
    emptyAddBtn: document.getElementById('emptyAddBtn'),
    searchInput: document.getElementById('searchInput'),
    platformFilter: document.getElementById('platformFilter'),
    channelFilter: document.getElementById('channelFilter'),
    libraryCount: document.getElementById('libraryCount'),
    bodyPartChips: document.getElementById('bodyPartChips'),
    videoGrid: document.getElementById('videoGrid'),
    emptyLibraryState: document.getElementById('emptyLibraryState'),

    // Dance
    danceSearchInput: document.getElementById('danceSearchInput'),
    dancePlatformFilter: document.getElementById('dancePlatformFilter'),
    danceChannelFilter: document.getElementById('danceChannelFilter'),
    danceCount: document.getElementById('danceCount'),
    danceStyleChips: document.getElementById('danceStyleChips'),
    danceGrid: document.getElementById('danceGrid'),
    emptyDanceState: document.getElementById('emptyDanceState'),
    emptyDanceAddBtn: document.getElementById('emptyDanceAddBtn'),

    // Planner
    daysPerWeek: document.getElementById('daysPerWeek'),
    splitStyle: document.getElementById('splitStyle'),
    focusPartGroup: document.getElementById('focusPartGroup'),
    focusPart: document.getElementById('focusPart'),
    generatePlanBtn: document.getElementById('generatePlanBtn'),
    resetChecksBtn: document.getElementById('resetChecksBtn'),
    weekProgressPill: document.getElementById('weekProgressPill'),
    weekScheduleGrid: document.getElementById('weekScheduleGrid'),

    // Sync
    syncStatusBadge: document.getElementById('syncStatusBadge'),
    syncStatusText: document.getElementById('syncStatusText'),
    cloudLastSync: document.getElementById('cloudLastSync'),
    copyPairLinkBtn: document.getElementById('copyPairLinkBtn'),
    gistTokenInput: document.getElementById('gistTokenInput'),
    toggleTokenBtn: document.getElementById('toggleTokenBtn'),
    gistIdInput: document.getElementById('gistIdInput'),
    autoSyncCheck: document.getElementById('autoSyncCheck'),
    syncNowBtn: document.getElementById('syncNowBtn'),
    forcePushBtn: document.getElementById('forcePushBtn'),
    forcePullBtn: document.getElementById('forcePullBtn'),
    viewHistoryBtn: document.getElementById('viewHistoryBtn'),
    gistHistoryBox: document.getElementById('gistHistoryBox'),
    disconnectCloudBtn: document.getElementById('disconnectCloudBtn'),
    syncStats: document.getElementById('syncStats'),
    copyBackupBtn: document.getElementById('copyBackupBtn'),
    downloadJsonBtn: document.getElementById('downloadJsonBtn'),
    importTextArea: document.getElementById('importTextArea'),
    importTextBtn: document.getElementById('importTextBtn'),
    importFileInput: document.getElementById('importFileInput'),
    loadDemoBtn: document.getElementById('loadDemoBtn'),
    clearAllBtn: document.getElementById('clearAllBtn'),

    // Video Modal
    videoModal: document.getElementById('videoModal'),
    videoModalTitle: document.getElementById('videoModalTitle'),
    videoForm: document.getElementById('videoForm'),
    videoId: document.getElementById('videoId'),
    videoUrl: document.getElementById('videoUrl'),
    fetchMetaBtn: document.getElementById('fetchMetaBtn'),
    fetchStatus: document.getElementById('fetchStatus'),
    videoTitle: document.getElementById('videoTitle'),
    videoChannel: document.getElementById('videoChannel'),
    channelDatalist: document.getElementById('channelDatalist'),
    modalBodyParts: document.getElementById('modalBodyParts'),
    videoEquipment: document.getElementById('videoEquipment'),
    videoCoverData: document.getElementById('videoCoverData'),
    videoCoverInput: document.getElementById('videoCoverInput'),
    videoCoverScreenBtn: document.getElementById('videoCoverScreenBtn'),
    videoCoverPasteBtn: document.getElementById('videoCoverPasteBtn'),
    videoCoverClearBtn: document.getElementById('videoCoverClearBtn'),
    videoCoverPreviewWrap: document.getElementById('videoCoverPreviewWrap'),
    videoCoverPreview: document.getElementById('videoCoverPreview'),
    videoNotes: document.getElementById('videoNotes'),

    // Dance Modal
    danceModal: document.getElementById('danceModal'),
    danceModalTitle: document.getElementById('danceModalTitle'),
    danceForm: document.getElementById('danceForm'),
    danceId: document.getElementById('danceId'),
    danceUrl: document.getElementById('danceUrl'),
    danceFetchMetaBtn: document.getElementById('danceFetchMetaBtn'),
    danceFetchStatus: document.getElementById('danceFetchStatus'),
    danceTitle: document.getElementById('danceTitle'),
    danceChannel: document.getElementById('danceChannel'),
    danceChannelDatalist: document.getElementById('danceChannelDatalist'),
    modalDanceStyles: document.getElementById('modalDanceStyles'),
    danceSong: document.getElementById('danceSong'),
    danceCoverData: document.getElementById('danceCoverData'),
    danceCoverInput: document.getElementById('danceCoverInput'),
    danceCoverScreenBtn: document.getElementById('danceCoverScreenBtn'),
    danceCoverPasteBtn: document.getElementById('danceCoverPasteBtn'),
    danceCoverClearBtn: document.getElementById('danceCoverClearBtn'),
    danceCoverPreviewWrap: document.getElementById('danceCoverPreviewWrap'),
    danceCoverPreview: document.getElementById('danceCoverPreview'),
    danceNotes: document.getElementById('danceNotes'),

    // Day Modal
    dayModal: document.getElementById('dayModal'),
    dayModalTitle: document.getElementById('dayModalTitle'),
    editDayKey: document.getElementById('editDayKey'),
    dayLabelInput: document.getElementById('dayLabelInput'),
    dayIsRest: document.getElementById('dayIsRest'),
    dayVideosPickerSection: document.getElementById('dayVideosPickerSection'),
    pickerPartFilter: document.getElementById('pickerPartFilter'),
    dayVideoPickerList: document.getElementById('dayVideoPickerList'),
    saveDayBtn: document.getElementById('saveDayBtn'),

    toast: document.getElementById('toast')
  };

  let toastTimer = null;
  let dayModalSelectedIds = new Set();

  // ---------- Utilities ----------
  function showToast(msg) {
    els.toast.textContent = msg;
    els.toast.classList.remove('hidden');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => {
      els.toast.classList.add('hidden');
    }, 2600);
  }

  function uid() {
    return 'v-' + Date.now().toString(36) + '-' + Math.random().toString(36).slice(2, 7);
  }

  function extractYouTubeId(url) {
    if (!url) return null;
    try {
      const u = new URL(url);
      if (u.hostname.includes('youtu.be')) {
        return u.pathname.slice(1).split('/')[0] || null;
      }
      if (u.hostname.includes('youtube.com')) {
        if (u.searchParams.get('v')) return u.searchParams.get('v');
        const parts = u.pathname.split('/').filter(Boolean);
        if (parts[0] === 'shorts' || parts[0] === 'embed' || parts[0] === 'live') {
          return parts[1] || null;
        }
      }
    } catch {
      return null;
    }
    return null;
  }

  function getYouTubeThumb(url) {
    const id = extractYouTubeId(url);
    return id ? `https://img.youtube.com/vi/${id}/hqdefault.jpg` : null;
  }

  function drawScaledCanvas(sourceEl, srcWidth, srcHeight, maxWidth = 480, quality = 0.72) {
    const scale = srcWidth > maxWidth ? maxWidth / srcWidth : 1;
    const w = Math.max(1, Math.round(srcWidth * scale));
    const h = Math.max(1, Math.round(srcHeight * scale));
    const canvas = document.createElement('canvas');
    canvas.width = w;
    canvas.height = h;
    const ctx = canvas.getContext('2d');
    ctx.drawImage(sourceEl, 0, 0, w, h);
    return canvas.toDataURL('image/jpeg', quality);
  }

  function compressImageToDataUrl(file, maxWidth = 480, quality = 0.72) {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onerror = () => reject(new Error('讀取圖片失敗'));
      reader.onload = ev => {
        const img = new Image();
        img.onerror = () => reject(new Error('圖片格式不支援'));
        img.onload = () => {
          resolve(drawScaledCanvas(img, img.width, img.height, maxWidth, quality));
        };
        img.src = ev.target.result;
      };
      reader.readAsDataURL(file);
    });
  }

  async function captureScreenFrame() {
    if (!navigator.mediaDevices || typeof navigator.mediaDevices.getDisplayMedia !== 'function') {
      throw new Error('此裝置瀏覽器不支援螢幕擷取，請先截圖後點「選擇照片」或「貼上截圖」');
    }
    const stream = await navigator.mediaDevices.getDisplayMedia({
      video: { cursor: 'never' },
      audio: false
    });
    try {
      const video = document.createElement('video');
      video.srcObject = stream;
      video.muted = true;
      await video.play();
      // Wait briefly for the first rendered frame
      await new Promise(r => setTimeout(r, 150));
      if (!video.videoWidth || !video.videoHeight) {
        throw new Error('無法取得畫面內容');
      }
      return drawScaledCanvas(video, video.videoWidth, video.videoHeight);
    } finally {
      stream.getTracks().forEach(track => track.stop());
    }
  }

  async function readClipboardImageBlob() {
    if (!navigator.clipboard || typeof navigator.clipboard.read !== 'function') {
      throw new Error('請直接按 Ctrl+V 貼上截圖，或點「選擇照片」上傳');
    }
    const items = await navigator.clipboard.read();
    for (const item of items) {
      const imgType = item.types.find(t => t.startsWith('image/'));
      if (imgType) {
        return item.getType(imgType);
      }
    }
    throw new Error('剪貼簿中沒有圖片，請先截圖或複製圖片');
  }

  function setCoverPreview(prefix, dataUrl) {
    const dataEl = els[`${prefix}CoverData`];
    const clearBtn = els[`${prefix}CoverClearBtn`];
    const wrap = els[`${prefix}CoverPreviewWrap`];
    const img = els[`${prefix}CoverPreview`];
    dataEl.value = dataUrl || '';
    if (dataUrl) {
      img.src = dataUrl;
      wrap.classList.remove('hidden');
      clearBtn.classList.remove('hidden');
    } else {
      img.removeAttribute('src');
      wrap.classList.add('hidden');
      clearBtn.classList.add('hidden');
    }
  }

  function bindCoverUploader(prefix) {
    const fileInput = els[`${prefix}CoverInput`];
    const screenBtn = els[`${prefix}CoverScreenBtn`];
    const pasteBtn = els[`${prefix}CoverPasteBtn`];
    const clearBtn = els[`${prefix}CoverClearBtn`];
    const modalEl = els[`${prefix}Modal`];

    fileInput.addEventListener('change', async e => {
      const file = e.target.files?.[0];
      if (!file) return;
      try {
        const dataUrl = await compressImageToDataUrl(file);
        setCoverPreview(prefix, dataUrl);
        showToast('📷 已載入封面照片（已自動壓縮以利同步）');
      } catch (err) {
        showToast(`❌ ${err.message}`);
      } finally {
        fileInput.value = '';
      }
    });

    screenBtn.addEventListener('click', async () => {
      try {
        const dataUrl = await captureScreenFrame();
        setCoverPreview(prefix, dataUrl);
        showToast('🖥️ 已擷取畫面作為封面！');
      } catch (err) {
        if (err && err.name === 'NotAllowedError') return;
        showToast(`⚠️ ${err.message || '擷取畫面失敗'}`);
      }
    });

    pasteBtn.addEventListener('click', async () => {
      try {
        const blob = await readClipboardImageBlob();
        const dataUrl = await compressImageToDataUrl(blob);
        setCoverPreview(prefix, dataUrl);
        showToast('📋 已貼上截圖作為封面！');
      } catch (err) {
        showToast(`⚠️ ${err.message || '貼上失敗'}`);
      }
    });

    modalEl.addEventListener('paste', async e => {
      const items = Array.from(e.clipboardData?.items || []);
      const imgItem = items.find(it => it.type && it.type.startsWith('image/'));
      if (!imgItem) return;
      const file = imgItem.getAsFile();
      if (!file) return;
      e.preventDefault();
      try {
        const dataUrl = await compressImageToDataUrl(file);
        setCoverPreview(prefix, dataUrl);
        showToast('📋 已貼上截圖作為封面！');
      } catch (err) {
        showToast(`❌ ${err.message}`);
      }
    });

    clearBtn.addEventListener('click', () => setCoverPreview(prefix, ''));
  }

  function detectPlatform(url) {
    const empty = { key: 'other', label: '網頁連結', icon: '🔗', subLabel: '健身教學連結', inferredAuthor: '' };
    if (!url) return empty;
    try {
      const u = new URL(url);
      const host = u.hostname.toLowerCase();
      const parts = u.pathname.split('/').filter(Boolean);

      if (host.includes('youtube.com') || host.includes('youtu.be')) {
        const isShorts = parts[0] === 'shorts';
        return {
          key: 'youtube',
          label: isShorts ? 'YouTube Shorts' : 'YouTube',
          icon: '▶️',
          subLabel: isShorts ? 'YouTube Shorts' : 'YouTube 影片',
          inferredAuthor: ''
        };
      }

      if (host.includes('instagram.com') || host.includes('instagr.am')) {
        const reserved = new Set(['p', 'reel', 'reels', 'tv', 'stories', 'explore', 'share', 'accounts']);
        let subLabel = 'Instagram 貼文';
        if (parts[0] === 'reel' || parts[0] === 'reels' || parts[1] === 'reel') subLabel = 'Instagram Reels';
        const author = parts[0] && !reserved.has(parts[0].toLowerCase()) ? `@${parts[0]}` : '';
        return {
          key: 'instagram',
          label: 'Instagram',
          icon: '📸',
          subLabel,
          inferredAuthor: author
        };
      }

      if (host.includes('facebook.com') || host.includes('fb.watch') || host.includes('fb.com')) {
        const reserved = new Set(['watch', 'reel', 'share', 'groups', 'events', 'photo', 'permalink.php', 'story.php', 'video.php']);
        let subLabel = 'Facebook 貼文';
        if (parts[0] === 'reel' || parts[1] === 'reel') subLabel = 'Facebook Reels';
        else if (host.includes('fb.watch') || parts.includes('videos') || parts[0] === 'watch') subLabel = 'Facebook 影片';
        const author = parts[0] && !reserved.has(parts[0].toLowerCase()) && !parts[0].endsWith('.php') ? parts[0] : '';
        return {
          key: 'facebook',
          label: 'Facebook',
          icon: '📘',
          subLabel,
          inferredAuthor: author
        };
      }

      if (host.includes('tiktok.com')) {
        const author = parts[0] && parts[0].startsWith('@') ? parts[0] : '';
        return {
          key: 'tiktok',
          label: 'TikTok',
          icon: '🎵',
          subLabel: 'TikTok 短影片',
          inferredAuthor: author
        };
      }

      if (host.includes('threads.net') || host.includes('threads.com')) {
        const author = parts[0] && parts[0].startsWith('@') ? parts[0] : '';
        return {
          key: 'threads',
          label: 'Threads',
          icon: '🧵',
          subLabel: 'Threads 貼文',
          inferredAuthor: author
        };
      }

      return { ...empty, subLabel: host.replace(/^www\./, '') };
    } catch {
      return empty;
    }
  }

  function escapeHtml(str) {
    return String(str ?? '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  // ---------- Persistence ----------
  function createEmptyPlan() {
    const plan = {};
    DAYS.forEach(d => {
      plan[d.key] = {
        label: '尚未排課',
        isRest: false,
        targetParts: [],
        videoIds: [],
        done: false
      };
    });
    return plan;
  }

  function loadState() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) {
        state.videos = [...DEMO_VIDEOS];
        state.danceVideos = [];
        state.plan = generateWeeklyPlanData(4, 'balanced', '胸', state.videos);
        state.updatedAt = 0;
        state.isDefaultDemo = true;
        saveState({ skipCloud: true, preserveTimestamp: true });
        return;
      }
      const parsed = JSON.parse(raw);
      state.videos = Array.isArray(parsed.videos) ? parsed.videos.filter(v => v && typeof v === 'object') : [];
      state.danceVideos = Array.isArray(parsed.danceVideos) ? parsed.danceVideos.filter(v => v && typeof v === 'object') : [];
      state.plan = parsed.plan && typeof parsed.plan === 'object' ? parsed.plan : createEmptyPlan();
      state.settings = {
        daysPerWeek: Number(parsed.settings?.daysPerWeek) || 4,
        splitStyle: parsed.settings?.splitStyle || 'balanced',
        focusPart: parsed.settings?.focusPart || '胸'
      };
      state.updatedAt = Number(parsed.updatedAt) || 0;
      state.isDefaultDemo = Boolean(parsed.isDefaultDemo);
      DAYS.forEach(d => {
        if (!state.plan[d.key]) {
          state.plan[d.key] = { label: '休息日', isRest: true, targetParts: [], videoIds: [], done: false };
        }
      });
    } catch {
      state.videos = [...DEMO_VIDEOS];
      state.plan = generateWeeklyPlanData(4, 'balanced', '胸', state.videos);
      state.updatedAt = 0;
      state.isDefaultDemo = true;
    }
  }

  function loadSyncConfig() {
    try {
      const raw = localStorage.getItem(SYNC_STORAGE_KEY);
      if (!raw) return;
      const parsed = JSON.parse(raw);
      syncConfig = {
        token: parsed.token || '',
        gistId: parsed.gistId || '',
        autoSync: parsed.autoSync !== false,
        lastSyncedAt: Number(parsed.lastSyncedAt) || 0
      };
    } catch {
      // ignore
    }
  }

  function saveSyncConfig() {
    localStorage.setItem(SYNC_STORAGE_KEY, JSON.stringify(syncConfig));
  }

  function isCloudConfigured() {
    return Boolean(syncConfig.token && syncConfig.gistId);
  }

  function saveState(options = {}) {
    if (!options.preserveTimestamp) {
      state.updatedAt = Date.now();
      state.isDefaultDemo = false;
    }
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    if (!options.skipCloud && isCloudConfigured() && syncConfig.autoSync) {
      scheduleAutoPush();
    }
  }

  // ---------- Navigation ----------
  function switchTab(tabName) {
    currentTab = tabName;
    els.navBtns.forEach(btn => {
      btn.classList.toggle('active', btn.dataset.tab === tabName);
    });
    els.tabPanels.forEach(panel => {
      panel.classList.toggle('active', panel.id === `tab-${tabName}`);
    });
    els.headerAddBtn.innerHTML = tabName === 'dance'
      ? '<span>＋</span> 新增跳舞'
      : '<span>＋</span> 新增連結';
    if (tabName === 'sync') renderSyncStats();
    if (tabName === 'planner') renderPlanner();
    if (tabName === 'dance') renderDanceLibrary();
  }

  // ---------- Library Rendering & Filtering ----------
  function getUniqueChannels() {
    const set = new Set();
    state.videos.forEach(v => {
      if (v.channel && v.channel.trim()) set.add(v.channel.trim());
    });
    return Array.from(set).sort((a, b) => a.localeCompare(b, 'zh-Hant'));
  }

  function renderFilterControls() {
    // Body Part Chips
    const counts = { all: state.videos.length };
    BODY_PARTS.forEach(p => (counts[p] = 0));
    state.videos.forEach(v => {
      (v.parts || []).forEach(p => {
        if (counts[p] !== undefined) counts[p] += 1;
      });
    });

    const starredCount = state.videos.filter(v => v.starred).length;
    const chips = [
      `<button class="chip ${activePartFilter === 'all' ? 'active' : ''}" data-part="all">全部 (${counts.all})</button>`,
      `<button class="chip chip-star ${activePartFilter === 'starred' ? 'active' : ''}" data-part="starred">⭐ 精選 (${starredCount})</button>`,
      ...BODY_PARTS.map(p => {
        const active = activePartFilter === p ? 'active' : '';
        return `<button class="chip ${active}" data-part="${escapeHtml(p)}">${escapeHtml(p)} (${counts[p]})</button>`;
      })
    ];
    els.bodyPartChips.innerHTML = chips.join('');

    // Channel Filter Select + Datalist
    const channels = getUniqueChannels();
    if (activeChannelFilter !== 'all' && !channels.includes(activeChannelFilter)) {
      activeChannelFilter = 'all';
    }
    els.channelFilter.innerHTML = [
      `<option value="all">全部頻道 (${channels.length})</option>`,
      ...channels.map(ch => `<option value="${escapeHtml(ch)}">${escapeHtml(ch)}</option>`)
    ].join('');
    els.channelFilter.value = activeChannelFilter;

    if (els.channelDatalist) {
      els.channelDatalist.innerHTML = channels
        .map(ch => `<option value="${escapeHtml(ch)}">`)
        .join('');
    }
  }

  function getFilteredVideos() {
    const q = searchQuery.trim().toLowerCase();
    return state.videos.filter(v => {
      const plat = detectPlatform(v.url);
      if (activePlatformFilter !== 'all') {
        if (activePlatformFilter === 'other') {
          if (['youtube', 'instagram', 'facebook'].includes(plat.key)) return false;
        } else if (plat.key !== activePlatformFilter) {
          return false;
        }
      }
      if (activePartFilter === 'starred') {
        if (!v.starred) return false;
      } else if (activePartFilter !== 'all' && !(v.parts || []).includes(activePartFilter)) {
        return false;
      }
      if (activeChannelFilter !== 'all' && v.channel !== activeChannelFilter) {
        return false;
      }
      if (q) {
        const platAlias = plat.key === 'instagram' ? 'ig instagram' : plat.key === 'facebook' ? 'fb facebook' : plat.label;
        const hay = `${v.title} ${v.channel} ${v.equipment || ''} ${v.notes || ''} ${(v.parts || []).join(' ')} ${platAlias}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }

  function renderLibrary() {
    renderFilterControls();
    const list = getFilteredVideos();
    els.libraryCount.textContent = `${list.length} 部影片`;

    if (list.length === 0) {
      els.videoGrid.innerHTML = '';
      els.emptyLibraryState.classList.remove('hidden');
      return;
    }
    els.emptyLibraryState.classList.add('hidden');

    els.videoGrid.innerHTML = list.map(v => {
      const plat = detectPlatform(v.url);
      const thumb = v.cover || getYouTubeThumb(v.url);
      const thumbHtml = thumb
        ? `<img src="${escapeHtml(thumb)}" alt="${escapeHtml(v.title)}" loading="lazy"><span class="platform-corner-badge">${plat.icon} ${escapeHtml(plat.label)}</span>`
        : `<div class="video-thumb-placeholder platform-${escapeHtml(plat.key)}"><span>${plat.icon}</span><div>${escapeHtml(plat.subLabel)}</div></div>`;

      const equipmentBadge = v.equipment ? `<span class="thumb-badge">🏋️ ${escapeHtml(v.equipment)}</span>` : '';
      const partTags = (v.parts || []).map(p => `<span class="part-tag">${escapeHtml(p)}</span>`).join('');
      const notesHtml = v.notes ? `<p class="video-notes">${escapeHtml(v.notes)}</p>` : '';

      const isStarred = Boolean(v.starred);
      return `
        <article class="video-card ${isStarred ? 'is-starred' : ''}" data-id="${escapeHtml(v.id)}">
          <a class="video-thumb-wrap" href="${escapeHtml(v.url)}" target="_blank" rel="noopener noreferrer">
            ${thumbHtml}
            ${equipmentBadge}
          </a>
          <div class="video-body">
            <div class="video-title-row">
              <h3 class="video-title">
                <a href="${escapeHtml(v.url)}" target="_blank" rel="noopener noreferrer">${escapeHtml(v.title)}</a>
              </h3>
              <button type="button" class="star-btn ${isStarred ? 'is-starred' : ''} star-video-btn" data-id="${escapeHtml(v.id)}" title="${isStarred ? '取消星號' : '標記為特別觀看'}">${isStarred ? '★' : '☆'}</button>
            </div>
            <div class="video-meta">
              <span class="channel-pill">📺 ${escapeHtml(v.channel)}</span>
              <span>· ${escapeHtml(plat.label)}</span>
            </div>
            <div class="tags-row">
              ${partTags}
            </div>
            ${notesHtml}
            <div class="video-actions">
              <a href="${escapeHtml(v.url)}" target="_blank" rel="noopener noreferrer" class="btn btn-secondary btn-sm">▶ 開啟影片</a>
              <div>
                <button class="btn btn-ghost btn-sm edit-video-btn" data-id="${escapeHtml(v.id)}">編輯</button>
                <button class="btn btn-danger btn-sm delete-video-btn" data-id="${escapeHtml(v.id)}">刪除</button>
              </div>
            </div>
          </div>
        </article>
      `;
    }).join('');
  }

  // ---------- Video Add / Edit Modal ----------
  function renderModalBodyParts(selectedParts = []) {
    els.modalBodyParts.innerHTML = BODY_PARTS.map(part => {
      const checked = selectedParts.includes(part) ? 'checked' : '';
      return `
        <label class="check-chip">
          <input type="checkbox" name="videoParts" value="${escapeHtml(part)}" ${checked}>
          <span>${escapeHtml(part)}</span>
        </label>
      `;
    }).join('');
  }

  function openVideoModal(videoId = null) {
    els.fetchStatus.textContent = '支援 YouTube、Instagram (Reels/貼文)、Facebook 影片或任何網頁';
    if (videoId) {
      const v = state.videos.find(item => item.id === videoId);
      if (!v) return;
      els.videoModalTitle.textContent = '編輯健身教學連結';
      els.videoId.value = v.id;
      els.videoUrl.value = v.url;
      els.videoTitle.value = v.title;
      els.videoChannel.value = v.channel;
      const eq = v.equipment || '';
      if (eq && !Array.from(els.videoEquipment.options).some(opt => opt.value === eq)) {
        const opt = document.createElement('option');
        opt.value = eq;
        opt.textContent = eq;
        els.videoEquipment.appendChild(opt);
      }
      els.videoEquipment.value = eq;
      setCoverPreview('video', v.cover || '');
      els.videoNotes.value = v.notes || '';
      renderModalBodyParts(v.parts || []);
    } else {
      els.videoModalTitle.textContent = '新增健身教學連結';
      els.videoForm.reset();
      els.videoId.value = '';
      setCoverPreview('video', '');
      renderModalBodyParts([]);
    }
    els.videoModal.classList.remove('hidden');
  }

  function closeModal(modalEl) {
    modalEl.classList.add('hidden');
  }

  async function fetchMetadataIntoForm({ urlInput, titleInput, channelInput, statusEl, btnEl, successHint }) {
    const url = urlInput.value.trim();
    if (!url) {
      showToast('請先貼上影片網址');
      return;
    }

    const plat = detectPlatform(url);
    if (plat.inferredAuthor && !channelInput.value.trim()) {
      channelInput.value = plat.inferredAuthor;
    }

    if (plat.key === 'instagram' || plat.key === 'facebook') {
      statusEl.textContent = `${plat.icon} 已辨識為 ${plat.subLabel}（IG / FB 因平台限制無法自動抓標題，請手動填寫標題與創作者名稱）。`;
      return;
    }

    btnEl.disabled = true;
    btnEl.textContent = '讀取中...';
    statusEl.textContent = '正在嘗試取得影片標題與頻道...';

    try {
      const res = await fetch(`https://noembed.com/embed?url=${encodeURIComponent(url)}`);
      if (!res.ok) throw new Error('Network error');
      const data = await res.json();
      if (data.error) throw new Error(data.error);

      if (data.title && !titleInput.value.trim()) {
        titleInput.value = data.title;
      }
      if (data.author_name && !channelInput.value.trim()) {
        channelInput.value = data.author_name;
      }
      statusEl.textContent = successHint;
    } catch {
      statusEl.textContent = `⚠️ 無法自動讀取此 ${plat.label} 連結資訊，請手動輸入標題與頻道。`;
    } finally {
      btnEl.disabled = false;
      btnEl.textContent = '自動抓取';
    }
  }

  function fetchVideoMetadata() {
    return fetchMetadataIntoForm({
      urlInput: els.videoUrl,
      titleInput: els.videoTitle,
      channelInput: els.videoChannel,
      statusEl: els.fetchStatus,
      btnEl: els.fetchMetaBtn,
      successHint: '✅ 已自動帶入資訊，請確認並選擇訓練部位！'
    });
  }

  function handleVideoFormSubmit(e) {
    e.preventDefault();
    const checkedParts = Array.from(
      els.modalBodyParts.querySelectorAll('input[name="videoParts"]:checked')
    ).map(input => input.value);

    if (checkedParts.length === 0) {
      showToast('請至少選擇一個訓練部位');
      return;
    }

    const existingId = els.videoId.value;
    const payload = {
      id: existingId || uid(),
      url: els.videoUrl.value.trim(),
      title: els.videoTitle.value.trim(),
      channel: els.videoChannel.value.trim(),
      parts: checkedParts,
      equipment: els.videoEquipment.value.trim(),
      cover: els.videoCoverData.value || '',
      notes: els.videoNotes.value.trim(),
      starred: existingId ? Boolean(state.videos.find(v => v.id === existingId)?.starred) : false,
      createdAt: existingId
        ? (state.videos.find(v => v.id === existingId)?.createdAt || Date.now())
        : Date.now()
    };

    if (existingId) {
      state.videos = state.videos.map(v => (v.id === existingId ? payload : v));
      showToast('已更新影片資訊');
    } else {
      state.videos.unshift(payload);
      showToast('已新增健身教學連結');
    }

    saveState();
    closeModal(els.videoModal);
    renderLibrary();
  }

  function deleteVideo(id) {
    const v = state.videos.find(item => item.id === id);
    if (!v) return;
    if (!confirm(`確定要刪除「${v.title}」嗎？`)) return;

    state.videos = state.videos.filter(item => item.id !== id);
    // Clean up references in weekly plan
    DAYS.forEach(d => {
      if (state.plan[d.key]) {
        state.plan[d.key].videoIds = (state.plan[d.key].videoIds || []).filter(vid => vid !== id);
      }
    });
    saveState();
    renderLibrary();
    showToast('已刪除影片');
  }

  // ---------- Dance Tutorial Library ----------
  function getUniqueDanceChannels() {
    const set = new Set();
    (state.danceVideos || []).forEach(v => {
      if (v.channel && v.channel.trim()) set.add(v.channel.trim());
    });
    return Array.from(set).sort((a, b) => a.localeCompare(b, 'zh-Hant'));
  }

  function renderDanceFilterControls() {
    const list = state.danceVideos || [];
    const counts = { all: list.length };
    DANCE_STYLES.forEach(s => (counts[s] = 0));
    list.forEach(v => {
      (v.styles || []).forEach(s => {
        if (counts[s] !== undefined) counts[s] += 1;
      });
    });

    const starredCount = list.filter(v => v.starred).length;
    const chips = [
      `<button class="chip ${activeDanceStyleFilter === 'all' ? 'active' : ''}" data-style="all">全部 (${counts.all})</button>`,
      `<button class="chip chip-star ${activeDanceStyleFilter === 'starred' ? 'active' : ''}" data-style="starred">⭐ 精選 (${starredCount})</button>`,
      ...DANCE_STYLES.map(s => {
        const active = activeDanceStyleFilter === s ? 'active' : '';
        return `<button class="chip ${active}" data-style="${escapeHtml(s)}">${escapeHtml(s)} (${counts[s]})</button>`;
      })
    ];
    els.danceStyleChips.innerHTML = chips.join('');

    const channels = getUniqueDanceChannels();
    if (activeDanceChannelFilter !== 'all' && !channels.includes(activeDanceChannelFilter)) {
      activeDanceChannelFilter = 'all';
    }
    els.danceChannelFilter.innerHTML = [
      `<option value="all">全部舞者/頻道 (${channels.length})</option>`,
      ...channels.map(ch => `<option value="${escapeHtml(ch)}">${escapeHtml(ch)}</option>`)
    ].join('');
    els.danceChannelFilter.value = activeDanceChannelFilter;

    if (els.danceChannelDatalist) {
      els.danceChannelDatalist.innerHTML = channels
        .map(ch => `<option value="${escapeHtml(ch)}">`)
        .join('');
    }
  }

  function getFilteredDanceVideos() {
    const q = danceSearchQuery.trim().toLowerCase();
    return (state.danceVideos || []).filter(v => {
      const plat = detectPlatform(v.url);
      if (activeDancePlatformFilter !== 'all') {
        if (activeDancePlatformFilter === 'other') {
          if (['youtube', 'instagram', 'facebook'].includes(plat.key)) return false;
        } else if (plat.key !== activeDancePlatformFilter) {
          return false;
        }
      }
      if (activeDanceStyleFilter === 'starred') {
        if (!v.starred) return false;
      } else if (activeDanceStyleFilter !== 'all' && !(v.styles || []).includes(activeDanceStyleFilter)) {
        return false;
      }
      if (activeDanceChannelFilter !== 'all' && v.channel !== activeDanceChannelFilter) {
        return false;
      }
      if (q) {
        const platAlias = plat.key === 'instagram' ? 'ig instagram' : plat.key === 'facebook' ? 'fb facebook' : plat.label;
        const hay = `${v.title} ${v.channel} ${v.song || ''} ${v.notes || ''} ${(v.styles || []).join(' ')} ${platAlias}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }

  function renderDanceLibrary() {
    renderDanceFilterControls();
    const list = getFilteredDanceVideos();
    els.danceCount.textContent = `${list.length} 部影片`;

    if (list.length === 0) {
      els.danceGrid.innerHTML = '';
      els.emptyDanceState.classList.remove('hidden');
      return;
    }
    els.emptyDanceState.classList.add('hidden');

    els.danceGrid.innerHTML = list.map(v => {
      const plat = detectPlatform(v.url);
      const thumb = v.cover || getYouTubeThumb(v.url);
      const thumbHtml = thumb
        ? `<img src="${escapeHtml(thumb)}" alt="${escapeHtml(v.title)}" loading="lazy"><span class="platform-corner-badge">${plat.icon} ${escapeHtml(plat.label)}</span>`
        : `<div class="video-thumb-placeholder platform-${escapeHtml(plat.key)}"><span>${plat.icon}</span><div>${escapeHtml(plat.subLabel)}</div></div>`;

      const songBadge = v.song ? `<span class="thumb-badge">🎵 ${escapeHtml(v.song)}</span>` : '';
      const styleTags = (v.styles || []).map(s => `<span class="part-tag">${escapeHtml(s)}</span>`).join('');
      const notesHtml = v.notes ? `<p class="video-notes">${escapeHtml(v.notes)}</p>` : '';

      const isStarred = Boolean(v.starred);
      return `
        <article class="video-card ${isStarred ? 'is-starred' : ''}" data-id="${escapeHtml(v.id)}">
          <a class="video-thumb-wrap" href="${escapeHtml(v.url)}" target="_blank" rel="noopener noreferrer">
            ${thumbHtml}
            ${songBadge}
          </a>
          <div class="video-body">
            <div class="video-title-row">
              <h3 class="video-title">
                <a href="${escapeHtml(v.url)}" target="_blank" rel="noopener noreferrer">${escapeHtml(v.title)}</a>
              </h3>
              <button type="button" class="star-btn ${isStarred ? 'is-starred' : ''} star-dance-btn" data-id="${escapeHtml(v.id)}" title="${isStarred ? '取消星號' : '標記為特別觀看'}">${isStarred ? '★' : '☆'}</button>
            </div>
            <div class="video-meta">
              <span class="channel-pill">💃 ${escapeHtml(v.channel)}</span>
              <span>· ${escapeHtml(plat.label)}</span>
            </div>
            <div class="tags-row">
              ${styleTags}
            </div>
            ${notesHtml}
            <div class="video-actions">
              <a href="${escapeHtml(v.url)}" target="_blank" rel="noopener noreferrer" class="btn btn-secondary btn-sm">▶ 開啟影片</a>
              <div>
                <button class="btn btn-ghost btn-sm edit-dance-btn" data-id="${escapeHtml(v.id)}">編輯</button>
                <button class="btn btn-danger btn-sm delete-dance-btn" data-id="${escapeHtml(v.id)}">刪除</button>
              </div>
            </div>
          </div>
        </article>
      `;
    }).join('');
  }

  function renderModalDanceStyles(selectedStyles = []) {
    els.modalDanceStyles.innerHTML = DANCE_STYLES.map(style => {
      const checked = selectedStyles.includes(style) ? 'checked' : '';
      return `
        <label class="check-chip">
          <input type="checkbox" name="danceStyles" value="${escapeHtml(style)}" ${checked}>
          <span>${escapeHtml(style)}</span>
        </label>
      `;
    }).join('');
  }

  function openDanceModal(danceId = null) {
    els.danceFetchStatus.textContent = '支援 YouTube、Instagram (Reels/貼文)、Facebook 影片或任何網頁';
    if (danceId) {
      const v = (state.danceVideos || []).find(item => item.id === danceId);
      if (!v) return;
      els.danceModalTitle.textContent = '編輯跳舞教學連結';
      els.danceId.value = v.id;
      els.danceUrl.value = v.url;
      els.danceTitle.value = v.title;
      els.danceChannel.value = v.channel;
      els.danceSong.value = v.song || '';
      setCoverPreview('dance', v.cover || '');
      els.danceNotes.value = v.notes || '';
      renderModalDanceStyles(v.styles || []);
    } else {
      els.danceModalTitle.textContent = '新增跳舞教學連結';
      els.danceForm.reset();
      els.danceId.value = '';
      setCoverPreview('dance', '');
      renderModalDanceStyles([]);
    }
    els.danceModal.classList.remove('hidden');
  }

  function handleDanceFormSubmit(e) {
    e.preventDefault();
    const checkedStyles = Array.from(
      els.modalDanceStyles.querySelectorAll('input[name="danceStyles"]:checked')
    ).map(input => input.value);

    if (checkedStyles.length === 0) {
      showToast('請至少選擇一種舞風分類');
      return;
    }

    const existingId = els.danceId.value;
    const payload = {
      id: existingId || uid(),
      url: els.danceUrl.value.trim(),
      title: els.danceTitle.value.trim(),
      channel: els.danceChannel.value.trim(),
      styles: checkedStyles,
      song: els.danceSong.value.trim(),
      cover: els.danceCoverData.value || '',
      notes: els.danceNotes.value.trim(),
      starred: existingId ? Boolean((state.danceVideos || []).find(v => v.id === existingId)?.starred) : false,
      createdAt: existingId
        ? ((state.danceVideos || []).find(v => v.id === existingId)?.createdAt || Date.now())
        : Date.now()
    };

    if (!Array.isArray(state.danceVideos)) state.danceVideos = [];
    if (existingId) {
      state.danceVideos = state.danceVideos.map(v => (v.id === existingId ? payload : v));
      showToast('已更新跳舞影片資訊');
    } else {
      state.danceVideos.unshift(payload);
      showToast('已新增跳舞教學連結');
    }

    saveState();
    closeModal(els.danceModal);
    renderDanceLibrary();
  }

  function deleteDanceVideo(id) {
    const v = (state.danceVideos || []).find(item => item.id === id);
    if (!v) return;
    if (!confirm(`確定要刪除「${v.title}」嗎？`)) return;

    state.danceVideos = state.danceVideos.filter(item => item.id !== id);
    saveState();
    renderDanceLibrary();
    showToast('已刪除跳舞影片');
  }

  // ---------- Weekly Workout Planner ----------
  function getSplitTemplates(daysPerWeek, splitStyle, focusPart) {
    const rest = { label: '休息 / 動態恢復日', isRest: true, parts: ['伸展/恢復'] };

    if (splitStyle === 'ppl') {
      const ppl3 = [
        { label: '推日 (胸 / 肩 / 三頭)', isRest: false, parts: ['胸', '肩', '手臂'] },
        { label: '拉日 (背 / 二頭)', isRest: false, parts: ['背', '手臂'] },
        { label: '腿日 + 核心', isRest: false, parts: ['腿', '核心'] }
      ];
      if (daysPerWeek === 3) return [ppl3[0], rest, ppl3[1], rest, ppl3[2], rest, rest];
      if (daysPerWeek === 4) return [ppl3[0], ppl3[1], rest, ppl3[2], ppl3[0], rest, rest];
      if (daysPerWeek === 5) return [ppl3[0], ppl3[1], ppl3[2], rest, ppl3[0], ppl3[1], rest];
      return [ppl3[0], ppl3[1], ppl3[2], ppl3[0], ppl3[1], ppl3[2], rest];
    }

    if (splitStyle === 'upper_lower') {
      const upper = { label: '上肢訓練 (胸 / 背 / 肩 / 手)', isRest: false, parts: ['胸', '背', '肩', '手臂'] };
      const lower = { label: '下肢 + 核心訓練', isRest: false, parts: ['腿', '核心'] };
      const full = { label: '全身有氧與活動度', isRest: false, parts: ['全身/有氧', '伸展/恢復'] };
      if (daysPerWeek === 3) return [upper, rest, lower, rest, upper, rest, rest];
      if (daysPerWeek === 4) return [upper, lower, rest, upper, lower, rest, rest];
      if (daysPerWeek === 5) return [upper, lower, rest, upper, lower, full, rest];
      return [upper, lower, full, upper, lower, full, rest];
    }

    if (splitStyle === 'focus') {
      const focusDay = { label: `重點加強：${focusPart}`, isRest: false, parts: [focusPart] };
      const upperOther = { label: '上肢輔助訓練', isRest: false, parts: ['胸', '背', '肩'] };
      const lowerOther = { label: '下肢 + 核心訓練', isRest: false, parts: ['腿', '核心'] };
      const cardio = { label: '全身有氧 / 核心', isRest: false, parts: ['全身/有氧', '核心'] };
      if (daysPerWeek === 3) return [focusDay, rest, lowerOther, rest, focusDay, rest, rest];
      if (daysPerWeek === 4) return [focusDay, lowerOther, rest, upperOther, focusDay, rest, rest];
      if (daysPerWeek === 5) return [focusDay, lowerOther, upperOther, rest, focusDay, cardio, rest];
      return [focusDay, lowerOther, upperOther, focusDay, cardio, lowerOther, rest];
    }

    // Balanced default
    const chest = { label: '胸 + 手臂', isRest: false, parts: ['胸', '手臂'] };
    const back = { label: '背 + 核心', isRest: false, parts: ['背', '核心'] };
    const legs = { label: '腿部訓練', isRest: false, parts: ['腿'] };
    const shoulders = { label: '肩 + 手臂', isRest: false, parts: ['肩', '手臂'] };
    const cardioCore = { label: '全身有氧 + 核心', isRest: false, parts: ['全身/有氧', '核心'] };
    const fullBody = { label: '全身綜合訓練', isRest: false, parts: ['胸', '背', '腿'] };

    if (daysPerWeek === 3) return [fullBody, rest, cardioCore, rest, fullBody, rest, rest];
    if (daysPerWeek === 4) return [chest, back, rest, legs, shoulders, rest, rest];
    if (daysPerWeek === 5) return [chest, back, legs, rest, shoulders, cardioCore, rest];
    return [chest, back, legs, shoulders, cardioCore, fullBody, rest];
  }

  function pickVideosForDay(targetParts, videos, usedVideoIds) {
    if (!videos.length || !targetParts.length) return [];
    const matched = videos.filter(v => (v.parts || []).some(p => targetParts.includes(p)));
    if (!matched.length) return [];

    // Prefer videos not yet used this week
    const unused = matched.filter(v => !usedVideoIds.has(v.id));
    const pool = unused.length > 0 ? unused : matched;

    // Pick up to 2 videos per training day (1 for rest day stretching)
    const maxPick = targetParts.length === 1 && targetParts[0] === '伸展/恢復' ? 1 : 2;
    const selected = [];
    for (const v of pool) {
      if (selected.length >= maxPick) break;
      selected.push(v.id);
      usedVideoIds.add(v.id);
    }
    return selected;
  }

  function generateWeeklyPlanData(daysPerWeek, splitStyle, focusPart, videos) {
    const template = getSplitTemplates(daysPerWeek, splitStyle, focusPart);
    const usedIds = new Set();
    const newPlan = {};

    DAYS.forEach((day, idx) => {
      const tpl = template[idx];
      const videoIds = tpl.isRest
        ? pickVideosForDay(['伸展/恢復'], videos, usedIds)
        : pickVideosForDay(tpl.parts, videos, usedIds);

      newPlan[day.key] = {
        label: tpl.label,
        isRest: tpl.isRest,
        targetParts: tpl.parts,
        videoIds,
        done: false
      };
    });
    return newPlan;
  }

  function renderPlanner() {
    els.daysPerWeek.value = String(state.settings.daysPerWeek);
    els.splitStyle.value = state.settings.splitStyle;
    els.focusPart.value = state.settings.focusPart;
    els.focusPartGroup.classList.toggle('hidden', state.settings.splitStyle !== 'focus');

    let totalWorkouts = 0;
    let doneCount = 0;

    els.weekScheduleGrid.innerHTML = DAYS.map(day => {
      const item = state.plan[day.key] || { label: '休息日', isRest: true, targetParts: [], videoIds: [], done: false };
      if (!item.isRest) {
        totalWorkouts += 1;
        if (item.done) doneCount += 1;
      }

      const dayVideos = (item.videoIds || [])
        .map(id => state.videos.find(v => v.id === id))
        .filter(Boolean);

      const videosHtml = dayVideos.length > 0
        ? dayVideos.map(v => `
            <a class="day-video-item" href="${escapeHtml(v.url)}" target="_blank" rel="noopener noreferrer">
              <div class="day-video-info">
                <div class="day-video-title">▶ ${escapeHtml(v.title)}</div>
                <div class="day-video-sub">${escapeHtml(v.channel)} · ${(v.parts || []).join(' / ')}</div>
              </div>
              <span class="btn btn-ghost btn-sm">開啟</span>
            </a>
          `).join('')
        : `<div class="day-empty-hint">${
            item.isRest
              ? '今天好好休息恢復肌肉，也可以點「編輯」加入伸展影片。'
              : `建議部位：${(item.targetParts || []).join('、') || '自訂'}（影片庫尚無對應影片，可先新增連結或手動挑選）`
          }</div>`;

      const checkBtn = !item.isRest
        ? `<button class="check-toggle ${item.done ? 'checked' : ''}" data-day="${day.key}">
             ${item.done ? '✅ 已完成' : '⬜ 打卡'}
           </button>`
        : '';

      return `
        <article class="day-card ${item.done ? 'is-done' : ''} ${item.isRest ? 'is-rest' : ''}">
          <div class="day-header">
            <div class="day-title-wrap">
              <span class="day-badge">${day.name}</span>
              <span class="day-label">${escapeHtml(item.label)}</span>
            </div>
            <div class="day-controls">
              ${checkBtn}
              <button class="btn btn-ghost btn-sm edit-day-btn" data-day="${day.key}">編輯</button>
            </div>
          </div>
          <div class="day-videos">
            ${videosHtml}
          </div>
        </article>
      `;
    }).join('');

    els.weekProgressPill.textContent = `本週進度：${doneCount} / ${totalWorkouts}`;
  }

  // ---------- Day Edit Modal ----------
  function openDayModal(dayKey) {
    const dayObj = DAYS.find(d => d.key === dayKey);
    const data = state.plan[dayKey];
    if (!dayObj || !data) return;

    els.dayModalTitle.textContent = `編輯 ${dayObj.name} 課表`;
    els.editDayKey.value = dayKey;
    els.dayLabelInput.value = data.label;
    els.dayIsRest.checked = Boolean(data.isRest);

    els.pickerPartFilter.innerHTML = [
      '<option value="all">全部部位</option>',
      ...BODY_PARTS.map(p => `<option value="${escapeHtml(p)}">${escapeHtml(p)}</option>`)
    ].join('');
    els.pickerPartFilter.value = 'all';
    dayModalSelectedIds = new Set(data.videoIds || []);

    renderDayVideoPicker();
    els.dayModal.classList.remove('hidden');
  }

  function renderDayVideoPicker() {
    const filterPart = els.pickerPartFilter.value;
    const filtered = filterPart === 'all'
      ? state.videos
      : state.videos.filter(v => (v.parts || []).includes(filterPart));

    if (filtered.length === 0) {
      els.dayVideoPickerList.innerHTML = '<div class="day-empty-hint">目前沒有符合此部位的影片。</div>';
      return;
    }

    els.dayVideoPickerList.innerHTML = filtered.map(v => {
      const checked = dayModalSelectedIds.has(v.id) ? 'checked' : '';
      return `
        <label class="picker-item">
          <input type="checkbox" name="dayVideoPick" value="${escapeHtml(v.id)}" ${checked}>
          <div class="picker-item-info">
            <div class="picker-item-title">${escapeHtml(v.title)}</div>
            <div class="picker-item-meta">${escapeHtml(v.channel)} · ${(v.parts || []).join(' / ')}</div>
          </div>
        </label>
      `;
    }).join('');
  }

  function saveDayModal() {
    const dayKey = els.editDayKey.value;
    const current = state.plan[dayKey] || {};
    const selectedIds = Array.from(dayModalSelectedIds);

    const isRest = els.dayIsRest.checked;
    state.plan[dayKey] = {
      ...current,
      label: els.dayLabelInput.value.trim() || (isRest ? '休息日' : '自主訓練'),
      isRest,
      videoIds: selectedIds,
      done: isRest ? false : Boolean(current.done)
    };

    saveState();
    closeModal(els.dayModal);
    renderPlanner();
    showToast('已更新當日課表');
  }

  // ---------- Cloud Sync (GitHub Gist) ----------
  function setSyncBadge(mode, text) {
    els.syncStatusBadge.classList.remove('is-synced', 'is-syncing', 'is-error');
    if (mode === 'synced') els.syncStatusBadge.classList.add('is-synced');
    if (mode === 'syncing') els.syncStatusBadge.classList.add('is-syncing');
    if (mode === 'error') els.syncStatusBadge.classList.add('is-error');
    els.syncStatusText.textContent = text;
  }

  function renderSyncUI() {
    els.gistTokenInput.value = syncConfig.token;
    els.gistIdInput.value = syncConfig.gistId;
    els.autoSyncCheck.checked = syncConfig.autoSync;

    if (!syncConfig.token) {
      setSyncBadge('idle', '本機模式');
      els.cloudLastSync.textContent = '尚未設定';
    } else if (!syncConfig.gistId) {
      setSyncBadge('idle', '待建立雲端');
      els.cloudLastSync.textContent = '尚未建立 Gist';
    } else {
      setSyncBadge('synced', '雲端已連線');
      els.cloudLastSync.textContent = syncConfig.lastSyncedAt
        ? `上次同步：${new Date(syncConfig.lastSyncedAt).toLocaleString('zh-TW', { hour12: false })}`
        : '已連線';
    }
  }

  function scheduleAutoPush() {
    clearTimeout(autoPushTimer);
    setSyncBadge('syncing', '準備同步...');
    autoPushTimer = setTimeout(() => {
      pushToCloud({ silent: true });
    }, 1200);
  }

  async function githubGistRequest(url, method, token, body = null) {
    const headers = {
      Accept: 'application/vnd.github+json',
      Authorization: `Bearer ${token}`
    };
    if (body) headers['Content-Type'] = 'application/json';

    const res = await fetch(url, {
      method,
      headers,
      body: body ? JSON.stringify(body) : undefined
    });
    if (!res.ok) {
      const errData = await res.json().catch(() => ({}));
      throw new Error(errData.message || `HTTP ${res.status}`);
    }
    return res.json();
  }

  async function createNewGist(token) {
    const payload = {
      description: 'FitVault 健身教學與一週課表資料（自動同步）',
      public: false,
      files: {
        [GIST_FILENAME]: {
          content: JSON.stringify(state, null, 2)
        }
      }
    };
    const created = await githubGistRequest('https://api.github.com/gists', 'POST', token, payload);
    return created.id;
  }

  async function findExistingFitVaultGist(token) {
    const gists = await githubGistRequest('https://api.github.com/gists?per_page=30', 'GET', token);
    if (!Array.isArray(gists)) return null;
    const match = gists.find(g => g.files && g.files[GIST_FILENAME]);
    return match ? match.id : null;
  }

  async function fetchCloudData(token, gistId) {
    const gist = await githubGistRequest(`https://api.github.com/gists/${encodeURIComponent(gistId)}`, 'GET', token);
    const file = gist.files?.[GIST_FILENAME];
    if (!file || !file.content) {
      return null;
    }
    const parsed = JSON.parse(file.content);
    return parsed && Array.isArray(parsed.videos) ? parsed : null;
  }

  async function pushToCloud({ silent = false } = {}) {
    if (!syncConfig.token || syncInProgress) return;
    syncInProgress = true;
    setSyncBadge('syncing', '上傳中...');

    try {
      if (!syncConfig.gistId) {
        const newId = await createNewGist(syncConfig.token);
        syncConfig.gistId = newId;
        els.gistIdInput.value = newId;
      } else {
        await githubGistRequest(
          `https://api.github.com/gists/${encodeURIComponent(syncConfig.gistId)}`,
          'PATCH',
          syncConfig.token,
          {
            files: {
              [GIST_FILENAME]: {
                content: JSON.stringify(state, null, 2)
              }
            }
          }
        );
      }
      syncConfig.lastSyncedAt = Date.now();
      saveSyncConfig();
      renderSyncUI();
      if (!silent) showToast('☁️ 已同步上傳到雲端！');
    } catch (err) {
      setSyncBadge('error', '同步失敗');
      if (!silent) showToast(`❌ 雲端上傳失敗：${err.message}`);
    } finally {
      syncInProgress = false;
    }
  }

  function applyCloudState(cloudData) {
    state = {
      videos: Array.isArray(cloudData.videos) ? cloudData.videos.filter(v => v && typeof v === 'object') : [],
      danceVideos: Array.isArray(cloudData.danceVideos) ? cloudData.danceVideos.filter(v => v && typeof v === 'object') : [],
      plan: cloudData.plan && typeof cloudData.plan === 'object' ? cloudData.plan : createEmptyPlan(),
      settings: cloudData.settings || state.settings,
      updatedAt: Number(cloudData.updatedAt) || Date.now(),
      isDefaultDemo: false
    };
    saveState({ skipCloud: true, preserveTimestamp: true });
    renderLibrary();
    renderDanceLibrary();
    renderPlanner();
    renderSyncStats();
  }

  async function pullFromCloud({ silent = false } = {}) {
    if (!syncConfig.token || !syncConfig.gistId || syncInProgress) return;
    syncInProgress = true;
    setSyncBadge('syncing', '下載中...');

    try {
      const cloudData = await fetchCloudData(syncConfig.token, syncConfig.gistId);
      if (!cloudData) throw new Error('雲端尚無有效的 FitVault 資料');
      applyCloudState(cloudData);
      syncConfig.lastSyncedAt = Date.now();
      saveSyncConfig();
      renderSyncUI();
      if (!silent) showToast('⬇️ 已從雲端更新為最新資料！');
    } catch (err) {
      setSyncBadge('error', '同步失敗');
      if (!silent) showToast(`❌ 雲端拉取失敗：${err.message}`);
    } finally {
      syncInProgress = false;
    }
  }

  async function syncTwoWay({ silent = false } = {}) {
    if (!syncConfig.token || syncInProgress) return;

    if (!syncConfig.gistId) {
      syncInProgress = true;
      setSyncBadge('syncing', '搜尋雲端資料...');
      try {
        const existingId = await findExistingFitVaultGist(syncConfig.token);
        if (existingId) {
          syncConfig.gistId = existingId;
          els.gistIdInput.value = existingId;
          saveSyncConfig();
          syncInProgress = false;
          await syncTwoWay({ silent });
          return;
        }
      } catch {
        // ignore lookup failure and fall back to creating a new gist
      } finally {
        syncInProgress = false;
      }

      await pushToCloud({ silent });
      if (!silent && syncConfig.gistId) {
        showToast('🎉 已自動建立私人雲端 Gist！另一台裝置貼上同組 Token 與 Gist ID 即可同步');
      }
      return;
    }

    syncInProgress = true;
    setSyncBadge('syncing', '同步中...');

    try {
      const cloudData = await fetchCloudData(syncConfig.token, syncConfig.gistId);
      if (!cloudData) {
        syncInProgress = false;
        await pushToCloud({ silent });
        return;
      }

      const cloudTime = Number(cloudData.updatedAt) || 0;
      const localTime = Number(state.updatedAt) || 0;

      if (state.isDefaultDemo || cloudTime > localTime) {
        applyCloudState(cloudData);
        syncConfig.lastSyncedAt = Date.now();
        saveSyncConfig();
        renderSyncUI();
        if (!silent) showToast('⬇️ 已從雲端拉取最新更新！');
      } else if (localTime > cloudTime) {
        syncInProgress = false;
        await pushToCloud({ silent });
        return;
      } else {
        syncConfig.lastSyncedAt = Date.now();
        saveSyncConfig();
        renderSyncUI();
        if (!silent) showToast('✅ 資料已是最新狀態');
      }
    } catch (err) {
      setSyncBadge('error', '同步失敗');
      if (!silent) showToast(`❌ 同步失敗：${err.message}`);
    } finally {
      syncInProgress = false;
    }
  }

  async function loadGistHistory() {
    const token = els.gistTokenInput.value.trim() || syncConfig.token;
    const gistId = els.gistIdInput.value.trim() || syncConfig.gistId;
    if (!token || !gistId) {
      showToast('請先填入 GitHub Token 與 Gist ID');
      return;
    }

    els.viewHistoryBtn.disabled = true;
    els.viewHistoryBtn.textContent = '讀取紀錄中...';
    els.gistHistoryBox.classList.remove('hidden');
    els.gistHistoryBox.innerHTML = '<div class="muted">正在讀取雲端歷史版本...</div>';

    try {
      const gist = await githubGistRequest(`https://api.github.com/gists/${encodeURIComponent(gistId)}`, 'GET', token);
      const history = Array.isArray(gist.history) ? gist.history.slice(0, 10) : [];
      if (history.length === 0) {
        els.gistHistoryBox.innerHTML = '<div class="muted">找不到歷史紀錄。</div>';
        return;
      }

      const revisions = await Promise.all(
        history.map(async h => {
          try {
            const rev = await githubGistRequest(
              `https://api.github.com/gists/${encodeURIComponent(gistId)}/${encodeURIComponent(h.version)}`,
              'GET',
              token
            );
            const content = rev.files?.[GIST_FILENAME]?.content;
            const parsed = content ? JSON.parse(content) : null;
            const count = Array.isArray(parsed?.videos) ? parsed.videos.length : 0;
            return { sha: h.version, committedAt: h.committed_at, count, data: parsed };
          } catch {
            return null;
          }
        })
      );

      const valid = revisions.filter(r => r && r.data);
      if (valid.length === 0) {
        els.gistHistoryBox.innerHTML = '<div class="muted">無法解析歷史版本資料。</div>';
        return;
      }

      els.gistHistoryBox.innerHTML = valid.map(r => {
        const timeStr = new Date(r.committedAt).toLocaleString('zh-TW', { hour12: false });
        return `
          <div class="history-item">
            <div class="history-meta">
              <span class="history-time">${escapeHtml(timeStr)}</span>
              <span class="history-count">包含 ${r.count} 部影片</span>
            </div>
            <button class="btn btn-primary btn-sm restore-history-btn" data-sha="${escapeHtml(r.sha)}">還原此版本</button>
          </div>
        `;
      }).join('');

      els.gistHistoryBox._revisions = valid;
    } catch (err) {
      els.gistHistoryBox.innerHTML = `<div class="muted">❌ 讀取失敗：${escapeHtml(err.message)}</div>`;
    } finally {
      els.viewHistoryBtn.disabled = false;
      els.viewHistoryBtn.textContent = '🕒 還原歷史版本';
    }
  }

  // ---------- Backup & Sync ----------
  function renderSyncStats() {
    const channels = getUniqueChannels().length;
    const workoutDays = DAYS.filter(d => state.plan[d.key] && !state.plan[d.key].isRest).length;
    els.syncStats.innerHTML = `
      <div class="stat-box">
        <div class="stat-value">${state.videos.length}</div>
        <div class="stat-label">健身影片</div>
      </div>
      <div class="stat-box">
        <div class="stat-value">${(state.danceVideos || []).length}</div>
        <div class="stat-label">跳舞影片</div>
      </div>
      <div class="stat-box">
        <div class="stat-value">${channels}</div>
        <div class="stat-label">健身頻道數</div>
      </div>
      <div class="stat-box">
        <div class="stat-value">${workoutDays} 天</div>
        <div class="stat-label">本週訓練日</div>
      </div>
    `;
  }

  function buildExportPayload() {
    return JSON.stringify({
      app: 'FitVault',
      version: 1,
      exportedAt: new Date().toISOString(),
      data: state
    }, null, 2);
  }

  async function copyBackupToClipboard() {
    const text = buildExportPayload();
    try {
      await navigator.clipboard.writeText(text);
      showToast('✅ 已複製備份碼！可直接貼到 LINE 傳給電腦');
    } catch {
      els.importTextArea.value = text;
      els.importTextArea.select();
      document.execCommand('copy');
      showToast('✅ 已複製備份碼');
    }
  }

  function downloadBackupFile() {
    const text = buildExportPayload();
    const blob = new Blob([text], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    const dateStr = new Date().toISOString().slice(0, 10);
    a.href = url;
    a.download = `fitvault-backup-${dateStr}.json`;
    a.click();
    URL.revokeObjectURL(url);
    showToast('💾 已下載 JSON 備份檔');
  }

  function processImportJson(rawText) {
    try {
      const parsed = JSON.parse(rawText);
      const importedData = parsed.data ? parsed.data : parsed;
      if (!Array.isArray(importedData.videos)) {
        throw new Error('Invalid format');
      }

      const mode = document.querySelector('input[name="importMode"]:checked')?.value || 'merge';

      if (mode === 'overwrite') {
        state.videos = importedData.videos;
        state.danceVideos = Array.isArray(importedData.danceVideos) ? importedData.danceVideos : [];
        state.plan = importedData.plan || createEmptyPlan();
        state.settings = importedData.settings || state.settings;
        showToast(`✅ 已覆蓋匯入 ${state.videos.length} 部健身 + ${state.danceVideos.length} 部跳舞影片`);
      } else {
        const existingUrls = new Set(state.videos.map(v => v.url));
        const existingIds = new Set(state.videos.map(v => v.id));
        let added = 0;
        importedData.videos.forEach(v => {
          if (!existingUrls.has(v.url) && !existingIds.has(v.id)) {
            state.videos.push(v);
            added += 1;
          }
        });
        if (!Array.isArray(state.danceVideos)) state.danceVideos = [];
        const existingDanceUrls = new Set(state.danceVideos.map(v => v.url));
        const existingDanceIds = new Set(state.danceVideos.map(v => v.id));
        let addedDance = 0;
        (importedData.danceVideos || []).forEach(v => {
          if (!existingDanceUrls.has(v.url) && !existingDanceIds.has(v.id)) {
            state.danceVideos.push(v);
            addedDance += 1;
          }
        });
        showToast(`✅ 合併完成！新增 ${added} 部健身、${addedDance} 部跳舞影片`);
      }

      saveState();
      renderLibrary();
      renderDanceLibrary();
      renderPlanner();
      renderSyncStats();
      els.importTextArea.value = '';
    } catch {
      showToast('❌ 匯入失敗：備份格式不正確');
    }
  }

  // ---------- Event Listeners ----------
  function bindEvents() {
    // Tab Switching
    els.navBtns.forEach(btn => {
      btn.addEventListener('click', () => switchTab(btn.dataset.tab));
    });

    // Open Add Modal (context-aware: Dance tab opens Dance modal)
    els.headerAddBtn.addEventListener('click', () => {
      if (currentTab === 'dance') {
        openDanceModal();
      } else {
        openVideoModal();
      }
    });
    els.emptyAddBtn.addEventListener('click', () => openVideoModal());
    els.emptyDanceAddBtn.addEventListener('click', () => openDanceModal());

    // Dance Library Events
    els.danceSearchInput.addEventListener('input', e => {
      danceSearchQuery = e.target.value;
      renderDanceLibrary();
    });
    els.dancePlatformFilter.addEventListener('change', e => {
      activeDancePlatformFilter = e.target.value;
      renderDanceLibrary();
    });
    els.danceChannelFilter.addEventListener('change', e => {
      activeDanceChannelFilter = e.target.value;
      renderDanceLibrary();
    });
    els.danceStyleChips.addEventListener('click', e => {
      const chip = e.target.closest('.chip');
      if (!chip) return;
      activeDanceStyleFilter = chip.dataset.style;
      renderDanceLibrary();
    });
    els.danceGrid.addEventListener('click', e => {
      const starBtn = e.target.closest('.star-dance-btn');
      if (starBtn) {
        const target = (state.danceVideos || []).find(v => v.id === starBtn.dataset.id);
        if (target) {
          target.starred = !target.starred;
          saveState();
          renderDanceLibrary();
          showToast(target.starred ? '⭐ 已加入跳舞精選觀看' : '已取消星號標記');
        }
        return;
      }
      const editBtn = e.target.closest('.edit-dance-btn');
      if (editBtn) {
        openDanceModal(editBtn.dataset.id);
        return;
      }
      const delBtn = e.target.closest('.delete-dance-btn');
      if (delBtn) {
        deleteDanceVideo(delBtn.dataset.id);
      }
    });
    els.danceFetchMetaBtn.addEventListener('click', () => {
      fetchMetadataIntoForm({
        urlInput: els.danceUrl,
        titleInput: els.danceTitle,
        channelInput: els.danceChannel,
        statusEl: els.danceFetchStatus,
        btnEl: els.danceFetchMetaBtn,
        successHint: '✅ 已自動帶入資訊，請確認並選擇舞風分類！'
      });
    });
    els.danceForm.addEventListener('submit', handleDanceFormSubmit);

    // Search & Filters
    els.searchInput.addEventListener('input', e => {
      searchQuery = e.target.value;
      renderLibrary();
    });

    els.platformFilter.addEventListener('change', e => {
      activePlatformFilter = e.target.value;
      renderLibrary();
    });

    els.channelFilter.addEventListener('change', e => {
      activeChannelFilter = e.target.value;
      renderLibrary();
    });

    els.bodyPartChips.addEventListener('click', e => {
      const chip = e.target.closest('.chip');
      if (!chip) return;
      activePartFilter = chip.dataset.part;
      renderLibrary();
    });

    // Video Card Actions
    els.videoGrid.addEventListener('click', e => {
      const starBtn = e.target.closest('.star-video-btn');
      if (starBtn) {
        const target = state.videos.find(v => v.id === starBtn.dataset.id);
        if (target) {
          target.starred = !target.starred;
          saveState();
          renderLibrary();
          showToast(target.starred ? '⭐ 已加入健身精選觀看' : '已取消星號標記');
        }
        return;
      }
      const editBtn = e.target.closest('.edit-video-btn');
      if (editBtn) {
        openVideoModal(editBtn.dataset.id);
        return;
      }
      const delBtn = e.target.closest('.delete-video-btn');
      if (delBtn) {
        deleteVideo(delBtn.dataset.id);
      }
    });

    // Video Modal
    els.fetchMetaBtn.addEventListener('click', fetchVideoMetadata);
    els.videoForm.addEventListener('submit', handleVideoFormSubmit);
    bindCoverUploader('video');
    bindCoverUploader('dance');

    // Close Modals
    document.querySelectorAll('.close-modal').forEach(btn => {
      btn.addEventListener('click', () => {
        const targetId = btn.dataset.close;
        closeModal(document.getElementById(targetId));
      });
    });

    [els.videoModal, els.danceModal, els.dayModal].forEach(backdrop => {
      backdrop.addEventListener('click', e => {
        if (e.target === backdrop) closeModal(backdrop);
      });
    });

    // Planner Controls
    els.focusPart.innerHTML = BODY_PARTS.map(p => `<option value="${escapeHtml(p)}">${escapeHtml(p)}</option>`).join('');

    els.splitStyle.addEventListener('change', () => {
      els.focusPartGroup.classList.toggle('hidden', els.splitStyle.value !== 'focus');
    });

    els.generatePlanBtn.addEventListener('click', () => {
      const days = Number(els.daysPerWeek.value);
      const style = els.splitStyle.value;
      const focus = els.focusPart.value;
      state.settings = { daysPerWeek: days, splitStyle: style, focusPart: focus };
      state.plan = generateWeeklyPlanData(days, style, focus, state.videos);
      saveState();
      renderPlanner();
      showToast('✨ 已為你產生本週建議課表！');
    });

    els.resetChecksBtn.addEventListener('click', () => {
      DAYS.forEach(d => {
        if (state.plan[d.key]) state.plan[d.key].done = false;
      });
      saveState();
      renderPlanner();
      showToast('↺ 已重置本週打卡進度');
    });

    els.weekScheduleGrid.addEventListener('click', e => {
      const checkBtn = e.target.closest('.check-toggle');
      if (checkBtn) {
        const key = checkBtn.dataset.day;
        state.plan[key].done = !state.plan[key].done;
        saveState();
        renderPlanner();
        return;
      }
      const editBtn = e.target.closest('.edit-day-btn');
      if (editBtn) {
        openDayModal(editBtn.dataset.day);
      }
    });

    // Day Modal
    els.dayVideoPickerList.addEventListener('change', e => {
      const cb = e.target;
      if (cb.name === 'dayVideoPick') {
        if (cb.checked) {
          dayModalSelectedIds.add(cb.value);
        } else {
          dayModalSelectedIds.delete(cb.value);
        }
      }
    });

    els.pickerPartFilter.addEventListener('change', () => {
      renderDayVideoPicker();
    });

    els.saveDayBtn.addEventListener('click', saveDayModal);

    // Cloud Sync Events
    els.syncStatusBadge.addEventListener('click', () => {
      if (isCloudConfigured()) {
        syncTwoWay({ silent: false });
      } else {
        switchTab('sync');
      }
    });

    els.copyPairLinkBtn.addEventListener('click', async () => {
      const token = els.gistTokenInput.value.trim() || syncConfig.token;
      const gistId = els.gistIdInput.value.trim() || syncConfig.gistId;
      if (!token || !gistId) {
        showToast('請先完成「儲存設定並立即同步」取得 Gist ID 後，再複製配對連結');
        return;
      }
      const payload = btoa(unescape(encodeURIComponent(JSON.stringify({ t: token, g: gistId }))));
      const pairUrl = `${window.location.origin}${window.location.pathname}#gist_pair=${encodeURIComponent(payload)}`;
      try {
        await navigator.clipboard.writeText(pairUrl);
        showToast('🔗 已複製配對連結！傳給另一台裝置點開即可自動配對同步');
      } catch {
        prompt('複製下方配對連結傳給另一台裝置：', pairUrl);
      }
    });

    els.toggleTokenBtn.addEventListener('click', () => {
      const isPass = els.gistTokenInput.type === 'password';
      els.gistTokenInput.type = isPass ? 'text' : 'password';
      els.toggleTokenBtn.textContent = isPass ? '隱藏' : '顯示';
    });

    els.syncNowBtn.addEventListener('click', () => {
      const token = els.gistTokenInput.value.trim();
      const gistId = els.gistIdInput.value.trim();
      if (!token) {
        showToast('請先輸入 GitHub Personal Access Token');
        return;
      }
      syncConfig.token = token;
      syncConfig.gistId = gistId;
      syncConfig.autoSync = els.autoSyncCheck.checked;
      saveSyncConfig();
      syncTwoWay({ silent: false });
    });

    els.forcePushBtn.addEventListener('click', () => {
      const token = els.gistTokenInput.value.trim();
      const gistId = els.gistIdInput.value.trim();
      if (!token) {
        showToast('請先輸入 GitHub Token');
        return;
      }
      syncConfig.token = token;
      syncConfig.gistId = gistId;
      syncConfig.autoSync = els.autoSyncCheck.checked;
      saveSyncConfig();
      pushToCloud({ silent: false });
    });

    els.forcePullBtn.addEventListener('click', () => {
      const token = els.gistTokenInput.value.trim();
      const gistId = els.gistIdInput.value.trim();
      if (!token || !gistId) {
        showToast('請先輸入 GitHub Token 與 Gist ID');
        return;
      }
      if (!confirm('確定要用雲端的資料覆蓋目前本機的內容嗎？')) return;
      syncConfig.token = token;
      syncConfig.gistId = gistId;
      syncConfig.autoSync = els.autoSyncCheck.checked;
      saveSyncConfig();
      pullFromCloud({ silent: false });
    });

    els.viewHistoryBtn.addEventListener('click', loadGistHistory);

    els.gistHistoryBox.addEventListener('click', e => {
      const btn = e.target.closest('.restore-history-btn');
      if (!btn) return;
      const sha = btn.dataset.sha;
      const rev = (els.gistHistoryBox._revisions || []).find(r => r.sha === sha);
      if (!rev) return;
      if (!confirm(`確定要還原到這個版本嗎？（共 ${rev.count} 部影片，並會同步更新到雲端）`)) return;
      applyCloudState({ ...rev.data, updatedAt: Date.now() });
      saveState();
      pushToCloud({ silent: false });
      els.gistHistoryBox.classList.add('hidden');
      showToast(`✅ 已還原 ${rev.count} 部影片！`);
    });

    els.disconnectCloudBtn.addEventListener('click', () => {
      if (!confirm('確定要解除此裝置的雲端同步設定嗎？（不會刪除本機資料或雲端 Gist）')) return;
      syncConfig = { token: '', gistId: '', autoSync: true, lastSyncedAt: 0 };
      saveSyncConfig();
      renderSyncUI();
      showToast('🔌 已解除雲端連線');
    });

    document.addEventListener('visibilitychange', () => {
      if (document.visibilityState === 'visible' && isCloudConfigured() && syncConfig.autoSync) {
        syncTwoWay({ silent: true });
      }
    });

    // Sync & Backup
    els.copyBackupBtn.addEventListener('click', copyBackupToClipboard);
    els.downloadJsonBtn.addEventListener('click', downloadBackupFile);

    els.importTextBtn.addEventListener('click', () => {
      const text = els.importTextArea.value.trim();
      if (!text) {
        showToast('請先貼上備份碼');
        return;
      }
      processImportJson(text);
    });

    els.importFileInput.addEventListener('change', e => {
      const file = e.target.files?.[0];
      if (!file) return;
      const reader = new FileReader();
      reader.onload = ev => {
        processImportJson(ev.target.result);
        els.importFileInput.value = '';
      };
      reader.readAsText(file);
    });

    els.loadDemoBtn.addEventListener('click', () => {
      if (!confirm('要載入預設的 6 部範例健身影片嗎？（不會刪除你原本的影片）')) return;
      const existingUrls = new Set(state.videos.map(v => v.url));
      let added = 0;
      DEMO_VIDEOS.forEach(demo => {
        if (!existingUrls.has(demo.url)) {
          state.videos.push({ ...demo, id: uid() });
          added += 1;
        }
      });
      saveState();
      renderLibrary();
      renderSyncStats();
      showToast(`✨ 已補入 ${added} 部範例影片`);
    });

    els.clearAllBtn.addEventListener('click', () => {
      if (!confirm('確定要清空所有影片與課表資料嗎？此操作無法復原（建議先匯出備份）。')) return;
      state.videos = [];
      state.danceVideos = [];
      state.plan = createEmptyPlan();
      saveState();
      renderLibrary();
      renderDanceLibrary();
      renderPlanner();
      renderSyncStats();
      showToast('🗑️ 已清空所有資料');
    });
  }

  function handlePairHash() {
    const hash = window.location.hash || '';
    if (!hash.startsWith('#gist_pair=')) return;
    try {
      const encoded = decodeURIComponent(hash.slice('#gist_pair='.length));
      const parsed = JSON.parse(decodeURIComponent(escape(atob(encoded))));
      if (parsed.t && parsed.g) {
        syncConfig.token = parsed.t;
        syncConfig.gistId = parsed.g;
        syncConfig.autoSync = true;
        saveSyncConfig();
        history.replaceState(null, '', window.location.pathname + window.location.search);
        showToast('🔗 已透過配對連結連線，正在同步...');
      }
    } catch {
      // ignore invalid hash
    }
  }

  // ---------- Init ----------
  loadState();
  loadSyncConfig();
  handlePairHash();
  bindEvents();
  renderLibrary();
  renderDanceLibrary();
  renderPlanner();
  renderSyncUI();
  if (isCloudConfigured() && syncConfig.autoSync) {
    syncTwoWay({ silent: true });
  }
})();
