import fs from 'fs';
import path from 'path';
import crypto from 'crypto';

const DATA_DIR = path.resolve(process.cwd(), 'data');
const DATA_FILE = path.join(DATA_DIR, 'store.json');

const DEFAULT_SETTINGS = {
  id: 'default',
  isOpen: true,
  openTime: '11:00 ص',
  closeTime: '02:00 ص',
  customerNote: '',
  deliveryFee: 25,
  transferNumber: '0123456789',
  supportNumber: '0 12 3456789',
  autoScheduleEnabled: false,
  scheduleCountry: 'مصر',
  scheduleCity: 'القاهرة',
  scheduleTimezone: 'Africa/Cairo',
  profitResetAt: null,
  adminPinHash: null,
  updatedAt: new Date().toISOString(),
};

let memoryStore = {
  settings: { ...DEFAULT_SETTINGS },
  orders: [],
  deals: [],
  nextOrderSeq: 1001,
};

const ORDER_LIGHT_COLUMNS = [
  'id',
  'order_code',
  'status',
  'rejection_reason',
  'is_archived',
  'is_deleted_from_archive',
  'is_paid',
  'customer_name',
  'customer_phone',
  'delivery_address',
  'delivery_notes',
  'payment_method',
  'sender_wallet_phone',
  'items',
  'subtotal',
  'delivery_fee',
  'grand_total',
  'total_profit',
  'created_at',
  'updated_at',
  'completed_at',
].join(',');

const SETTINGS_SYNC_TTL_MS = 15_000;
const ORDERS_SYNC_TTL_MS = 10_000;
const DEALS_SYNC_TTL_MS = 15_000;

let lastSettingsSyncAt = 0;
let lastOrdersSyncAt = 0;
let lastDealsSyncAt = 0;
let lastKnownOrdersSignature = null;
let inflightSettingsSync = null;
let inflightOrdersSync = null;
let inflightDealsSync = null;
let supabaseDealsTableState = 'unknown'; // 'unknown' | 'available' | 'missing'
let lastDealsTableCheckAt = 0;
let localSaveInFlight = null;
let localSavePending = false;

function getSupabaseConfig() {
  const url = (process.env.SUPABASE_URL || '').trim().replace(/\/+$/, '');
  const key = (
    process.env.SUPABASE_SERVICE_ROLE_KEY ||
    process.env.SUPABASE_ANON_KEY ||
    ''
  ).trim();
  if (!url || !key) return null;
  return { url, key };
}

async function supabaseRequest(cfg, endpoint, options = {}) {
  const isJwt = cfg.key.startsWith('eyJ');
  const headers = {
    apikey: cfg.key,
    ...(isJwt ? { Authorization: `Bearer ${cfg.key}` } : {}),
    'Content-Type': 'application/json',
    ...(options.headers || {}),
  };
  const res = await fetch(`${cfg.url}/rest/v1/${endpoint}`, {
    ...options,
    headers,
    signal: AbortSignal.timeout(10000),
  });
  if (!res.ok) {
    const body = await res.text().catch(() => '');
    throw new Error(`Supabase REST error ${res.status}: ${body}`);
  }
  const text = await res.text();
  return text ? JSON.parse(text) : null;
}

function dbRowToSettings(row) {
  if (!row) return { ...DEFAULT_SETTINGS };
  return {
    id: row.id || 'default',
    isOpen: row.is_open !== undefined ? Boolean(row.is_open) : true,
    openTime: row.open_time || '11:00 ص',
    closeTime: row.close_time || '02:00 ص',
    customerNote: row.customer_note || '',
    deliveryFee: Number.isFinite(Number(row.delivery_fee)) ? Number(row.delivery_fee) : 25,
    transferNumber: row.transfer_number || '0123456789',
    supportNumber:
      row.support_number !== undefined && row.support_number !== null && row.support_number !== ''
        ? String(row.support_number)
        : memoryStore.settings.supportNumber || '0 12 3456789',
    autoScheduleEnabled:
      row.auto_schedule_enabled !== undefined && row.auto_schedule_enabled !== null
        ? Boolean(row.auto_schedule_enabled)
        : Boolean(memoryStore.settings.autoScheduleEnabled),
    scheduleCountry:
      row.schedule_country !== undefined && row.schedule_country !== null && row.schedule_country !== ''
        ? String(row.schedule_country)
        : memoryStore.settings.scheduleCountry || 'مصر',
    scheduleCity:
      row.schedule_city !== undefined && row.schedule_city !== null && row.schedule_city !== ''
        ? String(row.schedule_city)
        : memoryStore.settings.scheduleCity || 'القاهرة',
    scheduleTimezone:
      row.schedule_timezone !== undefined && row.schedule_timezone !== null && row.schedule_timezone !== ''
        ? String(row.schedule_timezone)
        : memoryStore.settings.scheduleTimezone || 'Africa/Cairo',
    profitResetAt: row.profit_reset_at || null,
    adminPinHash: row.admin_pin_hash || null,
    updatedAt: row.updated_at || new Date().toISOString(),
  };
}

