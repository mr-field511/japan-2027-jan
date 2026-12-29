/* ==========================================================================
   十天日本 為你準備 — 核心互動與 LocalStorage 引擎 (app.js)
   支援：雙端響應式導覽、十日行程編輯、雙幣靈活夾錢與圖表、
         Oldfield & Lexie 獨立保險報平安產生器、執喼清單及跨裝置同步備份
   ========================================================================== */

(function () {
  'use strict';

  var STORAGE_KEY = 'ten_days_japan_2027_oldfield_lexie_v1';
  var USER_VAULT_KEY = 'ten_days_japan_2027_user_vault_v1';
  var CORRUPT_BACKUP_KEY = 'ten_days_japan_2027_corrupt_backup_v1';
  var CLOUD_CFG_KEY = 'ten_days_japan_2027_cloud_cfg_v1';
  var THEME_KEY = 'ten_days_japan_theme_v1';
  var IDB_NAME = 'TenDaysJapan2027DB';
  var IDB_VERSION = 1;
  var MAX_SNAPSHOTS = 15;
  var SNAPSHOT_REASONS = {
    'expense': '更新記帳',
    'expense-delete': '刪除記帳',
    'expense-clear': '清空記帳前備份',
    'expense-sample': '載入範例記帳',
    'insurance': '更新旅遊保險',
    'hotel': '更新酒店資料',
    'flight': '更新航班資料',
    'itinerary': '更新行程',
    'checklist': '更新執喼清單',
    'photo': '更新自訂相片',
    'rate': '更改匯率',
    'budget': '更改預算',
    'import': '匯入備份資料',
    'reset-before': '重設全部前備份',
    'restore': '還原快照'
  };

  var storageStatus = {
    localStorageOk: true,
    vaultOk: true,
    idbReady: false,
    idbOk: false,
    persistentGranted: null,
    lastSaveOk: true,
    lastSaveTime: null,
    lastError: '',
    loadedFromCorruptFallback: false,
    recoveredFrom: null,
    strippedPhotosForQuota: false,
    dirtySinceSave: false
  };
  var idbInstance = null;
  var insuranceSnapTimer = null;
  var currentSnapshotCount = 0;

  var cloudRuntime = {
    inFlight: false,
    pushTimer: null,
    lastPullAt: 0,
    lastError: '',
    needsVersionPush: false
  };

  var cloudCfg = loadCloudConfig();

  var CATEGORY_META = {
    '餐飲': { icon: '🍜', color: '#FF9500' },
    '交通': { icon: '🚄', color: '#007AFF' },
    '住宿': { icon: '🏨', color: '#5856D6' },
    '滑雪': { icon: '🏂', color: '#30B0C7' },
    '購物': { icon: '🛍️', color: '#FF2D55' },
    '門票': { icon: '🎟️', color: '#34C759' },
    '航班': { icon: '✈️', color: '#007AFF' },
    '景點': { icon: '📍', color: '#30B0C7' },
    '美食': { icon: '🍣', color: '#FF9500' },
    '其他': { icon: '✨', color: '#8E8E93' }
  };

  var appState = loadState();

  var uiState = {
    activeTab: 'overview',
    selectedDay: 'all',
    onlyPendingItinerary: false,
    onlyPhotoSpots: false,
    showXM5Guide: false,
    expCurrency: 'JPY',
    expPayer: 'Oldfield',
    activeInsurancePerson: 'Oldfield',
    familyTarget: 'Oldfield',
    familyTone: 'colloquial',
    showBudgetGuide: false,
    lightbox: { open: false, dayNum: 1, index: 0 },
    pendingUploadDataUrl: ''
  };

  /* ------------------------------------------------------------------------
     Utilities & LocalStorage Persistence
     ------------------------------------------------------------------------ */
  function deepClone(obj) {
    return JSON.parse(JSON.stringify(obj));
  }

  function escHtml(str) {
    if (str === null || str === undefined) return '';
    return String(str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function uid(prefix) {
    return (prefix || 'id') + '-' + Date.now().toString(36) + '-' + Math.random().toString(36).slice(2, 6);
  }

  /* ------------------------------------------------------------------------
     Multi-Layer Persistence Engine (LocalStorage + User Vault + IndexedDB)
     ------------------------------------------------------------------------ */
  function safeReadLS(key) {
    try {
      return { ok: true, value: localStorage.getItem(key) };
    } catch (e) {
      return { ok: false, value: null, error: e };
    }
  }

  function safeWriteLS(key, str) {
    try {
      localStorage.setItem(key, str);
      var verify = localStorage.getItem(key);
      if (verify !== str) {
        return { ok: false, error: new Error('Read-back verification mismatch') };
      }
      return { ok: true };
    } catch (e) {
      return { ok: false, error: e };
    }
  }

  function isQuotaError(err) {
    if (!err) return false;
    return err.name === 'QuotaExceededError' ||
      err.name === 'NS_ERROR_DOM_QUOTA_REACHED' ||
      err.code === 22 ||
      err.code === 1014;
  }

  function sanitizeExpense(e) {
    if (!e || typeof e !== 'object') return null;
    var amt = parseFloat(e.amount);
    if (!isFinite(amt)) amt = 0;
    var shO = parseFloat(e.shareOldfield);
    var shL = parseFloat(e.shareLexie);
    return Object.assign({}, e, {
      id: e.id || uid('exp'),
      title: String(e.title || ''),
      amount: amt,
      currency: e.currency === 'HKD' ? 'HKD' : 'JPY',
      payer: e.payer === 'Lexie' ? 'Lexie' : 'Oldfield',
      splitMode: e.splitMode || 'equal',
      shareOldfield: isFinite(shO) ? shO : amt / 2,
      shareLexie: isFinite(shL) ? shL : amt / 2
    });
  }

  function extractUserVault(state) {
    var fb = window.DEFAULT_TRIP_DATA || {};
    var fbCkIds = {};
    (fb.checklist || []).forEach(function (c) { fbCkIds[c.id] = true; });

    var checklistDone = {};
    var customChecklist = [];
    (state.checklist || []).forEach(function (c) {
      if (!c) return;
      checklistDone[c.id] = !!c.done;
      if (!fbCkIds[c.id]) customChecklist.push(c);
    });

    var customItineraryByDay = {};
    var confirmedItemIds = {};
    (state.days || []).forEach(function (day) {
      var fbDay = (fb.days || []).find(function (fd) { return fd.dayNum === day.dayNum; });
      var fbItemIds = {};
      if (fbDay && Array.isArray(fbDay.items)) {
        fbDay.items.forEach(function (fi) { fbItemIds[fi.id] = true; });
      }
      (day.items || []).forEach(function (it) {
        if (!it) return;
        if (it.status === 'confirmed') confirmedItemIds[it.id] = true;
        if (!fbItemIds[it.id] && (it.isCustom || String(it.id || '').indexOf('it-') === 0)) {
          if (!customItineraryByDay[day.dayNum]) customItineraryByDay[day.dayNum] = [];
          customItineraryByDay[day.dayNum].push(it);
        }
      });
    });

    return {
      schema: 1,
      updatedAt: state.updatedAt || new Date().toISOString(),
      meta: {
        jpyRatePer100: state.meta && state.meta.jpyRatePer100,
        budgetMinPerPerson: state.meta && state.meta.budgetMinPerPerson,
        budgetMaxPerPerson: state.meta && state.meta.budgetMaxPerPerson
      },
      expenses: Array.isArray(state.expenses) ? state.expenses : [],
      deletedExpenseIds: Array.isArray(state.deletedExpenseIds) ? state.deletedExpenseIds : [],
      insurance: state.insurance || {},
      checklistDone: checklistDone,
      customChecklist: customChecklist,
      customItineraryByDay: customItineraryByDay,
      confirmedItemIds: confirmedItemIds,
      flights: Array.isArray(state.flights) ? state.flights : [],
      hotels: Array.isArray(state.hotels) ? state.hotels : []
    };
  }

  function applyUserVault(state, vault) {
    if (!vault || typeof vault !== 'object') return state;
    if (Array.isArray(vault.expenses) && vault.expenses.length && (!state.expenses || !state.expenses.length)) {
      state.expenses = vault.expenses.map(sanitizeExpense).filter(Boolean);
    }
    if (vault.insurance && typeof vault.insurance === 'object') {
      ['Oldfield', 'Lexie'].forEach(function (p) {
        if (!vault.insurance[p]) return;
        var cur = state.insurance[p] || {};
        var vIns = vault.insurance[p];
        ['insuredName', 'provider', 'policyNumber', 'hotline24h', 'emergencyContactName', 'emergencyContactPhone', 'note'].forEach(function (k) {
          if ((!cur[k] || cur[k] === '') && vIns[k]) cur[k] = vIns[k];
        });
        state.insurance[p] = cur;
      });
    }
    if (vault.meta) {
      if (isFinite(parseFloat(vault.meta.jpyRatePer100)) && parseFloat(vault.meta.jpyRatePer100) > 0) {
        state.meta.jpyRatePer100 = parseFloat(vault.meta.jpyRatePer100);
      }
      if (isFinite(parseFloat(vault.meta.budgetMinPerPerson)) && parseFloat(vault.meta.budgetMinPerPerson) > 0) {
        state.meta.budgetMinPerPerson = parseFloat(vault.meta.budgetMinPerPerson);
      }
      if (isFinite(parseFloat(vault.meta.budgetMaxPerPerson)) && parseFloat(vault.meta.budgetMaxPerPerson) >= state.meta.budgetMinPerPerson) {
        state.meta.budgetMaxPerPerson = parseFloat(vault.meta.budgetMaxPerPerson);
      }
    }
    if (vault.checklistDone && typeof vault.checklistDone === 'object') {
      state.checklist.forEach(function (c) {
        if (vault.checklistDone[c.id]) c.done = true;
      });
    }
    if (Array.isArray(vault.customChecklist)) {
      var existingCk = {};
      state.checklist.forEach(function (c) { existingCk[c.id] = true; });
      vault.customChecklist.forEach(function (cc) {
        if (cc && cc.id && !existingCk[cc.id]) {
          state.checklist.push(cc);
          existingCk[cc.id] = true;
        }
      });
    }
    if (vault.customItineraryByDay && typeof vault.customItineraryByDay === 'object') {
      state.days.forEach(function (day) {
        var extras = vault.customItineraryByDay[day.dayNum];
        if (!Array.isArray(extras) || !extras.length) return;
        var existingIt = {};
        day.items.forEach(function (it) { existingIt[it.id] = true; });
        var added = false;
        extras.forEach(function (ex) {
          if (ex && ex.id && !existingIt[ex.id]) {
            day.items.push(ex);
            existingIt[ex.id] = true;
            added = true;
          }
        });
        if (added) {
          day.items.sort(function (a, b) { return String(a.time || '').localeCompare(String(b.time || '')); });
        }
      });
    }
    if (vault.confirmedItemIds && typeof vault.confirmedItemIds === 'object') {
      state.days.forEach(function (day) {
        day.items.forEach(function (it) {
          if (vault.confirmedItemIds[it.id]) it.status = 'confirmed';
        });
      });
    }
    if (vault.updatedAt && (!state.updatedAt || vault.updatedAt > state.updatedAt)) {
      state.updatedAt = vault.updatedAt;
    }
    return state;
  }

  function stripCustomPhotosForLS(state) {
    var copy = deepClone(state);
    (copy.days || []).forEach(function (d) {
      if (Array.isArray(d.photos)) {
        d.photos = d.photos.filter(function (p) {
          return !(p && p.isCustom && typeof p.src === 'string' && p.src.indexOf('data:image/') === 0);
        });
      }
    });
    return copy;
  }

  function loadState() {
    var fallback = deepClone(window.DEFAULT_TRIP_DATA);
    storageStatus.loadedFromCorruptFallback = false;
    storageStatus.recoveredFrom = null;

    var mainRes = safeReadLS(STORAGE_KEY);
    var vaultRes = safeReadLS(USER_VAULT_KEY);
    var parsedMain = null;
    var parsedVault = null;

    if (!mainRes.ok && !vaultRes.ok) {
      storageStatus.localStorageOk = false;
      storageStatus.lastError = (mainRes.error && mainRes.error.message) || 'LocalStorage 無法讀取';
      return fallback;
    }
    storageStatus.localStorageOk = true;

    if (vaultRes.value) {
      try {
        var pv = JSON.parse(vaultRes.value);
        if (pv && typeof pv === 'object') parsedVault = pv;
      } catch (e) {}
    }

    if (mainRes.value) {
      try {
        var rawObj = JSON.parse(mainRes.value);
        if (rawObj && typeof rawObj === 'object') {
          if (!rawObj.version || rawObj.version < 21) {
            cloudRuntime.needsVersionPush = true;
          }
          parsedMain = normalizeState(rawObj, fallback);
        } else {
          throw new Error('Main state is not an object');
        }
      } catch (e) {
        // NEVER discard unreadable raw localStorage data
        try { localStorage.setItem(CORRUPT_BACKUP_KEY, mainRes.value); } catch (ignore) {}
        storageStatus.loadedFromCorruptFallback = true;
        storageStatus.lastError = '主儲存區格式異常，已保留原始資料於備份鍵';
      }
    }

    if (parsedMain) {
      if (parsedVault) {
        var mainHasNoExp = !parsedMain.expenses || !parsedMain.expenses.length;
        var vaultHasExp = Array.isArray(parsedVault.expenses) && parsedVault.expenses.length > 0;
        if (mainHasNoExp && vaultHasExp) {
          applyUserVault(parsedMain, parsedVault);
          storageStatus.recoveredFrom = 'userVault';
        }
      }
      return parsedMain;
    }

    if (parsedVault) {
      var recovered = applyUserVault(fallback, parsedVault);
      storageStatus.recoveredFrom = 'userVault';
      return recovered;
    }

    return fallback;
  }

  function normalizeState(data, fallback) {
    var isUpgradeToV21 = (!data.version || data.version < 21);

    var fbFlightMap = {};
    fallback.flights.forEach(function (ff) { fbFlightMap[ff.id] = ff; });
    var mergedFlights;
    if (!Array.isArray(data.flights) || !data.flights.length) {
      mergedFlights = fallback.flights;
    } else if (isUpgradeToV21) {
      // Upgrade all 4 flights to latest confirmed details (5P3TZ4 & 59SIHQ) while keeping any user-added custom flights
      mergedFlights = data.flights.map(function (f) {
        if ((f.id === 'fl-dom-in' || f.id === 'fl-dom-out') && fbFlightMap[f.id]) {
          return Object.assign(deepClone(fbFlightMap[f.id]), {
            bookingRef: f.bookingRef || fbFlightMap[f.id].bookingRef
          });
        }
        if ((f.id === 'fl-cx450' || f.id === 'fl-cx509') && fbFlightMap[f.id]) {
          return Object.assign(deepClone(fbFlightMap[f.id]), {
            bookingRef: f.bookingRef || fbFlightMap[f.id].bookingRef || '',
            status: f.status || 'confirmed'
          });
        }
        return f;
      });
    } else {
      mergedFlights = data.flights;
    }

    var useNewHotels = !Array.isArray(data.hotels) || !data.hotels.length ||
      (isUpgradeToV21 && data.hotels.every(function (h) { return !h.bookingRef; }));

    var fbHotelMap = {};
    fallback.hotels.forEach(function (fh) { fbHotelMap[fh.id] = fh; });
    var mergedHotels;
    if (useNewHotels) {
      mergedHotels = fallback.hotels;
    } else if (isUpgradeToV21) {
      var confirmedRefs = {
        'ht-tokyo': '1815659646',
        'ht-sapporo': '1815693845',
        'ht-hakodate': '1815696864',
        'ht-noboribetsu': '1815680912',
        'ht-tokyo-hnd': '1815705362',
        'ht-tokyo-nrt': '1815707215'
      };
      mergedHotels = [];
      data.hotels.forEach(function (h) {
        var fbh = fbHotelMap[h.id];
        if (h.id === 'ht-tokyo-end' && !h.bookingRef) {
          if (fbHotelMap['ht-tokyo-hnd']) mergedHotels.push(deepClone(fbHotelMap['ht-tokyo-hnd']));
          if (fbHotelMap['ht-tokyo-nrt']) mergedHotels.push(deepClone(fbHotelMap['ht-tokyo-nrt']));
          return;
        }
        if (confirmedRefs[h.id] && fbh && (!h.bookingRef || h.bookingRef === confirmedRefs[h.id])) {
          mergedHotels.push(deepClone(fbh));
          return;
        }
        if (fbh && (!h.checkIn || !h.checkOut)) {
          mergedHotels.push(Object.assign({}, h, {
            checkIn: h.checkIn || fbh.checkIn,
            checkOut: h.checkOut || fbh.checkOut
          }));
          return;
        }
        mergedHotels.push(h);
      });
    } else {
      mergedHotels = data.hotels.map(function (h) {
        var fbh = fbHotelMap[h.id];
        if (fbh && (!h.checkIn || !h.checkOut)) {
          return Object.assign({}, h, {
            checkIn: h.checkIn || fbh.checkIn,
            checkOut: h.checkOut || fbh.checkOut
          });
        }
        return h;
      });
    }

    var mergedDays;
    if (!Array.isArray(data.days) || !data.days.length) {
      mergedDays = fallback.days;
    } else if (isUpgradeToV21) {
      // Upgrade itinerary to v21 while preserving custom photos, custom itinerary items, and confirmed statuses
      mergedDays = fallback.days.map(function (fbDay) {
        var oldDay = data.days.find(function (od) { return od.dayNum === fbDay.dayNum; });
        var customPhotos = (oldDay && Array.isArray(oldDay.photos))
          ? oldDay.photos.filter(function (p) { return p && p.isCustom; })
          : [];
        var fbItemIds = {};
        var oldItemMap = {};
        (fbDay.items || []).forEach(function (fi) { fbItemIds[fi.id] = true; });
        if (oldDay && Array.isArray(oldDay.items)) {
          oldDay.items.forEach(function (oi) { if (oi && oi.id) oldItemMap[oi.id] = oi; });
        }
        var nextItems = (fbDay.items || []).map(function (fi) {
          var oi = oldItemMap[fi.id];
          if (oi && oi.status === 'confirmed' && fi.status !== 'confirmed') {
            return Object.assign({}, fi, { status: 'confirmed' });
          }
          return fi;
        });
        if (oldDay && Array.isArray(oldDay.items)) {
          var addedCustom = false;
          oldDay.items.forEach(function (oi) {
            if (oi && oi.id && !fbItemIds[oi.id] && (oi.isCustom || String(oi.id).indexOf('it-') === 0)) {
              nextItems.push(oi);
              addedCustom = true;
            }
          });
          if (addedCustom) {
            nextItems.sort(function (a, b) { return String(a.time || '').localeCompare(String(b.time || '')); });
          }
        }
        return Object.assign({}, fbDay, {
          items: nextItems,
          photos: (fbDay.photos || []).concat(customPhotos)
        });
      });
    } else {
      mergedDays = data.days;
    }

    var fbCkMap = {};
    fallback.checklist.forEach(function (fc) { fbCkMap[fc.id] = fc; });
    var ckRefreshIds = { 'ck-3': true, 'ck-4': true, 'ck-4b': true, 'ck-5': true, 'ck-6': true, 'ck-12': true, 'ck-15': true, 'ck-17': true, 'ck-xm5-1': true };
    var mergedChecklist = Array.isArray(data.checklist) ? data.checklist.map(function (c) {
      if (isUpgradeToV21 && ckRefreshIds[c.id] && fbCkMap[c.id]) {
        return Object.assign({}, fbCkMap[c.id], { done: !!c.done });
      }
      return c;
    }) : fallback.checklist.slice();
    var existingCkIds = {};
    mergedChecklist.forEach(function (c) { existingCkIds[c.id] = true; });
    fallback.checklist.forEach(function (fc) {
      if (!existingCkIds[fc.id]) mergedChecklist.push(fc);
    });

    var sanitizedExpenses = Array.isArray(data.expenses)
      ? data.expenses.map(sanitizeExpense).filter(Boolean)
      : [];
    var deletedIdsList = Array.isArray(data.deletedExpenseIds) ? data.deletedExpenseIds : [];

    // Seed missing pre-booked expenses & refresh confirmed MYSTAYS Haneda note when upgrading to v21 (respecting existing entries & tombstones)
    if (isUpgradeToV21 && Array.isArray(fallback.expenses) && fallback.expenses.length) {
      var fbHndExp = fallback.expenses.find(function (fe) { return fe && fe.id === 'exp-pre-ht-hnd'; });
      if (fbHndExp) {
        sanitizedExpenses = sanitizedExpenses.map(function (e) {
          if (e && e.id === 'exp-pre-ht-hnd' && String(e.note || '').indexOf('深夜入住等回覆') !== -1) {
            return Object.assign({}, e, { note: fbHndExp.note, updatedAt: fbHndExp.updatedAt });
          }
          return e;
        });
      }
      var existingExpIds = {};
      sanitizedExpenses.forEach(function (e) { if (e && e.id) existingExpIds[e.id] = true; });
      var deletedExpIds = {};
      deletedIdsList.forEach(function (t) { if (t && t.id) deletedExpIds[t.id] = true; });
      fallback.expenses.forEach(function (fe) {
        if (fe && fe.id && !existingExpIds[fe.id] && !deletedExpIds[fe.id]) {
          sanitizedExpenses.push(deepClone(fe));
          existingExpIds[fe.id] = true;
        }
      });
      sanitizedExpenses.sort(function (a, b) {
        return (Number(b.createdAt) || 0) - (Number(a.createdAt) || 0);
      });
    }

    var mergedMeta = Object.assign({}, fallback.meta, data.meta || {});
    // Upgrade old default 5.2 rate to 4.84 when migrating to v21 (preserve any other user-chosen custom rate)
    if (isUpgradeToV21 && data.meta && Number(data.meta.jpyRatePer100) === 5.2) {
      mergedMeta.jpyRatePer100 = fallback.meta.jpyRatePer100;
    }

    var oldInsO = (data.insurance && data.insurance.Oldfield) || {};
    var mergedInsOldfield = Object.assign({}, fallback.insurance.Oldfield, oldInsO);
    if (isUpgradeToV21) {
      ['provider', 'policyNumber', 'hotline24h'].forEach(function (k) {
        if (!oldInsO[k] && fallback.insurance.Oldfield[k]) {
          mergedInsOldfield[k] = fallback.insurance.Oldfield[k];
        }
      });
      if ((!oldInsO.note || String(oldInsO.note).indexOf('投保提示：') === 0) && fallback.insurance.Oldfield.note) {
        mergedInsOldfield.note = fallback.insurance.Oldfield.note;
      }
    }

    var merged = {
      version: 21,
      meta: mergedMeta,
      budgetBreakdown: fallback.budgetBreakdown,
      flights: mergedFlights,
      hotels: mergedHotels,
      insurance: {
        Oldfield: mergedInsOldfield,
        Lexie: Object.assign({}, fallback.insurance.Lexie, (data.insurance && data.insurance.Lexie) || {})
      },
      days: mergedDays,
      expenses: sanitizedExpenses,
      deletedExpenseIds: deletedIdsList,
      checklist: mergedChecklist,
      updatedAt: data.updatedAt || null
    };
    var rate = parseFloat(merged.meta.jpyRatePer100);
    if (!isFinite(rate) || rate <= 0) merged.meta.jpyRatePer100 = 4.84;
    var bMin = parseFloat(merged.meta.budgetMinPerPerson);
    var bMax = parseFloat(merged.meta.budgetMaxPerPerson);
    if (!isFinite(bMin) || bMin <= 0) merged.meta.budgetMinPerPerson = 15000;
    if (!isFinite(bMax) || bMax < bMin) merged.meta.budgetMaxPerPerson = 20000;
    return merged;
  }

  /* IndexedDB Mirror & Rolling Snapshots */
  function openIDB(callback) {
    if (typeof indexedDB === 'undefined') {
      storageStatus.idbReady = false;
      storageStatus.idbOk = false;
      if (callback) callback(null);
      return;
    }
    if (idbInstance) {
      if (callback) callback(idbInstance);
      return;
    }
    try {
      var req = indexedDB.open(IDB_NAME, IDB_VERSION);
      req.onupgradeneeded = function (ev) {
        var db = ev.target.result;
        if (!db.objectStoreNames.contains('kv')) {
          db.createObjectStore('kv', { keyPath: 'key' });
        }
        if (!db.objectStoreNames.contains('snapshots')) {
          db.createObjectStore('snapshots', { keyPath: 'id', autoIncrement: true });
        }
      };
      req.onsuccess = function (ev) {
        idbInstance = ev.target.result;
        storageStatus.idbReady = true;
        storageStatus.idbOk = true;
        if (callback) callback(idbInstance);
      };
      req.onerror = function () {
        storageStatus.idbReady = false;
        storageStatus.idbOk = false;
        if (callback) callback(null);
      };
    } catch (e) {
      storageStatus.idbReady = false;
      storageStatus.idbOk = false;
      if (callback) callback(null);
    }
  }

  function idbPutState(state, vault, reason) {
    openIDB(function (db) {
      if (!db) {
        renderStorageDiagnostics();
        return;
      }
      try {
        var shouldSnap = reason && !!SNAPSHOT_REASONS[reason];
        var stores = shouldSnap ? ['kv', 'snapshots'] : ['kv'];
        var tx = db.transaction(stores, 'readwrite');
        var kv = tx.objectStore('kv');
        kv.put({ key: 'state', value: deepClone(state), updatedAt: state.updatedAt });
        kv.put({ key: 'userVault', value: deepClone(vault), updatedAt: state.updatedAt });

        if (shouldSnap) {
          var snaps = tx.objectStore('snapshots');
          snaps.add({
            savedAt: state.updatedAt || new Date().toISOString(),
            reason: SNAPSHOT_REASONS[reason] || reason,
            expenseCount: Array.isArray(state.expenses) ? state.expenses.length : 0,
            state: deepClone(state)
          });
          var keysReq = snaps.getAllKeys();
          keysReq.onsuccess = function () {
            var keys = keysReq.result || [];
            currentSnapshotCount = keys.length;
            if (keys.length > MAX_SNAPSHOTS) {
              var toDelete = keys.slice(0, keys.length - MAX_SNAPSHOTS);
              toDelete.forEach(function (k) { snaps.delete(k); });
              currentSnapshotCount = MAX_SNAPSHOTS;
            }
          };
        }
        tx.oncomplete = function () {
          storageStatus.idbOk = true;
          updateSavedIndicator();
          renderStorageDiagnostics();
        };
        tx.onerror = function () {
          storageStatus.idbOk = false;
          renderStorageDiagnostics();
        };
      } catch (e) {
        storageStatus.idbOk = false;
        renderStorageDiagnostics();
      }
    });
  }

  function idbReadKV(callback) {
    openIDB(function (db) {
      if (!db) { callback(null, null); return; }
      try {
        var tx = db.transaction(['kv', 'snapshots'], 'readonly');
        var kv = tx.objectStore('kv');
        var sReq = kv.get('state');
        var vReq = kv.get('userVault');
        var cReq = tx.objectStore('snapshots').count();
        var sVal = null, vVal = null;
        sReq.onsuccess = function () { sVal = sReq.result ? sReq.result.value : null; };
        vReq.onsuccess = function () { vVal = vReq.result ? vReq.result.value : null; };
        cReq.onsuccess = function () { currentSnapshotCount = cReq.result || 0; };
        tx.oncomplete = function () { callback(sVal, vVal); };
        tx.onerror = function () { callback(null, null); };
      } catch (e) {
        callback(null, null);
      }
    });
  }

  function mergeCustomPhotosFromIDB(targetState, idbState) {
    if (!idbState || !Array.isArray(idbState.days)) return false;
    var restoredAny = false;
    targetState.days.forEach(function (day) {
      var idbDay = idbState.days.find(function (d) { return d.dayNum === day.dayNum; });
      if (!idbDay || !Array.isArray(idbDay.photos)) return;
      var existing = {};
      (day.photos || []).forEach(function (p) { existing[p.id] = true; });
      idbDay.photos.forEach(function (p) {
        if (p && p.isCustom && !existing[p.id]) {
          day.photos.push(p);
          existing[p.id] = true;
          restoredAny = true;
        }
      });
    });
    return restoredAny;
  }

  function saveState(silent, reason) {
    // Protect unreadable raw localStorage from being wiped during initial boot
    if (storageStatus.loadedFromCorruptFallback && reason === 'init') {
      renderStorageDiagnostics();
      return false;
    }
    var nowIso = new Date().toISOString();
    appState.updatedAt = nowIso;
    storageStatus.dirtySinceSave = false;
    storageStatus.strippedPhotosForQuota = false;

    var vault = extractUserVault(appState);
    var vaultStr = '';
    var mainStr = '';
    var vaultWrite = { ok: false };
    var mainWrite = { ok: false };

    try {
      vaultStr = JSON.stringify(vault);
      vaultWrite = safeWriteLS(USER_VAULT_KEY, vaultStr);
      storageStatus.vaultOk = vaultWrite.ok;
    } catch (e) {
      storageStatus.vaultOk = false;
      vaultWrite = { ok: false, error: e };
    }

    try {
      mainStr = JSON.stringify(appState);
      mainWrite = safeWriteLS(STORAGE_KEY, mainStr);
      if (!mainWrite.ok && isQuotaError(mainWrite.error)) {
        // Fallback: keep all expenses/insurance/itinerary/checklist in localStorage; keep heavy base64 photos in IndexedDB
        var liteStr = JSON.stringify(stripCustomPhotosForLS(appState));
        mainWrite = safeWriteLS(STORAGE_KEY, liteStr);
        if (mainWrite.ok) {
          storageStatus.strippedPhotosForQuota = true;
        }
      }
    } catch (e) {
      mainWrite = { ok: false, error: e };
    }

    storageStatus.localStorageOk = mainWrite.ok || vaultWrite.ok;
    storageStatus.lastSaveOk = mainWrite.ok || vaultWrite.ok;
    storageStatus.lastSaveTime = nowIso;

    if (!storageStatus.lastSaveOk) {
      var errObj = mainWrite.error || vaultWrite.error;
      storageStatus.lastError = (errObj && errObj.message) || '瀏覽器拒絕寫入本機儲存';
      showToast('⚠️ 無法寫入本機儲存！可能處於無痕模式或空間不足，請即下載 JSON 備份');
    } else {
      storageStatus.lastError = '';
      if (storageStatus.strippedPhotosForQuota && !silent) {
        showToast('ℹ️ 自訂相片較大，記帳同所有資料已安全存入本機，相片已轉存 IndexedDB');
      }
      if (!silent) {
        updateHeaderRate();
      }
    }

    // Mirror full state (including custom base64 photos) into IndexedDB
    if (reason !== 'pagehide') {
      idbPutState(appState, vault, reason || null);
    }

    // Schedule debounced Google Sheets cloud sync on real user edits
    var skipCloudReasons = {
      'init': true,
      'init-recover': true,
      'cloud-pull': true,
      'cloud-push': true,
      'pagehide': true,
      'expense-delete': true,
      'expense-clear': true,
      'reset-before': true
    };
    if (storageStatus.lastSaveOk && reason && !skipCloudReasons[reason]) {
      scheduleCloudPush(reason);
    }

    updateSavedIndicator();
    renderStorageDiagnostics();
    renderCloudStatus();
    return storageStatus.lastSaveOk;
  }

  function updateSavedIndicator() {
    var el = document.getElementById('last-saved-indicator');
    var expPill = document.getElementById('exp-storage-pill');
    var now = storageStatus.lastSaveTime ? new Date(storageStatus.lastSaveTime) : new Date();
    var hh = String(now.getHours()).padStart(2, '0');
    var mm = String(now.getMinutes()).padStart(2, '0');
    var ss = String(now.getSeconds()).padStart(2, '0');
    var tStr = hh + ':' + mm + ':' + ss;

    if (el) {
      if (!storageStatus.lastSaveOk) {
        el.style.color = 'var(--accent-red)';
        el.textContent = '⚠️ 儲存異常：' + (storageStatus.lastError || '無法寫入本機儲存') + ' — 請立即下載 JSON 備份！';
      } else {
        el.style.color = 'var(--accent-green)';
        var idbLabel = storageStatus.idbOk ? ' ＋ IndexedDB 雙重備份' : '';
        el.textContent = '● 已自動儲存於本機 LocalStorage' + idbLabel + '（最後驗證 ' + tStr + '）';
      }
    }
    if (expPill) {
      if (!storageStatus.lastSaveOk) {
        expPill.className = 'badge badge-clickable';
        expPill.style.background = 'rgba(255,59,48,0.14)';
        expPill.style.color = 'var(--accent-red)';
        expPill.textContent = '⚠️ 儲存受限 · 點擊檢查';
      } else {
        expPill.className = 'badge badge-confirmed badge-clickable';
        expPill.style.background = '';
        expPill.style.color = '';
        expPill.textContent = storageStatus.idbOk
          ? '● 雙重備份正常 (' + tStr + ')'
          : '● 本機已存 (' + tStr + ')';
      }
    }
  }

  function renderStorageDiagnostics() {
    var banner = document.getElementById('storage-warning-banner');
    if (banner) {
      var warnings = [];
      if (!storageStatus.lastSaveOk) {
        warnings.push('⚠️ <strong>瀏覽器拒絕儲存資料</strong>（常見於無痕／私密瀏覽模式或空間爆滿）：你輸入嘅記帳重開後將會消失！請轉用正常 Chrome／Safari 或立即去【執喼・備份】下載 JSON。');
      } else if (storageStatus.loadedFromCorruptFallback) {
        warnings.push('⚠️ <strong>偵測到舊儲存資料異常</strong>：我哋已保留原始字串避免覆蓋，請去【執喼・備份】檢查「本機還原點」或匯入備份。');
      }
      if (typeof location !== 'undefined' && location.protocol === 'file:') {
        warnings.push('ℹ️ 你現正以<strong>本機檔案 (<code>file://</code>)</strong> 開啟：呢度嘅記帳唔會同線上網址 <code>mr-field511.github.io/japan-2027-jan/</code> 共用！如你之前係喺另一邊入數，請開返同一個網址或檔案匯出 JSON 同步。');
      }
      if (warnings.length) {
        banner.style.display = 'block';
        banner.innerHTML = '<div style="background:rgba(255,149,0,0.12); border:1px solid rgba(255,149,0,0.4); border-radius:14px; padding:12px 15px; font-size:13px; line-height:1.55; color:var(--text-primary);">' +
          warnings.join('<br/>') + '</div>';
      } else {
        banner.style.display = 'none';
      }
    }

    var box = document.getElementById('storage-health-box');
    if (!box) return;
    var lsBytes = 0;
    try {
      var s1 = localStorage.getItem(STORAGE_KEY) || '';
      var s2 = localStorage.getItem(USER_VAULT_KEY) || '';
      lsBytes = s1.length + s2.length;
    } catch (e) {}
    var kb = (lsBytes / 1024).toFixed(1);
    var insCount = ['Oldfield', 'Lexie'].filter(function (p) {
      var i = appState.insurance && appState.insurance[p];
      return i && (i.provider || i.policyNumber || i.hotline24h);
    }).length;
    var ckDone = (appState.checklist || []).filter(function (c) { return c.done; }).length;
    var customPhotosCount = 0;
    (appState.days || []).forEach(function (d) {
      (d.photos || []).forEach(function (p) { if (p && p.isCustom) customPhotosCount++; });
    });
    var originLabel = (typeof location !== 'undefined' && location.protocol === 'file:')
      ? '本機檔案 (file://)'
      : (typeof location !== 'undefined' ? location.host : '未知');
    var persistLabel = storageStatus.persistentGranted === true ? '✓ 已鎖定永久保留'
      : (storageStatus.persistentGranted === false ? '瀏覽器一般管理（建議定期備份 JSON）' : '偵測中 / 未支援');

    box.innerHTML = [
      '<div style="background:var(--bg-subtle); border:1px solid var(--border-hairline); border-radius:12px; padding:11px 13px; font-size:12.5px; line-height:1.65; margin-bottom:12px;">',
      '  <div><strong>目前網址來源：</strong><code>' + escHtml(originLabel) + '</code>（唔同瀏覽器／無痕／WhatsApp 內置視窗各自獨立儲存）</div>',
      '  <div><strong>三層保護狀態：</strong>LocalStorage ' + (storageStatus.localStorageOk ? '✅' : '❌') + ' (' + kb + ' KB) · User Vault ' + (storageStatus.vaultOk ? '✅' : '❌') + ' · IndexedDB ' + (storageStatus.idbOk ? '✅' : '⚠️ 未啟用') + '</div>',
      '  <div><strong>儲存持久性：</strong>' + escHtml(persistLabel) + ' · <strong>自動還原點：</strong>' + currentSnapshotCount + ' 個</div>',
      '  <div class="tabular"><strong>已儲存內容：</strong>記帳 <strong>' + appState.expenses.length + '</strong> 筆 · 已填保單 <strong>' + insCount + '/2</strong> 份 · 執喼已剔 <strong>' + ckDone + '</strong> 項 · 自訂相片 <strong>' + customPhotosCount + '</strong> 張</div>',
      '</div>'
    ].join('\n');
  }

  window.runStorageSelfTest = function () {
    var testKey = '__tdj_storage_selftest__';
    var token = 'ok-' + Date.now() + '-' + Math.random().toString(36).slice(2, 7);
    var lsPass = false;
    var lsMsg = '';
    try {
      localStorage.setItem(testKey, token);
      var readBack = localStorage.getItem(testKey);
      localStorage.removeItem(testKey);
      lsPass = (readBack === token);
      lsMsg = lsPass ? '✅ LocalStorage 讀寫驗證成功' : '❌ LocalStorage 讀回內容唔符';
    } catch (e) {
      lsMsg = '❌ LocalStorage 寫入失敗：' + (e.message || e.name);
    }

    openIDB(function (db) {
      var idbPass = false;
      var idbMsg = '⚠️ 瀏覽器不支援 IndexedDB';
      function showResult() {
        var extra = (typeof location !== 'undefined' && location.protocol === 'file:')
          ? '<p style="font-size:12.5px; color:var(--accent-amber);">ℹ️ 注意：目前為 <code>file://</code> 本機模式，資料與線上 GitHub Pages 網址分開儲存。</p>'
          : '';
        openModal('🧪 本機儲存健康檢查報告', [
          '<div style="font-size:14px; line-height:1.8;">',
          '  <div>' + escHtml(lsMsg) + '</div>',
          '  <div>' + escHtml(idbMsg) + '</div>',
          '  <div>💾 <strong>目前記帳筆數：</strong>' + appState.expenses.length + ' 筆（已同時寫入 User Vault）</div>',
          '  <div>🕒 <strong>自動還原點數量：</strong>' + currentSnapshotCount + ' 個</div>',
          '</div>',
          extra,
          '<p style="font-size:12.5px; color:var(--text-secondary); line-height:1.55; margin-top:12px;">',
          '  💡 小貼士：Safari / Chrome 無痕模式、WhatsApp 內置瀏覽器或清除瀏覽紀錄都會清空本機儲存。建議每次大額入數後順手撳「💾 下載 JSON 備份檔」或「📲 複製 WhatsApp 同步碼」留多份底！',
          '</p>',
          '<button type="button" class="btn btn-primary" style="width:100%;" onclick="closeModal()">明白</button>'
        ].join('\n'));
      }
      if (!db) { showResult(); return; }
      try {
        var tx = db.transaction(['kv'], 'readwrite');
        var kv = tx.objectStore('kv');
        kv.put({ key: testKey, value: token });
        var gReq = kv.get(testKey);
        gReq.onsuccess = function () {
          idbPass = !!(gReq.result && gReq.result.value === token);
          kv.delete(testKey);
        };
        tx.oncomplete = function () {
          idbMsg = idbPass ? '✅ IndexedDB 雙重備份讀寫驗證成功' : '❌ IndexedDB 讀回內容唔符';
          showResult();
        };
        tx.onerror = function () {
          idbMsg = '❌ IndexedDB 寫入失敗';
          showResult();
        };
      } catch (e) {
        idbMsg = '❌ IndexedDB 錯誤：' + (e.message || e.name);
        showResult();
      }
    });
  };

  window.openSnapshotsModal = function () {
    openIDB(function (db) {
      if (!db) {
        showToast('⚠️ 目前瀏覽器未啟用 IndexedDB 自動還原點');
        return;
      }
      try {
        var tx = db.transaction(['snapshots'], 'readonly');
        var req = tx.objectStore('snapshots').getAll();
        req.onsuccess = function () {
          var list = (req.result || []).slice().reverse();
          currentSnapshotCount = list.length;
          if (!list.length) {
            openModal('🕒 本機自動還原點', '<p style="font-size:13.5px; color:var(--text-secondary);">暫時未有自動還原點。下次修改記帳、保險、酒店或執喼清單時會自動建立（最多保留最新 15 個）。</p>');
            return;
          }
          var rows = list.map(function (s) {
            var dt = new Date(s.savedAt);
            var label = dt.getFullYear() + '-' + String(dt.getMonth() + 1).padStart(2, '0') + '-' + String(dt.getDate()).padStart(2, '0') + ' ' +
              String(dt.getHours()).padStart(2, '0') + ':' + String(dt.getMinutes()).padStart(2, '0') + ':' + String(dt.getSeconds()).padStart(2, '0');
            return [
              '<div style="display:flex; justify-content:space-between; align-items:center; gap:10px; padding:10px 0; border-bottom:1px solid var(--border-hairline); flex-wrap:wrap;">',
              '  <div style="font-size:13px;">',
              '    <strong class="tabular">' + escHtml(label) + '</strong> · ' + escHtml(s.reason || '自動備份') + '<br/>',
              '    <span style="color:var(--text-secondary);">記帳 ' + (s.expenseCount || 0) + ' 筆</span>',
              '  </div>',
              '  <button type="button" class="btn btn-tinted btn-sm" onclick="restoreSnapshotById(' + Number(s.id) + ')">還原此版本</button>',
              '</div>'
            ].join('\n');
          }).join('');
          openModal('🕒 本機自動還原點（最新 ' + list.length + ' 個）', '<p style="font-size:12.5px; color:var(--text-secondary); margin-top:0;">唔小心刪除或清空咗記帳？可以一鍵還原到改動前嘅本機快照！</p>' + rows);
        };
      } catch (e) {
        showToast('⚠️ 讀取自動還原點失敗');
      }
    });
  };

  window.restoreSnapshotById = function (snapId) {
    openIDB(function (db) {
      if (!db) return;
      try {
        var tx = db.transaction(['snapshots'], 'readonly');
        var req = tx.objectStore('snapshots').get(Number(snapId));
        req.onsuccess = function () {
          var snap = req.result;
          if (!snap || !snap.state) {
            showToast('⚠️ 搵唔到該還原點');
            return;
          }
          if (!window.confirm('確定還原到呢個時間點？（記帳 ' + (snap.expenseCount || 0) + ' 筆）')) return;
          appState = normalizeState(snap.state, deepClone(window.DEFAULT_TRIP_DATA));
          storageStatus.loadedFromCorruptFallback = false;
          var ok = saveState(false, 'restore');
          closeModal();
          renderAll();
          showToast(ok ? '♻️ 已成功還原該版本資料！' : '⚠️ 已載入記憶體，但本機寫入失敗');
        };
      } catch (e) {
        showToast('⚠️ 還原失敗');
      }
    });
  };

  function showToast(msg) {
    var toast = document.getElementById('app-toast');
    if (!toast) return;
    toast.textContent = msg;
    toast.classList.add('show');
    clearTimeout(showToast._timer);
    showToast._timer = setTimeout(function () {
      toast.classList.remove('show');
    }, 2600);
  }

  function copyToClipboard(text, successMsg) {
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text).then(function () {
        showToast(successMsg || '✅ 已複製到剪貼簿');
      }).catch(function () {
        fallbackCopy(text, successMsg);
      });
    } else {
      fallbackCopy(text, successMsg);
    }
  }

  function fallbackCopy(text, successMsg) {
    var ta = document.createElement('textarea');
    ta.value = text;
    ta.style.position = 'fixed';
    ta.style.opacity = '0';
    document.body.appendChild(ta);
    ta.focus();
    ta.select();
    try {
      document.execCommand('copy');
      showToast(successMsg || '✅ 已複製到剪貼簿');
    } catch (e) {
      showToast('⚠️ 複製失敗，請手動選取複製');
    }
    document.body.removeChild(ta);
  }

  function toHKD(amount, currency) {
    var n = parseFloat(amount) || 0;
    if (currency === 'HKD') return n;
    return n * (appState.meta.jpyRatePer100 / 100);
  }

  function fmtHKD(val) {
    return 'HK$' + (parseFloat(val) || 0).toLocaleString('en-US', {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2
    });
  }

  function fmtOrig(amount, currency) {
    var n = parseFloat(amount) || 0;
    if (currency === 'JPY') {
      return '¥' + Math.round(n).toLocaleString('en-US');
    }
    return 'HK$' + n.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  }

  /* ------------------------------------------------------------------------
     Theme & Navigation
     ------------------------------------------------------------------------ */
  function applyTheme() {
    var pref = localStorage.getItem(THEME_KEY) || 'system';
    var isDark = pref === 'dark' || (pref === 'system' && window.matchMedia('(prefers-color-scheme: dark)').matches);
    document.documentElement.setAttribute('data-theme', isDark ? 'dark' : 'light');
    var metaTheme = document.getElementById('meta-theme-color');
    if (metaTheme) metaTheme.setAttribute('content', isDark ? '#000000' : '#F5F5F7');

    var iconEl = document.getElementById('theme-icon');
    var btnEl = document.getElementById('theme-toggle-btn');
    if (iconEl && btnEl) {
      if (pref === 'system') {
        iconEl.textContent = '🌗';
        btnEl.title = '外觀：跟隨系統（點擊切換淺色）';
      } else if (pref === 'light') {
        iconEl.textContent = '☀️';
        btnEl.title = '外觀：淺色模式（點擊切換深色）';
      } else {
        iconEl.textContent = '🌙';
        btnEl.title = '外觀：深色模式（點擊切換跟隨系統）';
      }
    }
  }

  window.cycleTheme = function () {
    var cur = localStorage.getItem(THEME_KEY) || 'system';
    var next = cur === 'system' ? 'light' : (cur === 'light' ? 'dark' : 'system');
    localStorage.setItem(THEME_KEY, next);
    applyTheme();
    var label = next === 'system' ? '跟隨系統外觀' : (next === 'light' ? 'Apple 淺色模式' : 'Apple 深色模式');
    showToast('🎨 已切換至：' + label);
  };

  function switchTab(tabName) {
    uiState.activeTab = tabName;
    document.querySelectorAll('.view-section').forEach(function (sec) {
      sec.classList.toggle('active', sec.id === 'view-' + tabName);
    });
    document.querySelectorAll('.nav-pill, .mobile-tab').forEach(function (btn) {
      btn.classList.toggle('active', btn.getAttribute('data-tab') === tabName);
    });
    window.scrollTo({ top: 0, behavior: 'smooth' });
    renderAll();
  }
  window.switchTab = switchTab;

  /* ------------------------------------------------------------------------
     Countdown Timer
     ------------------------------------------------------------------------ */
  function updateCountdown() {
    var now = new Date();
    var dep = new Date(appState.meta.departureISO);
    var ret = new Date(appState.meta.returnISO);
    var labelEl = document.getElementById('countdown-status-label');
    var dEl = document.getElementById('cd-days');
    var hEl = document.getElementById('cd-hours');
    var mEl = document.getElementById('cd-mins');
    var sEl = document.getElementById('cd-secs');
    if (!labelEl || !dEl) return;

    if (now < dep) {
      var diff = Math.max(0, dep - now);
      var days = Math.floor(diff / 86400000);
      var hours = Math.floor((diff % 86400000) / 3600000);
      var mins = Math.floor((diff % 3600000) / 60000);
      var secs = Math.floor((diff % 60000) / 1000);
      labelEl.textContent = '距離 CX450 起飛仲有';
      dEl.textContent = String(days);
      hEl.textContent = String(hours).padStart(2, '0');
      mEl.textContent = String(mins).padStart(2, '0');
      sEl.textContent = String(secs).padStart(2, '0');
    } else if (now >= dep && now <= ret) {
      var dayIndex = Math.min(10, Math.max(1, Math.floor((now - dep) / 86400000) + 1));
      labelEl.textContent = '❄️ 旅程進行中 · 盡情享受日本冬雪';
      dEl.textContent = 'D' + dayIndex;
      hEl.textContent = '10';
      mEl.textContent = '🇯🇵';
      sEl.textContent = '🏂';
    } else {
      labelEl.textContent = '✨ 十天日本圓滿完成 · 記得去夾錢清數';
      dEl.textContent = '10';
      hEl.textContent = '00';
      mEl.textContent = '00';
      sEl.textContent = '00';
    }
  }

  /* ------------------------------------------------------------------------
     Exchange Rate Modal
     ------------------------------------------------------------------------ */
  function updateHeaderRate() {
    var el = document.getElementById('header-rate-val');
    if (el) {
      el.textContent = 'HK$' + Number(appState.meta.jpyRatePer100).toFixed(2);
    }
    var heroPill = document.getElementById('hero-budget-pill');
    if (heroPill) {
      heroPill.textContent = '💰 預算 HK$' + Number(appState.meta.budgetMinPerPerson).toLocaleString('en-US') + ' – $' + Number(appState.meta.budgetMaxPerPerson).toLocaleString('en-US') + ' / 人';
    }
  }

  window.openBudgetModal = function () {
    var bMin = appState.meta.budgetMinPerPerson || 15000;
    var bMax = appState.meta.budgetMaxPerPerson || 20000;
    openModal('設定每人總預算區間 (HK$)', [
      '<form onsubmit="saveBudgetModal(event)">',
      '  <p style="font-size:13.5px; color:var(--text-secondary); margin-top:0; line-height:1.5;">',
      '    系統會根據 Oldfield 同 Lexie 各自實際應分擔嘅開支（已自動折算港幣），即時計算剩餘可洗 Quota 同對應日圓額度。',
      '  </p>',
      '  <div class="form-row-2">',
      '    <div class="form-group">',
      '      <label class="form-label" for="m-bmin">每人理想預算下限 (HK$)</label>',
      '      <input class="form-input tabular" id="m-bmin" type="number" step="100" min="1000" required value="' + escHtml(bMin) + '" />',
      '    </div>',
      '    <div class="form-group">',
      '      <label class="form-label" for="m-bmax">每人總預算上限 (HK$)</label>',
      '      <input class="form-input tabular" id="m-bmax" type="number" step="100" min="1000" required value="' + escHtml(bMax) + '" />',
      '    </div>',
      '  </div>',
      '  <button type="submit" class="btn btn-primary" style="width:100%;">儲存預算設定</button>',
      '</form>'
    ].join('\n'));
  };

  window.saveBudgetModal = function (e) {
    e.preventDefault();
    var bMin = parseFloat(document.getElementById('m-bmin').value);
    var bMax = parseFloat(document.getElementById('m-bmax').value);
    if (!isFinite(bMin) || !isFinite(bMax) || bMin <= 0 || bMax < bMin) {
      showToast('⚠️ 上限必須大於或等於下限');
      return;
    }
    appState.meta.budgetMinPerPerson = Math.round(bMin);
    appState.meta.budgetMaxPerPerson = Math.round(bMax);
    var savedOk = saveState(false, 'budget');
    closeModal();
    renderAll();
    if (savedOk) showToast('✅ 每人預算已更新為 HK$' + appState.meta.budgetMinPerPerson.toLocaleString('en-US') + ' – $' + appState.meta.budgetMaxPerPerson.toLocaleString('en-US'));
  };

  window.toggleBudgetGuide = function () {
    uiState.showBudgetGuide = !uiState.showBudgetGuide;
    renderExpensesView();
  };

  window.openRateModal = function () {
    var cur = Number(appState.meta.jpyRatePer100).toFixed(2);
    openModal('設定日圓兌港幣匯率', [
      '<form onsubmit="saveExchangeRate(event)">',
      '  <p style="font-size:13.5px; color:var(--text-secondary); margin-top:0; line-height:1.5;">',
      '    以香港常用「幾多算」輸入（即每 <strong>¥100 日圓 = 幾多 HK$ 港幣</strong>）。修改後所有日圓記帳會即時自動重新折算做港幣結算。',
      '  </p>',
      '  <div class="form-group">',
      '    <label class="form-label" for="modal-rate-input">每 ¥100 日圓兌換港幣 (HK$)</label>',
      '    <input class="form-input tabular" id="modal-rate-input" type="number" step="0.01" min="1" max="15" required value="' + escHtml(cur) + '" />',
      '  </div>',
      '  <div style="display:flex; gap:8px; flex-wrap:wrap; margin-bottom:16px;">',
      '    <button type="button" class="btn btn-secondary btn-sm" onclick="document.getElementById(\'modal-rate-input\').value=\'4.84\'">4.84 算 (預設)</button>',
      '    <button type="button" class="btn btn-secondary btn-sm" onclick="document.getElementById(\'modal-rate-input\').value=\'5.00\'">5.0 算</button>',
      '    <button type="button" class="btn btn-secondary btn-sm" onclick="document.getElementById(\'modal-rate-input\').value=\'5.20\'">5.2 算</button>',
      '    <button type="button" class="btn btn-secondary btn-sm" onclick="document.getElementById(\'modal-rate-input\').value=\'5.35\'">5.35 算</button>',
      '    <button type="button" class="btn btn-secondary btn-sm" onclick="document.getElementById(\'modal-rate-input\').value=\'5.50\'">5.5 算</button>',
      '  </div>',
      '  <button type="submit" class="btn btn-primary" style="width:100%;">儲存匯率</button>',
      '</form>'
    ].join('\n'));
  };

  window.saveExchangeRate = function (e) {
    e.preventDefault();
    var val = parseFloat(document.getElementById('modal-rate-input').value);
    if (!isFinite(val) || val <= 0) return;
    appState.meta.jpyRatePer100 = Math.round(val * 1000) / 1000;
    var savedOk = saveState(false, 'rate');
    closeModal();
    renderAll();
    if (savedOk) showToast('✅ 匯率已更新為 ' + appState.meta.jpyRatePer100 + ' 算');
  };

  /* ------------------------------------------------------------------------
     1. OVERVIEW RENDERER
     ------------------------------------------------------------------------ */
  function renderOverview() {
    // Flights Boarding Passes
    var flEl = document.getElementById('overview-flights-list');
    if (flEl) {
      flEl.innerHTML = appState.flights.map(function (fl) {
        var isConf = fl.status === 'confirmed';
        var badgeHtml = isConf
          ? '<span class="badge badge-confirmed">✓ 已確認</span>'
          : '<span class="badge badge-recommended">推薦建議・待預訂</span>';
        var linkHtml = fl.officialUrl
          ? '<a class="ext-link" href="' + escHtml(fl.officialUrl) + '" target="_blank" rel="noopener noreferrer">航空公司官網 ↗</a>'
          : '';
        return [
          '<div class="boarding-pass">',
          '  <div class="bp-top">',
          '    <div class="bp-flight"><span>✈️ ' + escHtml(fl.date) + ' · ' + escHtml(fl.flightNo) + '</span></div>',
          '    ' + badgeHtml,
          '  </div>',
          '  <div class="bp-route">',
          '    <div class="bp-port">',
          '      <span class="bp-iata">' + escHtml(fl.fromCode) + '</span>',
          '      <span class="bp-time tabular">' + escHtml(fl.depTime) + '</span>',
          '      <span class="bp-city">' + escHtml(fl.fromCity) + '</span>',
          '    </div>',
          '    <div class="bp-arrow">',
          '      <span>' + escHtml(fl.viaText || '直航') + '</span>',
          '      <div class="bp-line"></div>',
          '      <span>' + escHtml(fl.airline) + '</span>',
          '    </div>',
          '    <div class="bp-port right">',
          '      <span class="bp-iata">' + escHtml(fl.toCode) + '</span>',
          '      <span class="bp-time tabular">' + escHtml(fl.arrTime) + '</span>',
          '      <span class="bp-city">' + escHtml(fl.toCity) + '</span>',
          '    </div>',
          '  </div>',
          '  <div class="bp-note">',
          '    <span>' + escHtml(fl.note || '') + '</span>',
          '    ' + linkHtml,
          '  </div>',
          '</div>'
        ].join('\n');
      }).join('\n');
    }

    // Expense Snapshot
    var expBox = document.getElementById('overview-expense-box');
    if (expBox) {
      var summary = computeExpenseSummary();
      var bMax = appState.meta.budgetMaxPerPerson || 20000;
      var oldPct = Math.min(100, Math.round((summary.shareOldfield / bMax) * 100));
      var lexPct = Math.min(100, Math.round((summary.shareLexie / bMax) * 100));
      expBox.innerHTML = [
        '<div style="background:var(--bg-subtle); border:1px solid var(--border-hairline); border-radius:16px; padding:15px 16px;">',
        '  <div style="display:flex; justify-content:space-between; align-items:center;">',
        '    <span style="font-size:12px; color:var(--text-secondary); font-weight:600;">兩人累積總開支</span>',
        '    <span class="badge badge-teal tabular">每人預算 $' + (appState.meta.budgetMinPerPerson / 1000) + 'k–$' + (bMax / 1000) + 'k</span>',
        '  </div>',
        '  <div class="tabular" style="font-size:26px; font-weight:800; margin:4px 0 10px; letter-spacing:-0.02em;">' + fmtHKD(summary.totalHKD) + '</div>',
        '  <div class="tabular" style="font-size:12px; color:var(--text-secondary); margin-bottom:5px; display:flex; justify-content:space-between;">',
        '    <span>Oldfield 應分擔：<strong>' + fmtHKD(summary.shareOldfield) + '</strong> (' + oldPct + '%)</span>',
        '    <span>上限 $' + bMax.toLocaleString('en-US') + '</span>',
        '  </div>',
        '  <div class="cat-bar-track" style="height:6px; margin-bottom:8px;"><div class="cat-bar-fill" style="width:' + oldPct + '%; background:' + (summary.shareOldfield > bMax ? 'var(--accent-red)' : 'var(--accent-blue)') + ';"></div></div>',
        '  <div class="tabular" style="font-size:12px; color:var(--text-secondary); margin-bottom:5px; display:flex; justify-content:space-between;">',
        '    <span>Lexie 應分擔：<strong>' + fmtHKD(summary.shareLexie) + '</strong> (' + lexPct + '%)</span>',
        '    <span>上限 $' + bMax.toLocaleString('en-US') + '</span>',
        '  </div>',
        '  <div class="cat-bar-track" style="height:6px; margin-bottom:10px;"><div class="cat-bar-fill" style="width:' + lexPct + '%; background:' + (summary.shareLexie > bMax ? 'var(--accent-red)' : 'var(--accent-teal)') + ';"></div></div>',
        '  <div style="padding-top:10px; border-top:1px dashed var(--border-hairline); font-size:13.5px; font-weight:700; color:var(--accent-blue);">',
        '    ' + escHtml(summary.settlementHeadline),
        '  </div>',
        '</div>'
      ].join('\n');
    }

    // Readiness & Checklist Progress
    var confFlights = appState.flights.filter(function (f) { return f.status === 'confirmed'; }).length;
    var confHotels = appState.hotels.filter(function (h) { return h.status === 'confirmed'; }).length;
    var ckDone = appState.checklist.filter(function (c) { return c.done; }).length;
    var ckTotal = appState.checklist.length || 1;
    var pct = Math.round((ckDone / ckTotal) * 100);

    var statsEl = document.getElementById('overview-readiness-stats');
    var badgeEl = document.getElementById('overview-progress-badge');
    var barEl = document.getElementById('overview-checklist-bar');
    if (statsEl) {
      statsEl.innerHTML =
        '航班已確認 <strong>' + confFlights + '/' + appState.flights.length + '</strong> 程 ｜ ' +
        '酒店已確認 <strong>' + confHotels + '/' + appState.hotels.length + '</strong> 間 ｜ ' +
        '執喼清單完成 <strong>' + ckDone + '/' + appState.checklist.length + '</strong> 項';
    }
    if (badgeEl) badgeEl.textContent = '執喼 ' + pct + '%';
    if (barEl) barEl.style.width = pct + '%';

    // 10-Day Route Flow with Cover Photo Thumbnails
    var routeEl = document.getElementById('overview-route-flow');
    if (routeEl) {
      routeEl.innerHTML = appState.days.map(function (d) {
        var coverSrc = (d.photos && d.photos.length) ? d.photos[0].src : '';
        var imgHtml = coverSrc
          ? '<img class="route-node-thumb" src="' + escHtml(coverSrc) + '" alt="' + escHtml(d.region) + '" loading="lazy" />'
          : '';
        return [
          '<button type="button" class="route-node" onclick="jumpToItineraryDay(' + d.dayNum + ')">',
          '  <div class="route-node-thumb-wrap">',
          '    ' + imgHtml,
          '    <span class="route-node-day-pill tabular">DAY ' + d.dayNum + ' · ' + escHtml(d.date.slice(8) + '/1') + '</span>',
          '  </div>',
          '  <div class="route-node-body">',
          '    <div class="route-node-place">' + escHtml(d.region) + '</div>',
          '    <div class="route-node-desc">' + escHtml(d.headline) + '</div>',
          '  </div>',
          '</button>'
        ].join('\n');
      }).join('\n');
    }
  }

  window.jumpToItineraryDay = function (dayNum) {
    uiState.selectedDay = dayNum;
    switchTab('itinerary');
  };

  /* ------------------------------------------------------------------------
     2. ITINERARY RENDERER & CRUD
     ------------------------------------------------------------------------ */
  function renderItinerary() {
    var stripEl = document.getElementById('itinerary-day-strip');
    if (stripEl) {
      var chips = [
        '<button type="button" class="day-chip ' + (uiState.selectedDay === 'all' ? 'active' : '') + '" onclick="selectItineraryDay(\'all\')">全部 10 日</button>'
      ];
      appState.days.forEach(function (d) {
        var shortDate = d.date.slice(8) + '/1';
        var active = uiState.selectedDay === d.dayNum ? 'active' : '';
        chips.push(
          '<button type="button" class="day-chip tabular ' + active + '" onclick="selectItineraryDay(' + d.dayNum + ')">Day ' + d.dayNum + ' · ' + escHtml(shortDate) + '</button>'
        );
      });
      stripEl.innerHTML = chips.join('');
    }

    var filterBtn = document.getElementById('filter-pending-btn');
    if (filterBtn) {
      filterBtn.className = uiState.onlyPendingItinerary ? 'btn btn-primary btn-sm' : 'btn btn-secondary btn-sm';
      filterBtn.textContent = uiState.onlyPendingItinerary ? '✓ 正顯示待預訂項目' : '只睇待預訂項目';
    }

    var totalPhotoSpots = 0;
    appState.days.forEach(function (d) {
      d.items.forEach(function (i) { if (i.photoSpot && i.photoSpot.spot) totalPhotoSpots++; });
    });

    var photoFilterBtn = document.getElementById('filter-photo-btn');
    if (photoFilterBtn) {
      photoFilterBtn.className = uiState.onlyPhotoSpots ? 'btn btn-primary btn-sm' : 'btn btn-secondary btn-sm';
      photoFilterBtn.textContent = uiState.onlyPhotoSpots
        ? '✓ 正顯示 X-M5 打卡位 (' + totalPhotoSpots + ')'
        : '📷 只睇打卡機位 (' + totalPhotoSpots + ')';
    }

    var xm5Panel = document.getElementById('xm5-guide-panel');
    var xm5Btn = document.getElementById('toggle-xm5-guide-btn');
    if (xm5Panel) xm5Panel.style.display = uiState.showXM5Guide ? 'block' : 'none';
    if (xm5Btn) xm5Btn.textContent = uiState.showXM5Guide ? '收起 X-M5 拍攝秘笈' : '📷 X-M5 冬雪拍攝秘笈';

    var container = document.getElementById('itinerary-days-container');
    if (!container) return;

    var visibleDays = appState.days.filter(function (d) {
      return uiState.selectedDay === 'all' || d.dayNum === uiState.selectedDay;
    });

    // Helper: match hotels covering a given YYYY-MM-DD night
    function findHotelsForDate(dateStr) {
      return (appState.hotels || []).filter(function (h) {
        if (h.checkIn && h.checkOut) {
          return dateStr >= h.checkIn && dateStr < h.checkOut;
        }
        // Fallback parser for custom hotels without checkIn/checkOut ISO fields
        var m = String(h.nightsLabel || '').match(/1月(\d+)日\s*[–\-~至]\s*1月(\d+)日/);
        if (m) {
          var ci = '2027-01-' + String(m[1]).padStart(2, '0');
          var co = '2027-01-' + String(m[2]).padStart(2, '0');
          return dateStr >= ci && dateStr < co;
        }
        return false;
      });
    }

    // Track shown hotel IDs so multi-night stays are displayed ONCE ONLY (no repetition across consecutive days)
    var shownHotelIds = {};

    container.innerHTML = visibleDays.map(function (day) {
      var dayHotels = findHotelsForDate(day.date).filter(function (h) {
        if (uiState.selectedDay === 'all') {
          if (shownHotelIds[h.id]) return false;
          // In full 10-day view, show strictly once on first day of stay
          if (h.checkIn && day.date !== h.checkIn) return false;
        } else {
          if (shownHotelIds[h.id]) return false;
        }
        shownHotelIds[h.id] = true;
        return true;
      });

      var hotelSectionHtml = dayHotels.map(function (ht) {
        var isConf = ht.status === 'confirmed';
        var htBadge = isConf
          ? '<button type="button" class="badge badge-confirmed badge-clickable" onclick="toggleHotelStatus(\'' + escHtml(ht.id) + '\')" title="點擊切換預訂狀態">✓ 已確認訂房</button>'
          : '<button type="button" class="badge badge-recommended badge-clickable" onclick="toggleHotelStatus(\'' + escHtml(ht.id) + '\')" title="Book 好後點擊改為已確認">推薦酒店・待預訂</button>';
        var telClean = String(ht.phone || '').replace(/[^+\d]/g, '');

        return [
          '<div class="day-hotel-section">',
          '  <div class="day-hotel-top">',
          '    <span class="day-hotel-period">🏨 住宿資訊 · ' + escHtml(ht.nightsLabel) + ' · ' + escHtml(ht.city) + '</span>',
          '    <div style="display:flex; gap:6px; align-items:center; flex-wrap:wrap;">',
          '      ' + htBadge,
          '      <button type="button" class="mini-btn" onclick="openHotelModal(\'' + escHtml(ht.id) + '\')">編輯酒店</button>',
          '    </div>',
          '  </div>',
          '  <h3 class="day-hotel-name">' + escHtml(ht.name) + '</h3>',
          '  <div class="day-hotel-meta-grid">',
          '    <div>📍 <strong>地址：</strong>' + escHtml(ht.address) + ' <button type="button" class="mini-btn" style="padding:1px 6px; font-size:11px; color:var(--accent-blue);" onclick="copyHotelAddress(\'' + escHtml(ht.id) + '\')">複製</button></div>',
          '    <div>📞 <strong>電話：</strong>' + (telClean ? '<a class="tabular" href="tel:' + escHtml(telClean) + '">' + escHtml(ht.phone) + '</a>' : escHtml(ht.phone)) + (ht.bookingRef ? ' ｜ <strong>確認編號：</strong>' + escHtml(ht.bookingRef) : '') + '</div>',
          '  </div>',
          ht.note ? '  <div class="day-hotel-note">💡 ' + escHtml(ht.note) + '</div>' : '',
          '  <div class="day-hotel-actions">',
          '    <div class="tl-link-group">',
          ht.officialUrl ? '      <a class="ext-link" href="' + escHtml(ht.officialUrl) + '" target="_blank" rel="noopener noreferrer">🔗 酒店官網 ↗</a>' : '',
          ht.mapUrl ? '      <a class="ext-link" href="' + escHtml(ht.mapUrl) + '" target="_blank" rel="noopener noreferrer">🗺️ Google Maps 導航 ↗</a>' : '',
          '    </div>',
          '  </div>',
          '</div>'
        ].join('\n');
      }).join('\n');

      var items = day.items.filter(function (it) {
        var okPending = !uiState.onlyPendingItinerary || it.status !== 'confirmed';
        var okPhoto = !uiState.onlyPhotoSpots || (it.photoSpot && it.photoSpot.spot);
        return okPending && okPhoto;
      });

      var itemsHtml = items.length ? items.map(function (it, idx) {
        var catInfo = CATEGORY_META[it.category] || CATEGORY_META['其他'];
        var isConf = it.status === 'confirmed';
        var statusBadge = isConf
          ? '<button type="button" class="badge badge-confirmed badge-clickable" onclick="toggleItemStatus(' + day.dayNum + ', \'' + escHtml(it.id) + '\')" title="點擊切換狀態">✓ 已確認</button>'
          : '<button type="button" class="badge badge-recommended badge-clickable" onclick="toggleItemStatus(' + day.dayNum + ', \'' + escHtml(it.id) + '\')" title="Book 好後點擊改為已確認">推薦建議・待預訂</button>';

        var hasSpot = it.photoSpot && it.photoSpot.spot;
        var cameraBadge = hasSpot ? '<span class="badge badge-camera">📷 X-M5 必影機位</span>' : '';
        var spotBoxHtml = hasSpot ? [
          '<div class="xm5-spot-box">',
          '  <div class="xm5-spot-head">',
          '    <span class="xm5-spot-title">📷 黃金機位：' + escHtml(it.photoSpot.spot) + '</span>',
          it.photoSpot.filmSim ? '    <span class="xm5-film-pill">🎞️ 轉盤：' + escHtml(it.photoSpot.filmSim) + '</span>' : '',
          '  </div>',
          it.photoSpot.tip ? '  <div style="color:var(--text-secondary);">' + escHtml(it.photoSpot.tip) + '</div>' : '',
          '</div>'
        ].join('\n') : '';

        var links = [];
        if (it.officialUrl) {
          links.push('<a class="ext-link" href="' + escHtml(it.officialUrl) + '" target="_blank" rel="noopener noreferrer">🔗 ' + escHtml(it.officialLabel || '官方網站') + ' ↗</a>');
        }
        if (it.mapUrl) {
          links.push('<a class="ext-link" href="' + escHtml(it.mapUrl) + '" target="_blank" rel="noopener noreferrer">🗺️ Google Maps ↗</a>');
        }

        return [
          '<div class="timeline-item">',
          '  <div class="tl-time-col">',
          '    <span class="tl-time tabular">' + escHtml(it.time || '--:--') + '</span>',
          '    <span class="tl-cat">' + catInfo.icon + ' ' + escHtml(it.category || '行程') + '</span>',
          '  </div>',
          '  <div class="tl-body">',
          '    <div class="tl-head">',
          '      <h3 class="tl-title">' + escHtml(it.title) + '</h3>',
          '      <div style="display:flex; gap:6px; flex-wrap:wrap; align-items:center;">' + cameraBadge + statusBadge + '</div>',
          '    </div>',
          '    <p class="tl-desc">' + escHtml(it.desc || '') + '</p>',
          spotBoxHtml,
          '    <div class="tl-links">',
          '      <div class="tl-link-group">' + links.join('') + '</div>',
          '      <div class="tl-action-group">',
          '        <button type="button" class="mini-btn" onclick="moveItineraryItem(' + day.dayNum + ', \'' + escHtml(it.id) + '\', -1)" title="上移">↑</button>',
          '        <button type="button" class="mini-btn" onclick="moveItineraryItem(' + day.dayNum + ', \'' + escHtml(it.id) + '\', 1)" title="下移">↓</button>',
          '        <button type="button" class="mini-btn" onclick="openItineraryItemModal(' + day.dayNum + ', \'' + escHtml(it.id) + '\')">編輯</button>',
          '        <button type="button" class="mini-btn danger" onclick="deleteItineraryItem(' + day.dayNum + ', \'' + escHtml(it.id) + '\')">刪除</button>',
          '      </div>',
          '    </div>',
          '  </div>',
          '</div>'
        ].join('\n');
      }).join('\n') : '<div style="padding:18px; text-align:center; color:var(--text-tertiary); font-size:13.5px;">呢日暫時冇符合目前篩選條件嘅行程項目 ✨</div>';

      var photos = Array.isArray(day.photos) ? day.photos : [];
      var gridColsClass = photos.length === 3 ? ' cols-3' : '';
      var galleryHtml = [
        '<div class="day-gallery-wrap">',
        '  <div class="day-gallery-head">',
        '    <span class="day-gallery-label">📸 當日實景相簿（' + photos.length + ' 張 · 點擊放大瀏覽）</span>',
        '    <button type="button" class="mini-btn" style="color:var(--accent-blue);" onclick="openAddPhotoModal(' + day.dayNum + ')">+ 加相片</button>',
        '  </div>',
        photos.length ? ('  <div class="day-gallery-grid' + gridColsClass + '">' + photos.map(function (ph, pIdx) {
          return [
            '<button type="button" class="photo-card" onclick="openLightbox(' + day.dayNum + ', ' + pIdx + ')">',
            '  <img src="' + escHtml(ph.src) + '" alt="' + escHtml(ph.title) + '" loading="lazy" />',
            '  <span class="photo-zoom-pill" aria-hidden="true">⤢</span>',
            '  <div class="photo-card-overlay">',
            '    <span class="photo-card-title">' + escHtml(ph.title) + '</span>',
            ph.caption ? '    <span class="photo-card-sub">' + escHtml(ph.caption) + '</span>' : '',
            '  </div>',
            '</button>'
          ].join('\n');
        }).join('\n') + '</div>') : '',
        '</div>'
      ].join('\n');

      return [
        '<article class="apple-card day-card">',
        '  <div class="day-banner">',
        '    <div>',
        '      <div class="card-eyebrow tabular">DAY ' + day.dayNum + ' · ' + escHtml(day.date) + ' (' + escHtml(day.weekday) + ') · ' + escHtml(day.region) + '</div>',
        '      <h2 class="card-title">' + escHtml(day.headline) + '</h2>',
        '    </div>',
        '    <button type="button" class="btn btn-tinted btn-sm" onclick="openItineraryItemModal(' + day.dayNum + ')">+ 新增呢日行程</button>',
        '  </div>',
        day.tip ? '  <div class="day-weather-tip"><span>💡</span><span>' + escHtml(day.tip) + '</span></div>' : '',
        hotelSectionHtml,
        galleryHtml,
        '  <div class="timeline">' + itemsHtml + '</div>',
        '</article>'
      ].join('\n');
    }).join('\n');
  }

  window.selectItineraryDay = function (dayNumOrAll) {
    uiState.selectedDay = dayNumOrAll;
    renderItinerary();
  };

  window.togglePendingFilter = function () {
    uiState.onlyPendingItinerary = !uiState.onlyPendingItinerary;
    renderItinerary();
  };

  window.togglePhotoSpotFilter = function () {
    uiState.onlyPhotoSpots = !uiState.onlyPhotoSpots;
    renderItinerary();
  };

  window.toggleXM5Guide = function () {
    uiState.showXM5Guide = !uiState.showXM5Guide;
    renderItinerary();
  };

  window.toggleItemStatus = function (dayNum, itemId) {
    var day = appState.days.find(function (d) { return d.dayNum === dayNum; });
    if (!day) return;
    var item = day.items.find(function (i) { return i.id === itemId; });
    if (!item) return;
    item.status = item.status === 'confirmed' ? 'recommended' : 'confirmed';
    saveState();
    renderAll();
    showToast(item.status === 'confirmed' ? '✓ 已標記為「已確認」' : '已改回「推薦建議・待預訂」');
  };

  window.moveItineraryItem = function (dayNum, itemId, dir) {
    var day = appState.days.find(function (d) { return d.dayNum === dayNum; });
    if (!day) return;
    var idx = day.items.findIndex(function (i) { return i.id === itemId; });
    var target = idx + dir;
    if (idx < 0 || target < 0 || target >= day.items.length) return;
    var temp = day.items[idx];
    day.items[idx] = day.items[target];
    day.items[target] = temp;
    saveState();
    renderItinerary();
  };

  window.deleteItineraryItem = function (dayNum, itemId) {
    var day = appState.days.find(function (d) { return d.dayNum === dayNum; });
    if (!day) return;
    var item = day.items.find(function (i) { return i.id === itemId; });
    if (!item) return;
    if (!window.confirm('確定刪除行程「' + item.title + '」？')) return;
    day.items = day.items.filter(function (i) { return i.id !== itemId; });
    saveState();
    renderAll();
    showToast('🗑️ 已刪除行程項目');
  };

  window.openItineraryItemModal = function (dayNum, itemId) {
    var day = appState.days.find(function (d) { return d.dayNum === dayNum; });
    if (!day) return;
    var existing = itemId ? day.items.find(function (i) { return i.id === itemId; }) : null;
    var item = existing || {
      time: '12:00',
      category: '景點',
      status: 'confirmed',
      title: '',
      desc: '',
      officialUrl: '',
      officialLabel: '官方網站',
      mapUrl: ''
    };

    var cats = ['航班', '交通', '景點', '滑雪', '美食', '住宿', '購物', '其他'];
    var catOpts = cats.map(function (c) {
      return '<option value="' + c + '"' + (item.category === c ? ' selected' : '') + '>' + c + '</option>';
    }).join('');

    openModal((existing ? '編輯' : '新增') + ' Day ' + dayNum + ' 行程', [
      '<form onsubmit="saveItineraryItemModal(event, ' + dayNum + ', \'' + escHtml(itemId || '') + '\')">',
      '  <div class="form-row-2">',
      '    <div class="form-group">',
      '      <label class="form-label">時間</label>',
      '      <input class="form-input tabular" id="m-it-time" type="text" value="' + escHtml(item.time) + '" placeholder="例：14:30" required />',
      '    </div>',
      '    <div class="form-group">',
      '      <label class="form-label">分類</label>',
      '      <select class="form-select" id="m-it-cat">' + catOpts + '</select>',
      '    </div>',
      '  </div>',
      '  <div class="form-group">',
      '    <label class="form-label">行程標題</label>',
      '    <input class="form-input" id="m-it-title" type="text" value="' + escHtml(item.title) + '" required placeholder="例：手稻滑雪場夜滑 / 根室花丸壽司" />',
      '  </div>',
      '  <div class="form-group">',
      '    <label class="form-label">預訂狀態</label>',
      '    <select class="form-select" id="m-it-status">',
      '      <option value="confirmed"' + (item.status === 'confirmed' ? ' selected' : '') + '>✓ 已確認 / 已預訂</option>',
      '      <option value="recommended"' + (item.status !== 'confirmed' ? ' selected' : '') + '>推薦建議・待預訂</option>',
      '    </select>',
      '  </div>',
      '  <div class="form-group">',
      '    <label class="form-label">備註與交通貼士</label>',
      '    <textarea class="form-textarea" id="m-it-desc" rows="3" placeholder="輸入確認編號、集合地點或美食備註">' + escHtml(item.desc) + '</textarea>',
      '  </div>',
      '  <div class="form-row-2">',
      '    <div class="form-group">',
      '      <label class="form-label">官網／預訂連結 URL（可選）</label>',
      '      <input class="form-input" id="m-it-url" type="url" value="' + escHtml(item.officialUrl || '') + '" placeholder="https://..." />',
      '    </div>',
      '    <div class="form-group">',
      '      <label class="form-label">連結按鈕名稱</label>',
      '      <input class="form-input" id="m-it-urllabel" type="text" value="' + escHtml(item.officialLabel || '官方網站') + '" placeholder="官方網站" />',
      '    </div>',
      '  </div>',
      '  <div class="form-group">',
      '    <label class="form-label">Google Maps 連結或地點名稱（可選，留空可自動按標題產生）</label>',
      '    <input class="form-input" id="m-it-map" type="text" value="' + escHtml(item.mapUrl || '') + '" placeholder="輸入地點名或 https://www.google.com/maps/..." />',
      '  </div>',
      '  <div style="border-top:1px dashed var(--border-hairline); padding-top:12px; margin-bottom:14px;">',
      '    <div style="font-size:12.5px; font-weight:700; color:var(--accent-pink); margin-bottom:8px;">📷 Fujifilm X-M5 打卡機位備註（可選，填寫後會顯示必影標籤）</div>',
      '    <div class="form-row-2">',
      '      <div class="form-group" style="margin-bottom:8px;">',
      '        <label class="form-label">黃金機位位置</label>',
      '        <input class="form-input" id="m-it-spot" type="text" value="' + escHtml((item.photoSpot && item.photoSpot.spot) || '') + '" placeholder="例：八幡坂頂端行人路" />',
      '      </div>',
      '      <div class="form-group" style="margin-bottom:8px;">',
      '        <label class="form-label">推薦菲林模擬轉盤</label>',
      '        <input class="form-input" id="m-it-film" type="text" value="' + escHtml((item.photoSpot && item.photoSpot.filmSim) || '') + '" placeholder="例：Nostalgic Neg. / REALA ACE" />',
      '      </div>',
      '    </div>',
      '    <div class="form-group" style="margin-bottom:0;">',
      '      <label class="form-label">構圖／曝光參數貼士</label>',
      '      <input class="form-input" id="m-it-spottip" type="text" value="' + escHtml((item.photoSpot && item.photoSpot.tip) || '') + '" placeholder="例：+0.7 EV、欄杆借力防手震" />',
      '    </div>',
      '  </div>',
      '  <button type="submit" class="btn btn-primary" style="width:100%;">儲存行程</button>',
      '</form>'
    ].join('\n'));
  };

  window.saveItineraryItemModal = function (e, dayNum, itemId) {
    e.preventDefault();
    var day = appState.days.find(function (d) { return d.dayNum === dayNum; });
    if (!day) return;

    var title = document.getElementById('m-it-title').value.trim();
    var rawMap = document.getElementById('m-it-map').value.trim();
    var mapUrl = rawMap;
    if (rawMap && !/^https?:\/\//i.test(rawMap)) {
      mapUrl = 'https://www.google.com/maps/search/?api=1&query=' + encodeURIComponent(rawMap);
    }

    var spotVal = document.getElementById('m-it-spot').value.trim();
    var filmVal = document.getElementById('m-it-film').value.trim();
    var spotTipVal = document.getElementById('m-it-spottip').value.trim();

    var payload = {
      id: itemId || uid('it'),
      time: document.getElementById('m-it-time').value.trim(),
      category: document.getElementById('m-it-cat').value,
      status: document.getElementById('m-it-status').value,
      title: title,
      desc: document.getElementById('m-it-desc').value.trim(),
      officialUrl: document.getElementById('m-it-url').value.trim(),
      officialLabel: document.getElementById('m-it-urllabel').value.trim() || '官方網站',
      mapUrl: mapUrl,
      photoSpot: spotVal ? { spot: spotVal, filmSim: filmVal, tip: spotTipVal } : null,
      isCustom: itemId ? undefined : true
    };

    if (itemId) {
      var idx = day.items.findIndex(function (i) { return i.id === itemId; });
      if (idx >= 0) {
        if (day.items[idx].isCustom) payload.isCustom = true;
        else delete payload.isCustom;
        day.items[idx] = payload;
      }
    } else {
      day.items.push(payload);
      day.items.sort(function (a, b) { return String(a.time).localeCompare(String(b.time)); });
    }

    var savedOk = saveState(false, 'itinerary');
    closeModal();
    renderAll();
    if (savedOk) showToast('✅ 行程已儲存');
  };

  /* ------------------------------------------------------------------------
     3. EXPENSES, FLEXIBLE SPLIT & CHARTS
     ------------------------------------------------------------------------ */
  function computeExpenseSummary() {
    var totalHKD = 0;
    var totalJPYSpent = 0;
    var paidOldfield = 0;
    var paidLexie = 0;
    var shareOldfield = 0;
    var shareLexie = 0;
    var byCategory = {};
    var byDate = {};

    appState.expenses.forEach(function (exp) {
      var hkd = toHKD(exp.amount, exp.currency);
      var shOldHKD = toHKD(exp.shareOldfield, exp.currency);
      var shLexHKD = toHKD(exp.shareLexie, exp.currency);

      totalHKD += hkd;
      if (exp.currency === 'JPY') totalJPYSpent += (parseFloat(exp.amount) || 0);

      if (exp.payer === 'Oldfield') paidOldfield += hkd;
      else paidLexie += hkd;

      shareOldfield += shOldHKD;
      shareLexie += shLexHKD;

      var cat = exp.category || '其他';
      byCategory[cat] = (byCategory[cat] || 0) + hkd;

      var dt = exp.date || '出發前預訂';
      byDate[dt] = (byDate[dt] || 0) + hkd;
    });

    // Net > 0 => Oldfield overpaid => Lexie pays Oldfield
    var netOldfield = paidOldfield - shareOldfield;
    var settlementHeadline = '目前已平手・唔使夾錢 ✨';
    var debtor = null;
    var creditor = null;
    var settleAmount = 0;

    if (netOldfield > 0.05) {
      debtor = 'Lexie';
      creditor = 'Oldfield';
      settleAmount = netOldfield;
      settlementHeadline = 'Lexie 需 PayMe / FPS ' + fmtHKD(settleAmount) + ' 俾 Oldfield';
    } else if (netOldfield < -0.05) {
      debtor = 'Oldfield';
      creditor = 'Lexie';
      settleAmount = Math.abs(netOldfield);
      settlementHeadline = 'Oldfield 需 PayMe / FPS ' + fmtHKD(settleAmount) + ' 俾 Lexie';
    }

    return {
      totalHKD: totalHKD,
      totalJPYSpent: totalJPYSpent,
      paidOldfield: paidOldfield,
      paidLexie: paidLexie,
      shareOldfield: shareOldfield,
      shareLexie: shareLexie,
      netOldfield: netOldfield,
      debtor: debtor,
      creditor: creditor,
      settleAmount: settleAmount,
      settlementHeadline: settlementHeadline,
      byCategory: byCategory,
      byDate: byDate
    };
  }

  function setExpenseCurrency(cur) {
    uiState.expCurrency = cur;
    document.getElementById('cur-btn-JPY').classList.toggle('active', cur === 'JPY');
    document.getElementById('cur-btn-HKD').classList.toggle('active', cur === 'HKD');
    onExpenseAmountOrModeChange();
  }
  window.setExpenseCurrency = setExpenseCurrency;

  function setExpensePayer(payer) {
    uiState.expPayer = payer;
    document.getElementById('payer-btn-Oldfield').classList.toggle('active', payer === 'Oldfield');
    document.getElementById('payer-btn-Lexie').classList.toggle('active', payer === 'Lexie');
  }
  window.setExpensePayer = setExpensePayer;

  function onExpenseAmountOrModeChange() {
    var amt = parseFloat(document.getElementById('exp-amount').value) || 0;
    var mode = document.getElementById('exp-split-mode').value;
    var previewEl = document.getElementById('exp-hkd-preview');
    var customBox = document.getElementById('custom-split-box');

    if (previewEl) {
      if (amt > 0 && uiState.expCurrency === 'JPY') {
        previewEl.textContent = '≈ 折合 ' + fmtHKD(toHKD(amt, 'JPY')) + '（按 ' + appState.meta.jpyRatePer100 + ' 算）';
      } else {
        previewEl.textContent = '';
      }
    }

    if (customBox) {
      var isCustom = mode === 'custom';
      customBox.style.display = isCustom ? 'block' : 'none';
      if (isCustom && amt > 0) {
        var oInput = document.getElementById('exp-custom-oldfield');
        var lInput = document.getElementById('exp-custom-lexie');
        if (!oInput.value && !lInput.value) {
          var half = uiState.expCurrency === 'JPY' ? Math.round(amt / 2) : Math.round((amt / 2) * 100) / 100;
          oInput.value = half;
          lInput.value = Math.max(0, Math.round((amt - half) * 100) / 100);
        }
      }
    }
  }
  window.onExpenseAmountOrModeChange = onExpenseAmountOrModeChange;

  window.onCustomShareInput = function (who) {
    var amt = parseFloat(document.getElementById('exp-amount').value) || 0;
    var oInput = document.getElementById('exp-custom-oldfield');
    var lInput = document.getElementById('exp-custom-lexie');
    if (who === 'Oldfield') {
      var oVal = parseFloat(oInput.value) || 0;
      lInput.value = Math.max(0, Math.round((amt - oVal) * 100) / 100);
    } else {
      var lVal = parseFloat(lInput.value) || 0;
      oInput.value = Math.max(0, Math.round((amt - lVal) * 100) / 100);
    }
  };

  window.handleExpenseSubmit = function (e) {
    e.preventDefault();
    var editId = document.getElementById('exp-edit-id').value;
    var title = document.getElementById('exp-title').value.trim();
    var amount = parseFloat(document.getElementById('exp-amount').value);
    var date = document.getElementById('exp-date').value;
    var category = document.getElementById('exp-category').value;
    var splitMode = document.getElementById('exp-split-mode').value;
    var note = document.getElementById('exp-note').value.trim();
    var currency = uiState.expCurrency;
    var payer = uiState.expPayer;

    if (!title || !isFinite(amount) || amount <= 0) {
      showToast('⚠️ 請輸入有效項目名稱及金額');
      return;
    }

    var shareOldfield = 0;
    var shareLexie = 0;

    if (splitMode === 'equal') {
      shareOldfield = amount / 2;
      shareLexie = amount / 2;
    } else if (splitMode === 'advance') {
      if (payer === 'Oldfield') {
        shareOldfield = 0;
        shareLexie = amount;
      } else {
        shareOldfield = amount;
        shareLexie = 0;
      }
    } else if (splitMode === 'personal') {
      if (payer === 'Oldfield') {
        shareOldfield = amount;
        shareLexie = 0;
      } else {
        shareOldfield = 0;
        shareLexie = amount;
      }
    } else if (splitMode === 'custom') {
      shareOldfield = parseFloat(document.getElementById('exp-custom-oldfield').value) || 0;
      shareLexie = parseFloat(document.getElementById('exp-custom-lexie').value) || 0;
      if (Math.abs((shareOldfield + shareLexie) - amount) > 0.05) {
        showToast('⚠️ Oldfield 同 Lexie 嘅份額加埋必須等於總金額 ' + amount);
        return;
      }
    }

    var record = {
      id: editId || uid('exp'),
      title: title,
      amount: amount,
      currency: currency,
      date: date,
      category: category,
      payer: payer,
      splitMode: splitMode,
      shareOldfield: shareOldfield,
      shareLexie: shareLexie,
      note: note,
      createdAt: Date.now(),
      updatedAt: new Date().toISOString()
    };

    if (editId) {
      var idx = appState.expenses.findIndex(function (x) { return x.id === editId; });
      if (idx >= 0) appState.expenses[idx] = record;
    } else {
      appState.expenses.unshift(record);
    }

    var savedOk = saveState(false, 'expense');
    resetExpenseForm();
    renderAll();
    if (savedOk) {
      showToast(editId ? '✅ 已更新並儲存消費紀錄' : '✅ 已記低並驗證儲存！');
    }
  };

  function resetExpenseForm() {
    document.getElementById('exp-edit-id').value = '';
    document.getElementById('exp-title').value = '';
    document.getElementById('exp-amount').value = '';
    document.getElementById('exp-split-mode').value = 'equal';
    document.getElementById('exp-custom-oldfield').value = '';
    document.getElementById('exp-custom-lexie').value = '';
    document.getElementById('exp-note').value = '';
    document.getElementById('exp-form-title').textContent = '新增一筆消費';
    document.getElementById('exp-submit-btn').textContent = '儲存呢筆數';
    document.getElementById('exp-cancel-edit-btn').style.display = 'none';
    onExpenseAmountOrModeChange();
  }
  window.resetExpenseForm = resetExpenseForm;

  window.editExpense = function (expId) {
    var exp = appState.expenses.find(function (x) { return x.id === expId; });
    if (!exp) return;
    document.getElementById('exp-edit-id').value = exp.id;
    document.getElementById('exp-title').value = exp.title;
    document.getElementById('exp-amount').value = exp.amount;
    document.getElementById('exp-date').value = exp.date;
    document.getElementById('exp-category').value = exp.category;
    document.getElementById('exp-split-mode').value = exp.splitMode;
    document.getElementById('exp-note').value = exp.note || '';
    setExpenseCurrency(exp.currency);
    setExpensePayer(exp.payer);
    if (exp.splitMode === 'custom') {
      document.getElementById('exp-custom-oldfield').value = exp.shareOldfield;
      document.getElementById('exp-custom-lexie').value = exp.shareLexie;
    }
    onExpenseAmountOrModeChange();
    document.getElementById('exp-form-title').textContent = '修改消費紀錄';
    document.getElementById('exp-submit-btn').textContent = '儲存修改';
    document.getElementById('exp-cancel-edit-btn').style.display = 'inline-flex';
    document.getElementById('expense-form').scrollIntoView({ behavior: 'smooth', block: 'center' });
  };

  window.deleteExpense = function (expId) {
    var exp = appState.expenses.find(function (x) { return x.id === expId; });
    if (!exp) return;
    if (!window.confirm('確定刪除「' + exp.title + '」呢筆數？')) return;
    saveState(true, 'expense-delete');
    recordDeletedExpenseIds([expId]);
    appState.expenses = appState.expenses.filter(function (x) { return x.id !== expId; });
    var savedOk = saveState(false, 'expense');
    renderAll();
    if (savedOk) showToast('🗑️ 已刪除消費紀錄（如需還原可到備份頁開還原點）');
  };

  window.loadSampleExpenses = function () {
    appState.expenses = [
      {
        id: uid('exp'),
        title: '範例：手稻滑雪場 1日雪票＋租 Snowboard 套裝（2人）',
        amount: 31000,
        currency: 'JPY',
        date: '2027-01-16',
        category: '滑雪',
        payer: 'Oldfield',
        splitMode: 'equal',
        shareOldfield: 15500,
        shareLexie: 15500,
        note: '試玩範例（可隨時刪除）'
      },
      {
        id: uid('exp'),
        title: '範例：JR 特急札幌⇄旭川來回早鳥票＋旭山動物園門票（2人）',
        amount: 760,
        currency: 'HKD',
        date: '2027-01-16',
        category: '門票',
        payer: 'Lexie',
        splitMode: 'equal',
        shareOldfield: 380,
        shareLexie: 380,
        note: 'Ekinet 早鳥預約'
      },
      {
        id: uid('exp'),
        title: '範例：札幌大丸百貨手信免稅合單（SNOWS + 六花亭）',
        amount: 18000,
        currency: 'JPY',
        date: '2027-01-18',
        category: '購物',
        payer: 'Oldfield',
        splitMode: 'custom',
        shareOldfield: 7000,
        shareLexie: 11000,
        note: '自訂各自買手信份額'
      }
    ];
    var savedOk = saveState(false, 'expense-sample');
    renderAll();
    if (savedOk) showToast('✨ 已載入 3 筆範例記帳，試完可逐筆或一鍵清除');
  };

  window.clearAllExpenses = function () {
    if (!appState.expenses.length) return;
    if (!window.confirm('確定清空目前所有記帳紀錄？')) return;
    saveState(true, 'expense-clear');
    recordDeletedExpenseIds(appState.expenses.map(function (x) { return x.id; }));
    appState.expenses = [];
    var savedOk = saveState(false, 'expense');
    renderAll();
    if (savedOk) showToast('🧹 已清空所有記帳紀錄（可到【執喼・備份】還原點救回）');
  };

  window.copyExpenseSummary = function () {
    var sum = computeExpenseSummary();
    var lines = [
      '🧾 【十天日本 為你準備】Oldfield & Lexie 旅費結算單',
      '📅 2027年1月11日 – 1月20日（匯率：¥100 = HK$' + appState.meta.jpyRatePer100 + '）',
      '━━━━━━━━━━━━━━',
      '💰 總開支折合：' + fmtHKD(sum.totalHKD) + '（共 ' + appState.expenses.length + ' 筆）',
      '• Oldfield 先付合共：' + fmtHKD(sum.paidOldfield) + '（應分擔 ' + fmtHKD(sum.shareOldfield) + '）',
      '• Lexie 先付合共：' + fmtHKD(sum.paidLexie) + '（應分擔 ' + fmtHKD(sum.shareLexie) + '）',
      '━━━━━━━━━━━━━━',
      '👉 最簡結算：' + sum.settlementHeadline
    ];

    if (appState.expenses.length) {
      lines.push('', '📋 消費明細：');
      appState.expenses.slice().reverse().forEach(function (e, i) {
        var modeTxt = e.splitMode === 'equal' ? '50/50平分'
          : (e.splitMode === 'advance' ? '代對方墊支'
          : (e.splitMode === 'personal' ? '個人消費'
          : '自訂(O:' + fmtOrig(e.shareOldfield, e.currency) + '/L:' + fmtOrig(e.shareLexie, e.currency) + ')'));
        lines.push((i + 1) + '. [' + e.date + '] ' + e.title + ' — ' + fmtOrig(e.amount, e.currency) + ' (' + e.payer + '俾 · ' + modeTxt + ')');
      });
    }

    copyToClipboard(lines.join('\n'), '📋 對帳明細已複製！可直接貼上 WhatsApp 俾 Lexie');
  };

  function renderExpensesView() {
    var sum = computeExpenseSummary();

    // Settlement Banner
    var bannerEl = document.getElementById('settlement-banner');
    if (bannerEl) {
      bannerEl.innerHTML = [
        '<div>',
        '  <div class="card-eyebrow">一鍵最簡結算（自動按 ¥100 = HK$' + escHtml(appState.meta.jpyRatePer100) + ' 折算）</div>',
        '  <div class="settle-headline tabular">' + escHtml(sum.settlementHeadline) + '</div>',
        '  <div style="font-size:13px; color:var(--text-secondary);">共記錄 ' + appState.expenses.length + ' 筆消費 · 點右上角匯率膠囊可隨時調整算率</div>',
        '</div>',
        '<div style="display:flex; gap:8px; flex-wrap:wrap;">',
        '  <button type="button" class="btn btn-primary" onclick="copyExpenseSummary()">📋 複製 WhatsApp 對帳單</button>',
        appState.expenses.length ? '  <button type="button" class="btn btn-secondary" onclick="clearAllExpenses()">清空記帳</button>' : '',
        '</div>'
      ].join('\n');
    }

    // Per-Person Budget Tracker & Validated Breakdown Card
    var budgetCard = document.getElementById('budget-tracker-card');
    if (budgetCard) {
      var bMin = appState.meta.budgetMinPerPerson || 15000;
      var bMax = appState.meta.budgetMaxPerPerson || 20000;
      var rate = appState.meta.jpyRatePer100 || 5.2;
      var minMarkerPct = Math.min(95, Math.round((bMin / bMax) * 100));

      function buildPersonBudgetRow(name, spentHKD) {
        var pct = Math.min(100, Math.round((spentHKD / bMax) * 100));
        var remainMaxHKD = bMax - spentHKD;
        var remainMaxJPY = Math.round((remainMaxHKD / rate) * 100);
        var color = spentHKD > bMax ? 'var(--accent-red)' : (spentHKD >= bMin ? 'var(--accent-amber)' : 'var(--accent-green)');
        var statusTxt = spentHKD > bMax
          ? '⚠️ 已超出 $' + bMax.toLocaleString('en-US') + ' 上限 ' + fmtHKD(Math.abs(remainMaxHKD))
          : (spentHKD >= bMin
            ? '🎯 處於 $' + (bMin / 1000) + 'k–$' + (bMax / 1000) + 'k 預算區間內 · 距離上限仲有 ' + fmtHKD(remainMaxHKD) + ' (≈ ¥' + remainMaxJPY.toLocaleString('en-US') + ')'
            : '✓ 距離上限仲有 ' + fmtHKD(remainMaxHKD) + ' (≈ ¥' + remainMaxJPY.toLocaleString('en-US') + ') 可洗');

        return [
          '<div style="background:var(--bg-subtle); border:1px solid var(--border-hairline); border-radius:14px; padding:13px 15px;">',
          '  <div class="tabular" style="display:flex; justify-content:space-between; align-items:baseline; gap:8px; flex-wrap:wrap; margin-bottom:6px;">',
          '    <span style="font-size:14.5px; font-weight:700;">' + escHtml(name) + ' 累計應分擔：' + fmtHKD(spentHKD) + '</span>',
          '    <span style="font-size:12px; color:var(--text-secondary);">佔上限 ' + Math.round((spentHKD / bMax) * 100) + '%</span>',
          '  </div>',
          '  <div style="position:relative; height:10px; border-radius:999px; background:var(--bg-pill); overflow:hidden; margin-bottom:7px;">',
          '    <div style="position:absolute; left:' + minMarkerPct + '%; top:0; bottom:0; width:2px; background:var(--text-tertiary); opacity:0.55; z-index:2;" title="理想下限 HK$' + bMin.toLocaleString('en-US') + '"></div>',
          '    <div style="height:100%; width:' + pct + '%; background:' + color + '; border-radius:999px; transition:width 0.35s ease;"></div>',
          '  </div>',
          '  <div class="tabular" style="font-size:12px; color:var(--text-secondary);">' + statusTxt + '</div>',
          '</div>'
        ].join('\n');
      }

      var guideRows = (appState.budgetBreakdown || window.DEFAULT_TRIP_DATA.budgetBreakdown || []).map(function (b) {
        return [
          '<div style="display:flex; justify-content:space-between; align-items:flex-start; gap:12px; padding:9px 0; border-bottom:1px dashed var(--border-hairline); flex-wrap:wrap;">',
          '  <div style="flex:1; min-width:220px;">',
          '    <div style="font-size:13.5px; font-weight:700;">' + escHtml(b.item) + '</div>',
          '    <div style="font-size:12px; color:var(--text-secondary); margin-top:2px;">' + escHtml(b.tip) + '</div>',
          '  </div>',
          '  <span class="badge badge-blue tabular" style="font-size:12.5px;">' + escHtml(b.rangeHKD) + ' / 人</span>',
          '</div>'
        ].join('\n');
      }).join('');

      budgetCard.innerHTML = [
        '<div class="card-header" style="margin-bottom:14px; flex-wrap:wrap;">',
        '  <div>',
        '    <div class="card-eyebrow">個人預算控制（直線標記為 $' + (bMin / 1000) + 'k 下限）</div>',
        '    <h3 class="card-title tabular" style="font-size:18.5px;">每人總預算目標：HK$' + bMin.toLocaleString('en-US') + ' – HK$' + bMax.toLocaleString('en-US') + '（兩人合共 HK$' + (bMin * 2).toLocaleString('en-US') + ' – $' + (bMax * 2).toLocaleString('en-US') + '）</h3>',
        '  </div>',
        '  <div style="display:flex; gap:8px; flex-wrap:wrap;">',
        '    <button type="button" class="btn btn-tinted btn-sm" onclick="toggleBudgetGuide()">' + (uiState.showBudgetGuide ? '收起十日預算拆解' : '📊 睇 $15k–$20k 十日預算拆解建議') + '</button>',
        '    <button type="button" class="btn btn-secondary btn-sm" onclick="openBudgetModal()">調整預算</button>',
        '  </div>',
        '</div>',
        '<div class="form-row-2">' + buildPersonBudgetRow('Oldfield', sum.shareOldfield) + buildPersonBudgetRow('Lexie', sum.shareLexie) + '</div>',
        uiState.showBudgetGuide ? [
          '<div style="margin-top:16px; padding-top:14px; border-top:1px solid var(--border-hairline);">',
          '  <div style="font-size:13px; font-weight:700; color:var(--accent-blue); margin-bottom:6px;">💡 每人 HK$15,000 – HK$20,000 實戰分配參考（按 1 月日本冬季實際物價核實）：</div>',
          guideRows,
          '</div>'
        ].join('\n') : ''
      ].join('\n');
    }

    // 4 Stat Cards
    var statsRow = document.getElementById('expense-stats-row');
    if (statsRow) {
      statsRow.innerHTML = [
        '<div class="stat-card">',
        '  <div class="stat-label">旅途總開支 (折合 HK$)</div>',
        '  <div class="stat-value tabular">' + fmtHKD(sum.totalHKD) + '</div>',
        '  <div class="stat-sub tabular">其中日圓消費 ¥' + Math.round(sum.totalJPYSpent).toLocaleString('en-US') + '</div>',
        '</div>',
        '<div class="stat-card">',
        '  <div class="stat-label">Oldfield 已付先</div>',
        '  <div class="stat-value tabular">' + fmtHKD(sum.paidOldfield) + '</div>',
        '  <div class="stat-sub tabular">實際應分擔：' + fmtHKD(sum.shareOldfield) + '</div>',
        '</div>',
        '<div class="stat-card">',
        '  <div class="stat-label">Lexie 已付先</div>',
        '  <div class="stat-value tabular">' + fmtHKD(sum.paidLexie) + '</div>',
        '  <div class="stat-sub tabular">實際應分擔：' + fmtHKD(sum.shareLexie) + '</div>',
        '</div>',
        '<div class="stat-card">',
        '  <div class="stat-label">差額狀態</div>',
        '  <div class="stat-value tabular" style="color:var(--accent-blue);">' + fmtHKD(sum.settleAmount) + '</div>',
        '  <div class="stat-sub">' + (sum.debtor ? escHtml(sum.debtor + ' ➔ ' + sum.creditor) : '雙方已平衡') + '</div>',
        '</div>'
      ].join('\n');
    }

    // Category Chart
    var catBox = document.getElementById('category-chart-box');
    if (catBox) {
      var cats = ['餐飲', '交通', '住宿', '滑雪', '購物', '門票', '其他'];
      if (sum.totalHKD <= 0) {
        catBox.innerHTML = '<div style="padding:28px 10px; text-align:center; color:var(--text-tertiary); font-size:13px;">記低第一筆消費後自動顯示分類比例圖</div>';
      } else {
        catBox.innerHTML = '<div class="cat-bar-list">' + cats.map(function (c) {
          var val = sum.byCategory[c] || 0;
          if (val <= 0) return '';
          var pct = Math.min(100, Math.round((val / sum.totalHKD) * 100));
          var meta = CATEGORY_META[c] || CATEGORY_META['其他'];
          return [
            '<div class="cat-bar-row">',
            '  <div class="cat-bar-meta tabular">',
            '    <span>' + meta.icon + ' ' + c + ' (' + pct + '%)</span>',
            '    <span>' + fmtHKD(val) + '</span>',
            '  </div>',
            '  <div class="cat-bar-track">',
            '    <div class="cat-bar-fill" style="width:' + pct + '%; background:' + meta.color + ';"></div>',
            '  </div>',
            '</div>'
          ].join('\n');
        }).join('') + '</div>';
      }
    }

    // Daily Chart
    var dailyBox = document.getElementById('daily-chart-box');
    if (dailyBox) {
      var slots = [
        { key: '出發前預訂', lbl: '預訂' },
        { key: '2027-01-11', lbl: '11/1' },
        { key: '2027-01-12', lbl: '12/1' },
        { key: '2027-01-13', lbl: '13/1' },
        { key: '2027-01-14', lbl: '14/1' },
        { key: '2027-01-15', lbl: '15/1' },
        { key: '2027-01-16', lbl: '16/1' },
        { key: '2027-01-17', lbl: '17/1' },
        { key: '2027-01-18', lbl: '18/1' },
        { key: '2027-01-19', lbl: '19/1' },
        { key: '2027-01-20', lbl: '20/1' }
      ];
      var maxVal = Math.max.apply(null, slots.map(function (s) { return sum.byDate[s.key] || 0; }).concat([1]));
      dailyBox.innerHTML = '<div class="daily-bars tabular">' + slots.map(function (s) {
        var v = sum.byDate[s.key] || 0;
        var hPct = v > 0 ? Math.max(8, Math.round((v / maxVal) * 100)) : 3;
        var shortAmt = v >= 1000 ? (v / 1000).toFixed(1) + 'k' : (v > 0 ? Math.round(v) : '');
        return [
          '<div class="day-bar-col" title="' + s.lbl + ': ' + fmtHKD(v) + '">',
          '  <span class="day-bar-amt">' + shortAmt + '</span>',
          '  <div class="day-bar-pillar-wrap">',
          '    <div class="day-bar-pillar" style="height:' + hPct + '%; opacity:' + (v > 0 ? '1' : '0.22') + ';"></div>',
          '  </div>',
          '  <span class="day-bar-lbl">' + s.lbl + '</span>',
          '</div>'
        ].join('\n');
      }).join('') + '</div>';
    }

    // Expense Ledger List
    var listEl = document.getElementById('expense-list-container');
    if (!listEl) return;

    var payerFilter = document.getElementById('exp-filter-payer').value;
    var catFilter = document.getElementById('exp-filter-cat').value;

    if (!appState.expenses.length) {
      listEl.innerHTML = [
        '<div style="padding:32px 16px; text-align:center;">',
        '  <div style="font-size:32px; margin-bottom:8px;">💴</div>',
        '  <div style="font-size:15px; font-weight:700; margin-bottom:6px;">暫時未有記帳紀錄</div>',
        '  <div style="font-size:13px; color:var(--text-secondary); margin-bottom:16px;">喺左邊／上面輸入第一筆開支，或者載入範例試玩下分帳計算效果！</div>',
        '  <button type="button" class="btn btn-tinted btn-sm" onclick="loadSampleExpenses()">✨ 載入 3 筆試玩範例（可隨時清除）</button>',
        '</div>'
      ].join('\n');
      return;
    }

    var filtered = appState.expenses.filter(function (e) {
      var okPayer = payerFilter === 'all' || e.payer === payerFilter;
      var okCat = catFilter === 'all' || e.category === catFilter;
      return okPayer && okCat;
    });

    if (!filtered.length) {
      listEl.innerHTML = '<div style="padding:22px; text-align:center; color:var(--text-tertiary); font-size:13.5px;">冇符合篩選條件嘅消費紀錄</div>';
      return;
    }

    listEl.innerHTML = filtered.map(function (e) {
      var meta = CATEGORY_META[e.category] || CATEGORY_META['其他'];
      var hkdVal = toHKD(e.amount, e.currency);
      var splitDesc = '';
      if (e.splitMode === 'equal') splitDesc = '50/50 平分';
      else if (e.splitMode === 'advance') splitDesc = '幫 ' + (e.payer === 'Oldfield' ? 'Lexie' : 'Oldfield') + ' 100% 墊支';
      else if (e.splitMode === 'personal') splitDesc = e.payer + ' 個人消費（唔計夾錢）';
      else splitDesc = '自訂：Oldfield ' + fmtOrig(e.shareOldfield, e.currency) + ' / Lexie ' + fmtOrig(e.shareLexie, e.currency);

      return [
        '<div class="expense-item">',
        '  <div class="exp-left">',
        '    <div class="exp-icon">' + meta.icon + '</div>',
        '    <div style="min-width:0;">',
        '      <h4 class="exp-title">' + escHtml(e.title) + '</h4>',
        '      <div class="exp-meta">' + escHtml(e.date) + ' · <strong>' + escHtml(e.payer) + '</strong> 俾先 · ' + escHtml(splitDesc) + (e.note ? ' · ' + escHtml(e.note) : '') + '</div>',
        '      <div style="margin-top:4px; display:flex; gap:6px;">',
        '        <button type="button" class="mini-btn" style="padding:2px 6px;" onclick="editExpense(\'' + escHtml(e.id) + '\')">修改</button>',
        '        <button type="button" class="mini-btn danger" style="padding:2px 6px;" onclick="deleteExpense(\'' + escHtml(e.id) + '\')">刪除</button>',
        '      </div>',
        '    </div>',
        '  </div>',
        '  <div class="exp-right tabular">',
        '    <div class="exp-amt-main">' + fmtOrig(e.amount, e.currency) + '</div>',
        e.currency === 'JPY' ? '    <div class="exp-amt-sub">≈ ' + fmtHKD(hkdVal) + '</div>' : '    <div class="exp-amt-sub">港幣入數</div>',
        '  </div>',
        '</div>'
      ].join('\n');
    }).join('\n');
  }
  window.renderExpensesView = renderExpensesView;

  /* ------------------------------------------------------------------------
     4. FAMILY INFO GENERATOR (報平安: Flights + Hotels + Separate Insurance)
     ------------------------------------------------------------------------ */
  window.switchInsurancePerson = function (person) {
    uiState.activeInsurancePerson = person;
    document.getElementById('ins-tab-Oldfield').classList.toggle('active', person === 'Oldfield');
    document.getElementById('ins-tab-Lexie').classList.toggle('active', person === 'Lexie');
    renderInsuranceForm();
  };

  function renderInsuranceForm() {
    var box = document.getElementById('insurance-form-container');
    if (!box) return;
    var p = uiState.activeInsurancePerson;
    var ins = appState.insurance[p];

    box.innerHTML = [
      '<div class="form-row-2">',
      '  <div class="form-group">',
      '    <label class="form-label">受保人姓名（屋企人顯示用）</label>',
      '    <input class="form-input" type="text" value="' + escHtml(ins.insuredName) + '" oninput="onInsuranceFieldInput(\'' + p + '\', \'insuredName\', this.value)" />',
      '  </div>',
      '  <div class="form-group">',
      '    <label class="form-label">保險公司名稱</label>',
      '    <input class="form-input" type="text" value="' + escHtml(ins.provider) + '" placeholder="例：AIG / 藍十字 / 蘇黎世 / FWD" oninput="onInsuranceFieldInput(\'' + p + '\', \'provider\', this.value)" />',
      '  </div>',
      '</div>',
      '<div class="form-row-2">',
      '  <div class="form-group">',
      '    <label class="form-label">保單號碼 Policy No.</label>',
      '    <input class="form-input tabular" type="text" value="' + escHtml(ins.policyNumber) + '" placeholder="買好保險後填入保單號碼" oninput="onInsuranceFieldInput(\'' + p + '\', \'policyNumber\', this.value)" />',
      '  </div>',
      '  <div class="form-group">',
      '    <label class="form-label">24小時海外緊急支援熱線</label>',
      '    <input class="form-input tabular" type="text" value="' + escHtml(ins.hotline24h) + '" placeholder="例：+852 2866 xxxx" oninput="onInsuranceFieldInput(\'' + p + '\', \'hotline24h\', this.value)" />',
      '  </div>',
      '</div>',
      '<div class="form-row-2">',
      '  <div class="form-group">',
      '    <label class="form-label">香港緊急聯絡人稱呼</label>',
      '    <input class="form-input" type="text" value="' + escHtml(ins.emergencyContactName) + '" placeholder="例：媽咪 / 爹哋 / 屋企人" oninput="onInsuranceFieldInput(\'' + p + '\', \'emergencyContactName\', this.value)" />',
      '  </div>',
      '  <div class="form-group">',
      '    <label class="form-label">香港緊急聯絡電話</label>',
      '    <input class="form-input tabular" type="text" value="' + escHtml(ins.emergencyContactPhone) + '" placeholder="例：+852 9xxx xxxx" oninput="onInsuranceFieldInput(\'' + p + '\', \'emergencyContactPhone\', this.value)" />',
      '  </div>',
      '</div>',
      '<div class="form-group" style="margin-bottom:0;">',
      '  <label class="form-label">保障備註（會一併顯示喺報平安摘要）</label>',
      '  <input class="form-input" type="text" value="' + escHtml(ins.note) + '" oninput="onInsuranceFieldInput(\'' + p + '\', \'note\', this.value)" />',
      '</div>'
    ].join('\n');
  }

  window.onInsuranceFieldInput = function (person, field, val) {
    appState.insurance[person][field] = val;
    storageStatus.dirtySinceSave = true;
    saveState(true);
    clearTimeout(insuranceSnapTimer);
    insuranceSnapTimer = setTimeout(function () {
      saveState(true, 'insurance');
    }, 1200);
    renderFamilyPreview();
  };

  function renderFamilyEditors() {
    renderInsuranceForm();

    // Flights Editor List
    var flBox = document.getElementById('family-flights-list');
    if (flBox) {
      flBox.innerHTML = appState.flights.map(function (fl) {
        var isConf = fl.status === 'confirmed';
        var badge = isConf
          ? '<button type="button" class="badge badge-confirmed badge-clickable" onclick="toggleFlightStatus(\'' + escHtml(fl.id) + '\')">✓ 已確認</button>'
          : '<button type="button" class="badge badge-recommended badge-clickable" onclick="toggleFlightStatus(\'' + escHtml(fl.id) + '\')">推薦建議・待預訂</button>';
        return [
          '<div class="flight-edit-card">',
          '  <div style="display:flex; justify-content:space-between; align-items:flex-start; gap:8px; flex-wrap:wrap; margin-bottom:6px;">',
          '    <strong style="font-size:14.5px;">✈️ ' + escHtml(fl.date) + ' · ' + escHtml(fl.flightNo) + ' (' + escHtml(fl.airline) + ')</strong>',
          '    ' + badge,
          '  </div>',
          '  <div class="tabular" style="font-size:13px; font-weight:600; color:var(--accent-blue); margin-bottom:4px;">',
          '    ' + escHtml(fl.fromCity) + ' (' + escHtml(fl.fromCode) + ') ' + escHtml(fl.depTime) + ' ➔ ' + escHtml(fl.toCity) + ' (' + escHtml(fl.toCode) + ') ' + escHtml(fl.arrTime),
          '  </div>',
          fl.bookingRef ? '  <div style="font-size:12.5px;">預訂編號 PNR：<strong>' + escHtml(fl.bookingRef) + '</strong></div>' : '',
          fl.note ? '  <div style="font-size:12.5px; color:var(--text-secondary); margin-top:3px;">' + escHtml(fl.note) + '</div>' : '',
          '  <div style="display:flex; justify-content:space-between; align-items:center; margin-top:10px; flex-wrap:wrap; gap:8px;">',
          '    <div>' + (fl.officialUrl ? '<a class="ext-link" href="' + escHtml(fl.officialUrl) + '" target="_blank" rel="noopener noreferrer">航空公司官網 ↗</a>' : '') + '</div>',
          '    <div style="display:flex; gap:6px;">',
          '      <button type="button" class="mini-btn" onclick="openFlightModal(\'' + escHtml(fl.id) + '\')">編輯 / 填 PNR</button>',
          '      <button type="button" class="mini-btn danger" onclick="deleteFlight(\'' + escHtml(fl.id) + '\')">刪除</button>',
          '    </div>',
          '  </div>',
          '</div>'
        ].join('\n');
      }).join('\n');
    }

    // Hotels Editor List
    var htBox = document.getElementById('family-hotels-list');
    if (htBox) {
      htBox.innerHTML = appState.hotels.map(function (ht) {
        var isConf = ht.status === 'confirmed';
        var badge = isConf
          ? '<button type="button" class="badge badge-confirmed badge-clickable" onclick="toggleHotelStatus(\'' + escHtml(ht.id) + '\')">✓ 已確認</button>'
          : '<button type="button" class="badge badge-recommended badge-clickable" onclick="toggleHotelStatus(\'' + escHtml(ht.id) + '\')">推薦建議・待預訂</button>';
        return [
          '<div class="hotel-edit-card">',
          '  <div style="display:flex; justify-content:space-between; align-items:flex-start; gap:8px; flex-wrap:wrap; margin-bottom:5px;">',
          '    <div>',
          '      <span class="badge badge-teal" style="margin-bottom:4px;">' + escHtml(ht.nightsLabel) + ' · ' + escHtml(ht.city) + '</span>',
          '      <div style="font-size:15px; font-weight:700;">🏨 ' + escHtml(ht.name) + '</div>',
          '    </div>',
          '    ' + badge,
          '  </div>',
          '  <div style="font-size:12.5px; color:var(--text-secondary); line-height:1.5;">',
          '    📍 地址：' + escHtml(ht.address) + '<br />',
          '    📞 電話：<span class="tabular">' + escHtml(ht.phone) + '</span>' + (ht.bookingRef ? ' ｜ 確認編號：<strong>' + escHtml(ht.bookingRef) + '</strong>' : ''),
          '  </div>',
          ht.note ? '  <div style="font-size:12px; color:var(--text-tertiary); margin-top:4px;">💡 ' + escHtml(ht.note) + '</div>' : '',
          '  <div style="display:flex; justify-content:space-between; align-items:center; margin-top:10px; flex-wrap:wrap; gap:8px;">',
          '    <div style="display:flex; gap:6px; flex-wrap:wrap;">',
          ht.officialUrl ? '      <a class="ext-link" href="' + escHtml(ht.officialUrl) + '" target="_blank" rel="noopener noreferrer">酒店官網 ↗</a>' : '',
          ht.mapUrl ? '      <a class="ext-link" href="' + escHtml(ht.mapUrl) + '" target="_blank" rel="noopener noreferrer">Google Maps ↗</a>' : '',
          '    </div>',
          '    <div style="display:flex; gap:6px;">',
          '      <button type="button" class="mini-btn" onclick="openHotelModal(\'' + escHtml(ht.id) + '\')">編輯酒店</button>',
          '      <button type="button" class="mini-btn danger" onclick="deleteHotel(\'' + escHtml(ht.id) + '\')">刪除</button>',
          '    </div>',
          '  </div>',
          '</div>'
        ].join('\n');
      }).join('\n');
    }

    renderFamilyPreview();
  }

  window.toggleFlightStatus = function (flId) {
    var fl = appState.flights.find(function (f) { return f.id === flId; });
    if (!fl) return;
    fl.status = fl.status === 'confirmed' ? 'recommended' : 'confirmed';
    saveState();
    renderAll();
  };

  window.deleteFlight = function (flId) {
    if (!window.confirm('確定刪除呢程航班資料？')) return;
    appState.flights = appState.flights.filter(function (f) { return f.id !== flId; });
    saveState();
    renderAll();
  };

  window.openFlightModal = function (flId) {
    var ex = flId ? appState.flights.find(function (f) { return f.id === flId; }) : null;
    var fl = ex || {
      status: 'confirmed',
      date: '2027-01-13 (三)',
      flightNo: '',
      airline: '',
      fromCode: 'HND',
      fromCity: '東京羽田',
      depTime: '08:30',
      viaText: '直航',
      toCode: 'HKD',
      toCity: '北海道函館',
      arrTime: '09:50',
      bookingRef: '',
      note: '',
      officialUrl: ''
    };

    openModal(ex ? '編輯航班資料' : '新增航班資料', [
      '<form onsubmit="saveFlightModal(event, \'' + escHtml(flId || '') + '\')">',
      '  <div class="form-row-2">',
      '    <div class="form-group"><label class="form-label">日期</label><input class="form-input" id="m-fl-date" value="' + escHtml(fl.date) + '" required /></div>',
      '    <div class="form-group"><label class="form-label">狀態</label>',
      '      <select class="form-select" id="m-fl-status">',
      '        <option value="confirmed"' + (fl.status === 'confirmed' ? ' selected' : '') + '>✓ 已確認</option>',
      '        <option value="recommended"' + (fl.status !== 'confirmed' ? ' selected' : '') + '>推薦建議・待預訂</option>',
      '      </select>',
      '    </div>',
      '  </div>',
      '  <div class="form-row-2">',
      '    <div class="form-group"><label class="form-label">航班編號</label><input class="form-input" id="m-fl-no" value="' + escHtml(fl.flightNo) + '" required placeholder="例：CX450 / NH553" /></div>',
      '    <div class="form-group"><label class="form-label">航空公司</label><input class="form-input" id="m-fl-air" value="' + escHtml(fl.airline) + '" required placeholder="例：國泰航空 / ANA" /></div>',
      '  </div>',
      '  <div class="form-row-2">',
      '    <div class="form-group"><label class="form-label">出發機場代碼 (如 HKG)</label><input class="form-input" id="m-fl-fcode" value="' + escHtml(fl.fromCode) + '" required /></div>',
      '    <div class="form-group"><label class="form-label">出發城市及客運大樓</label><input class="form-input" id="m-fl-fcity" value="' + escHtml(fl.fromCity) + '" required /></div>',
      '  </div>',
      '  <div class="form-row-2">',
      '    <div class="form-group"><label class="form-label">起飛時間</label><input class="form-input tabular" id="m-fl-dep" value="' + escHtml(fl.depTime) + '" required /></div>',
      '    <div class="form-group"><label class="form-label">轉機／航程說明</label><input class="form-input" id="m-fl-via" value="' + escHtml(fl.viaText || '') + '" /></div>',
      '  </div>',
      '  <div class="form-row-2">',
      '    <div class="form-group"><label class="form-label">抵達機場代碼 (如 NRT)</label><input class="form-input" id="m-fl-tcode" value="' + escHtml(fl.toCode) + '" required /></div>',
      '    <div class="form-group"><label class="form-label">抵達城市及客運大樓</label><input class="form-input" id="m-fl-tcity" value="' + escHtml(fl.toCity) + '" required /></div>',
      '  </div>',
      '  <div class="form-row-2">',
      '    <div class="form-group"><label class="form-label">抵達時間</label><input class="form-input tabular" id="m-fl-arr" value="' + escHtml(fl.arrTime) + '" required /></div>',
      '    <div class="form-group"><label class="form-label">訂位編號 PNR（可選）</label><input class="form-input" id="m-fl-ref" value="' + escHtml(fl.bookingRef || '') + '" placeholder="Book 好後填入" /></div>',
      '  </div>',
      '  <div class="form-group"><label class="form-label">備註</label><input class="form-input" id="m-fl-note" value="' + escHtml(fl.note || '') + '" /></div>',
      '  <div class="form-group"><label class="form-label">航空公司官網連結（可選）</label><input class="form-input" id="m-fl-url" value="' + escHtml(fl.officialUrl || '') + '" /></div>',
      '  <button type="submit" class="btn btn-primary" style="width:100%;">儲存航班</button>',
      '</form>'
    ].join('\n'));
  };

  window.saveFlightModal = function (e, flId) {
    e.preventDefault();
    var payload = {
      id: flId || uid('fl'),
      status: document.getElementById('m-fl-status').value,
      date: document.getElementById('m-fl-date').value.trim(),
      flightNo: document.getElementById('m-fl-no').value.trim(),
      airline: document.getElementById('m-fl-air').value.trim(),
      fromCode: document.getElementById('m-fl-fcode').value.trim().toUpperCase(),
      fromCity: document.getElementById('m-fl-fcity').value.trim(),
      depTime: document.getElementById('m-fl-dep').value.trim(),
      viaText: document.getElementById('m-fl-via').value.trim(),
      toCode: document.getElementById('m-fl-tcode').value.trim().toUpperCase(),
      toCity: document.getElementById('m-fl-tcity').value.trim(),
      arrTime: document.getElementById('m-fl-arr').value.trim(),
      bookingRef: document.getElementById('m-fl-ref').value.trim(),
      note: document.getElementById('m-fl-note').value.trim(),
      officialUrl: document.getElementById('m-fl-url').value.trim()
    };
    if (flId) {
      var idx = appState.flights.findIndex(function (f) { return f.id === flId; });
      if (idx >= 0) appState.flights[idx] = payload;
    } else {
      appState.flights.push(payload);
    }
    var savedOk = saveState(false, 'flight');
    closeModal();
    renderAll();
    if (savedOk) showToast('✅ 航班資料已更新');
  };

  window.toggleHotelStatus = function (htId) {
    var ht = appState.hotels.find(function (h) { return h.id === htId; });
    if (!ht) return;
    ht.status = ht.status === 'confirmed' ? 'recommended' : 'confirmed';
    saveState();
    renderAll();
  };

  window.deleteHotel = function (htId) {
    if (!window.confirm('確定刪除呢間酒店資料？')) return;
    appState.hotels = appState.hotels.filter(function (h) { return h.id !== htId; });
    saveState();
    renderAll();
  };

  window.copyHotelAddress = function (htId) {
    var ht = appState.hotels.find(function (h) { return h.id === htId; });
    if (!ht) return;
    copyToClipboard(ht.name + ' ' + ht.address, '📍 已複製酒店名稱及地址');
  };

  window.openHotelModal = function (htId) {
    var ex = htId ? appState.hotels.find(function (h) { return h.id === htId; }) : null;
    var ht = ex || {
      status: 'confirmed',
      checkIn: '2027-01-11',
      checkOut: '2027-01-13',
      nightsLabel: '1月11日 – 1月13日（2 晚）',
      city: '東京',
      name: '',
      address: '',
      phone: '',
      bookingRef: '',
      note: '',
      officialUrl: '',
      mapUrl: ''
    };

    openModal(ex ? '編輯住宿酒店資料' : '新增住宿酒店', [
      '<form onsubmit="saveHotelModal(event, \'' + escHtml(htId || '') + '\')">',
      '  <div class="form-row-2">',
      '    <div class="form-group"><label class="form-label">Check-in 入住日期</label><input class="form-input tabular" type="date" id="m-ht-ci" value="' + escHtml(ht.checkIn || '2027-01-11') + '" onchange="syncHotelNightsLabel()" required /></div>',
      '    <div class="form-group"><label class="form-label">Check-out 退房日期</label><input class="form-input tabular" type="date" id="m-ht-co" value="' + escHtml(ht.checkOut || '2027-01-13') + '" onchange="syncHotelNightsLabel()" required /></div>',
      '  </div>',
      '  <div class="form-row-2">',
      '    <div class="form-group"><label class="form-label">顯示日期及晚數標籤</label><input class="form-input" id="m-ht-nights" value="' + escHtml(ht.nightsLabel) + '" required /></div>',
      '    <div class="form-group"><label class="form-label">預訂狀態</label>',
      '      <select class="form-select" id="m-ht-status">',
      '        <option value="confirmed"' + (ht.status === 'confirmed' ? ' selected' : '') + '>✓ 已確認</option>',
      '        <option value="recommended"' + (ht.status !== 'confirmed' ? ' selected' : '') + '>推薦建議・待預訂</option>',
      '      </select>',
      '    </div>',
      '  </div>',
      '  <div class="form-row-2">',
      '    <div class="form-group"><label class="form-label">城市／地區</label><input class="form-input" id="m-ht-city" value="' + escHtml(ht.city) + '" required /></div>',
      '    <div class="form-group"><label class="form-label">訂房確認編號（可選）</label><input class="form-input" id="m-ht-ref" value="' + escHtml(ht.bookingRef || '') + '" placeholder="Book 好後填入" /></div>',
      '  </div>',
      '  <div class="form-group"><label class="form-label">酒店中英文名稱</label><input class="form-input" id="m-ht-name" value="' + escHtml(ht.name) + '" required /></div>',
      '  <div class="form-group"><label class="form-label">酒店詳細地址（十日行程及報平安共用）</label><input class="form-input" id="m-ht-addr" value="' + escHtml(ht.address) + '" required /></div>',
      '  <div class="form-group"><label class="form-label">酒店電話 (+81)</label><input class="form-input tabular" id="m-ht-phone" value="' + escHtml(ht.phone) + '" required /></div>',
      '  <div class="form-group"><label class="form-label">備註</label><input class="form-input" id="m-ht-note" value="' + escHtml(ht.note || '') + '" /></div>',
      '  <div class="form-row-2">',
      '    <div class="form-group"><label class="form-label">酒店官網 URL</label><input class="form-input" id="m-ht-url" value="' + escHtml(ht.officialUrl || '') + '" /></div>',
      '    <div class="form-group"><label class="form-label">Google Maps URL</label><input class="form-input" id="m-ht-map" value="' + escHtml(ht.mapUrl || '') + '" /></div>',
      '  </div>',
      '  <button type="submit" class="btn btn-primary" style="width:100%;">儲存酒店資料</button>',
      '</form>'
    ].join('\n'));
  };

  window.syncHotelNightsLabel = function () {
    var ci = document.getElementById('m-ht-ci').value;
    var co = document.getElementById('m-ht-co').value;
    var lblInput = document.getElementById('m-ht-nights');
    if (!ci || !co || !lblInput) return;
    var d1 = new Date(ci + 'T00:00:00');
    var d2 = new Date(co + 'T00:00:00');
    var nights = Math.round((d2 - d1) / 86400000);
    if (nights > 0) {
      var m1 = (d1.getMonth() + 1) + '月' + d1.getDate() + '日';
      var m2 = (d2.getMonth() + 1) + '月' + d2.getDate() + '日';
      lblInput.value = m1 + ' – ' + m2 + '（' + nights + (nights > 1 ? ' 晚連住' : ' 晚') + '）';
    }
  };

  window.saveHotelModal = function (e, htId) {
    e.preventDefault();
    var name = document.getElementById('m-ht-name').value.trim();
    var rawMap = document.getElementById('m-ht-map').value.trim();
    var mapUrl = rawMap || ('https://www.google.com/maps/search/?api=1&query=' + encodeURIComponent(name));
    var payload = {
      id: htId || uid('ht'),
      status: document.getElementById('m-ht-status').value,
      checkIn: document.getElementById('m-ht-ci').value,
      checkOut: document.getElementById('m-ht-co').value,
      nightsLabel: document.getElementById('m-ht-nights').value.trim(),
      city: document.getElementById('m-ht-city').value.trim(),
      name: name,
      address: document.getElementById('m-ht-addr').value.trim(),
      phone: document.getElementById('m-ht-phone').value.trim(),
      bookingRef: document.getElementById('m-ht-ref').value.trim(),
      note: document.getElementById('m-ht-note').value.trim(),
      officialUrl: document.getElementById('m-ht-url').value.trim(),
      mapUrl: mapUrl
    };
    if (htId) {
      var idx = appState.hotels.findIndex(function (h) { return h.id === htId; });
      if (idx >= 0) appState.hotels[idx] = payload;
    } else {
      appState.hotels.push(payload);
    }
    var savedOk = saveState(false, 'hotel');
    closeModal();
    renderAll();
    if (savedOk) showToast('✅ 酒店資料已更新');
  };

  window.setFamilyTarget = function (target) {
    uiState.familyTarget = target;
    ['Oldfield', 'Lexie', 'Both'].forEach(function (k) {
      document.getElementById('fam-target-' + k).classList.toggle('active', k === target);
    });
    renderFamilyPreview();
  };

  window.setFamilyTone = function (tone) {
    uiState.familyTone = tone;
    ['colloquial', 'formal'].forEach(function (k) {
      document.getElementById('fam-tone-' + k).classList.toggle('active', k === tone);
    });
    renderFamilyPreview();
  };

  function generateFamilyText() {
    var target = uiState.familyTarget;
    var colloquial = uiState.familyTone === 'colloquial';
    var incFlights = document.getElementById('fam-inc-flights').checked;
    var incHotels = document.getElementById('fam-inc-hotels').checked;
    var incIns = document.getElementById('fam-inc-ins').checked;
    var incSos = document.getElementById('fam-inc-sos').checked;
    var onlyConf = document.getElementById('fam-only-confirmed').checked;

    var senderLabel = target === 'Oldfield' ? 'Oldfield（同行朋友：Lexie）'
      : (target === 'Lexie' ? 'Lexie（同行朋友：Oldfield）' : 'Oldfield & Lexie');

    var lines = [];
    if (colloquial) {
      lines.push('🇯🇵❄️ 【東京＋北海道 10日之旅 報平安資料】');
      lines.push('出發成員：' + senderLabel);
      lines.push('日期：2027年1月11日（一）至 1月20日（三）');
      lines.push('屋企人放心，以下係今次去日本嘅航班、每晚住邊間酒店同埋旅遊保險緊急聯絡資料，有需要隨時搵到我哋：');
    } else {
      lines.push('🇯🇵 【日本東京及北海道行程、住宿及緊急聯絡摘要】');
      lines.push('旅客：' + senderLabel);
      lines.push('行程日期：2027年1月11日（星期一）至 1月20日（星期三）');
    }

    if (incFlights) {
      var fls = appState.flights.filter(function (f) { return !onlyConf || f.status === 'confirmed'; });
      lines.push('', '✈️ 【航班資料】');
      if (!fls.length) {
        lines.push('（暫無已確認航班）');
      } else {
        fls.forEach(function (f) {
          var tag = f.status === 'confirmed' ? '' : ' [暫定推薦・待確認]';
          lines.push('• ' + f.date + '｜' + f.flightNo + ' (' + f.airline + ')' + tag);
          lines.push('  ' + f.fromCity + '(' + f.fromCode + ') ' + f.depTime + ' ➔ ' + f.toCity + '(' + f.toCode + ') ' + f.arrTime + (f.viaText ? ' [' + f.viaText + ']' : ''));
          if (f.bookingRef) lines.push('  訂位編號：' + f.bookingRef);
        });
      }
    }

    if (incHotels) {
      var hts = appState.hotels.filter(function (h) { return !onlyConf || h.status === 'confirmed'; });
      lines.push('', '🏨 【每晚住宿酒店地址及電話】');
      if (!hts.length) {
        lines.push('（酒店預訂確認後更新）');
      } else {
        hts.forEach(function (h) {
          var tag = h.status === 'confirmed' ? '' : ' [暫定推薦・待確認]';
          lines.push('• ' + h.nightsLabel + '（' + h.city + '）' + tag);
          lines.push('  酒店：' + h.name);
          lines.push('  地址：' + h.address);
          lines.push('  電話：' + h.phone + (h.bookingRef ? '（確認編號：' + h.bookingRef + '）' : ''));
        });
      }
    }

    if (incIns) {
      var people = target === 'Both' ? ['Oldfield', 'Lexie'] : [target];
      lines.push('', '🛡️ 【旅遊保險及24小時緊急支援】');
      people.forEach(function (p) {
        var ins = appState.insurance[p];
        lines.push('• 受保人：' + (ins.insuredName || p));
        lines.push('  保險公司：' + (ins.provider || '（待填寫）'));
        lines.push('  保單號碼：' + (ins.policyNumber || '（待填寫）'));
        lines.push('  24小時海外支援熱線：' + (ins.hotline24h || '（待填寫）'));
        if (ins.emergencyContactName || ins.emergencyContactPhone) {
          lines.push('  香港緊急聯絡人：' + (ins.emergencyContactName || '') + ' ' + (ins.emergencyContactPhone || ''));
        }
      });
    }

    if (incSos) {
      lines.push('', '🆘 【官方緊急求助熱線】');
      lines.push('• 香港入境處「協助在外香港居民小組」24小時熱線：+852 1868');
      lines.push('• 日本報警：110 ｜ 日本救護車／火警：119');
      lines.push('• 日本政府觀光局 JNTO 24小時中文求助熱線：+81-50-3816-2787');
    }

    lines.push('');
    lines.push(colloquial
      ? '📱 我哋去到日本開咗上網卡會隨時喺 WhatsApp 報平安！（日本時間快香港 1 個鐘）'
      : '📱 備註：日本當地時間比香港快 1 小時，抵達後將透過 WhatsApp 保持聯絡。');

    return lines.join('\n');
  }

  function renderFamilyPreview() {
    var box = document.getElementById('family-message-preview');
    if (box) box.textContent = generateFamilyText();
  }
  window.renderFamilyPreview = renderFamilyPreview;

  window.copyFamilyMessage = function () {
    var text = generateFamilyText();
    var who = uiState.familyTarget === 'Both' ? '兩人完整版' : (uiState.familyTarget + ' 屋企人版');
    copyToClipboard(text, '📋 已複製（' + who + '）！可直接貼去屋企人 WhatsApp');
  };

  window.printFamilyCard = function () {
    var sheet = document.getElementById('print-family-sheet');
    if (!sheet) return;
    var target = uiState.familyTarget;
    var onlyConf = document.getElementById('fam-only-confirmed').checked;
    var people = target === 'Both' ? ['Oldfield', 'Lexie'] : [target];
    var fls = appState.flights.filter(function (f) { return !onlyConf || f.status === 'confirmed'; });
    var hts = appState.hotels.filter(function (h) { return !onlyConf || h.status === 'confirmed'; });

    sheet.innerHTML = [
      '<h1>🇯🇵 東京 × 北海道十日之旅 — 屋企人行程及緊急聯絡卡</h1>',
      '<p><strong>日期：</strong>2027年1月11日 – 1月20日（日本快香港 1 小時） ｜ <strong>同行：</strong>Oldfield &amp; Lexie</p>',
      '<h2>✈️ 航班時間表</h2>',
      '<table class="print-table"><thead><tr><th>日期</th><th>航班</th><th>起飛</th><th>抵達</th><th>狀態 / 訂位編號</th></tr></thead><tbody>',
      fls.map(function (f) {
        return '<tr><td>' + escHtml(f.date) + '</td><td><strong>' + escHtml(f.flightNo) + '</strong><br/>' + escHtml(f.airline) + '</td><td>' + escHtml(f.fromCity) + ' (' + escHtml(f.fromCode) + ')<br/>' + escHtml(f.depTime) + '</td><td>' + escHtml(f.toCity) + ' (' + escHtml(f.toCode) + ')<br/>' + escHtml(f.arrTime) + '</td><td>' + (f.status === 'confirmed' ? '已確認' : '暫定推薦') + (f.bookingRef ? '<br/>PNR: ' + escHtml(f.bookingRef) : '') + '</td></tr>';
      }).join(''),
      '</tbody></table>',
      '<h2>🏨 每晚住宿酒店地址及電話</h2>',
      '<table class="print-table"><thead><tr><th>入住日期</th><th>地區及酒店名稱</th><th>詳細地址</th><th>電話 / 編號</th></tr></thead><tbody>',
      hts.map(function (h) {
        return '<tr><td>' + escHtml(h.nightsLabel) + '</td><td><strong>' + escHtml(h.name) + '</strong><br/>' + escHtml(h.city) + (h.status !== 'confirmed' ? ' (暫定)' : '') + '</td><td>' + escHtml(h.address) + '</td><td>' + escHtml(h.phone) + (h.bookingRef ? '<br/>Ref: ' + escHtml(h.bookingRef) : '') + '</td></tr>';
      }).join(''),
      '</tbody></table>',
      '<h2>🛡️ 旅遊保險及緊急求助熱線</h2>',
      '<table class="print-table"><thead><tr><th>受保人</th><th>保險公司</th><th>保單號碼</th><th>24小時海外緊急支援熱線</th><th>香港緊急聯絡人</th></tr></thead><tbody>',
      people.map(function (p) {
        var ins = appState.insurance[p];
        return '<tr><td><strong>' + escHtml(ins.insuredName || p) + '</strong></td><td>' + escHtml(ins.provider || '待填') + '</td><td>' + escHtml(ins.policyNumber || '待填') + '</td><td><strong>' + escHtml(ins.hotline24h || '待填') + '</strong></td><td>' + escHtml((ins.emergencyContactName || '') + ' ' + (ins.emergencyContactPhone || '')) + '</td></tr>';
      }).join(''),
      '</tbody></table>',
      '<p><strong>官方緊急求助：</strong>香港入境處在外港人24小時求助熱線 <strong>+852 1868</strong> ｜ 日本報警 <strong>110</strong> ｜ 日本救護車 <strong>119</strong> ｜ 日本觀光局 JNTO 多語言熱線 <strong>+81-50-3816-2787</strong></p>'
    ].join('\n');

    window.print();
  };

  /* ------------------------------------------------------------------------
     5. CHECKLIST & CROSS-DEVICE SYNC / BACKUP
     ------------------------------------------------------------------------ */
  function renderChecklist() {
    var doneCount = appState.checklist.filter(function (c) { return c.done; }).length;
    var totalCount = appState.checklist.length || 1;
    var pct = Math.round((doneCount / totalCount) * 100);

    var txtEl = document.getElementById('checklist-summary-text');
    var barEl = document.getElementById('checklist-main-bar');
    if (txtEl) {
      txtEl.textContent = '已完成 ' + doneCount + ' / ' + appState.checklist.length + ' 項（' + pct + '%）· 資料自動儲存於本機 LocalStorage';
    }
    if (barEl) barEl.style.width = pct + '%';

    var groupsMap = {};
    var groupOrder = [];
    appState.checklist.forEach(function (item) {
      var g = item.group || '自訂清單';
      if (!groupsMap[g]) {
        groupsMap[g] = [];
        groupOrder.push(g);
      }
      groupsMap[g].push(item);
    });

    var container = document.getElementById('checklist-groups-container');
    if (!container) return;

    container.innerHTML = groupOrder.map(function (gName) {
      var items = groupsMap[gName];
      var gDone = items.filter(function (x) { return x.done; }).length;
      return [
        '<div class="apple-card">',
        '  <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:12px;">',
        '    <h3 class="card-title" style="font-size:17px;">' + escHtml(gName) + '</h3>',
        '    <span class="badge badge-blue tabular">' + gDone + '/' + items.length + '</span>',
        '  </div>',
        '  <div>',
        items.map(function (ck) {
          return [
            '<div class="check-row ' + (ck.done ? 'done' : '') + '">',
            '  <label class="check-label">',
            '    <input type="checkbox" ' + (ck.done ? 'checked' : '') + ' onchange="toggleChecklistItem(\'' + escHtml(ck.id) + '\')" />',
            '    <span class="check-text">' + escHtml(ck.text) + '</span>',
            '  </label>',
            '  <button type="button" class="mini-btn danger" onclick="deleteChecklistItem(\'' + escHtml(ck.id) + '\')" title="刪除">✕</button>',
            '</div>'
          ].join('\n');
        }).join('\n'),
        '  </div>',
        '</div>'
      ].join('\n');
    }).join('\n');
  }

  window.toggleChecklistItem = function (ckId) {
    var item = appState.checklist.find(function (c) { return c.id === ckId; });
    if (!item) return;
    item.done = !item.done;
    saveState(false, 'checklist');
    renderAll();
  };

  window.deleteChecklistItem = function (ckId) {
    appState.checklist = appState.checklist.filter(function (c) { return c.id !== ckId; });
    saveState();
    renderAll();
  };

  window.uncheckAllChecklist = function () {
    if (!window.confirm('確定將所有執喼項目重設為「未剔」？')) return;
    appState.checklist.forEach(function (c) { c.done = false; });
    saveState();
    renderAll();
    showToast('已重設所有執喼剔選狀態');
  };

  window.openAddChecklistModal = function () {
    openModal('新增執喼／待辦物品', [
      '<form onsubmit="saveChecklistModal(event)">',
      '  <div class="form-group">',
      '    <label class="form-label">所屬分類</label>',
      '    <select class="form-select" id="m-ck-group">',
      '      <option value="證件與出發前必辦">證件與出發前必辦</option>',
      '      <option value="Fujifilm X-M5 攝影裝備 📷">Fujifilm X-M5 攝影裝備 📷</option>',
      '      <option value="1日 Snowboarding 滑雪裝備 🏂">1日 Snowboarding 滑雪裝備 🏂</option>',
      '      <option value="1月北海道嚴冬穿搭 (-5°C 至 -12°C)">1月北海道嚴冬穿搭 (-5°C 至 -12°C)</option>',
      '      <option value="電子產品與隨身藥品">電子產品與隨身藥品</option>',
      '      <option value="手信與自訂清單">手信與自訂清單</option>',
      '    </select>',
      '  </div>',
      '  <div class="form-group">',
      '    <label class="form-label">物品或待辦內容</label>',
      '    <input class="form-input" id="m-ck-text" type="text" required placeholder="例：幫屋企人買六花亭牛油夾心餅" />',
      '  </div>',
      '  <button type="submit" class="btn btn-primary" style="width:100%;">加入清單</button>',
      '</form>'
    ].join('\n'));
  };

  window.saveChecklistModal = function (e) {
    e.preventDefault();
    var text = document.getElementById('m-ck-text').value.trim();
    var group = document.getElementById('m-ck-group').value;
    if (!text) return;
    appState.checklist.push({ id: uid('ck'), group: group, text: text, done: false });
    var savedOk = saveState(false, 'checklist');
    closeModal();
    renderAll();
    if (savedOk) showToast('✅ 已加入執喼清單');
  };

  /* UTF-8 Safe Base64 Sync Code & JSON Export/Import */
  function encodeUTF8Base64(str) {
    var bytes = new TextEncoder().encode(str);
    var bin = '';
    for (var i = 0; i < bytes.length; i++) {
      bin += String.fromCharCode(bytes[i]);
    }
    return btoa(bin);
  }

  function decodeUTF8Base64(b64) {
    var bin = atob(b64.trim());
    var bytes = new Uint8Array(bin.length);
    for (var i = 0; i < bin.length; i++) {
      bytes[i] = bin.charCodeAt(i);
    }
    return new TextDecoder().decode(bytes);
  }

  window.copySyncCode = function () {
    try {
      var code = 'TDJ2027:' + encodeUTF8Base64(JSON.stringify(appState));
      copyToClipboard(code, '📲 同步碼已複製！可 WhatsApp 傳去另一部手機或電腦匯入');
    } catch (e) {
      showToast('⚠️ 產生同步碼失敗，請改用下載 JSON 備份檔');
    }
  };

  window.openImportSyncModal = function () {
    openModal('貼上 WhatsApp 同步碼匯入資料', [
      '<form onsubmit="handleImportSyncCode(event)">',
      '  <p style="font-size:13px; color:var(--text-secondary); margin-top:0; line-height:1.5;">',
      '    將你或 Lexie 喺另一部裝置複製嘅 <code>TDJ2027:...</code> 同步碼貼落下面，即可同步所有行程、記帳、保險同執喼進度（會覆蓋本機現有資料）。',
      '  </p>',
      '  <div class="form-group">',
      '    <textarea class="form-textarea" id="m-sync-code" rows="5" required placeholder="貼上 TDJ2027: 開頭嘅同步碼..."></textarea>',
      '  </div>',
      '  <button type="submit" class="btn btn-primary" style="width:100%;">確認匯入並更新本機資料</button>',
      '</form>'
    ].join('\n'));
  };

  window.handleImportSyncCode = function (e) {
    e.preventDefault();
    var raw = document.getElementById('m-sync-code').value.trim();
    if (!raw) return;
    try {
      var clean = raw.indexOf('TDJ2027:') === 0 ? raw.slice(8) : raw;
      var jsonStr = decodeUTF8Base64(clean);
      var parsed = JSON.parse(jsonStr);
      appState = normalizeState(parsed, deepClone(window.DEFAULT_TRIP_DATA));
      storageStatus.loadedFromCorruptFallback = false;
      var savedOk = saveState(false, 'import');
      closeModal();
      renderAll();
      if (savedOk) showToast('🎉 成功匯入同步資料！');
    } catch (err) {
      showToast('⚠️ 同步碼格式不正確，請確認有完整複製');
    }
  };

  window.exportBackupJSON = function () {
    var blob = new Blob([JSON.stringify(appState, null, 2)], { type: 'application/json' });
    var url = URL.createObjectURL(blob);
    var a = document.createElement('a');
    var dateTag = new Date().toISOString().slice(0, 10);
    a.href = url;
    a.download = '十天日本_Oldfield_Lexie_備份_' + dateTag + '.json';
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    showToast('💾 已下載 JSON 備份檔');
  };

  window.importBackupJSONFile = function (event) {
    var file = event.target.files && event.target.files[0];
    if (!file) return;
    var reader = new FileReader();
    reader.onload = function (ev) {
      try {
        var parsed = JSON.parse(ev.target.result);
        appState = normalizeState(parsed, deepClone(window.DEFAULT_TRIP_DATA));
        storageStatus.loadedFromCorruptFallback = false;
        var savedOk = saveState(false, 'import');
        renderAll();
        if (savedOk) showToast('🎉 成功讀取 JSON 備份檔並更新資料！');
      } catch (err) {
        showToast('⚠️ JSON 檔案格式無效');
      }
      event.target.value = '';
    };
    reader.readAsText(file);
  };

  window.resetAllToDefault = function () {
    if (!window.confirm('⚠️ 確定重設所有資料回到預設推薦行程？（你輸入過嘅記帳同保單資料會被清空，系統會先存一個自動還原點）')) return;
    saveState(true, 'reset-before');
    appState = deepClone(window.DEFAULT_TRIP_DATA);
    storageStatus.loadedFromCorruptFallback = false;
    var savedOk = saveState(false, 'reset');
    renderAll();
    if (savedOk) showToast('🔄 已還原至預設資料（如需救回請開「本機還原點」）');
  };

  /* ------------------------------------------------------------------------
     Apple Photos Lightbox & Custom Day Photo Uploader
     ------------------------------------------------------------------------ */
  function renderLightbox() {
    var lb = document.getElementById('photo-lightbox');
    if (!lb) return;
    if (!uiState.lightbox.open) {
      lb.classList.remove('open');
      return;
    }
    var day = appState.days.find(function (d) { return d.dayNum === uiState.lightbox.dayNum; });
    if (!day || !Array.isArray(day.photos) || !day.photos.length) {
      uiState.lightbox.open = false;
      lb.classList.remove('open');
      return;
    }
    var total = day.photos.length;
    var idx = ((uiState.lightbox.index % total) + total) % total;
    uiState.lightbox.index = idx;
    var photo = day.photos[idx];

    document.getElementById('lb-day-badge').textContent = 'DAY ' + day.dayNum + ' · ' + day.region;
    document.getElementById('lb-counter').textContent = (idx + 1) + ' / ' + total;
    var mainImg = document.getElementById('lb-main-img');
    mainImg.src = photo.src;
    mainImg.alt = photo.title || '';
    document.getElementById('lb-title').textContent = photo.title || '';
    document.getElementById('lb-desc').textContent = photo.caption || '';

    var mapLink = document.getElementById('lb-map-link');
    if (photo.mapUrl) {
      mapLink.href = photo.mapUrl;
      mapLink.style.display = 'inline-flex';
    } else {
      mapLink.style.display = 'none';
    }

    var delBtn = document.getElementById('lb-delete-btn');
    delBtn.style.display = photo.isCustom ? 'inline-flex' : 'none';

    var thumbsEl = document.getElementById('lb-thumbs');
    thumbsEl.innerHTML = day.photos.map(function (p, i) {
      return '<button type="button" class="lb-thumb ' + (i === idx ? 'active' : '') + '" onclick="jumpLightbox(' + i + ')" aria-label="第 ' + (i + 1) + ' 張"><img src="' + escHtml(p.src) + '" alt="" /></button>';
    }).join('');

    lb.classList.add('open');
  }

  function openLightbox(dayNum, index) {
    uiState.lightbox.open = true;
    uiState.lightbox.dayNum = dayNum;
    uiState.lightbox.index = index || 0;
    renderLightbox();
  }
  window.openLightbox = openLightbox;

  function closeLightbox() {
    uiState.lightbox.open = false;
    renderLightbox();
  }
  window.closeLightbox = closeLightbox;

  function stepLightbox(delta) {
    if (!uiState.lightbox.open) return;
    uiState.lightbox.index += delta;
    renderLightbox();
  }
  window.stepLightbox = stepLightbox;

  window.jumpLightbox = function (idx) {
    uiState.lightbox.index = idx;
    renderLightbox();
  };

  window.onLightboxBackdropClick = function (e) {
    if (e.target && (e.target.id === 'photo-lightbox' || e.target.id === 'lb-touch-stage')) {
      closeLightbox();
    }
  };

  window.deleteCurrentCustomPhoto = function () {
    var day = appState.days.find(function (d) { return d.dayNum === uiState.lightbox.dayNum; });
    if (!day || !day.photos) return;
    var photo = day.photos[uiState.lightbox.index];
    if (!photo || !photo.isCustom) return;
    if (!window.confirm('確定刪除呢張自訂相片？')) return;
    day.photos.splice(uiState.lightbox.index, 1);
    saveState();
    renderAll();
    if (!day.photos.length) closeLightbox();
    else renderLightbox();
    showToast('🗑️ 已刪除自訂相片');
  };

  window.openAddPhotoModal = function (dayNum) {
    uiState.pendingUploadDataUrl = '';
    openModal('新增 Day ' + dayNum + ' 相片', [
      '<form onsubmit="saveCustomPhotoModal(event, ' + dayNum + ')">',
      '  <p style="font-size:13px; color:var(--text-secondary); margin-top:0; line-height:1.5;">',
      '    可以由手機／電腦揀相片（系統會自動壓縮儲入本機 LocalStorage），或者貼上網上相片連結 URL。',
      '  </p>',
      '  <div class="form-group">',
      '    <label class="form-label">方式 A：由手機／電腦揀相片檔案</label>',
      '    <input class="form-input" type="file" accept="image/*" onchange="handlePhotoFileSelect(event)" />',
      '    <div id="m-ph-preview-status" style="font-size:12px; color:var(--accent-green); margin-top:5px;"></div>',
      '  </div>',
      '  <div class="form-group">',
      '    <label class="form-label">方式 B：或貼上圖片網址 URL（如已揀檔案可留空）</label>',
      '    <input class="form-input" id="m-ph-url" type="url" placeholder="https://..." />',
      '  </div>',
      '  <div class="form-group">',
      '    <label class="form-label">相片標題</label>',
      '    <input class="form-input" id="m-ph-title" type="text" required placeholder="例：手稻山頂合照 / 函館朝市海膽丼" />',
      '  </div>',
      '  <div class="form-group">',
      '    <label class="form-label">簡短說明（可選）</label>',
      '    <input class="form-input" id="m-ph-caption" type="text" placeholder="例：Oldfield & Lexie 第一日滑粉雪！" />',
      '  </div>',
      '  <button type="submit" class="btn btn-primary" style="width:100%;">加入當日相簿</button>',
      '</form>'
    ].join('\n'));
  };

  window.handlePhotoFileSelect = function (event) {
    var file = event.target.files && event.target.files[0];
    var statusEl = document.getElementById('m-ph-preview-status');
    if (!file) return;
    var reader = new FileReader();
    reader.onload = function (ev) {
      var img = new Image();
      img.onload = function () {
        var maxDim = 900;
        var w = img.width;
        var h = img.height;
        if (w > maxDim || h > maxDim) {
          if (w >= h) { h = Math.round((h * maxDim) / w); w = maxDim; }
          else { w = Math.round((w * maxDim) / h); h = maxDim; }
        }
        var canvas = document.createElement('canvas');
        canvas.width = w;
        canvas.height = h;
        var ctx = canvas.getContext('2d');
        ctx.drawImage(img, 0, 0, w, h);
        uiState.pendingUploadDataUrl = canvas.toDataURL('image/jpeg', 0.76);
        if (statusEl) statusEl.textContent = '✓ 已讀取並優化相片（' + w + '×' + h + '），可按下方按鈕儲存';
      };
      img.src = ev.target.result;
    };
    reader.readAsDataURL(file);
  };

  window.saveCustomPhotoModal = function (e, dayNum) {
    e.preventDefault();
    var day = appState.days.find(function (d) { return d.dayNum === dayNum; });
    if (!day) return;
    var urlVal = document.getElementById('m-ph-url').value.trim();
    var src = uiState.pendingUploadDataUrl || urlVal;
    if (!src) {
      showToast('⚠️ 請揀選一張相片或輸入圖片 URL');
      return;
    }
    var title = document.getElementById('m-ph-title').value.trim();
    var caption = document.getElementById('m-ph-caption').value.trim();
    if (!Array.isArray(day.photos)) day.photos = [];
    day.photos.push({
      id: uid('ph'),
      src: src,
      title: title,
      caption: caption,
      mapUrl: 'https://www.google.com/maps/search/?api=1&query=' + encodeURIComponent(title),
      isCustom: true
    });
    uiState.pendingUploadDataUrl = '';
    var savedOk = saveState(false, 'photo');
    closeModal();
    renderAll();
    if (savedOk) showToast('📸 相片已加入 Day ' + dayNum + ' 相簿！');
  };

  /* ------------------------------------------------------------------------
     Modal Controller
     ------------------------------------------------------------------------ */
  function openModal(title, bodyHtml) {
    document.getElementById('modal-title').textContent = title;
    document.getElementById('modal-body').innerHTML = bodyHtml;
    document.getElementById('app-modal').classList.add('open');
  }

  function closeModal() {
    document.getElementById('app-modal').classList.remove('open');
  }
  window.closeModal = closeModal;

  window.onModalBackdropClick = function (e) {
    if (e.target && e.target.id === 'app-modal') {
      closeModal();
    }
  };

  document.addEventListener('keydown', function (e) {
    if (uiState.lightbox.open) {
      if (e.key === 'Escape') closeLightbox();
      else if (e.key === 'ArrowLeft') stepLightbox(-1);
      else if (e.key === 'ArrowRight') stepLightbox(1);
      return;
    }
    if (e.key === 'Escape') closeModal();
  });

  (function attachLightboxSwipe() {
    var touchX = 0;
    var stage = document.getElementById('lb-touch-stage');
    if (!stage || !stage.addEventListener) return;
    stage.addEventListener('touchstart', function (e) {
      if (e.changedTouches && e.changedTouches[0]) touchX = e.changedTouches[0].screenX;
    }, { passive: true });
    stage.addEventListener('touchend', function (e) {
      if (!uiState.lightbox.open || !e.changedTouches || !e.changedTouches[0]) return;
      var dx = e.changedTouches[0].screenX - touchX;
      if (dx > 42) stepLightbox(-1);
      else if (dx < -42) stepLightbox(1);
    }, { passive: true });
  })();

  /* ------------------------------------------------------------------------
     Google Sheets 2-Way Cloud Sync Engine (Apps Script Web App)
     ------------------------------------------------------------------------ */
  var APPS_SCRIPT_TEMPLATE = "/**\n * 十天日本 為你準備 — Google Sheets 雙向雲端同步 Apps Script\n *\n * 使用步驟（只需做一次，約 60 秒）：\n * 1. 喺你嘅 Google Sheet 上方選單按「擴充功能 (Extensions)」➔「Apps Script」\n * 2. 刪除原有程式碼，貼上以下全部內容並按 Ctrl+S / Cmd+S 儲存\n * 3. 可按需要修改下方 SYNC_PASSCODE（預設 tdj2027，改完之後喺網站輸入同一個暗號即可）\n * 4. 右上角按「部署 (Deploy)」➔「新增部署 (New deployment)」：\n *    - 類型揀「網頁應用程式 (Web app)」\n *    - 執行身分 (Execute as)：「我 (Me)」\n *    - 誰可以存取 (Who has access)：「所有人 (Anyone)」\n *    - 按「部署」並授權，複製出嚟條 https://script.google.com/macros/s/.../exec 網址\n * 5. 貼返入網站右上角「☁️ 雲端同步」設定即完成！之後可一鍵複製配對連結俾 Lexie。\n *\n * ⚠️ 安全提示：呢份程式碼運行喺你自己嘅 Google 帳戶，唔需要將張 Google Sheet 設為公開！\n */\n\nvar SYNC_PASSCODE = 'tdj2027'; // 👈 可自行改做你鍾意嘅同步暗號\n\nvar LEDGER_SHEET_NAME = '夾錢明細';\nvar BOOKINGS_SHEET_NAME = '酒店及機票明細';\nvar INSURANCE_SHEET_NAME = '旅遊保險';\nvar STATE_SHEET_NAME = '系統同步狀態';\nvar CHUNK_SIZE = 45000; // 低於 Google Sheets 單格 50,000 字元上限\n\nfunction doGet(e) {\n  try {\n    var params = (e && e.parameter) || {};\n    if (!checkToken_(params.token)) {\n      return jsonOut_({ ok: false, error: '同步暗號不正確 (unauthorized)' });\n    }\n    var ss = SpreadsheetApp.getActiveSpreadsheet();\n    var info = readCloudState_(ss);\n    return jsonOut_({\n      ok: true,\n      revision: info.revision,\n      updatedAt: info.updatedAt,\n      expenseCount: info.expenseCount,\n      state: info.state\n    });\n  } catch (err) {\n    return jsonOut_({ ok: false, error: String(err && err.message ? err.message : err) });\n  }\n}\n\nfunction doPost(e) {\n  var lock = LockService.getScriptLock();\n  var locked = false;\n  try {\n    locked = lock.tryLock(15000);\n    if (!locked) {\n      return jsonOut_({ ok: false, error: '系統繁忙（另一部裝置同步中），請幾秒後再試' });\n    }\n\n    var rawBody = (e && e.postData && e.postData.contents) ? e.postData.contents : '{}';\n    var payload = JSON.parse(rawBody);\n    if (!checkToken_(payload.token)) {\n      return jsonOut_({ ok: false, error: '同步暗號不正確 (unauthorized)' });\n    }\n\n    var ss = SpreadsheetApp.getActiveSpreadsheet();\n    if (payload.action === 'pull') {\n      var pullInfo = readCloudState_(ss);\n      return jsonOut_({\n        ok: true,\n        revision: pullInfo.revision,\n        updatedAt: pullInfo.updatedAt,\n        expenseCount: pullInfo.expenseCount,\n        state: pullInfo.state\n      });\n    }\n\n    if (payload.action === 'push' && payload.state && typeof payload.state === 'object') {\n      var existing = readCloudState_(ss);\n      var nextState = (payload.merge !== false && existing.state)\n        ? mergeStates_(existing.state, payload.state)\n        : sanitizeCloudState_(payload.state);\n\n      var nowIso = new Date().toISOString();\n      nextState.updatedAt = nextState.updatedAt && nextState.updatedAt > nowIso ? nextState.updatedAt : nowIso;\n      var nextRev = (existing.revision || 0) + 1;\n\n      writeCloudState_(ss, nextState, nextRev);\n      writeLedgerSheet_(ss, nextState);\n      writeBookingsSheet_(ss, nextState);\n      writeInsuranceSheet_(ss, nextState);\n\n      return jsonOut_({\n        ok: true,\n        revision: nextRev,\n        updatedAt: nextState.updatedAt,\n        expenseCount: Array.isArray(nextState.expenses) ? nextState.expenses.length : 0,\n        state: nextState\n      });\n    }\n\n    return jsonOut_({ ok: false, error: '無效請求動作 (invalid action)' });\n  } catch (err) {\n    return jsonOut_({ ok: false, error: String(err && err.message ? err.message : err) });\n  } finally {\n    if (locked) {\n      try { lock.releaseLock(); } catch (ignore) {}\n    }\n  }\n}\n\nfunction checkToken_(token) {\n  if (!SYNC_PASSCODE) return true;\n  return String(token || '') === String(SYNC_PASSCODE);\n}\n\nfunction jsonOut_(obj) {\n  return ContentService\n    .createTextOutput(JSON.stringify(obj))\n    .setMimeType(ContentService.MimeType.JSON);\n}\n\nfunction getOrCreateSheet_(ss, name) {\n  var sheet = ss.getSheetByName(name);\n  if (!sheet) {\n    sheet = ss.insertSheet(name);\n  }\n  return sheet;\n}\n\nfunction readCloudState_(ss) {\n  var sheet = getOrCreateSheet_(ss, STATE_SHEET_NAME);\n  var lastRow = sheet.getLastRow();\n  if (lastRow < 1) {\n    return { revision: 0, updatedAt: '', expenseCount: 0, state: null };\n  }\n  var values = sheet.getRange(1, 1, lastRow, 2).getValues();\n  var map = {};\n  for (var i = 0; i < values.length; i++) {\n    var k = String(values[i][0] || '').trim();\n    if (k) map[k] = values[i][1];\n  }\n  var rev = parseInt(map.revision, 10) || 0;\n  var updatedAt = String(map.updatedAt || '');\n  var expenseCount = parseInt(map.expenseCount, 10) || 0;\n  var chunkCount = parseInt(map.chunkCount, 10) || 0;\n\n  if (chunkCount <= 0) {\n    return { revision: rev, updatedAt: updatedAt, expenseCount: expenseCount, state: null };\n  }\n  var parts = [];\n  for (var c = 0; c < chunkCount; c++) {\n    parts.push(String(map['chunk_' + c] || ''));\n  }\n  var jsonStr = parts.join('');\n  if (!jsonStr) {\n    return { revision: rev, updatedAt: updatedAt, expenseCount: expenseCount, state: null };\n  }\n  try {\n    var state = JSON.parse(jsonStr);\n    return {\n      revision: rev,\n      updatedAt: updatedAt || state.updatedAt || '',\n      expenseCount: Array.isArray(state.expenses) ? state.expenses.length : expenseCount,\n      state: state\n    };\n  } catch (e) {\n    return { revision: rev, updatedAt: updatedAt, expenseCount: 0, state: null };\n  }\n}\n\nfunction writeCloudState_(ss, state, revision) {\n  var sheet = getOrCreateSheet_(ss, STATE_SHEET_NAME);\n  var clean = sanitizeCloudState_(state);\n  var jsonStr = JSON.stringify(clean);\n  var chunks = [];\n  for (var i = 0; i < jsonStr.length; i += CHUNK_SIZE) {\n    chunks.push(jsonStr.slice(i, i + CHUNK_SIZE));\n  }\n  var rows = [\n    ['updatedAt', clean.updatedAt || new Date().toISOString()],\n    ['revision', revision],\n    ['expenseCount', Array.isArray(clean.expenses) ? clean.expenses.length : 0],\n    ['chunkCount', chunks.length]\n  ];\n  for (var c = 0; c < chunks.length; c++) {\n    rows.push(['chunk_' + c, chunks[c]]);\n  }\n  sheet.clearContents();\n  sheet.getRange(1, 1, rows.length, 2).setValues(rows);\n}\n\nfunction writeLedgerSheet_(ss, state) {\n  var sheet = getOrCreateSheet_(ss, LEDGER_SHEET_NAME);\n  var headers = ['ID', '日期', '消費項目', '分類', '幣種', '原幣金額', '折合港幣(HK$)', '付款人', '分帳模式', 'Oldfield份額', 'Lexie份額', '備註', '更新時間'];\n  var expenses = Array.isArray(state.expenses) ? state.expenses : [];\n  var rate = Number(state.meta && state.meta.jpyRatePer100) || 4.84;\n  var rows = [headers];\n  for (var i = 0; i < expenses.length; i++) {\n    var e = expenses[i] || {};\n    var amt = Number(e.amount) || 0;\n    var cur = e.currency || 'JPY';\n    var hkdVal = cur === 'HKD'\n      ? Math.round(amt * 100) / 100\n      : Math.round(amt * (rate / 100) * 100) / 100;\n    var modeTxt = e.splitMode === 'equal' ? '50/50平分'\n      : (e.splitMode === 'advance' ? '100%代墊'\n      : (e.splitMode === 'personal' ? '個人消費' : '自訂金額'));\n    rows.push([\n      e.id || '',\n      e.date || '',\n      e.title || '',\n      e.category || '',\n      cur,\n      amt,\n      hkdVal,\n      e.payer || '',\n      modeTxt,\n      Number(e.shareOldfield) || 0,\n      Number(e.shareLexie) || 0,\n      e.note || '',\n      e.updatedAt || (e.createdAt ? new Date(e.createdAt).toISOString() : '')\n    ]);\n  }\n  sheet.clearContents();\n  sheet.getRange(1, 1, rows.length, headers.length).setValues(rows);\n}\n\nfunction sheetSafeText_(val) {\n  var s = String(val === null || val === undefined ? '' : val);\n  if (/^[+=@-]/.test(s)) return \"'\" + s;\n  return s;\n}\n\nfunction writeBookingsSheet_(ss, state) {\n  var sheet = getOrCreateSheet_(ss, BOOKINGS_SHEET_NAME);\n  var headers = ['類別', '狀態', '日期／入住退房', '名稱（航班／酒店）', '路線／地區', '時間／地址', '預訂／確認編號', '聯絡電話', '費用及備註'];\n  var rows = [headers];\n  var flights = Array.isArray(state.flights) ? state.flights : [];\n  for (var i = 0; i < flights.length; i++) {\n    var f = flights[i] || {};\n    rows.push([\n      '✈️ 航班',\n      f.status === 'confirmed' ? '已確認' : '推薦建議',\n      f.date || '',\n      (f.flightNo || '') + ' (' + (f.airline || '') + ')',\n      (f.fromCity || '') + '(' + (f.fromCode || '') + ') ➔ ' + (f.toCity || '') + '(' + (f.toCode || '') + ')',\n      (f.depTime || '') + ' ➔ ' + (f.arrTime || '') + (f.viaText ? ' · ' + f.viaText : ''),\n      f.bookingRef || '',\n      '',\n      f.note || ''\n    ]);\n  }\n  var hotels = Array.isArray(state.hotels) ? state.hotels : [];\n  for (var j = 0; j < hotels.length; j++) {\n    var h = hotels[j] || {};\n    rows.push([\n      '🏨 酒店',\n      h.status === 'confirmed' ? '已確認' : '推薦建議',\n      h.nightsLabel || ((h.checkIn || '') + ' ~ ' + (h.checkOut || '')),\n      h.name || '',\n      h.city || '',\n      h.address || '',\n      h.bookingRef || '',\n      sheetSafeText_(h.phone || ''),\n      h.note || ''\n    ]);\n  }\n  sheet.clearContents();\n  sheet.getRange(1, 1, rows.length, headers.length).setValues(rows);\n}\n\nfunction writeInsuranceSheet_(ss, state) {\n  var sheet = getOrCreateSheet_(ss, INSURANCE_SHEET_NAME);\n  var headers = ['成員', '受保人姓名', '保險公司／計劃', '保單號碼', '24小時海外緊急支援熱線', '香港緊急聯絡人', '香港緊急聯絡電話', '保障備註'];\n  var rows = [headers];\n  var insMap = state.insurance || {};\n  ['Oldfield', 'Lexie'].forEach(function (member) {\n    var ins = insMap[member] || {};\n    rows.push([\n      member,\n      ins.insuredName || member,\n      ins.provider || '',\n      sheetSafeText_(ins.policyNumber || ''),\n      sheetSafeText_(ins.hotline24h || ''),\n      ins.emergencyContactName || '',\n      sheetSafeText_(ins.emergencyContactPhone || ''),\n      ins.note || ''\n    ]);\n  });\n  sheet.clearContents();\n  sheet.getRange(1, 1, rows.length, headers.length).setValues(rows);\n}\n\nfunction sanitizeCloudState_(state) {\n  var copy = JSON.parse(JSON.stringify(state || {}));\n  // 過濾大型 base64 相片（保留喺各裝置本機 IndexedDB，避免超出儲存格容量）\n  if (Array.isArray(copy.days)) {\n    copy.days.forEach(function (d) {\n      if (Array.isArray(d.photos)) {\n        d.photos = d.photos.filter(function (p) {\n          return !(p && p.isCustom && typeof p.src === 'string' && p.src.indexOf('data:image/') === 0);\n        });\n      }\n    });\n  }\n  return copy;\n}\n\nfunction mergeStates_(cloud, incoming) {\n  var cClean = sanitizeCloudState_(cloud);\n  var iClean = sanitizeCloudState_(incoming);\n  var cTime = String(cClean.updatedAt || '');\n  var iTime = String(iClean.updatedAt || '');\n  var base = (iTime >= cTime) ? JSON.parse(JSON.stringify(iClean)) : JSON.parse(JSON.stringify(cClean));\n  var other = (iTime >= cTime) ? cClean : iClean;\n\n  // 1. Merge deletedExpenseIds tombstones (keep newest deletedAt per ID, prune >90 days)\n  var cutoff = Date.now() - (90 * 86400000);\n  var tombMap = {};\n  function addTombs(arr) {\n    if (!Array.isArray(arr)) return;\n    arr.forEach(function (t) {\n      if (!t || !t.id) return;\n      var ts = Number(t.deletedAt) || 0;\n      if (ts && ts < cutoff) return;\n      if (!tombMap[t.id] || ts > tombMap[t.id]) {\n        tombMap[t.id] = ts;\n      }\n    });\n  }\n  addTombs(cClean.deletedExpenseIds);\n  addTombs(iClean.deletedExpenseIds);\n\n  // 2. Smart merge expenses by ID (preserves concurrent offline entries from both devices!)\n  var expMap = {};\n  function addExpenses(arr) {\n    if (!Array.isArray(arr)) return;\n    arr.forEach(function (e) {\n      if (!e || !e.id) return;\n      var eTs = Math.max(Number(e.createdAt) || 0, Date.parse(e.updatedAt || '') || 0);\n      var dTs = tombMap[e.id] || 0;\n      if (dTs && eTs <= dTs) return; // Respect deletion tombstone\n      var existing = expMap[e.id];\n      if (!existing) {\n        expMap[e.id] = e;\n      } else {\n        var exTs = Math.max(Number(existing.createdAt) || 0, Date.parse(existing.updatedAt || '') || 0);\n        if (eTs >= exTs) expMap[e.id] = e;\n      }\n    });\n  }\n  addExpenses(cClean.expenses);\n  addExpenses(iClean.expenses);\n\n  var mergedExpenses = Object.keys(expMap).map(function (k) { return expMap[k]; });\n  mergedExpenses.sort(function (a, b) {\n    return (Number(b.createdAt) || 0) - (Number(a.createdAt) || 0);\n  });\n\n  base.expenses = mergedExpenses;\n  base.deletedExpenseIds = Object.keys(tombMap).map(function (id) {\n    return { id: id, deletedAt: tombMap[id] };\n  });\n\n  // 3. Preserve non-empty insurance fields from either side\n  base.insurance = base.insurance || {};\n  ['Oldfield', 'Lexie'].forEach(function (p) {\n    var bIns = (base.insurance && base.insurance[p]) || {};\n    var oIns = (other.insurance && other.insurance[p]) || {};\n    ['insuredName', 'provider', 'policyNumber', 'hotline24h', 'emergencyContactName', 'emergencyContactPhone', 'note'].forEach(function (k) {\n      if ((!bIns[k] || bIns[k] === '') && oIns[k]) bIns[k] = oIns[k];\n    });\n    base.insurance[p] = bIns;\n  });\n\n  return base;\n}\n";

  function loadCloudConfig() {
    var def = {
      enabled: false,
      webAppUrl: '',
      token: 'tdj2027',
      autoSync: true,
      lastSyncedAt: '',
      lastRevision: 0,
      pendingPush: false
    };
    try {
      var raw = localStorage.getItem(CLOUD_CFG_KEY);
      if (!raw) return def;
      var parsed = JSON.parse(raw);
      if (!parsed || typeof parsed !== 'object') return def;
      return Object.assign({}, def, parsed);
    } catch (e) {
      return def;
    }
  }

  function saveCloudConfig() {
    try {
      localStorage.setItem(CLOUD_CFG_KEY, JSON.stringify(cloudCfg));
    } catch (e) {}
  }

  function recordDeletedExpenseIds(ids) {
    if (!Array.isArray(ids) || !ids.length) return;
    if (!Array.isArray(appState.deletedExpenseIds)) appState.deletedExpenseIds = [];
    var now = Date.now();
    var cutoff = now - (90 * 86400000);
    var map = {};
    appState.deletedExpenseIds.forEach(function (t) {
      if (t && t.id && (!t.deletedAt || t.deletedAt >= cutoff)) map[t.id] = Number(t.deletedAt) || now;
    });
    ids.forEach(function (id) { if (id) map[id] = now; });
    appState.deletedExpenseIds = Object.keys(map).map(function (id) {
      return { id: id, deletedAt: map[id] };
    });
  }

  function mergeCloudAndLocalState(localState, cloudState) {
    var fallback = deepClone(window.DEFAULT_TRIP_DATA);
    var normLocal = normalizeState(deepClone(localState || {}), fallback);
    var normCloud = normalizeState(deepClone(cloudState || {}), fallback);

    // 1. Keep local custom base64 photos safe before picking newer base
    var localCustomPhotos = {};
    (normLocal.days || []).forEach(function (d) {
      var customs = (d.photos || []).filter(function (p) { return p && p.isCustom; });
      if (customs.length) localCustomPhotos[d.dayNum] = customs;
    });

    var lTime = String(normLocal.updatedAt || '');
    var cTime = String(normCloud.updatedAt || '');
    var base = (cTime > lTime) ? deepClone(normCloud) : deepClone(normLocal);
    var other = (cTime > lTime) ? normLocal : normCloud;

    // 2. Union deletion tombstones (keep newest deletedAt per ID)
    var cutoff = Date.now() - (90 * 86400000);
    var tombMap = {};
    function addTombs(arr) {
      if (!Array.isArray(arr)) return;
      arr.forEach(function (t) {
        if (!t || !t.id) return;
        var ts = Number(t.deletedAt) || 0;
        if (ts && ts < cutoff) return;
        if (!tombMap[t.id] || ts > tombMap[t.id]) tombMap[t.id] = ts;
      });
    }
    addTombs(normLocal.deletedExpenseIds);
    addTombs(normCloud.deletedExpenseIds);

    // 3. Smart expense merge by ID (preserves concurrent offline edits from both Oldfield & Lexie)
    var expMap = {};
    function addExps(arr) {
      if (!Array.isArray(arr)) return;
      arr.forEach(function (e) {
        if (!e || !e.id) return;
        var eTs = Math.max(Number(e.createdAt) || 0, Date.parse(e.updatedAt || '') || 0);
        var dTs = tombMap[e.id] || 0;
        if (dTs && eTs <= dTs) return;
        var ex = expMap[e.id];
        if (!ex) {
          expMap[e.id] = e;
        } else {
          var exTs = Math.max(Number(ex.createdAt) || 0, Date.parse(ex.updatedAt || '') || 0);
          if (eTs >= exTs) expMap[e.id] = e;
        }
      });
    }
    addExps(normCloud.expenses);
    addExps(normLocal.expenses);

    var mergedExps = Object.keys(expMap).map(function (k) { return expMap[k]; });
    mergedExps.sort(function (a, b) {
      return (Number(b.createdAt) || 0) - (Number(a.createdAt) || 0);
    });
    base.expenses = mergedExps;
    base.deletedExpenseIds = Object.keys(tombMap).map(function (id) {
      return { id: id, deletedAt: tombMap[id] };
    });

    // 4. Preserve non-empty insurance fields from either device
    base.insurance = base.insurance || {};
    ['Oldfield', 'Lexie'].forEach(function (p) {
      var bIns = base.insurance[p] || {};
      var oIns = (other.insurance && other.insurance[p]) || {};
      ['insuredName', 'provider', 'policyNumber', 'hotline24h', 'emergencyContactName', 'emergencyContactPhone', 'note'].forEach(function (k) {
        if ((!bIns[k] || bIns[k] === '') && oIns[k]) bIns[k] = oIns[k];
      });
      base.insurance[p] = bIns;
    });

    // 5. Re-attach local custom base64 photos so cloud pulls never erase them
    (base.days || []).forEach(function (d) {
      var customs = localCustomPhotos[d.dayNum];
      if (!customs || !customs.length) return;
      if (!Array.isArray(d.photos)) d.photos = [];
      var existing = {};
      d.photos.forEach(function (p) { existing[p.id] = true; });
      customs.forEach(function (cp) {
        if (!existing[cp.id]) d.photos.push(cp);
      });
    });

    return base;
  }

  function renderCloudStatus() {
    var hdrBtn = document.getElementById('header-cloud-btn');
    var expBtn = document.getElementById('exp-cloud-btn');
    var badge = document.getElementById('cloud-sync-badge');
    var box = document.getElementById('cloud-sync-status-box');

    var isOn = !!(cloudCfg.enabled && cloudCfg.webAppUrl);
    var syncTimeStr = '';
    if (cloudCfg.lastSyncedAt) {
      var dt = new Date(cloudCfg.lastSyncedAt);
      syncTimeStr = String(dt.getHours()).padStart(2, '0') + ':' + String(dt.getMinutes()).padStart(2, '0');
    }

    if (hdrBtn) {
      hdrBtn.textContent = !isOn ? '☁️ 雲端同步'
        : (cloudRuntime.inFlight ? '🔄 同步中…'
        : (cloudRuntime.lastError ? '⚠️ 雲端待重試'
        : (cloudCfg.pendingPush ? '☁️ 待上傳' : '☁️ 已同步' + (syncTimeStr ? ' ' + syncTimeStr : ''))));
    }
    if (expBtn) {
      expBtn.textContent = !isOn ? '☁️ 未連線'
        : (cloudRuntime.inFlight ? '🔄 同步中'
        : (cloudRuntime.lastError ? '⚠️ 同步待試'
        : (cloudCfg.pendingPush ? '☁️ 待上傳' : '☁️ 已同步 ' + (syncTimeStr || ''))));
    }
    if (badge) {
      badge.className = isOn
        ? (cloudRuntime.lastError ? 'badge badge-recommended' : 'badge badge-confirmed')
        : 'badge badge-recommended';
      badge.textContent = !isOn ? '未連線'
        : (cloudRuntime.inFlight ? '同步中…'
        : (cloudRuntime.lastError ? '連線待重試' : '已連線 · Rev ' + (cloudCfg.lastRevision || 0)));
    }
    if (box) {
      if (!isOn) {
        box.innerHTML = '用你自己嘅 Google Sheet 做免費私人雲端資料庫，Oldfield &amp; Lexie 兩部手機自動雙向同步記帳、保單、酒店同執喼進度！';
      } else {
        var line1 = '<strong>狀態：</strong>' + (cloudRuntime.lastError
          ? '<span style="color:var(--accent-red);">' + escHtml(cloudRuntime.lastError) + '</span>'
          : '<span style="color:var(--accent-green);">已連線至你嘅 Google Sheet' + (syncTimeStr ? '（最後同步 ' + escHtml(syncTimeStr) + '）' : '') + '</span>');
        var line2 = '自動同步：<strong>' + (cloudCfg.autoSync ? '開啟' : '手動') + '</strong> · 雲端版本：Rev ' + (cloudCfg.lastRevision || 0) + (cloudCfg.pendingPush ? ' · <strong>有本機更新待上傳</strong>' : '');
        box.innerHTML = line1 + '<br/>' + line2;
      }
    }
  }

  function scheduleCloudPush(reason) {
    if (!cloudCfg.enabled || !cloudCfg.autoSync || !cloudCfg.webAppUrl) return;
    cloudCfg.pendingPush = true;
    saveCloudConfig();
    renderCloudStatus();
    clearTimeout(cloudRuntime.pushTimer);
    cloudRuntime.pushTimer = setTimeout(function () {
      cloudPush(reason, true);
    }, 1800);
  }

  function cloudPull(silent, doneCb) {
    if (!cloudCfg.enabled || !cloudCfg.webAppUrl) {
      if (doneCb) doneCb(false);
      return;
    }
    if (typeof fetch !== 'function') {
      if (doneCb) doneCb(false);
      return;
    }
    if (cloudRuntime.inFlight) {
      if (doneCb) doneCb(false);
      return;
    }
    cloudRuntime.inFlight = true;
    cloudRuntime.lastError = '';
    renderCloudStatus();

    var sep = cloudCfg.webAppUrl.indexOf('?') === -1 ? '?' : '&';
    var url = cloudCfg.webAppUrl + sep + 'token=' + encodeURIComponent(cloudCfg.token || '') + '&t=' + Date.now();

    fetch(url, { method: 'GET', cache: 'no-store' })
      .then(function (res) { return res.json(); })
      .then(function (json) {
        cloudRuntime.inFlight = false;
        cloudRuntime.lastPullAt = Date.now();
        if (!json || !json.ok) {
          cloudRuntime.lastError = (json && json.error) || '讀取雲端失敗';
          renderCloudStatus();
          if (!silent) showToast('⚠️ 雲端同步失敗：' + cloudRuntime.lastError);
          if (doneCb) doneCb(false, cloudRuntime.lastError);
          return;
        }
        cloudCfg.lastSyncedAt = new Date().toISOString();
        cloudCfg.lastRevision = json.revision || cloudCfg.lastRevision || 0;
        if (json.state && typeof json.state === 'object') {
          if (!json.state.version || json.state.version < 21) {
            cloudRuntime.needsVersionPush = true;
          }
          appState = mergeCloudAndLocalState(appState, json.state);
          storageStatus.loadedFromCorruptFallback = false;
          saveState(true, 'cloud-pull');
          renderAll();
          if (cloudRuntime.needsVersionPush && cloudCfg.autoSync) {
            cloudRuntime.needsVersionPush = false;
            saveCloudConfig();
            renderCloudStatus();
            cloudPush('version-upgrade', true, doneCb);
            return;
          }
        } else if (Array.isArray(appState.expenses) && appState.expenses.length > 0) {
          // Cloud is brand-new/empty while local has data -> push local up!
          saveCloudConfig();
          renderCloudStatus();
          cloudPush('initial-seed', silent, doneCb);
          return;
        }
        saveCloudConfig();
        renderCloudStatus();
        if (!silent) showToast('☁️ 已同步 Google Sheets 最新資料（記帳 ' + appState.expenses.length + ' 筆）');
        if (doneCb) doneCb(true);
      })
      .catch(function (err) {
        cloudRuntime.inFlight = false;
        cloudRuntime.lastError = '暫時連唔到 Google Sheets（離線或網址未部署）';
        renderCloudStatus();
        if (!silent) showToast('⚠️ ' + cloudRuntime.lastError);
        if (doneCb) doneCb(false, err && err.message);
      });
  }

  function cloudPush(reason, silent, doneCb) {
    if (!cloudCfg.enabled || !cloudCfg.webAppUrl) {
      if (doneCb) doneCb(false);
      return;
    }
    if (typeof fetch !== 'function') {
      if (doneCb) doneCb(false);
      return;
    }
    if (cloudRuntime.inFlight) {
      cloudCfg.pendingPush = true;
      saveCloudConfig();
      if (doneCb) doneCb(false);
      return;
    }
    cloudRuntime.inFlight = true;
    cloudRuntime.lastError = '';
    renderCloudStatus();

    var payload = {
      token: cloudCfg.token || '',
      action: 'push',
      merge: true,
      reason: reason || 'manual',
      state: stripCustomPhotosForLS(appState)
    };

    // IMPORTANT: Use text/plain to avoid CORS preflight OPTIONS failure with Google Apps Script
    fetch(cloudCfg.webAppUrl, {
      method: 'POST',
      headers: { 'Content-Type': 'text/plain;charset=utf-8' },
      body: JSON.stringify(payload)
    })
      .then(function (res) { return res.json(); })
      .then(function (json) {
        cloudRuntime.inFlight = false;
        if (!json || !json.ok) {
          cloudCfg.pendingPush = true;
          cloudRuntime.lastError = (json && json.error) || '上傳雲端失敗';
          saveCloudConfig();
          renderCloudStatus();
          if (!silent) showToast('⚠️ 上傳失敗：' + cloudRuntime.lastError);
          if (doneCb) doneCb(false, cloudRuntime.lastError);
          return;
        }
        cloudCfg.pendingPush = false;
        cloudCfg.lastSyncedAt = new Date().toISOString();
        cloudCfg.lastRevision = json.revision || (cloudCfg.lastRevision || 0) + 1;
        cloudRuntime.lastPullAt = Date.now();
        if (json.state && typeof json.state === 'object') {
          appState = mergeCloudAndLocalState(appState, json.state);
          storageStatus.loadedFromCorruptFallback = false;
          saveState(true, 'cloud-push');
          renderAll();
        }
        saveCloudConfig();
        renderCloudStatus();
        if (!silent) showToast('✅ 已雙向同步到 Google Sheets（Rev ' + cloudCfg.lastRevision + '）！');
        if (doneCb) doneCb(true);
      })
      .catch(function (err) {
        cloudRuntime.inFlight = false;
        cloudCfg.pendingPush = true;
        cloudRuntime.lastError = '暫時離線，已排入佇列稍後自動補上傳';
        saveCloudConfig();
        renderCloudStatus();
        if (!silent) showToast('⚠️ ' + cloudRuntime.lastError);
        if (doneCb) doneCb(false, err && err.message);
      });
  }

  window.cloudSyncNow = function (silent) {
    if (!cloudCfg.enabled || !cloudCfg.webAppUrl) {
      openCloudSyncModal();
      return;
    }
    cloudPush('manual', silent);
  };

  function importCloudPairingFromHash() {
    try {
      if (typeof location === 'undefined' || !location.hash) return false;
      var m = String(location.hash).match(/#cloud=([A-Za-z0-9+/=_-]+)/);
      if (!m) return false;
      var b64 = decodeURIComponent(m[1]).replace(/-/g, '+').replace(/_/g, '/');
      var parsed = JSON.parse(decodeUTF8Base64(b64));
      if (!parsed || !parsed.u || !/^https:\/\/script\.google\.com\//i.test(parsed.u)) return false;
      cloudCfg.enabled = true;
      cloudCfg.webAppUrl = String(parsed.u).trim();
      cloudCfg.token = String(parsed.t || '').trim();
      cloudCfg.autoSync = true;
      cloudCfg.pendingPush = false;
      saveCloudConfig();
      if (typeof history !== 'undefined' && history.replaceState) {
        history.replaceState(null, '', location.pathname + location.search);
      }
      return true;
    } catch (e) {
      return false;
    }
  }

  window.copyCloudPairingLink = function () {
    if (!cloudCfg.enabled || !cloudCfg.webAppUrl) {
      showToast('⚠️ 請先喺「設定雲端同步」貼上 Apps Script 網址並連線');
      openCloudSyncModal();
      return;
    }
    try {
      var packed = encodeUTF8Base64(JSON.stringify({ u: cloudCfg.webAppUrl, t: cloudCfg.token || '' }));
      var base = (typeof location !== 'undefined' && location.protocol !== 'file:')
        ? (location.origin + location.pathname)
        : 'https://mr-field511.github.io/japan-2027-jan/';
      var link = base + '#cloud=' + packed;
      copyToClipboard(link, '🔗 配對連結已複製！WhatsApp 傳俾 Lexie 一撳即自動連線同步！');
    } catch (e) {
      showToast('⚠️ 產生配對連結失敗');
    }
  };

  window.copyAppsScriptCode = function () {
    copyToClipboard(APPS_SCRIPT_TEMPLATE, '📋 已複製 Google Apps Script 程式碼！貼落你嘅 Google Sheet Apps Script 即可');
  };

  window.openCloudSyncModal = function () {
    var statusTxt = (cloudCfg.enabled && cloudCfg.webAppUrl)
      ? ('✅ 目前已連線（Rev ' + (cloudCfg.lastRevision || 0) + '）')
      : '未連線 — 跟住下面 4 步只需約 60 秒即可完成免費私人雲端同步！';

    openModal('☁️ Google Sheets 雲端雙向同步設定', [
      '<p style="font-size:13px; color:var(--text-secondary); margin-top:0; line-height:1.55;">',
      '  <strong>狀態：</strong>' + escHtml(statusTxt) + '<br/>',
      '  所有資料直接存喺<strong>你自己嘅 Google Sheet</strong>（唔經任何第三方伺服器，GitHub 公開 repo 亦唔會存你條網址）。每次更新會自動同步 <strong><code>夾錢明細</code></strong>、<strong><code>酒店及機票明細</code></strong>、<strong><code>旅遊保險</code></strong> 3 個分頁，Oldfield &amp; Lexie 兩部手機自動合併記帳、唔會互相覆蓋！',
      '</p>',
      '<form onsubmit="saveCloudSyncForm(event)">',
      '  <div class="form-group">',
      '    <label class="form-label" for="m-cloud-url">Google Apps Script 網頁應用程式網址</label>',
      '    <input class="form-input" id="m-cloud-url" type="url" required placeholder="https://script.google.com/macros/s/.../exec" value="' + escHtml(cloudCfg.webAppUrl || '') + '" />',
      '  </div>',
      '  <div class="form-row-2">',
      '    <div class="form-group">',
      '      <label class="form-label" for="m-cloud-token">同步暗號 (Passcode)</label>',
      '      <input class="form-input" id="m-cloud-token" type="text" value="' + escHtml(cloudCfg.token || 'tdj2027') + '" placeholder="預設 tdj2027" />',
      '    </div>',
      '    <div class="form-group" style="display:flex; align-items:flex-end; padding-bottom:8px;">',
      '      <label class="check-pill" style="width:100%; justify-content:center;"><input type="checkbox" id="m-cloud-auto" ' + (cloudCfg.autoSync !== false ? 'checked' : '') + ' /> 自動背景雙向同步</label>',
      '    </div>',
      '  </div>',
      '  <div style="display:flex; gap:8px; flex-wrap:wrap; margin-bottom:14px;">',
      '    <button type="submit" class="btn btn-primary" style="flex:1;">🧪 測試並連線同步</button>',
      '    <button type="button" class="btn btn-secondary" onclick="copyCloudPairingLink()">🔗 複製配對連結俾 Lexie</button>',
      (cloudCfg.enabled ? '    <button type="button" class="btn btn-danger btn-sm" onclick="disconnectCloudSync()">中斷連線</button>' : ''),
      '  </div>',
      '</form>',
      '<div style="background:var(--bg-subtle); border:1px solid var(--border-hairline); border-radius:14px; padding:12px 14px; font-size:12.5px; line-height:1.65;">',
      '  <div style="display:flex; justify-content:space-between; align-items:center; gap:8px; flex-wrap:wrap; margin-bottom:6px;">',
      '    <strong>📖 首次設定（只需 60 秒）</strong>',
      '    <button type="button" class="btn btn-tinted btn-sm" onclick="copyAppsScriptCode()">📋 複製 Apps Script 程式碼</button>',
      '  </div>',
      '  1. 打開你嘅 Google Sheet ➔ 上方「擴充功能」➔「Apps Script」<br/>',
      '  2. 清空原有內容，貼上啱啱複製嘅程式碼並按儲存（可自訂 <code>SYNC_PASSCODE</code>）<br/>',
      '  3. 右上角「部署」➔「新增部署」➔ 類型揀「<strong>網頁應用程式</strong>」➔ 執行身分「<strong>我</strong>」➔ 存取權限「<strong>所有人</strong>」➔ 授權<br/>',
      '  4. 複製條 <code>https://script.google.com/macros/s/.../exec</code> 網址貼入上面撳「測試並連線同步」，搞掂再撳「複製配對連結俾 Lexie」！',
      '</div>'
    ].join('\n'));
  };

  window.saveCloudSyncForm = function (e) {
    e.preventDefault();
    var url = document.getElementById('m-cloud-url').value.trim();
    var token = document.getElementById('m-cloud-token').value.trim();
    var auto = !!document.getElementById('m-cloud-auto').checked;
    if (!/^https:\/\/script\.google\.com\//i.test(url)) {
      showToast('⚠️ 請貼上有效嘅 https://script.google.com/.../exec 網址');
      return;
    }
    cloudCfg.enabled = true;
    cloudCfg.webAppUrl = url;
    cloudCfg.token = token;
    cloudCfg.autoSync = auto;
    cloudCfg.pendingPush = false;
    saveCloudConfig();
    renderCloudStatus();
    showToast('🔄 正在測試連線並雙向同步…');
    cloudPush('connect-sync', false, function (ok) {
      if (ok) closeModal();
    });
  };

  window.disconnectCloudSync = function () {
    if (!window.confirm('確定中斷 Google Sheets 雲端同步？（唔會刪除你本機或 Google Sheet 內嘅現有資料）')) return;
    clearTimeout(cloudRuntime.pushTimer);
    cloudCfg.enabled = false;
    cloudCfg.pendingPush = false;
    cloudRuntime.lastError = '';
    saveCloudConfig();
    renderCloudStatus();
    closeModal();
    showToast('已中斷雲端同步（本機資料仍完整保留）');
  };

  /* ------------------------------------------------------------------------
     Master Render & Boot
     ------------------------------------------------------------------------ */
  function renderAll() {
    updateHeaderRate();
    renderOverview();
    renderItinerary();
    renderExpensesView();
    renderFamilyEditors();
    renderChecklist();
    renderCloudStatus();
  }

  function init() {
    // Check for #cloud=<base64> 1-click pairing link before initial pull
    var pairedNow = importCloudPairingFromHash();

    // Only write on init if we did NOT load from a corrupt-JSON fallback
    if (!storageStatus.loadedFromCorruptFallback) {
      saveState(true, 'init');
    }

    // Request persistent storage (reduces chance of Safari/Chrome auto-evicting data)
    if (typeof navigator !== 'undefined' && navigator.storage && typeof navigator.storage.persist === 'function') {
      navigator.storage.persist().then(function (granted) {
        storageStatus.persistentGranted = !!granted;
        renderStorageDiagnostics();
      }).catch(function () {});
    }

    // Cross-tab synchronization & online cloud auto-sync
    if (typeof window !== 'undefined' && window.addEventListener) {
      window.addEventListener('storage', function (ev) {
        if (!ev) return;
        if (ev.key === CLOUD_CFG_KEY) {
          cloudCfg = loadCloudConfig();
          renderCloudStatus();
          return;
        }
        if (ev.key !== STORAGE_KEY && ev.key !== USER_VAULT_KEY) return;
        appState = loadState();
        renderAll();
        updateSavedIndicator();
        renderStorageDiagnostics();
      });
      window.addEventListener('online', function () {
        if (cloudCfg.enabled && cloudCfg.webAppUrl) {
          if (cloudCfg.pendingPush) cloudPush('online-flush', true);
          else if (cloudCfg.autoSync) cloudPull(true);
        }
      });
      window.addEventListener('pagehide', function () {
        if (storageStatus.dirtySinceSave && !storageStatus.loadedFromCorruptFallback) {
          saveState(true, 'pagehide');
        }
      });
    }
    if (typeof document !== 'undefined' && document.addEventListener) {
      document.addEventListener('visibilitychange', function () {
        if (document.visibilityState === 'hidden' && storageStatus.dirtySinceSave && !storageStatus.loadedFromCorruptFallback) {
          saveState(true, 'pagehide');
        } else if (document.visibilityState === 'visible' && cloudCfg.enabled && cloudCfg.autoSync && cloudCfg.webAppUrl) {
          if (Date.now() - cloudRuntime.lastPullAt > 20000) {
            cloudPull(true);
          }
        }
      });
    }

    // Auto-recover from IndexedDB mirror if localStorage was cleared or photos were offloaded
    idbReadKV(function (idbState, idbVault) {
      var recovered = false;
      var lsEmptyExp = !appState.expenses || !appState.expenses.length;
      var idbHasExp = idbState && Array.isArray(idbState.expenses) && idbState.expenses.length > 0;
      var idbVaultHasExp = idbVault && Array.isArray(idbVault.expenses) && idbVault.expenses.length > 0;

      if ((lsEmptyExp && (idbHasExp || idbVaultHasExp)) || (storageStatus.loadedFromCorruptFallback && idbState)) {
        var sourceState = idbState || applyUserVault(deepClone(window.DEFAULT_TRIP_DATA), idbVault);
        appState = normalizeState(sourceState, deepClone(window.DEFAULT_TRIP_DATA));
        storageStatus.loadedFromCorruptFallback = false;
        storageStatus.recoveredFrom = 'indexedDB';
        recovered = true;
      } else if (idbState) {
        if (mergeCustomPhotosFromIDB(appState, idbState)) {
          recovered = true;
        }
      }

      if (recovered) {
        saveState(true, 'init-recover');
        renderAll();
        showToast('♻️ 已自動由本機雙重備份 (IndexedDB) 還原你的資料！');
      } else if (idbInstance) {
        idbPutState(appState, extractUserVault(appState), null);
      }
      updateSavedIndicator();
      renderStorageDiagnostics();
    });

    applyTheme();
    if (window.matchMedia) {
      window.matchMedia('(prefers-color-scheme: dark)').addEventListener('change', applyTheme);
    }
    renderAll();
    updateCountdown();
    setInterval(updateCountdown, 1000);
    updateSavedIndicator();
    renderStorageDiagnostics();

    // Auto-sync with Google Sheets on open if configured
    if (pairedNow) {
      showToast('☁️ 已自動配對 Google Sheets 雲端同步！正在拉取最新資料…');
      cloudPull(false);
    } else if (cloudCfg.enabled && cloudCfg.webAppUrl) {
      if (cloudCfg.pendingPush) {
        cloudPush('init-flush', true);
      } else if (cloudCfg.autoSync) {
        cloudPull(true);
      }
    }

    if ('serviceWorker' in navigator && (location.protocol === 'https:' || location.hostname === 'localhost' || location.hostname === '127.0.0.1')) {
      navigator.serviceWorker.register('./sw.js').catch(function () {});
    }
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
