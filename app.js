(() => {
  'use strict';

  const STORAGE_KEY = 'guilty_bites_data_v1';

  const DEFAULT_CATEGORIES = [
    { id: 'milktea', name: '奶茶', emoji: '🧋', color: '#D98A4E' },
    { id: 'drink', name: '饮料', emoji: '🥤', color: '#3B82F6' },
    { id: 'coffee', name: '咖啡', emoji: '☕', color: '#78523A' },
    { id: 'junk', name: '垃圾食品', emoji: '🍔', color: '#E85D56' }
  ];

  const DEFAULT_PRESETS = [
    { id: 'p1', catId: 'milktea', name: '轻乳茶 / 伯牙绝弦', brand: '霸王茶姬', price: 18, kcal: 240, tags: ['少冰', '三分糖'] },
    { id: 'p2', catId: 'milktea', name: '珍珠奶茶', brand: '', price: 16, kcal: 420, tags: ['五分糖', '少冰'] },
    { id: 'p3', catId: 'milktea', name: '芝士果茶', brand: '喜茶', price: 22, kcal: 360, tags: ['少冰', '三分糖'] },
    { id: 'p4', catId: 'coffee', name: '冰美式', brand: '瑞幸', price: 10, kcal: 15, tags: ['无糖', '少冰', '加班续命'] },
    { id: 'p5', catId: 'coffee', name: '生椰拿铁', brand: '瑞幸', price: 14, kcal: 230, tags: ['少冰', '三分糖'] },
    { id: 'p6', catId: 'coffee', name: '热拿铁', brand: '', price: 20, kcal: 190, tags: ['热饮', '无糖'] },
    { id: 'p7', catId: 'drink', name: '冰可乐', brand: '可口可乐', price: 4, kcal: 140, tags: ['解馋'] },
    { id: 'p8', catId: 'drink', name: '无糖气泡水', brand: '元气森林', price: 5.5, kcal: 0, tags: ['无糖'] },
    { id: 'p9', catId: 'junk', name: '炸鸡 / 鸡翅', brand: '麦当劳', price: 28, kcal: 560, tags: ['解馋'] },
    { id: 'p10', catId: 'junk', name: '汉堡薯条套餐', brand: '麦当劳', price: 36, kcal: 820, tags: ['解馋'] },
    { id: 'p11', catId: 'junk', name: '夜宵烧烤', brand: '', price: 55, kcal: 680, tags: ['宵夜', '聚餐'] },
    { id: 'p12', catId: 'junk', name: '辣条 / 薯片', brand: '', price: 8, kcal: 320, tags: ['解馋'] }
  ];

  const DEFAULT_TAGS = [
    '无糖', '三分糖', '五分糖', '全糖',
    '少冰', '去冰', '热饮',
    '加班续命', '宵夜', '解馋', '聚餐'
  ];

  const EMOJI_CHOICES = [
    '🧋', '🥤', '☕', '🍔', '🍟', '🍕', '🍗', '🍰',
    '🍩', '🍦', '🍫', '🍜', '🍢', '🍺', '🍷', '🥗',
    '🍓', '🥨', '🥐', '🌮'
  ];

  const COLOR_CHOICES = [
    '#D98A4E', '#3B82F6', '#78523A', '#E85D56',
    '#8B6CE8', '#10B981', '#EC4899', '#F59E0B',
    '#0EA5E9', '#64748B'
  ];

  // State
  let state = loadState();
  let activeTab = 'home';
  let homeCatFilter = 'all';
  let homeSearchQuery = '';
  let statsPeriod = 'week';
  let presetManageFilter = 'all';
  let calYear = new Date().getFullYear();
  let calMonth = new Date().getMonth();
  let selectedCalDate = null;

  // Modal working state
  let modalSelectedCatId = state.categories[0]?.id || 'milktea';
  let modalSelectedTags = new Set();
  let modalSelectedMood = '😋 超满足';
  let modalSelectedColor = COLOR_CHOICES[0];

  function createDefaultState() {
    return {
      categories: structuredClone(DEFAULT_CATEGORIES),
      presets: structuredClone(DEFAULT_PRESETS),
      tags: [...DEFAULT_TAGS],
      logs: []
    };
  }

  function loadState() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return createDefaultState();
      const parsed = JSON.parse(raw);
      return {
        categories: Array.isArray(parsed.categories) && parsed.categories.length ? parsed.categories : structuredClone(DEFAULT_CATEGORIES),
        presets: Array.isArray(parsed.presets) ? parsed.presets : structuredClone(DEFAULT_PRESETS),
        tags: Array.isArray(parsed.tags) ? parsed.tags : [...DEFAULT_TAGS],
        logs: Array.isArray(parsed.logs) ? parsed.logs : []
      };
    } catch {
      return createDefaultState();
    }
  }

  function saveState() {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  }

  function uid(prefix = 'id') {
    return `${prefix}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 7)}`;
  }

  function escapeHtml(str) {
    return String(str ?? '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function toLocalDateKey(dateObj) {
    const d = dateObj instanceof Date ? dateObj : new Date(dateObj);
    const y = d.getFullYear();
    const m = String(d.getMonth() + 1).padStart(2, '0');
    const day = String(d.getDate()).padStart(2, '0');
    return `${y}-${m}-${day}`;
  }

  function toDatetimeLocalValue(dateObj) {
    const d = dateObj instanceof Date ? dateObj : new Date(dateObj);
    const pad = (n) => String(n).padStart(2, '0');
    return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
  }

  function formatTimeHM(iso) {
    const d = new Date(iso);
    return `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
  }

  function formatMoney(n) {
    const num = Number(n) || 0;
    return Number.isInteger(num) ? `¥${num}` : `¥${num.toFixed(1)}`;
  }

  function getCategory(catId) {
    return state.categories.find((c) => c.id === catId) || {
      id: catId,
      name: '其他',
      emoji: '🍽️',
      color: '#64748B'
    };
  }

  function hexToSoftBg(hex) {
    if (!hex || !hex.startsWith('#') || hex.length !== 7) return '#F4EFE6';
    return `${hex}1F`;
  }

  let toastTimer = null;
  function showToast(msg) {
    const el = document.getElementById('toast');
    el.textContent = msg;
    el.classList.remove('hidden');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => el.classList.add('hidden'), 2200);
  }

  // ==================== RENDER HEADER ====================
  function renderHeader() {
    const now = new Date();
    const weekdays = ['周日', '周一', '周二', '周三', '周四', '周五', '周六'];
    document.getElementById('headerDate').textContent =
      `${now.getFullYear()}年${now.getMonth() + 1}月${now.getDate()}日 · ${weekdays[now.getDay()]}`;
  }

  // ==================== RENDER HOME ====================
  function renderHome() {
    renderTodayHero();
    renderQuickAccess();
    renderHomeFilterPills();
    renderTimeline();
  }

  function renderTodayHero() {
    const todayKey = toLocalDateKey(new Date());
    const todayLogs = state.logs.filter((l) => toLocalDateKey(l.timestamp) === todayKey);
    const count = todayLogs.length;
    const spend = todayLogs.reduce((sum, l) => sum + (Number(l.price) || 0), 0);
    const kcal = todayLogs.reduce((sum, l) => sum + (Number(l.kcal) || 0), 0);

    document.getElementById('todayCount').textContent = count;
    document.getElementById('todaySpend').textContent = formatMoney(spend);
    document.getElementById('todayKcal').textContent = Math.round(kcal);

    const badge = document.getElementById('todayBadge');
    if (count === 0) {
      badge.textContent = '🥗 今日清淡养生中';
    } else if (count === 1) {
      badge.textContent = '✨ 适度快乐，刚刚好';
    } else if (count <= 3) {
      badge.textContent = '🧋 快乐续命模式开启';
    } else {
      badge.textContent = '🏆 今日放纵大师';
    }
  }

  function renderQuickAccess() {
    const catRow = document.getElementById('quickCatRow');
    catRow.innerHTML = state.categories.map((cat) => `
      <button class="quick-cat-card" data-quick-cat="${escapeHtml(cat.id)}" style="border-color: ${hexToSoftBg(cat.color)};">
        <span class="quick-cat-emoji">${escapeHtml(cat.emoji)}</span>
        <span class="quick-cat-name">${escapeHtml(cat.name)}</span>
      </button>
    `).join('');

    const presetRow = document.getElementById('quickPresetRow');
    const quickPresets = state.presets.slice(0, 12);
    presetRow.innerHTML = quickPresets.map((p) => {
      const cat = getCategory(p.catId);
      return `
        <button class="quick-preset-pill" data-instant-preset="${escapeHtml(p.id)}" title="点一下直接记一笔">
          <span>${escapeHtml(cat.emoji)}</span>
          <span>${escapeHtml(p.name)}</span>
        </button>
      `;
    }).join('');
  }

  function renderHomeFilterPills() {
    const container = document.getElementById('filterPills');
    const items = [
      { id: 'all', label: '全部' },
      ...state.categories.map((c) => ({ id: c.id, label: `${c.emoji} ${c.name}` }))
    ];
    container.innerHTML = items.map((item) => `
      <button class="filter-pill ${homeCatFilter === item.id ? 'active' : ''}" data-filter-cat="${escapeHtml(item.id)}">
        ${escapeHtml(item.label)}
      </button>
    `).join('');
  }

  function renderTimeline() {
    const container = document.getElementById('timelineContainer');
    const q = homeSearchQuery.trim().toLowerCase();

    const filtered = state.logs
      .filter((l) => homeCatFilter === 'all' || l.catId === homeCatFilter)
      .filter((l) => {
        if (!q) return true;
        const cat = getCategory(l.catId);
        const hay = [l.name, l.brand, l.note, l.mood, cat.name, ...(l.tags || [])].join(' ').toLowerCase();
        return hay.includes(q);
      })
      .sort((a, b) => new Date(b.timestamp) - new Date(a.timestamp));

    if (!filtered.length) {
      container.innerHTML = `
        <div class="empty-state">
          <div class="empty-emoji">🧋</div>
          <p class="empty-title">${state.logs.length ? '没有找到匹配的记录' : '还没有饮食记录'}</p>
          <p class="empty-desc">${state.logs.length ? '试试换个关键词或切换分类筛选' : '点上方「快速打卡」秒记一杯奶茶、咖啡或垃圾食品吧！'}</p>
          ${!state.logs.length ? '<button class="small-primary-btn" id="emptyLoadDemoBtn">✨ 先载入几条示例看看效果</button>' : ''}
        </div>
      `;
      const demoBtn = document.getElementById('emptyLoadDemoBtn');
      if (demoBtn) demoBtn.addEventListener('click', loadDemoData);
      return;
    }

    const groups = new Map();
    for (const log of filtered) {
      const key = toLocalDateKey(log.timestamp);
      if (!groups.has(key)) groups.set(key, []);
      groups.get(key).push(log);
    }

    const todayKey = toLocalDateKey(new Date());
    const yesterday = new Date();
    yesterday.setDate(yesterday.getDate() - 1);
    const yesterdayKey = toLocalDateKey(yesterday);

    let html = '';
    for (const [dateKey, logs] of groups.entries()) {
      let dayLabel = dateKey;
      if (dateKey === todayKey) dayLabel = '今天';
      else if (dateKey === yesterdayKey) dayLabel = '昨天';
      else {
        const [y, m, d] = dateKey.split('-');
        dayLabel = `${Number(m)}月${Number(d)}日 (${y})`;
      }

      const daySpend = logs.reduce((s, l) => s + (Number(l.price) || 0), 0);
      const dayKcal = logs.reduce((s, l) => s + (Number(l.kcal) || 0), 0);

      html += `
        <div class="day-group">
          <div class="day-header">
            <span class="day-title">${escapeHtml(dayLabel)}</span>
            <span class="day-summary">${logs.length} 笔 · ${formatMoney(daySpend)}${dayKcal ? ` · ${Math.round(dayKcal)} kcal` : ''}</span>
          </div>
          ${logs.map(renderLogCard).join('')}
        </div>
      `;
    }
    container.innerHTML = html;
  }

  function renderLogCard(log) {
    const cat = getCategory(log.catId);
    const tagsHtml = (log.tags || []).map((t) => `<span class="mini-tag">${escapeHtml(t)}</span>`).join('');
    const kcalHtml = Number(log.kcal) > 0 ? `<span class="mini-tag kcal">${Math.round(log.kcal)} kcal</span>` : '';
    const moodHtml = log.mood ? `<span class="mini-tag mood">${escapeHtml(log.mood)}</span>` : '';
    const priceHtml = Number(log.price) > 0 ? `<span class="log-price">${formatMoney(log.price)}</span>` : '';

    return `
      <div class="log-card" data-edit-log="${escapeHtml(log.id)}">
        <div class="log-avatar" style="background:${hexToSoftBg(cat.color)};">${escapeHtml(cat.emoji)}</div>
        <div class="log-body">
          <div class="log-top-line">
            <div>
              <span class="log-name">${escapeHtml(log.name)}</span>
              ${log.brand ? `<span class="log-brand">@${escapeHtml(log.brand)}</span>` : ''}
            </div>
            ${priceHtml}
          </div>
          <div class="log-meta">
            ${moodHtml}${tagsHtml}${kcalHtml}
          </div>
          <div class="log-bottom-line">
            <span class="log-note">${escapeHtml(log.note || cat.name)}</span>
            <span>${formatTimeHM(log.timestamp)}</span>
          </div>
        </div>
      </div>
    `;
  }

  // ==================== RENDER STATS ====================
  function getFilteredStatsLogs() {
    const now = new Date();
    if (statsPeriod === 'all') return state.logs;
    const days = statsPeriod === 'week' ? 7 : 30;
    const start = new Date(now.getFullYear(), now.getMonth(), now.getDate() - (days - 1));
    return state.logs.filter((l) => new Date(l.timestamp) >= start);
  }

  function renderStats() {
    const logs = getFilteredStatsLogs();
    const totalCount = logs.length;
    const totalSpend = logs.reduce((s, l) => s + (Number(l.price) || 0), 0);
    const totalKcal = logs.reduce((s, l) => s + (Number(l.kcal) || 0), 0);

    const periodDays = statsPeriod === 'week' ? 7 : statsPeriod === 'month' ? 30 : Math.max(1, new Set(logs.map((l) => toLocalDateKey(l.timestamp))).size);

    document.getElementById('statTotalCount').textContent = totalCount;
    document.getElementById('statAvgPerDay').textContent = `日均 ${(totalCount / periodDays).toFixed(1)} 次`;
    document.getElementById('statTotalSpend').textContent = formatMoney(totalSpend);
    document.getElementById('statAvgPrice').textContent = `均价 ${formatMoney(totalCount ? totalSpend / totalCount : 0)}`;
    document.getElementById('statTotalKcal').textContent = Math.round(totalKcal);

    // Category Breakdown
    const catCounts = new Map();
    for (const l of logs) {
      catCounts.set(l.catId, (catCounts.get(l.catId) || 0) + 1);
    }
    const sortedCats = [...catCounts.entries()].sort((a, b) => b[1] - a[1]);

    if (sortedCats.length) {
      const topCat = getCategory(sortedCats[0][0]);
      document.getElementById('statTopCat').textContent = `${topCat.emoji} ${topCat.name}`;
      document.getElementById('statTopCatSub').textContent = `共 ${sortedCats[0][1]} 次`;
    } else {
      document.getElementById('statTopCat').textContent = '-';
      document.getElementById('statTopCatSub').textContent = '暂无数据';
    }

    document.getElementById('catBreakdownTotal').textContent = `共 ${totalCount} 笔`;
    const breakdownEl = document.getElementById('catBreakdownChart');
    if (!sortedCats.length) {
      breakdownEl.innerHTML = '<p class="panel-desc" style="margin:0;">该时间段暂无记录</p>';
    } else {
      breakdownEl.innerHTML = sortedCats.map(([catId, count]) => {
        const cat = getCategory(catId);
        const pct = Math.round((count / totalCount) * 100);
        const catSpend = logs.filter((l) => l.catId === catId).reduce((s, l) => s + (Number(l.price) || 0), 0);
        return `
          <div class="breakdown-item">
            <div class="breakdown-top">
              <span class="breakdown-name">${escapeHtml(cat.emoji)} ${escapeHtml(cat.name)}</span>
              <span class="breakdown-nums">${count} 次 (${pct}%) · ${formatMoney(catSpend)}</span>
            </div>
            <div class="breakdown-track">
              <div class="breakdown-fill" style="width:${pct}%; background:${cat.color};"></div>
            </div>
          </div>
        `;
      }).join('');
    }

    // Trend Chart (last 7 or 10 days)
    const trendDays = statsPeriod === 'week' ? 7 : 10;
    document.getElementById('trendTitle').textContent = `近 ${trendDays} 天频次趋势`;
    const dayBuckets = [];
    const today = new Date();
    for (let i = trendDays - 1; i >= 0; i--) {
      const d = new Date(today.getFullYear(), today.getMonth(), today.getDate() - i);
      const key = toLocalDateKey(d);
      const count = state.logs.filter((l) => toLocalDateKey(l.timestamp) === key).length;
      dayBuckets.push({
        label: `${d.getMonth() + 1}/${d.getDate()}`,
        count
      });
    }
    const maxVal = Math.max(1, ...dayBuckets.map((b) => b.count));
    document.getElementById('trendChart').innerHTML = dayBuckets.map((b) => {
      const h = b.count ? Math.max(14, Math.round((b.count / maxVal) * 84)) : 4;
      return `
        <div class="trend-col">
          <span class="trend-count">${b.count || ''}</span>
          <div class="trend-bar ${b.count ? '' : 'zero'}" style="height:${h}px;"></div>
          <span class="trend-label">${b.label}</span>
        </div>
      `;
    }).join('');

    // Top 5 Items
    const itemMap = new Map();
    for (const l of logs) {
      const key = `${l.name}__${l.catId}`;
      const cur = itemMap.get(key) || { name: l.name, catId: l.catId, count: 0, spend: 0 };
      cur.count += 1;
      cur.spend += Number(l.price) || 0;
      itemMap.set(key, cur);
    }
    const topItems = [...itemMap.values()].sort((a, b) => b.count - a.count || b.spend - a.spend).slice(0, 5);
    const topEl = document.getElementById('topItemsList');
    if (!topItems.length) {
      topEl.innerHTML = '<p class="panel-desc" style="margin:0;">还没有足够的数据生成榜单</p>';
    } else {
      topEl.innerHTML = topItems.map((item, idx) => {
        const cat = getCategory(item.catId);
        return `
          <div class="top-item-row">
            <div>
              <span class="top-rank r${idx + 1}">${idx + 1}</span>
              <span>${escapeHtml(cat.emoji)} ${escapeHtml(item.name)}</span>
            </div>
            <span class="breakdown-nums">${item.count} 次 · ${formatMoney(item.spend)}</span>
          </div>
        `;
      }).join('');
    }

    renderCalendar();
  }

  function renderCalendar() {
    document.getElementById('calendarMonthTitle').textContent = `${calYear}年${calMonth + 1}月 放纵日历`;
    const grid = document.getElementById('calendarGrid');
    const firstDay = new Date(calYear, calMonth, 1);
    const startWeekday = (firstDay.getDay() + 6) % 7; // Monday = 0
    const daysInMonth = new Date(calYear, calMonth + 1, 0).getDate();
    const todayKey = toLocalDateKey(new Date());

    // Map dateKey -> logs
    const logsByDay = new Map();
    for (const l of state.logs) {
      const k = toLocalDateKey(l.timestamp);
      if (!logsByDay.has(k)) logsByDay.set(k, []);
      logsByDay.get(k).push(l);
    }

    let cells = '';
    for (let i = 0; i < startWeekday; i++) {
      cells += '<div class="cal-cell empty"></div>';
    }
    for (let day = 1; day <= daysInMonth; day++) {
      const key = `${calYear}-${String(calMonth + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
      const dayLogs = logsByDay.get(key) || [];
      const dots = dayLogs.slice(0, 6).map((l) => {
        const cat = getCategory(l.catId);
        return `<span class="cal-dot" style="background:${cat.color};"></span>`;
      }).join('');

      const classes = ['cal-cell'];
      if (key === todayKey) classes.push('today');
      if (key === selectedCalDate) classes.push('selected');

      cells += `
        <button class="${classes.join(' ')}" data-cal-date="${key}">
          <span>${day}</span>
          <span class="cal-dots">${dots}</span>
        </button>
      `;
    }
    grid.innerHTML = cells;

    const detailEl = document.getElementById('calendarDayDetail');
    if (selectedCalDate) {
      const dayLogs = logsByDay.get(selectedCalDate) || [];
      detailEl.classList.remove('hidden');
      if (!dayLogs.length) {
        detailEl.innerHTML = `<strong>${selectedCalDate}</strong>：这一天很自律，没有任何放纵记录 🥗`;
      } else {
        detailEl.innerHTML = `
          <div style="margin-bottom:6px;"><strong>${selectedCalDate}</strong>（共 ${dayLogs.length} 笔）</div>
          ${dayLogs.map((l) => {
            const c = getCategory(l.catId);
            return `<div style="padding:3px 0;">${escapeHtml(c.emoji)} ${escapeHtml(l.name)} ${l.price ? `· ${formatMoney(l.price)}` : ''} <span style="color:var(--text-muted);font-size:11px;">${formatTimeHM(l.timestamp)}</span></div>`;
          }).join('')}
        `;
      }
    } else {
      detailEl.classList.add('hidden');
    }
  }

  // ==================== RENDER CUSTOMIZE ====================
  function renderCustomize() {
    // Categories
    const catList = document.getElementById('manageCatList');
    catList.innerHTML = state.categories.map((cat) => {
      const count = state.logs.filter((l) => l.catId === cat.id).length;
      return `
        <div class="manage-row">
          <div class="manage-left">
            <div class="manage-badge" style="background:${hexToSoftBg(cat.color)};">${escapeHtml(cat.emoji)}</div>
            <div>
              <div class="manage-title">${escapeHtml(cat.name)}</div>
              <div class="manage-sub">已记录 ${count} 笔</div>
            </div>
          </div>
          <button class="manage-edit-btn" data-edit-cat="${escapeHtml(cat.id)}">编辑</button>
        </div>
      `;
    }).join('');

    // Preset category filter
    const filterEl = document.getElementById('presetCatFilter');
    const filterItems = [{ id: 'all', label: '全部' }, ...state.categories.map((c) => ({ id: c.id, label: `${c.emoji} ${c.name}` }))];
    filterEl.innerHTML = filterItems.map((i) => `
      <button class="filter-pill ${presetManageFilter === i.id ? 'active' : ''}" data-preset-filter="${escapeHtml(i.id)}">
        ${escapeHtml(i.label)}
      </button>
    `).join('');

    // Presets list
    const presetsList = document.getElementById('managePresetList');
    const filteredPresets = state.presets.filter((p) => presetManageFilter === 'all' || p.catId === presetManageFilter);
    if (!filteredPresets.length) {
      presetsList.innerHTML = '<p class="panel-desc" style="margin:0;">该分类下还没有快捷模板，点右上角新增吧</p>';
    } else {
      presetsList.innerHTML = filteredPresets.map((p) => {
        const cat = getCategory(p.catId);
        return `
          <div class="manage-row">
            <div class="manage-left">
              <div class="manage-badge" style="background:${hexToSoftBg(cat.color)};">${escapeHtml(cat.emoji)}</div>
              <div>
                <div class="manage-title">${escapeHtml(p.name)} ${p.brand ? `<span class="manage-sub">@${escapeHtml(p.brand)}</span>` : ''}</div>
                <div class="manage-sub">${formatMoney(p.price || 0)} · ${p.kcal || 0} kcal ${(p.tags || []).length ? `· ${escapeHtml(p.tags.join(' '))}` : ''}</div>
              </div>
            </div>
            <button class="manage-edit-btn" data-edit-preset="${escapeHtml(p.id)}">编辑</button>
          </div>
        `;
      }).join('');
    }

    // Tags
    const tagsEl = document.getElementById('manageTagsList');
    tagsEl.innerHTML = state.tags.map((tag) => `
      <span class="tag-chip-manage">
        <span>${escapeHtml(tag)}</span>
        <button data-remove-tag="${escapeHtml(tag)}" aria-label="删除标签">×</button>
      </span>
    `).join('');
  }

  // ==================== LOG MODAL ====================
  function openLogModal({ logId = null, defaultCatId = null } = {}) {
    const modal = document.getElementById('logModal');
    const title = document.getElementById('logModalTitle');
    const delBtn = document.getElementById('deleteLogBtn');

    if (logId) {
      const log = state.logs.find((l) => l.id === logId);
      if (!log) return;
      title.textContent = '编辑饮食记录';
      delBtn.classList.remove('hidden');
      document.getElementById('logIdInput').value = log.id;
      modalSelectedCatId = log.catId;
      document.getElementById('logNameInput').value = log.name || '';
      document.getElementById('logBrandInput').value = log.brand || '';
      document.getElementById('logPriceInput').value = log.price ?? '';
      document.getElementById('logKcalInput').value = log.kcal ?? '';
      document.getElementById('logTimeInput').value = toDatetimeLocalValue(log.timestamp);
      document.getElementById('logNoteInput').value = log.note || '';
      modalSelectedTags = new Set(log.tags || []);
      modalSelectedMood = log.mood || '😋 超满足';
    } else {
      title.textContent = '记一笔快乐饮食';
      delBtn.classList.add('hidden');
      document.getElementById('logIdInput').value = '';
      modalSelectedCatId = defaultCatId || state.categories[0]?.id || 'milktea';
      document.getElementById('logNameInput').value = '';
      document.getElementById('logBrandInput').value = '';
      document.getElementById('logPriceInput').value = '';
      document.getElementById('logKcalInput').value = '';
      document.getElementById('logTimeInput').value = toDatetimeLocalValue(new Date());
      document.getElementById('logNoteInput').value = '';
      modalSelectedTags = new Set();
      modalSelectedMood = '😋 超满足';
    }

    renderLogModalPickers();
    modal.classList.remove('hidden');
  }

  function renderLogModalPickers() {
    // Categories
    const catPicker = document.getElementById('logCatPicker');
    catPicker.innerHTML = state.categories.map((c) => `
      <button type="button" class="cat-pick-btn ${modalSelectedCatId === c.id ? 'active' : ''}" data-pick-cat="${escapeHtml(c.id)}">
        <span>${escapeHtml(c.emoji)}</span>
        <span>${escapeHtml(c.name)}</span>
      </button>
    `).join('');

    // Presets for selected category
    const presetsGroup = document.getElementById('logPresetsGroup');
    const presetsChips = document.getElementById('logPresetChips');
    const catPresets = state.presets.filter((p) => p.catId === modalSelectedCatId);
    if (catPresets.length) {
      presetsGroup.classList.remove('hidden');
      presetsChips.innerHTML = catPresets.map((p) => `
        <button type="button" class="preset-chip" data-fill-preset="${escapeHtml(p.id)}">${escapeHtml(p.name)}</button>
      `).join('');
    } else {
      presetsGroup.classList.add('hidden');
    }

    // Tags
    const tagPicker = document.getElementById('logTagPicker');
    const allTags = Array.from(new Set([...state.tags, ...modalSelectedTags]));
    tagPicker.innerHTML = allTags.map((t) => `
      <button type="button" class="tag-pick-btn ${modalSelectedTags.has(t) ? 'active' : ''}" data-pick-tag="${escapeHtml(t)}">
        ${escapeHtml(t)}
      </button>
    `).join('');

    // Mood
    document.querySelectorAll('#logMoodPicker .mood-btn').forEach((btn) => {
      btn.classList.toggle('active', btn.dataset.mood === modalSelectedMood);
    });
  }

  function instantLogPreset(presetId) {
    const preset = state.presets.find((p) => p.id === presetId);
    if (!preset) return;
    const cat = getCategory(preset.catId);
    const newLog = {
      id: uid('log'),
      catId: preset.catId,
      name: preset.name,
      brand: preset.brand || '',
      price: Number(preset.price) || 0,
      kcal: Number(preset.kcal) || 0,
      tags: [...(preset.tags || [])],
      mood: '😋 超满足',
      note: '',
      timestamp: new Date().toISOString()
    };
    state.logs.unshift(newLog);
    saveState();
    renderAll();
    showToast(`已秒记 ${cat.emoji} ${preset.name}！点卡片可微调`);
  }

  // ==================== CATEGORY MODAL ====================
  function openCategoryModal(catId = null) {
    const modal = document.getElementById('catModal');
    const title = document.getElementById('catModalTitle');
    const delBtn = document.getElementById('deleteCatBtn');

    if (catId) {
      const cat = state.categories.find((c) => c.id === catId);
      if (!cat) return;
      title.textContent = '编辑分类';
      delBtn.classList.toggle('hidden', state.categories.length <= 1);
      document.getElementById('catIdInput').value = cat.id;
      document.getElementById('catNameInput').value = cat.name;
      document.getElementById('catEmojiInput').value = cat.emoji;
      modalSelectedColor = cat.color;
    } else {
      title.textContent = '新增自定义分类';
      delBtn.classList.add('hidden');
      document.getElementById('catIdInput').value = '';
      document.getElementById('catNameInput').value = '';
      document.getElementById('catEmojiInput').value = '🍰';
      modalSelectedColor = COLOR_CHOICES[Math.floor(Math.random() * COLOR_CHOICES.length)];
    }

    document.getElementById('emojiQuickGrid').innerHTML = EMOJI_CHOICES.map((e) => `
      <button type="button" class="emoji-pick-btn" data-pick-emoji="${e}">${e}</button>
    `).join('');

    renderColorSwatches();
    modal.classList.remove('hidden');
  }

  function renderColorSwatches() {
    document.getElementById('colorSwatches').innerHTML = COLOR_CHOICES.map((color) => `
      <button type="button" class="color-swatch ${modalSelectedColor === color ? 'active' : ''}" data-pick-color="${color}" style="background:${color};"></button>
    `).join('');
  }

  // ==================== PRESET MODAL ====================
  function openPresetModal(presetId = null) {
    const modal = document.getElementById('presetModal');
    const title = document.getElementById('presetModalTitle');
    const delBtn = document.getElementById('deletePresetBtn');
    const select = document.getElementById('presetCatSelect');

    select.innerHTML = state.categories.map((c) =>
      `<option value="${escapeHtml(c.id)}">${escapeHtml(c.emoji)} ${escapeHtml(c.name)}</option>`
    ).join('');

    if (presetId) {
      const p = state.presets.find((item) => item.id === presetId);
      if (!p) return;
      title.textContent = '编辑快捷模板';
      delBtn.classList.remove('hidden');
      document.getElementById('presetIdInput').value = p.id;
      select.value = p.catId;
      document.getElementById('presetNameInput').value = p.name;
      document.getElementById('presetBrandInput').value = p.brand || '';
      document.getElementById('presetPriceInput').value = p.price ?? '';
      document.getElementById('presetKcalInput').value = p.kcal ?? '';
      document.getElementById('presetTagsInput').value = (p.tags || []).join(' ');
    } else {
      title.textContent = '新增常吃 / 常喝模板';
      delBtn.classList.add('hidden');
      document.getElementById('presetIdInput').value = '';
      select.value = presetManageFilter !== 'all' ? presetManageFilter : (state.categories[0]?.id || '');
      document.getElementById('presetNameInput').value = '';
      document.getElementById('presetBrandInput').value = '';
      document.getElementById('presetPriceInput').value = '';
      document.getElementById('presetKcalInput').value = '';
      document.getElementById('presetTagsInput').value = '';
    }

    modal.classList.remove('hidden');
  }

  // ==================== DATA IMPORT / EXPORT / DEMO ====================
  function exportJSON() {
    const blob = new Blob([JSON.stringify(state, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `放纵手账备份_${toLocalDateKey(new Date())}.json`;
    a.click();
    URL.revokeObjectURL(url);
    showToast('已导出 JSON 备份文件');
  }

  function exportCSV() {
    const header = ['时间', '分类', '名称', '品牌', '花费(元)', '热量(kcal)', '标签', '感受', '备注'];
    const rows = state.logs.map((l) => {
      const cat = getCategory(l.catId);
      return [
        new Date(l.timestamp).toLocaleString('zh-CN'),
        cat.name,
        l.name,
        l.brand || '',
        l.price || 0,
        l.kcal || 0,
        (l.tags || []).join('/'),
        l.mood || '',
        l.note || ''
      ].map((v) => `"${String(v).replace(/"/g, '""')}"`).join(',');
    });
    const csv = '\uFEFF' + [header.join(','), ...rows].join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `放纵手账_${toLocalDateKey(new Date())}.csv`;
    a.click();
    URL.revokeObjectURL(url);
    showToast('已导出 CSV 表格');
  }

  function loadDemoData() {
    const now = Date.now();
    const hour = 3600 * 1000;
    const day = 24 * hour;
    const demoLogs = [
      { id: uid('log'), catId: 'coffee', name: '冰美式', brand: '瑞幸', price: 9.9, kcal: 15, tags: ['无糖', '少冰', '加班续命'], mood: '⚡ 续命成功', note: '早八救命水', timestamp: new Date(now - 3 * hour).toISOString() },
      { id: uid('log'), catId: 'milktea', name: '轻乳茶 / 伯牙绝弦', brand: '霸王茶姬', price: 18, kcal: 240, tags: ['少冰', '三分糖'], mood: '😋 超满足', note: '下午茶奖励自己', timestamp: new Date(now - 1 * hour).toISOString() },
      { id: uid('log'), catId: 'junk', name: '炸鸡 / 鸡翅', brand: '麦当劳', price: 29, kcal: 560, tags: ['解馋', '宵夜'], mood: '😈 罪恶快乐', note: '半夜实在没忍住', timestamp: new Date(now - 1 * day - 2 * hour).toISOString() },
      { id: uid('log'), catId: 'drink', name: '冰可乐', brand: '可口可乐', price: 4, kcal: 140, tags: ['解馋'], mood: '😋 超满足', note: '配炸鸡绝配', timestamp: new Date(now - 1 * day - 2 * hour).toISOString() },
      { id: uid('log'), catId: 'coffee', name: '生椰拿铁', brand: '瑞幸', price: 14, kcal: 230, tags: ['少冰', '三分糖'], mood: '⚡ 续命成功', note: '', timestamp: new Date(now - 2 * day).toISOString() },
      { id: uid('log'), catId: 'milktea', name: '芝士果茶', brand: '喜茶', price: 22, kcal: 360, tags: ['少冰', '三分糖', '聚餐'], mood: '😋 超满足', note: '和朋友逛街喝的', timestamp: new Date(now - 3 * day).toISOString() },
      { id: uid('log'), catId: 'junk', name: '夜宵烧烤', brand: '楼下烧烤摊', price: 62, kcal: 680, tags: ['宵夜', '聚餐'], mood: '😈 罪恶快乐', note: '烤五花肉太香了', timestamp: new Date(now - 4 * day).toISOString() }
    ];
    state.logs = [...demoLogs, ...state.logs];
    saveState();
    renderAll();
    showToast('✨ 已载入 7 条示例记录！');
  }

  // ==================== RENDER ALL ====================
  function renderAll() {
    renderHeader();
    renderHome();
    if (activeTab === 'stats') renderStats();
    if (activeTab === 'custom') renderCustomize();
  }

  // ==================== EVENT LISTENERS ====================
  function bindEvents() {
    // Bottom Navigation
    document.querySelectorAll('.nav-item').forEach((btn) => {
      btn.addEventListener('click', () => {
        activeTab = btn.dataset.tab;
        document.querySelectorAll('.nav-item').forEach((b) => b.classList.toggle('active', b === btn));
        document.querySelectorAll('.tab-view').forEach((v) => v.classList.toggle('active', v.id === `view-${activeTab}`));
        renderAll();
        window.scrollTo({ top: 0, behavior: 'smooth' });
      });
    });

    // Open Add Log
    document.getElementById('quickAddHeaderBtn').addEventListener('click', () => openLogModal());
    document.getElementById('heroLogBtn').addEventListener('click', () => openLogModal());

    // Quick category & preset clicks
    document.getElementById('quickCatRow').addEventListener('click', (e) => {
      const btn = e.target.closest('[data-quick-cat]');
      if (btn) openLogModal({ defaultCatId: btn.dataset.quickCat });
    });

    document.getElementById('quickPresetRow').addEventListener('click', (e) => {
      const btn = e.target.closest('[data-instant-preset]');
      if (btn) instantLogPreset(btn.dataset.instantPreset);
    });

    // Home Search & Filter
    const searchInput = document.getElementById('searchInput');
    const clearSearchBtn = document.getElementById('clearSearchBtn');
    searchInput.addEventListener('input', () => {
      homeSearchQuery = searchInput.value;
      clearSearchBtn.classList.toggle('hidden', !homeSearchQuery);
      renderTimeline();
    });
    clearSearchBtn.addEventListener('click', () => {
      searchInput.value = '';
      homeSearchQuery = '';
      clearSearchBtn.classList.add('hidden');
      renderTimeline();
    });

    document.getElementById('filterPills').addEventListener('click', (e) => {
      const btn = e.target.closest('[data-filter-cat]');
      if (!btn) return;
      homeCatFilter = btn.dataset.filterCat;
      renderHomeFilterPills();
      renderTimeline();
    });

    // Timeline card edit
    document.getElementById('timelineContainer').addEventListener('click', (e) => {
      const card = e.target.closest('[data-edit-log]');
      if (card) openLogModal({ logId: card.dataset.editLog });
    });

    // Stats period switcher
    document.getElementById('statsPeriodControl').addEventListener('click', (e) => {
      const btn = e.target.closest('[data-period]');
      if (!btn) return;
      statsPeriod = btn.dataset.period;
      document.querySelectorAll('#statsPeriodControl .seg-btn').forEach((b) => b.classList.toggle('active', b === btn));
      renderStats();
    });

    // Calendar nav & day click
    document.getElementById('calPrevBtn').addEventListener('click', () => {
      calMonth -= 1;
      if (calMonth < 0) { calMonth = 11; calYear -= 1; }
      selectedCalDate = null;
      renderCalendar();
    });
    document.getElementById('calNextBtn').addEventListener('click', () => {
      calMonth += 1;
      if (calMonth > 11) { calMonth = 0; calYear += 1; }
      selectedCalDate = null;
      renderCalendar();
    });
    document.getElementById('calendarGrid').addEventListener('click', (e) => {
      const btn = e.target.closest('[data-cal-date]');
      if (!btn) return;
      selectedCalDate = selectedCalDate === btn.dataset.calDate ? null : btn.dataset.calDate;
      renderCalendar();
    });

    // Close modals
    document.querySelectorAll('[data-close]').forEach((btn) => {
      btn.addEventListener('click', () => {
        document.getElementById(btn.dataset.close).classList.add('hidden');
      });
    });
    document.querySelectorAll('.modal-backdrop').forEach((backdrop) => {
      backdrop.addEventListener('click', (e) => {
        if (e.target === backdrop) backdrop.classList.add('hidden');
      });
    });

    // Log Modal interactions
    document.getElementById('logCatPicker').addEventListener('click', (e) => {
      const btn = e.target.closest('[data-pick-cat]');
      if (!btn) return;
      modalSelectedCatId = btn.dataset.pickCat;
      renderLogModalPickers();
    });

    document.getElementById('logPresetChips').addEventListener('click', (e) => {
      const btn = e.target.closest('[data-fill-preset]');
      if (!btn) return;
      const p = state.presets.find((item) => item.id === btn.dataset.fillPreset);
      if (!p) return;
      document.getElementById('logNameInput').value = p.name;
      document.getElementById('logBrandInput').value = p.brand || '';
      document.getElementById('logPriceInput').value = p.price ?? '';
      document.getElementById('logKcalInput').value = p.kcal ?? '';
      modalSelectedTags = new Set(p.tags || []);
      renderLogModalPickers();
    });

    document.getElementById('logTagPicker').addEventListener('click', (e) => {
      const btn = e.target.closest('[data-pick-tag]');
      if (!btn) return;
      const tag = btn.dataset.pickTag;
      if (modalSelectedTags.has(tag)) modalSelectedTags.delete(tag);
      else modalSelectedTags.add(tag);
      renderLogModalPickers();
    });

    document.getElementById('logMoodPicker').addEventListener('click', (e) => {
      const btn = e.target.closest('[data-mood]');
      if (!btn) return;
      modalSelectedMood = btn.dataset.mood;
      renderLogModalPickers();
    });

    // Save Log
    document.getElementById('logForm').addEventListener('submit', (e) => {
      e.preventDefault();
      const id = document.getElementById('logIdInput').value;
      const name = document.getElementById('logNameInput').value.trim();
      if (!name) return;

      const timeVal = document.getElementById('logTimeInput').value;
      const timestamp = timeVal ? new Date(timeVal).toISOString() : new Date().toISOString();

      const record = {
        id: id || uid('log'),
        catId: modalSelectedCatId,
        name,
        brand: document.getElementById('logBrandInput').value.trim(),
        price: parseFloat(document.getElementById('logPriceInput').value) || 0,
        kcal: parseFloat(document.getElementById('logKcalInput').value) || 0,
        tags: [...modalSelectedTags],
        mood: modalSelectedMood,
        note: document.getElementById('logNoteInput').value.trim(),
        timestamp
      };

      if (id) {
        const idx = state.logs.findIndex((l) => l.id === id);
        if (idx >= 0) state.logs[idx] = record;
        showToast('记录已更新');
      } else {
        state.logs.unshift(record);
        const cat = getCategory(record.catId);
        showToast(`已记录 ${cat.emoji} ${record.name}！`);
      }

      saveState();
      document.getElementById('logModal').classList.add('hidden');
      renderAll();
    });

    // Delete Log
    document.getElementById('deleteLogBtn').addEventListener('click', () => {
      const id = document.getElementById('logIdInput').value;
      if (!id) return;
      state.logs = state.logs.filter((l) => l.id !== id);
      saveState();
      document.getElementById('logModal').classList.add('hidden');
      renderAll();
      showToast('已删除该条记录');
    });

    // Customize: Categories
    document.getElementById('addCategoryBtn').addEventListener('click', () => openCategoryModal());
    document.getElementById('manageCatList').addEventListener('click', (e) => {
      const btn = e.target.closest('[data-edit-cat]');
      if (btn) openCategoryModal(btn.dataset.editCat);
    });
    document.getElementById('emojiQuickGrid').addEventListener('click', (e) => {
      const btn = e.target.closest('[data-pick-emoji]');
      if (btn) document.getElementById('catEmojiInput').value = btn.dataset.pickEmoji;
    });
    document.getElementById('colorSwatches').addEventListener('click', (e) => {
      const btn = e.target.closest('[data-pick-color]');
      if (!btn) return;
      modalSelectedColor = btn.dataset.pickColor;
      renderColorSwatches();
    });

    document.getElementById('catForm').addEventListener('submit', (e) => {
      e.preventDefault();
      const id = document.getElementById('catIdInput').value;
      const name = document.getElementById('catNameInput').value.trim();
      const emoji = document.getElementById('catEmojiInput').value.trim() || '🍽️';
      if (!name) return;

      if (id) {
        const cat = state.categories.find((c) => c.id === id);
        if (cat) {
          cat.name = name;
          cat.emoji = emoji;
          cat.color = modalSelectedColor;
        }
        showToast('分类已更新');
      } else {
        state.categories.push({ id: uid('cat'), name, emoji, color: modalSelectedColor });
        showToast(`已新增分类 ${emoji} ${name}`);
      }
      saveState();
      document.getElementById('catModal').classList.add('hidden');
      renderAll();
    });

    document.getElementById('deleteCatBtn').addEventListener('click', () => {
      const id = document.getElementById('catIdInput').value;
      if (!id || state.categories.length <= 1) return;
      if (!confirm('删除分类后，该分类下的历史记录仍会保留并显示为“其他”。确定删除吗？')) return;
      state.categories = state.categories.filter((c) => c.id !== id);
      state.presets = state.presets.filter((p) => p.catId !== id);
      if (homeCatFilter === id) homeCatFilter = 'all';
      if (presetManageFilter === id) presetManageFilter = 'all';
      saveState();
      document.getElementById('catModal').classList.add('hidden');
      renderAll();
      showToast('分类已删除');
    });

    // Customize: Presets
    document.getElementById('addPresetBtn').addEventListener('click', () => openPresetModal());
    document.getElementById('presetCatFilter').addEventListener('click', (e) => {
      const btn = e.target.closest('[data-preset-filter]');
      if (!btn) return;
      presetManageFilter = btn.dataset.presetFilter;
      renderCustomize();
    });
    document.getElementById('managePresetList').addEventListener('click', (e) => {
      const btn = e.target.closest('[data-edit-preset]');
      if (btn) openPresetModal(btn.dataset.editPreset);
    });

    document.getElementById('presetForm').addEventListener('submit', (e) => {
      e.preventDefault();
      const id = document.getElementById('presetIdInput').value;
      const name = document.getElementById('presetNameInput').value.trim();
      if (!name) return;
      const tags = document.getElementById('presetTagsInput').value
        .split(/[\s,，/]+/)
        .map((s) => s.trim())
        .filter(Boolean);

      const presetObj = {
        id: id || uid('p'),
        catId: document.getElementById('presetCatSelect').value,
        name,
        brand: document.getElementById('presetBrandInput').value.trim(),
        price: parseFloat(document.getElementById('presetPriceInput').value) || 0,
        kcal: parseFloat(document.getElementById('presetKcalInput').value) || 0,
        tags
      };

      if (id) {
        const idx = state.presets.findIndex((p) => p.id === id);
        if (idx >= 0) state.presets[idx] = presetObj;
        showToast('模板已更新');
      } else {
        state.presets.unshift(presetObj);
        showToast(`已新增模板「${name}」`);
      }
      saveState();
      document.getElementById('presetModal').classList.add('hidden');
      renderAll();
    });

    document.getElementById('deletePresetBtn').addEventListener('click', () => {
      const id = document.getElementById('presetIdInput').value;
      if (!id) return;
      state.presets = state.presets.filter((p) => p.id !== id);
      saveState();
      document.getElementById('presetModal').classList.add('hidden');
      renderAll();
      showToast('模板已删除');
    });

    // Customize: Tags
    document.getElementById('manageTagsList').addEventListener('click', (e) => {
      const btn = e.target.closest('[data-remove-tag]');
      if (!btn) return;
      state.tags = state.tags.filter((t) => t !== btn.dataset.removeTag);
      saveState();
      renderCustomize();
    });
    document.getElementById('addTagBtn').addEventListener('click', () => {
      const input = document.getElementById('newTagInput');
      const val = input.value.trim();
      if (!val) return;
      if (!state.tags.includes(val)) {
        state.tags.push(val);
        saveState();
        renderCustomize();
        showToast(`已添加标签「${val}」`);
      }
      input.value = '';
    });

    // Data actions
    document.getElementById('exportJsonBtn').addEventListener('click', exportJSON);
    document.getElementById('exportCsvBtn').addEventListener('click', exportCSV);
    document.getElementById('loadDemoBtn').addEventListener('click', loadDemoData);

    const importInput = document.getElementById('importFileInput');
    document.getElementById('importJsonBtn').addEventListener('click', () => importInput.click());
    importInput.addEventListener('change', (e) => {
      const file = e.target.files?.[0];
      if (!file) return;
      const reader = new FileReader();
      reader.onload = () => {
        try {
          const parsed = JSON.parse(reader.result);
          if (!Array.isArray(parsed.logs)) throw new Error('格式不正确');
          state = {
            categories: Array.isArray(parsed.categories) && parsed.categories.length ? parsed.categories : state.categories,
            presets: Array.isArray(parsed.presets) ? parsed.presets : state.presets,
            tags: Array.isArray(parsed.tags) ? parsed.tags : state.tags,
            logs: parsed.logs
          };
          saveState();
          renderAll();
          showToast(`成功恢复 ${state.logs.length} 条记录！`);
        } catch {
          showToast('导入失败：JSON 文件格式无效');
        }
        importInput.value = '';
      };
      reader.readAsText(file);
    });

    document.getElementById('clearAllDataBtn').addEventListener('click', () => {
      if (!confirm('确定要清空所有饮食记录吗？此操作无法撤销（建议先导出备份）。')) return;
      state.logs = [];
      saveState();
      renderAll();
      showToast('已清空所有记录');
    });
  }

  // Register Service Worker for PWA offline support
  if ('serviceWorker' in navigator && location.protocol.startsWith('http')) {
    navigator.serviceWorker.register('./sw.js').catch(() => {});
  }

  bindEvents();
  renderAll();
})();