function settingsToDbRow(
  s,
  { includeSupportNumber = true, includeScheduleFields = true } = {}
) {
  const row = {
    id: 'default',
    is_open: Boolean(s.isOpen),
    open_time: String(s.openTime || '11:00 ص'),
    close_time: String(s.closeTime || '02:00 ص'),
    customer_note: String(s.customerNote || ''),
    delivery_fee: Number(s.deliveryFee || 0),
    transfer_number: String(s.transferNumber || '0123456789'),
    profit_reset_at: s.profitResetAt || null,
    admin_pin_hash: s.adminPinHash || null,
    updated_at: s.updatedAt || new Date().toISOString(),
  };
  if (includeSupportNumber) {
    row.support_number = String(s.supportNumber || '0 12 3456789');
  }
  if (includeScheduleFields) {
    row.auto_schedule_enabled = Boolean(s.autoScheduleEnabled);
    row.schedule_country = String(s.scheduleCountry || 'مصر');
    row.schedule_city = String(s.scheduleCity || 'القاهرة');
    row.schedule_timezone = String(s.scheduleTimezone || 'Africa/Cairo');
  }
  return row;
}

const PICKUP_ADDRESS_LABEL = 'استلام من الفرع';

function resolveFulfillmentType(orderLike) {
  if (orderLike && orderLike.fulfillmentType === 'pickup') return 'pickup';
  const addr = String((orderLike && (orderLike.deliveryAddress ?? orderLike.delivery_address)) || '').trim();
  return addr === PICKUP_ADDRESS_LABEL ? 'pickup' : 'delivery';
}

function dbRowToOrder(row, cachedReceiptImage = undefined) {
  const resolvedReceipt =
    row.receipt_image !== undefined
      ? row.receipt_image || ''
      : cachedReceiptImage !== undefined
        ? cachedReceiptImage
        : '';
  const deliveryAddress = row.delivery_address || '';

  return {
    id: row.id,
    orderCode: row.order_code,
    status: row.status || 'Pending',
    rejectionReason: row.rejection_reason || '',
    isArchived: Boolean(row.is_archived),
    isDeletedFromArchive: Boolean(row.is_deleted_from_archive),
    isPaid: Boolean(row.is_paid),
    fulfillmentType: resolveFulfillmentType({ deliveryAddress }),
    customerName: row.customer_name || '',
    customerPhone: row.customer_phone || '',
    deliveryAddress,
    deliveryNotes: row.delivery_notes || '',
    paymentMethod: row.payment_method || 'COD',
    senderWalletPhone: row.sender_wallet_phone || '',
    receiptImage: resolvedReceipt,
    items: Array.isArray(row.items) ? row.items : [],
    subtotal: Number(row.subtotal || 0),
    deliveryFee: Number(row.delivery_fee || 0),
    grandTotal: Number(row.grand_total || 0),
    totalProfit: Number(row.total_profit || 0),
    createdAt: row.created_at || new Date().toISOString(),
    updatedAt: row.updated_at || new Date().toISOString(),
    completedAt: row.completed_at || null,
  };
}

function orderToDbRow(o) {
  return {
    id: o.id,
    order_code: o.orderCode,
    status: o.status,
    rejection_reason: o.rejectionReason || '',
    is_archived: Boolean(o.isArchived),
    is_deleted_from_archive: Boolean(o.isDeletedFromArchive),
    is_paid: Boolean(o.isPaid),
    customer_name: o.customerName,
    customer_phone: o.customerPhone,
    delivery_address: o.deliveryAddress,
    delivery_notes: o.deliveryNotes || '',
    payment_method: o.paymentMethod,
    sender_wallet_phone: o.senderWalletPhone || '',
    receipt_image: o.receiptImage || '',
    items: o.items || [],
    subtotal: Number(o.subtotal || 0),
    delivery_fee: Number(o.deliveryFee || 0),
    grand_total: Number(o.grandTotal || 0),
    total_profit: Number(o.totalProfit || 0),
    created_at: o.createdAt,
    updated_at: o.updatedAt,
    completed_at: o.completedAt || null,
  };
}

function patchToDbRow(patch, updatedAt) {
  const row = { updated_at: updatedAt };
  if (patch.status !== undefined) row.status = patch.status;
  if (patch.rejectionReason !== undefined) row.rejection_reason = patch.rejectionReason || '';
  if (patch.isArchived !== undefined) row.is_archived = Boolean(patch.isArchived);
  if (patch.isDeletedFromArchive !== undefined) {
    row.is_deleted_from_archive = Boolean(patch.isDeletedFromArchive);
  }
  if (patch.isPaid !== undefined) row.is_paid = Boolean(patch.isPaid);
  if (patch.completedAt !== undefined) row.completed_at = patch.completedAt || null;
  if (patch.receiptImage !== undefined) row.receipt_image = patch.receiptImage || '';
  return row;
}

function ensureLocalDir() {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
}

function loadLocalStore() {
  try {
    if (fs.existsSync(DATA_FILE)) {
      const raw = fs.readFileSync(DATA_FILE, 'utf-8');
      const parsed = JSON.parse(raw);
      memoryStore = {
        settings: { ...DEFAULT_SETTINGS, ...(parsed.settings || {}) },
        orders: Array.isArray(parsed.orders) ? parsed.orders : [],
        deals: Array.isArray(parsed.deals) ? parsed.deals : [],
        nextOrderSeq: Number.isFinite(Number(parsed.nextOrderSeq)) ? Number(parsed.nextOrderSeq) : 1001,
      };
    } else {
      saveLocalStoreSync();
    }
  } catch (err) {
    console.error('[db] Failed loading local store:', err.message);
  }
}

function saveLocalStoreSync() {
  try {
    ensureLocalDir();
    const tmpFile = `${DATA_FILE}.tmp`;
    fs.writeFileSync(tmpFile, JSON.stringify(memoryStore), 'utf-8');
    fs.renameSync(tmpFile, DATA_FILE);
  } catch (err) {
    console.error('[db] Failed saving local store:', err.message);
  }
}

function scheduleLocalSave() {
  localSavePending = true;
  if (localSaveInFlight) return;
  localSaveInFlight = (async () => {
    while (localSavePending) {
      localSavePending = false;
      try {
        await fs.promises.mkdir(DATA_DIR, { recursive: true });
        const tmpFile = `${DATA_FILE}.tmp`;
        await fs.promises.writeFile(tmpFile, JSON.stringify(memoryStore), 'utf-8');
        await fs.promises.rename(tmpFile, DATA_FILE);
      } catch (err) {
        console.error('[db] Failed saving local store:', err.message);
      }
    }
    localSaveInFlight = null;
  })();
}

function computeNextSeq(orders) {
  let maxSeq = 1000;
  for (const o of orders) {
    const match = String(o.orderCode || '').match(/ORD-(\d+)/i);
    if (match) {
      const num = parseInt(match[1], 10);
      if (num > maxSeq) maxSeq = num;
    }
  }
  return maxSeq + 1;
}

async function syncSettingsFromSupabase({ force = false } = {}) {
  const cfg = getSupabaseConfig();
  if (!cfg) return;

  const now = Date.now();
  if (!force && lastSettingsSyncAt > 0 && now - lastSettingsSyncAt < SETTINGS_SYNC_TTL_MS) {
    return;
  }

  if (inflightSettingsSync) {
    return inflightSettingsSync;
  }

  inflightSettingsSync = (async () => {
    try {
      const settingsRows = await supabaseRequest(cfg, 'store_settings?id=eq.default&select=*');
      if (Array.isArray(settingsRows) && settingsRows.length > 0) {
        memoryStore.settings = dbRowToSettings(settingsRows[0]);
        lastSettingsSyncAt = Date.now();
        scheduleLocalSave();
      }
    } catch (err) {
      console.warn('[db] Supabase settings refresh warning:', err.message);
    } finally {
      inflightSettingsSync = null;
    }
  })();

  return inflightSettingsSync;
}

async function syncOrdersFromSupabase({ force = false } = {}) {
  const cfg = getSupabaseConfig();
  if (!cfg) return;

  const now = Date.now();
  if (!force && lastOrdersSyncAt > 0 && now - lastOrdersSyncAt < ORDERS_SYNC_TTL_MS) {
    return;
  }

  if (inflightOrdersSync) {
    return inflightOrdersSync;
  }

  inflightOrdersSync = (async () => {
    try {
      // Lightweight ~65-byte probe to skip full list download when nothing changed in Supabase
      if (!force && lastKnownOrdersSignature !== null) {
        const probeRows = await supabaseRequest(
          cfg,
          'orders?select=id,updated_at&order=updated_at.desc&limit=1'
        );
        const top = Array.isArray(probeRows) && probeRows.length > 0 ? probeRows[0] : null;
        const probeSig = top ? `${top.id}:${top.updated_at}` : 'empty';
        if (probeSig === lastKnownOrdersSignature) {
          lastOrdersSyncAt = Date.now();
          return;
        }
      }

      const existingMap = new Map(memoryStore.orders.map((o) => [o.id, o]));
      const orderRows = await supabaseRequest(
        cfg,
        `orders?select=${ORDER_LIGHT_COLUMNS}&is_deleted_from_archive=not.is.true&order=created_at.desc`
      );
      if (!Array.isArray(orderRows)) return;

      memoryStore.orders = orderRows.map((row) => {
        const cached = existingMap.get(row.id);
        const receipt = cached ? cached.receiptImage || '' : '';
        const orderObj = dbRowToOrder(row, receipt);
        if (cached && cached.receiptUnavailable) {
          orderObj.receiptUnavailable = true;
        }
        return orderObj;
      });
      memoryStore.nextOrderSeq = Math.max(
        memoryStore.nextOrderSeq,
        computeNextSeq(memoryStore.orders)
      );

      let maxUpdated = '';
      let maxUpdatedId = '';
      for (const o of memoryStore.orders) {
        if (o.updatedAt && o.updatedAt > maxUpdated) {
          maxUpdated = o.updatedAt;
          maxUpdatedId = o.id;
        }
      }
      lastKnownOrdersSignature = maxUpdatedId ? `${maxUpdatedId}:${maxUpdated}` : 'empty';
      lastOrdersSyncAt = Date.now();
      scheduleLocalSave();
    } catch (err) {
      console.warn('[db] Supabase orders refresh warning:', err.message);
    } finally {
      inflightOrdersSync = null;
    }
  })();

  return inflightOrdersSync;
}

export async function initDatabase() {
  loadLocalStore();
  const cfg = getSupabaseConfig();
  if (!cfg) {
    console.log('[db] Supabase env vars not configured; using persistent local store (data/store.json).');
    return;
  }

  try {
    const settingsRows = await supabaseRequest(cfg, 'store_settings?id=eq.default&select=*');
    if (Array.isArray(settingsRows) && settingsRows.length > 0) {
      memoryStore.settings = dbRowToSettings(settingsRows[0]);
    } else {
      await supabaseRequest(cfg, 'store_settings', {
        method: 'POST',
        headers: { Prefer: 'resolution=merge-duplicates' },
        body: JSON.stringify(settingsToDbRow(memoryStore.settings)),
      });
    }
    lastSettingsSyncAt = Date.now();

    // Seed nextOrderSeq against recent order_codes (even if archived-deleted) so codes never collide
    try {
      const seqRows = await supabaseRequest(
        cfg,
        'orders?select=order_code&order=created_at.desc&limit=30'
      );
      if (Array.isArray(seqRows)) {
        const seqFromDb = computeNextSeq(seqRows.map((r) => ({ orderCode: r.order_code })));
        memoryStore.nextOrderSeq = Math.max(memoryStore.nextOrderSeq, seqFromDb);
      }
    } catch {
      // Non-fatal
    }

    await syncOrdersFromSupabase({ force: true });
    await syncDealsFromSupabase({ force: true });
    await expireOverdueDeals();
    console.log(`[db] Synchronized with Supabase (${memoryStore.orders.length} active orders).`);
  } catch (err) {
    console.warn('[db] Supabase startup sync failed, falling back to local store:', err.message);
  }
}

export async function checkDatabaseConnection() {
  const cfg = getSupabaseConfig();
  if (!cfg) {
    return {
      mode: 'local',
      configured: false,
      connected: false,
      storeSettingsOk: false,
      ordersOk: false,
    };
  }

  let storeSettingsOk = false;
  let ordersOk = false;
  let status = null;
  let reason = null;

  try {
    await supabaseRequest(cfg, 'store_settings?select=id&limit=1');
    storeSettingsOk = true;
  } catch (err) {
    reason = err.message;
    const m = String(err.message || '').match(/error (\d+)/);
    if (m) status = Number(m[1]);
  }

  try {
    await supabaseRequest(cfg, 'orders?select=id&limit=1');
    ordersOk = true;
  } catch (err) {
    if (!reason) reason = err.message;
    const m = String(err.message || '').match(/error (\d+)/);
    if (!status && m) status = Number(m[1]);
  }

  const keyFormat = cfg.key.startsWith('eyJ')
    ? 'jwt'
    : cfg.key.startsWith('sb_secret_')
      ? 'sb_secret'
      : cfg.key.startsWith('sb_publishable_')
        ? 'sb_publishable'
        : 'unknown';
  const urlValid = /^https:\/\/[a-z0-9-]+\.supabase\.(co|in|net)$/i.test(cfg.url);

  let supportNumberColumnOk = false;
  if (storeSettingsOk) {
    try {
      await supabaseRequest(cfg, 'store_settings?select=support_number&limit=1');
      supportNumberColumnOk = true;
    } catch {
      supportNumberColumnOk = false;
    }
  }

  return {
    mode: storeSettingsOk && ordersOk ? 'supabase' : 'local-fallback',
    configured: true,
    connected: storeSettingsOk && ordersOk,
    storeSettingsOk,
    ordersOk,
    supportNumberColumnOk,
    httpStatus: status,
    keyFormat,
    urlValid,
    issue: reason ? String(reason).slice(0, 350) : null,
  };
}

export async function getSettings() {
  await syncSettingsFromSupabase();
  return { ...memoryStore.settings };
}

export function getPublicSettingsSync() {
  const s = memoryStore.settings;
  return {
    isOpen: Boolean(s.isOpen),
    openTime: s.openTime,
    closeTime: s.closeTime,
    customerNote: s.customerNote,
    deliveryFee: Number(s.deliveryFee || 0),
    transferNumber: s.transferNumber || '0123456789',
    supportNumber: s.supportNumber || '0 12 3456789',
    autoScheduleEnabled: Boolean(s.autoScheduleEnabled),
    scheduleCountry: s.scheduleCountry || 'مصر',
    scheduleCity: s.scheduleCity || 'القاهرة',
    scheduleTimezone: s.scheduleTimezone || 'Africa/Cairo',
  };
}

export async function getPublicSettings() {
  await syncSettingsFromSupabase();
  return getPublicSettingsSync();
}

export async function updateSettings(patch) {
  const updated = {
    ...memoryStore.settings,
    ...patch,
    updatedAt: new Date().toISOString(),
  };
  memoryStore.settings = updated;
  lastSettingsSyncAt = Date.now();
  scheduleLocalSave();

  const cfg = getSupabaseConfig();
  if (cfg) {
    try {
      await supabaseRequest(cfg, 'store_settings', {
        method: 'POST',
        headers: { Prefer: 'resolution=merge-duplicates,return=representation' },
        body: JSON.stringify(
          settingsToDbRow(updated, {
            includeSupportNumber: true,
            includeScheduleFields: true,
          })
        ),
      });
    } catch (err) {
      const msg = String(err.message || '');
      const missingSupport = msg.includes('support_number');
      const missingSchedule =
        msg.includes('auto_schedule_enabled') ||
        msg.includes('schedule_country') ||
        msg.includes('schedule_city') ||
        msg.includes('schedule_timezone');
      if (missingSupport || missingSchedule) {
        console.warn('[db] Optional store_settings columns missing in Supabase; syncing core columns.');
        try {
          await supabaseRequest(cfg, 'store_settings', {
            method: 'POST',
            headers: { Prefer: 'resolution=merge-duplicates,return=representation' },
            body: JSON.stringify(
              settingsToDbRow(updated, {
                includeSupportNumber: !missingSupport,
                includeScheduleFields: !missingSchedule,
              })
            ),
          });
        } catch (fallbackErr) {
          console.warn('[db] Supabase settings sync failed:', fallbackErr.message);
        }
      } else {
        console.warn('[db] Supabase settings sync failed:', err.message);
      }
    }
  }

  return { ...updated };
}

export async function createOrder(orderInput) {
  const now = new Date().toISOString();
  const seq = Math.max(memoryStore.nextOrderSeq, computeNextSeq(memoryStore.orders));
  memoryStore.nextOrderSeq = seq + 1;

  const order = {
    id: crypto.randomUUID(),
    orderCode: `ORD-${seq}`,
    status: 'Pending',
    rejectionReason: '',
    isArchived: false,
    isDeletedFromArchive: false,
    isPaid: false,
    fulfillmentType: resolveFulfillmentType(orderInput),
    customerName: orderInput.customerName,
    customerPhone: orderInput.customerPhone,
    deliveryAddress: orderInput.deliveryAddress,
    deliveryNotes: orderInput.deliveryNotes || '',
    paymentMethod: orderInput.paymentMethod,
    senderWalletPhone: orderInput.senderWalletPhone || '',
    receiptImage: orderInput.receiptImage || '',
    items: orderInput.items,
    subtotal: orderInput.subtotal,
    deliveryFee: orderInput.deliveryFee,
    grandTotal: orderInput.grandTotal,
    totalProfit: orderInput.totalProfit,
    createdAt: now,
    updatedAt: now,
    completedAt: null,
  };

  memoryStore.orders.unshift(order);
  lastKnownOrdersSignature = `${order.id}:${order.updatedAt}`;
  lastOrdersSyncAt = Date.now();
  scheduleLocalSave();

  const cfg = getSupabaseConfig();
  if (cfg) {
    try {
      await supabaseRequest(cfg, 'orders', {
        method: 'POST',
        body: JSON.stringify(orderToDbRow(order)),
      });
    } catch (err) {
      console.warn('[db] Supabase order insert failed:', err.message);
    }
  }

  return order;
}

export async function listAllOrdersInternal() {
  await syncOrdersFromSupabase();
  return memoryStore.orders.filter((o) => !o.isDeletedFromArchive);
}

export async function getOrderReceiptById(id) {
  const existing = memoryStore.orders.find((o) => o.id === id);
  if (existing && existing.receiptImage) {
    return existing.receiptImage;
  }
  if (existing && existing.receiptUnavailable) {
    return '';
  }

  const cfg = getSupabaseConfig();
  if (cfg) {
    try {
      const rows = await supabaseRequest(
        cfg,
        `orders?id=eq.${encodeURIComponent(id)}&select=id,receipt_image`
      );
      if (Array.isArray(rows) && rows.length > 0) {
        const img = rows[0].receipt_image || '';
        if (existing) {
          if (img) {
            existing.receiptImage = img;
            scheduleLocalSave();
          } else {
            existing.receiptUnavailable = true;
          }
        }
        return img;
      }
    } catch (err) {
      console.warn('[db] Failed loading single order receipt:', err.message);
    }
  }

  return existing ? existing.receiptImage || '' : '';
}

export async function listPublicOrders({ codes = [], phone = '' } = {}) {
  await syncOrdersFromSupabase();
  const codeSet = new Set(codes.map((c) => String(c).trim().toUpperCase()).filter(Boolean));
  const normalizedPhone = String(phone || '').replace(/\s+/g, '');

  const visible = memoryStore.orders.filter((o) => {
    if (o.isDeletedFromArchive) return false;
    if (codeSet.size > 0 && codeSet.has(String(o.orderCode).toUpperCase())) return true;
    if (normalizedPhone && String(o.customerPhone).replace(/\s+/g, '') === normalizedPhone) return true;
    return false;
  });

  return visible.map(toPublicOrder);
}

export function toPublicOrder(order) {
  return {
    id: order.id,
    orderCode: order.orderCode,
    status: order.status,
    rejectionReason: order.rejectionReason || '',
    isArchived: Boolean(order.isArchived),
    isPaid: Boolean(order.isPaid),
    fulfillmentType: resolveFulfillmentType(order),
    customerName: order.customerName,
    customerPhone: order.customerPhone,
    deliveryAddress: order.deliveryAddress,
    deliveryNotes: order.deliveryNotes || '',
    paymentMethod: order.paymentMethod,
    senderWalletPhone: order.senderWalletPhone || '',
    items: (order.items || []).map((it) => ({
      productId: it.productId,
      slug: it.slug,
      name: it.name,
      category: it.category,
      unitPrice: it.unitPrice,
      quantity: it.quantity,
      lineTotal: it.lineTotal,
    })),
    subtotal: order.subtotal,
    deliveryFee: order.deliveryFee,
    grandTotal: order.grandTotal,
    createdAt: order.createdAt,
    updatedAt: order.updatedAt,
    completedAt: order.completedAt,
  };
}

export async function updateOrderById(id, patch) {
  const idx = memoryStore.orders.findIndex((o) => o.id === id);
  if (idx === -1) return null;

  const updated = {
    ...memoryStore.orders[idx],
    ...patch,
    updatedAt: new Date().toISOString(),
  };
  memoryStore.orders[idx] = updated;
  lastKnownOrdersSignature = `${updated.id}:${updated.updatedAt}`;
  lastOrdersSyncAt = Date.now();
  scheduleLocalSave();

  const cfg = getSupabaseConfig();
  if (cfg) {
    try {
      await supabaseRequest(cfg, `orders?id=eq.${encodeURIComponent(id)}`, {
        method: 'PATCH',
        body: JSON.stringify(patchToDbRow(patch, updated.updatedAt)),
      });
    } catch (err) {
      console.warn('[db] Supabase order update failed:', err.message);
    }
  }

  return updated;
}

export async function softDeleteArchivedOrders(ids) {
  const idSet = new Set(ids);
  const now = new Date().toISOString();
  let count = 0;
  let lastDeletedId = '';

  for (let i = 0; i < memoryStore.orders.length; i++) {
    const o = memoryStore.orders[i];
    if (idSet.has(o.id) && !o.isDeletedFromArchive) {
      memoryStore.orders[i] = {
        ...o,
        isDeletedFromArchive: true,
        updatedAt: now,
      };
      lastDeletedId = o.id;
      count++;
    }
  }

  if (count > 0) {
    memoryStore.orders = memoryStore.orders.filter((o) => !o.isDeletedFromArchive);
    if (lastDeletedId) {
      lastKnownOrdersSignature = `${lastDeletedId}:${now}`;
    }
    lastOrdersSyncAt = Date.now();
    scheduleLocalSave();
    const cfg = getSupabaseConfig();
    if (cfg) {
      try {
        const inClause = ids.map((id) => `"${String(id).replace(/"/g, '')}"`).join(',');
        await supabaseRequest(cfg, `orders?id=in.(${inClause})`, {
          method: 'PATCH',
          body: JSON.stringify({
            is_deleted_from_archive: true,
            updated_at: now,
          }),
        });
      } catch (err) {
        console.warn('[db] Supabase bulk delete sync failed:', err.message);
      }
    }
  }

  return count;
}

// =========================================================
// DAILY DEALS & AUTOMATIC EXPIRATION -> ARCHIVE
// =========================================================
function dbRowToDeal(row) {
  return {
    id: row.id,
    name: row.name || '',
    description: row.description || '',
    imageUrl: row.image_url || '',
    price: Number(row.price || 0),
    originalPrice: Number(row.original_price || 0),
    durationHours: Number(row.duration_hours || 1),
    isArchived: Boolean(row.is_archived),
    archiveReason: row.archive_reason || '',
    createdAt: row.created_at || new Date().toISOString(),
    expiresAt: row.expires_at || new Date().toISOString(),
    archivedAt: row.archived_at || null,
    updatedAt: row.updated_at || new Date().toISOString(),
  };
}

function dealToDbRow(d) {
  return {
    id: d.id,
    name: d.name,
    description: d.description,
    image_url: d.imageUrl,
    price: Number(d.price || 0),
    original_price: Number(d.originalPrice || 0),
    duration_hours: Number(d.durationHours || 1),
    is_archived: Boolean(d.isArchived),
    archive_reason: d.archiveReason || '',
    created_at: d.createdAt,
    expires_at: d.expiresAt,
    archived_at: d.archivedAt || null,
    updated_at: d.updatedAt,
  };
}

function isMissingDealsTableError(err) {
  const msg = String((err && err.message) || '');
  return msg.includes('404') || msg.includes('PGRST205') || msg.includes('daily_deals');
}

async function syncDealsFromSupabase({ force = false } = {}) {
  const cfg = getSupabaseConfig();
  if (!cfg) return;

  const now = Date.now();
  if (supabaseDealsTableState === 'missing' && now - lastDealsTableCheckAt < 60_000) {
    return;
  }
  if (!force && lastDealsSyncAt > 0 && now - lastDealsSyncAt < DEALS_SYNC_TTL_MS) {
    return;
  }
  if (inflightDealsSync) return inflightDealsSync;

  inflightDealsSync = (async () => {
    try {
      const rows = await supabaseRequest(cfg, 'daily_deals?select=*&order=created_at.desc');
      supabaseDealsTableState = 'available';
      lastDealsTableCheckAt = Date.now();
      if (Array.isArray(rows)) {
        memoryStore.deals = rows.map(dbRowToDeal);
        lastDealsSyncAt = Date.now();
        scheduleLocalSave();
      }
    } catch (err) {
      lastDealsTableCheckAt = Date.now();
      if (isMissingDealsTableError(err)) {
        supabaseDealsTableState = 'missing';
      } else {
        console.warn('[db] Supabase daily_deals refresh warning:', err.message);
      }
    } finally {
      inflightDealsSync = null;
    }
  })();

  return inflightDealsSync;
}

export async function expireOverdueDeals() {
  const nowMs = Date.now();
  const nowIso = new Date(nowMs).toISOString();
  const expiredDeals = [];

  for (let i = 0; i < memoryStore.deals.length; i++) {
    const deal = memoryStore.deals[i];
    if (deal.isArchived) continue;
    const expMs = new Date(deal.expiresAt).getTime();
    if (Number.isFinite(expMs) && expMs <= nowMs) {
      const updated = {
        ...deal,
        isArchived: true,
        archiveReason: deal.archiveReason || 'expired',
        archivedAt: deal.archivedAt || nowIso,
        updatedAt: nowIso,
      };
      memoryStore.deals[i] = updated;
      expiredDeals.push(updated);
    }
  }

  if (expiredDeals.length > 0) {
    lastDealsSyncAt = Date.now();
    scheduleLocalSave();
    const cfg = getSupabaseConfig();
    if (cfg && supabaseDealsTableState !== 'missing') {
      try {
        const inClause = expiredDeals.map((d) => `"${String(d.id).replace(/"/g, '')}"`).join(',');
        await supabaseRequest(cfg, `daily_deals?id=in.(${inClause})`, {
          method: 'PATCH',
          body: JSON.stringify({
            is_archived: true,
            archive_reason: 'expired',
            archived_at: nowIso,
            updated_at: nowIso,
          }),
        });
        supabaseDealsTableState = 'available';
      } catch (err) {
        if (isMissingDealsTableError(err)) {
          supabaseDealsTableState = 'missing';
        } else {
          console.warn('[db] Supabase deal expiration sync warning:', err.message);
        }
      }
    }
  }

  return expiredDeals.length;
}

export function toPublicDeal(deal) {
  return {
    id: deal.id,
    name: deal.name,
    description: deal.description,
    imageUrl: deal.imageUrl,
    price: Number(deal.price || 0),
    originalPrice: Number(deal.originalPrice || 0),
    durationHours: Number(deal.durationHours || 1),
    createdAt: deal.createdAt,
    expiresAt: deal.expiresAt,
  };
}

export async function listActiveDealsPublic() {
  await syncDealsFromSupabase();
  await expireOverdueDeals();
  const nowMs = Date.now();
  return memoryStore.deals
    .filter((d) => !d.isArchived && new Date(d.expiresAt).getTime() > nowMs)
    .map(toPublicDeal);
}

export async function listAllDealsInternal() {
  await syncDealsFromSupabase();
  await expireOverdueDeals();
  return memoryStore.deals.map((d) => ({ ...d }));
}

export async function createDeal(input) {
  const nowMs = Date.now();
  const nowIso = new Date(nowMs).toISOString();
  const durationHours = Number(input.durationHours);
  const expiresIso = new Date(nowMs + durationHours * 3600 * 1000).toISOString();

  const deal = {
    id: `deal-${crypto.randomUUID()}`,
    name: String(input.name).trim(),
    description: String(input.description).trim(),
    imageUrl: String(input.imageUrl).trim(),
    price: Math.round(Number(input.price) * 100) / 100,
    originalPrice: Math.round(Number(input.originalPrice) * 100) / 100,
    durationHours: Math.round(durationHours * 100) / 100,
    isArchived: false,
    archiveReason: '',
    createdAt: nowIso,
    expiresAt: expiresIso,
    archivedAt: null,
    updatedAt: nowIso,
  };

  memoryStore.deals.unshift(deal);
  lastDealsSyncAt = Date.now();
  scheduleLocalSave();

  const cfg = getSupabaseConfig();
  if (cfg && supabaseDealsTableState !== 'missing') {
    try {
      await supabaseRequest(cfg, 'daily_deals', {
        method: 'POST',
        body: JSON.stringify(dealToDbRow(deal)),
      });
      supabaseDealsTableState = 'available';
    } catch (err) {
      if (isMissingDealsTableError(err)) {
        supabaseDealsTableState = 'missing';
      } else {
        console.warn('[db] Supabase deal insert warning:', err.message);
      }
    }
  }

  return deal;
}

export async function archiveDealById(id, reason = 'manual') {
  const idx = memoryStore.deals.findIndex((d) => d.id === id);
  if (idx === -1) return null;
  const nowIso = new Date().toISOString();
  const updated = {
    ...memoryStore.deals[idx],
    isArchived: true,
    archiveReason: reason,
    archivedAt: nowIso,
    updatedAt: nowIso,
  };
  memoryStore.deals[idx] = updated;
  lastDealsSyncAt = Date.now();
  scheduleLocalSave();

  const cfg = getSupabaseConfig();
  if (cfg && supabaseDealsTableState !== 'missing') {
    try {
      await supabaseRequest(cfg, `daily_deals?id=eq.${encodeURIComponent(id)}`, {
        method: 'PATCH',
        body: JSON.stringify({
          is_archived: true,
          archive_reason: reason,
          archived_at: nowIso,
          updated_at: nowIso,
        }),
      });
      supabaseDealsTableState = 'available';
    } catch (err) {
      if (isMissingDealsTableError(err)) {
        supabaseDealsTableState = 'missing';
      } else {
        console.warn('[db] Supabase deal archive warning:', err.message);
      }
    }
  }

  return updated;
}

export async function deleteDealById(id) {
  const before = memoryStore.deals.length;
  memoryStore.deals = memoryStore.deals.filter((d) => d.id !== id);
  if (memoryStore.deals.length === before) return false;

  lastDealsSyncAt = Date.now();
  scheduleLocalSave();

  const cfg = getSupabaseConfig();
  if (cfg && supabaseDealsTableState !== 'missing') {
    try {
      await supabaseRequest(cfg, `daily_deals?id=eq.${encodeURIComponent(id)}`, {
        method: 'DELETE',
      });
      supabaseDealsTableState = 'available';
    } catch (err) {
      if (isMissingDealsTableError(err)) {
        supabaseDealsTableState = 'missing';
      } else {
        console.warn('[db] Supabase deal delete warning:', err.message);
      }
    }
  }

  return true;
}

export async function clearArchivedDeals() {
  const archivedIds = memoryStore.deals.filter((d) => d.isArchived).map((d) => d.id);
  if (archivedIds.length === 0) return 0;

  memoryStore.deals = memoryStore.deals.filter((d) => !d.isArchived);
  lastDealsSyncAt = Date.now();
  scheduleLocalSave();

  const cfg = getSupabaseConfig();
  if (cfg && supabaseDealsTableState !== 'missing') {
    try {
      const inClause = archivedIds.map((id) => `"${String(id).replace(/"/g, '')}"`).join(',');
      await supabaseRequest(cfg, `daily_deals?id=in.(${inClause})`, {
        method: 'DELETE',
      });
      supabaseDealsTableState = 'available';
    } catch (err) {
      if (isMissingDealsTableError(err)) {
        supabaseDealsTableState = 'missing';
      } else {
        console.warn('[db] Supabase deal archive clear warning:', err.message);
      }
    }
  }

  return archivedIds.length;
}

