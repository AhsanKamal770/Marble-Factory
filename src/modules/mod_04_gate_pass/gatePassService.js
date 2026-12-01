import { db, adjustItemStock } from "../../db/index.js";

/**
 * Normalizes text for resilient stock item matching
 */
export function normalizeItemSearchText(str) {
  if (!str) return '';
  return String(str)
    .toLowerCase()
    .replace(/[()[\]{}\-–—/\\,.:;*#]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

export function get2DDimensions(str) {
  if (!str) return [];
  const s = String(str);
  const match = s.match(/(\d+)\s*(?:[x×*X]|by|\-)\s*(\d+)/i);
  if (match) {
    const d1 = parseInt(match[1], 10);
    const d2 = parseInt(match[2], 10);
    if (!isNaN(d1) && !isNaN(d2)) {
      return [Math.min(d1, d2), Math.max(d1, d2)];
    }
  }
  return [];
}

export function getStripWidth(str) {
  if (!str) return null;
  const s = String(str);
  const match = s.match(/(?:^|\D)(\d+)\s*(?:inch|in|"|انچ)(?:\D|$)/i);
  if (match) {
    const w = parseInt(match[1], 10);
    if (!isNaN(w)) return w;
  }
  return null;
}

<<<<<<< Updated upstream
function getItemDimensions(item) {
  if (!item) return [];
  const sizeStr = item.size || item.standardSize || item.selectedSizePreset || '';
  const dims = getDimensions(sizeStr);
  if (dims.length === 2) return dims;
  return getDimensions(item.name || '');
}

/**
 * Validates and matches a Gate Pass manifest item against inventory items using:
 * 1. Exact normalized item name
 * 2. Exact normalized dimensions (mandatory if any inventory variant for this name has dimensions)
 * 3. Exact sutar thickness when provided in the Gate Pass
 * 4. If itemId or code is provided, validates that it also matches the exact variant
 */
export function validateAndMatchStockItem(manifestItem, allDbItems = []) {
  if (!manifestItem || !Array.isArray(allDbItems) || allDbItems.length === 0) {
    return {
      matchedItem: null,
      warning: `No inventory match found for "${manifestItem?.name || 'Unknown Item'}".`
    };
  }

  const rawName = (manifestItem.name || '').trim();
  if (!rawName) {
    return {
      matchedItem: null,
      warning: 'Gate Pass item is missing a name.'
    };
  }

=======
export function getSutarNumber(val, textFallback = '') {
  if (val !== undefined && val !== null && String(val).trim() !== '') {
    const rawStr = String(val).trim();
    if (/^\d+$/.test(rawStr)) {
      const n = parseInt(rawStr, 10);
      if (!isNaN(n) && n > 0) return n;
    }
    const matchVal = rawStr.match(/(\d+)\s*(?:sutar|sutr|سوتر|s\b)/i);
    if (matchVal) {
      const n = parseInt(matchVal[1], 10);
      if (!isNaN(n) && n > 0) return n;
    }
  }
  if (textFallback) {
    const tf = String(textFallback);
    const match = tf.match(/(\d+)\s*(?:sutar|sutr|سوتر)/i);
    if (match) {
      const n = parseInt(match[1], 10);
      if (!isNaN(n) && n > 0) return n;
    }
    const matchCode = tf.match(/(?:^|\b|MB-)(\d+)S(?:-|\b)/i);
    if (matchCode) {
      const n = parseInt(matchCode[1], 10);
      if (!isNaN(n) && n > 0) return n;
    }
  }
  return null;
}

export function checkConflict(item, manifestDims, manifestStripWidth, manifestSutar) {
  if (!item) return true;
  const itemCombined = `${item.name || ''} ${item.standardSize || ''} ${item.subCategory || ''}`;
  const itemDims = get2DDimensions(item.standardSize) || get2DDimensions(item.name);
  const itemStripWidth = getStripWidth(item.standardSize) || getStripWidth(item.subCategory) || getStripWidth(item.name);
  const itemSutar = getSutarNumber(item.sutarThickness, itemCombined);

  if (manifestDims.length === 2 && itemDims.length === 2) {
    if (manifestDims[0] !== itemDims[0] || manifestDims[1] !== itemDims[1]) return true;
  }
  if (manifestStripWidth !== null && itemStripWidth !== null) {
    if (manifestStripWidth !== itemStripWidth) return true;
  }
  if (manifestSutar !== null && itemSutar !== null) {
    if (manifestSutar !== itemSutar) return true;
  }
  return false;
}

/**
 * Intelligent stock item matcher that resolves manifest items with 100% precision:
 * Strictly aligns exact dimensions (e.g. 12×24 vs 12×12), strip width (e.g. 1", 2", 3"),
 * and sutar thickness (e.g. 4 sutar vs 14 sutar) so identically named items are NEVER mixed up!
 */
export function findMatchingStockItem(manifestItem, allDbItems = []) {
  if (!manifestItem || !Array.isArray(allDbItems) || allDbItems.length === 0) return null;

  const rawName = (manifestItem.name || '').trim();
  const rawSize = (manifestItem.size || manifestItem.standardSize || manifestItem.selectedSizePreset || '').trim();
>>>>>>> Stashed changes
  const cleanManifestName = normalizeItemSearchText(rawName);
  const manifestDims = getItemDimensions(manifestItem);
  const manifestSutar = extractSutarNumber(
    manifestItem.name || '',
    manifestItem.thicknessSutar ?? manifestItem.sutarThickness
  );

<<<<<<< Updated upstream
  // 1. Exact normalized item name
  const nameMatches = allDbItems.filter(
    i => normalizeItemSearchText(i.name) === cleanManifestName
  );

  if (nameMatches.length === 0) {
    return {
      matchedItem: null,
      warning: `No exact inventory match found for "${rawName}".`
    };
  }

  // 2. Dimensions mandatory if any inventory variant for this name has dimensions
  const hasDimensionVariants = nameMatches.some(i => getItemDimensions(i).length === 2);
  if (hasDimensionVariants && manifestDims.length !== 2) {
    return {
      matchedItem: null,
      warning: `Missing dimensions for "${rawName}". Dimensions are required to match the exact inventory variant.`
    };
=======
  // Extract specs from manifest
  let manifestDims = get2DDimensions(rawSize);
  if (manifestDims.length === 0) {
    manifestDims = get2DDimensions(rawName);
  }
  let manifestStripWidth = getStripWidth(rawSize);
  if (manifestStripWidth === null) {
    manifestStripWidth = getStripWidth(rawName);
  }
  const manifestSutar = getSutarNumber(manifestItem.thicknessSutar || manifestItem.sutarThickness, rawName + ' ' + rawSize);

  // 1. Direct ID match — with strict conflict validation!
  if (manifestItem.itemId) {
    const direct = allDbItems.find(i => String(i.id) === String(manifestItem.itemId));
    if (direct && !checkConflict(direct, manifestDims, manifestStripWidth, manifestSutar)) {
      return direct;
    }
  }

  // 2. Direct code match — with strict conflict validation!
  const codeTarget = (manifestItem.code || '').trim().toLowerCase();
  if (codeTarget) {
    const directCode = allDbItems.find(i => (i.code || '').trim().toLowerCase() === codeTarget);
    if (directCode && !checkConflict(directCode, manifestDims, manifestStripWidth, manifestSutar)) {
      return directCode;
    }
  }

  // 3. Multi-factor Scoring across ALL candidate items in db
  // NEVER blindly return exactName, because multiple items share the exact same base name!
  let bestCandidate = null;
  let highestScore = -99999;

  const mWords = cleanManifestName.split(' ').filter(w => w.length > 2 && !['sutar', 'sutr', 'inch', 'marble', 'tile', 'tiles'].includes(w));
  const baseMName = cleanManifestName.replace(/(\d+)\s*(?:sutar|sutr|سوتر|inch|in|"|انچ|[x×*X\-]\s*\d+)/gi, '').replace(/\s+/g, ' ').trim();

  for (const c of allDbItems) {
    let score = 0;
    const cNameNorm = normalizeItemSearchText(c.name || '');
    const cSizeNorm = normalizeItemSearchText(c.standardSize || c.size || '');
    const cSubNorm = normalizeItemSearchText(c.subCategory || '');
    const cCombined = `${cNameNorm} ${cSizeNorm} ${cSubNorm}`;

    const cDims = get2DDimensions(c.standardSize) || get2DDimensions(c.name);
    const cStripWidth = getStripWidth(c.standardSize) || getStripWidth(c.subCategory) || getStripWidth(c.name);
    const cSutar = getSutarNumber(c.sutarThickness, cCombined);

    // A. Word overlap
    for (const w of mWords) {
      if (cCombined.includes(w)) {
        score += 25;
      }
    }

    // Base name overlap
    const baseCName = cNameNorm.replace(/(\d+)\s*(?:sutar|sutr|سوتر|inch|in|"|انچ|[x×*X\-]\s*\d+)/gi, '').replace(/\s+/g, ' ').trim();
    if (baseMName && baseCName) {
      if (baseMName === baseCName) {
        score += 60;
      } else if (baseMName.includes(baseCName) || baseCName.includes(baseMName)) {
        score += 35;
      }
    }

    // B. Category alignment
    if (manifestItem.category && c.category) {
      const mCat = manifestItem.category.trim().toLowerCase();
      const cCat = c.category.trim().toLowerCase();
      if (mCat === cCat) {
        score += 40;
      } else if (mCat && cCat && mCat !== cCat) {
        score -= 100;
      }
    }

    // C. 2D Dimensions (12×24 vs 12×12 vs 6×12, etc.)
    if (manifestDims.length === 2) {
      if (cDims.length === 2) {
        if (manifestDims[0] === cDims[0] && manifestDims[1] === cDims[1]) {
          score += 250; // Exact dimension match!
        } else {
          score -= 600; // FATAL MISMATCH!
        }
      } else {
        const hasD0 = cCombined.includes(String(manifestDims[0]));
        const hasD1 = cCombined.includes(String(manifestDims[1]));
        if (hasD0 && hasD1) score += 50;
        else if (hasD0 || hasD1) score += 10;
        else score -= 150;
      }
    }

    // D. Strip Width (Borders, Kali Patti: 1", 2", 3", 4")
    if (manifestStripWidth !== null) {
      if (cStripWidth !== null) {
        if (manifestStripWidth === cStripWidth) {
          score += 250; // Exact strip width match!
        } else {
          score -= 600; // FATAL MISMATCH!
        }
      } else {
        if (cCombined.includes(String(manifestStripWidth))) score += 40;
        else score -= 150;
      }
    }

    // E. Sutar Thickness (Marble: 4 vs 14 vs 6 sutar)
    if (manifestSutar !== null) {
      if (cSutar !== null) {
        if (manifestSutar === cSutar) {
          score += 200; // Exact sutar match!
        } else {
          score -= 500; // FATAL MISMATCH!
        }
      } else {
        if (cCombined.includes(String(manifestSutar))) score += 30;
      }
    }

    if (score > highestScore) {
      highestScore = score;
      bestCandidate = c;
    }
  }

  // Only accept candidate if not poisoned by fatal dimension/sutar penalties
  if (bestCandidate && highestScore > 0) {
    return bestCandidate;
>>>>>>> Stashed changes
  }

  let candidates = nameMatches;

  if (manifestDims.length === 2) {
    candidates = candidates.filter(i => {
      const cDims = getItemDimensions(i);
      return cDims.length === 2 && cDims[0] === manifestDims[0] && cDims[1] === manifestDims[1];
    });
  } else {
    candidates = candidates.filter(i => getItemDimensions(i).length === 0);
  }

  // 3. Exact sutar thickness when provided in the Gate Pass
  if (manifestSutar !== null) {
    candidates = candidates.filter(i => {
      const cSutar = extractSutarNumber(i.name, i.sutarThickness ?? i.thicknessSutar);
      return cSutar !== null && cSutar === manifestSutar;
    });
  }

  // 4. Validate itemId and code if provided (never blindly trust an ID or code)
  if (manifestItem.itemId !== undefined && manifestItem.itemId !== null && String(manifestItem.itemId).trim() !== '') {
    candidates = candidates.filter(i => String(i.id) === String(manifestItem.itemId));
  }

  const codeTarget = (manifestItem.code || '').trim().toLowerCase();
  if (codeTarget) {
    candidates = candidates.filter(i => (i.code || '').trim().toLowerCase() === codeTarget);
  }

  if (candidates.length === 0) {
    const dimLabel = manifestDims.length === 2 ? ` (${manifestDims[0]}×${manifestDims[1]})` : '';
    const sutarLabel = manifestSutar !== null ? ` [${manifestSutar} Sutar]` : '';
    return {
      matchedItem: null,
      warning: `No exact inventory match found for "${rawName}${dimLabel}${sutarLabel}".`
    };
  }

  if (candidates.length > 1) {
    const dimLabel = manifestDims.length === 2 ? ` (${manifestDims[0]}×${manifestDims[1]})` : '';
    const sutarLabel = manifestSutar !== null ? ` [${manifestSutar} Sutar]` : '';
    return {
      matchedItem: null,
      warning: `Ambiguous inventory match: ${candidates.length} records match "${rawName}${dimLabel}${sutarLabel}".`
    };
  }

  return {
    matchedItem: candidates[0],
    warning: null
  };
}

export function findMatchingStockItem(manifestItem, allDbItems = []) {
  const { matchedItem } = validateAndMatchStockItem(manifestItem, allDbItems);
  return matchedItem;
}

/**
 * Idempotently deducts inventory stock for a gate pass
 * Can be called during creation OR when printing the gate pass slip
 */
export async function deductGatePassStock(gpOrId) {
  let gp = typeof gpOrId === 'object' && gpOrId !== null ? gpOrId : await db.gate_passes.get(Number(gpOrId));
  if (!gp) return null;

  // If already deducted, avoid double deduction
  if (gp.isStockDeducted === true) {
    return gp;
  }

  const manifest = Array.isArray(gp.manifest) ? gp.manifest : [];
  if (manifest.length === 0) return gp;

  return await db.transaction('rw', db.gate_passes, db.items, db.stock_movements, async () => {
    if (gp.id) {
      const latestGp = await db.gate_passes.get(Number(gp.id));
      if (!latestGp) return null;
      if (latestGp.isStockDeducted === true) {
        return latestGp;
      }
      gp = latestGp;
    }

    const currentManifest = Array.isArray(gp.manifest) ? gp.manifest : [];
    if (currentManifest.length === 0) return gp;

    const allDbItems = await db.items.toArray();

    // Validate ALL manifest items before deducting ANY stock
    const validatedEntries = [];
    const warnings = [];

    for (const it of currentManifest) {
      const { matchedItem, warning } = validateAndMatchStockItem(it, allDbItems);
      if (!matchedItem || warning) {
        warnings.push(warning || `Unmatched Gate Pass item: "${it?.name || 'Unknown'}".`);
      } else {
        validatedEntries.push({ item: it, matchedItem });
      }
    }

    if (warnings.length > 0) {
      const combinedWarning = warnings.join(' ');
      console.warn('Gate Pass stock deduction cancelled:', combinedWarning);
      return {
        ...gp,
        isStockDeducted: false,
        stockDeductionWarning: combinedWarning,
        stockDeductionErrors: warnings
      };
    }

    const updatedManifest = [];

    for (const { item: it, matchedItem } of validatedEntries) {
      const updatedIt = { ...it, itemId: matchedItem.id };
      const cat = (matchedItem.category || '').toLowerCase();
      const unit = (it.unit || matchedItem.unit || '').toLowerCase();
      const isPiece = unit.includes('pc') || unit.includes('bag') || cat.includes('accessories') ||
        cat.includes('flower') || cat.includes('panel') || cat.includes('tukri') || cat.includes('kalm');
      const isMeter = unit.includes('meter') || (cat.includes('tile') && !isPiece);
      const isBox = unit.includes('box');
      const qty = Number(it.quantity) || Number(it.totalSqFt) || Number(it.sqFt) ||
        Number(it.billedQuantity) || Number(it.pieces) || Number(it.meters) || 0;

      let dSqFt = 0;
      let dPieces = 0;
      let dBoxes = 0;

      if (isPiece) {
        dPieces = -qty;
        dSqFt = -qty;
      } else if (isMeter) {
        dSqFt = -qty;
      } else if (isBox) {
        dBoxes = -qty;
      } else {
        dSqFt = -qty;
        const pieceArea = (Number(matchedItem.length) || 1) * (Number(matchedItem.width) || 1);
        dPieces = -(Number(it.pieces) || Math.round(qty / (pieceArea > 0 ? pieceArea : 1)) || qty);
      }

      await adjustItemStock(
        matchedItem.id,
        dSqFt,
        dBoxes,
        dPieces,
        'Gate Pass Dispatch',
        gp.gatePassNo,
        `Dispatched via Gate Pass #${gp.gatePassNo} (${gp.vehicleRegNo || gp.vehicleType || 'Factory'}) to ${gp.customerName}`
      );

      updatedManifest.push(updatedIt);
    }

    const now = new Date().toISOString();
    if (gp.id) {
      await db.gate_passes.update(gp.id, {
        manifest: updatedManifest,
        isStockDeducted: true,
        stockDeductedAt: now,
        updatedAt: now
      });
    }

    gp.isStockDeducted = true;
    gp.stockDeductedAt = now;
    gp.manifest = updatedManifest;

    return gp;
  });
}

/**
 * Generate sequential Gate Pass Number (e.g. GP-2026-0001)
 */
export async function generateGatePassNo() {
  const currentYear = new Date().getFullYear();
  const allPasses = await db.gate_passes.toArray();
  
  let maxSeq = 0;
  const prefix = `GP-${currentYear}-`;

  allPasses.forEach(p => {
    if (p.gatePassNo && p.gatePassNo.startsWith(prefix)) {
      const numPart = parseInt(p.gatePassNo.replace(prefix, ""), 10);
      if (!isNaN(numPart) && numPart > maxSeq) {
        maxSeq = numPart;
      }
    }
  });

  const nextSeq = String(maxSeq + 1).padStart(4, "0");
  return `${prefix}${nextSeq}`;
}

/**
 * Create a new Gate Pass with full logistics and manifest data
 */
export async function createGatePass(data) {
  const gatePassNo = data.gatePassNo || (await generateGatePassNo());
  const now = new Date();
  const todayDate = now.toISOString().slice(0, 10);

  // Compute manifest totals
  const manifest = Array.isArray(data.manifest) ? data.manifest : [];
  if (manifest.length === 0) {
    throw new Error('Gate pass requires at least 1 item.');
  }
  let totalPieces = 0;
  let totalSqFt = 0;
  let totalQuantity = 0;

  const sanitizedManifest = manifest.map((item, idx) => {
    const rawQty = item.quantity !== undefined && item.quantity !== "" ? Number(item.quantity) : null;
    const computedQty = rawQty !== null ? rawQty : (Number(item.sqFt || item.totalSqFt) || Number(item.pieces) || 0);
    const qty = Math.max(0, computedQty);
    const pcs = Number(item.pieces) || (item.unit?.toLowerCase().includes("pc") ? qty : 0);
    const sqft = Number(item.sqFt || item.totalSqFt) || (!item.unit || item.unit?.toLowerCase().includes("sq") ? qty : 0);

    totalPieces += pcs || (item.unit?.toLowerCase().includes("pc") ? qty : 0);
    totalSqFt += sqft || (item.unit?.toLowerCase().includes("sq") || !item.unit ? qty : 0);
    totalQuantity += qty;

    return {
      sr: idx + 1,
      itemId: item.itemId || item.id || null,
      category: item.category || "",
      name: item.name || item.itemName || "Marble / Tile Item",
      quantity: qty,
      unit: item.unit || (sqft > 0 ? "Sq.Ft" : "Pcs"),
      thicknessSutar: item.thicknessSutar !== undefined && item.thicknessSutar !== "" ? String(item.thicknessSutar) : "",
      size: item.size || item.dimensions || item.selectedSizePreset || item.standardSize || (item.length && item.width ? `${item.length}×${item.width}` : ""),
      selectedSizePreset: item.selectedSizePreset || "",
      standardSize: item.standardSize || "",
      length: item.length,
      width: item.width,
      meters: item.meters,
      runningFeet: item.runningFeet,
      pieces: pcs || qty,
      sqFt: sqft || qty
    };
  });

  const record = {
    gatePassNo,
    invoiceId: data.invoiceId ? Number(data.invoiceId) : null,
    invoiceNo: data.invoiceNo ? data.invoiceNo.trim() : "",
    customerName: data.customerName ? data.customerName.trim() : "Walk-in Customer",
    customerPhone: data.customerPhone ? data.customerPhone.trim() : "",
    destination: data.destination ? data.destination.trim() : "",
    vehicleType: data.vehicleType || "Qingqi Rickshaw",
    vehicleRegNo: data.vehicleRegNo ? data.vehicleRegNo.trim().toUpperCase() : "",
    driverName: data.driverName ? data.driverName.trim() : "",
    driverPhone: data.driverPhone ? data.driverPhone.trim() : "",
    carriageCharges: Number(data.carriageCharges) || 0,
    carriagePaidBy: data.carriagePaidBy || "Customer (موقع پر ادا کرے گا)",
    driverAdvance: Number(data.driverAdvance) || 0,
    manifest: sanitizedManifest,
    totalPieces: Math.round(totalPieces),
    totalSqFt: Number(totalSqFt.toFixed(2)),
    totalQuantity: Number(totalQuantity.toFixed(2)),
    status: data.status || "Dispatched",
    notes: data.notes ? data.notes.trim() : "",
    date: data.date ? data.date.slice(0, 10) : todayDate,
    dispatchDate: now.toISOString(),
    dispatchTime: now.toLocaleTimeString("en-PK", { hour: "2-digit", minute: "2-digit", hour12: true }),
    createdAt: now.toISOString(),
    updatedAt: now.toISOString(),
    isStockDeducted: false
  };

  const id = await db.gate_passes.add(record);
  record.id = id;

  // Deduct physical yard stock for dispatched goods atomically
  const deductedRecord = await deductGatePassStock(record);

  // If linked to an invoice, update invoice status in DB
  if (record.invoiceId) {
    try {
      await db.invoices.update(record.invoiceId, {
        gatePassNo: record.gatePassNo,
        isDispatched: true,
        dispatchedAt: now.toISOString()
      });
    } catch (err) {
      console.warn("Could not update invoice dispatch status:", err);
    }
  }

  return deductedRecord || { id, ...record };
}
export async function getAllGatePasses() {
  const all = await db.gate_passes.toArray();
  return all.sort((a, b) => new Date(b.createdAt || b.dispatchDate || 0) - new Date(a.createdAt || a.dispatchDate || 0));
}

/**
 * Fetch a single Gate Pass by ID
 */
export async function getGatePassById(id) {
  return await db.gate_passes.get(Number(id));
}

/**
 * Update status (e.g. Dispatched -> In Transit -> Delivered -> Cancelled)
 */
export async function updateGatePassStatus(id, status) {
  return await db.gate_passes.update(Number(id), {
    status,
    updatedAt: new Date().toISOString()
  });
}

/**
 * Bulk update status of multiple gate passes
 */
export async function bulkUpdateGatePassStatus(ids, status) {
  const now = new Date().toISOString();
  return await db.transaction('rw', db.gate_passes, async () => {
    for (const id of ids) {
      await db.gate_passes.update(Number(id), {
        status,
        updatedAt: now
      });
    }
  });
}

/**
 * Update full gate pass record
 */
export async function updateGatePass(id, updatedData) {
  const now = new Date();
  const manifest = Array.isArray(updatedData.manifest) ? updatedData.manifest : [];
  let totalPieces = 0;
  let totalSqFt = 0;
  let totalQuantity = 0;

  const sanitizedManifest = manifest.map((item, idx) => {
    const rawQty = item.quantity !== undefined && item.quantity !== "" ? Number(item.quantity) : null;
    const computedQty = rawQty !== null ? rawQty : (Number(item.sqFt || item.totalSqFt) || Number(item.pieces) || 0);
    const qty = Math.max(0, computedQty);
    const pcs = Number(item.pieces) || (item.unit?.toLowerCase().includes("pc") ? qty : 0);
    const sqft = Number(item.sqFt || item.totalSqFt) || (!item.unit || item.unit?.toLowerCase().includes("sq") ? qty : 0);

    totalPieces += pcs || (item.unit?.toLowerCase().includes("pc") ? qty : 0);
    totalSqFt += sqft || (item.unit?.toLowerCase().includes("sq") || !item.unit ? qty : 0);
    totalQuantity += qty;

    return {
      sr: idx + 1,
      itemId: item.itemId || item.id || null,
      category: item.category || "",
      name: item.name || item.itemName || "Marble / Tile Item",
      quantity: qty,
      unit: item.unit || (sqft > 0 ? "Sq.Ft" : "Pcs"),
      thicknessSutar: item.thicknessSutar !== undefined && item.thicknessSutar !== "" ? String(item.thicknessSutar) : "",
      size: item.size || item.dimensions || "",
      pieces: pcs || qty,
      sqFt: sqft || qty
    };
  });

  return await db.gate_passes.update(Number(id), {
    ...updatedData,
    manifest: sanitizedManifest,
    totalPieces: Math.round(totalPieces),
    totalSqFt: Number(totalSqFt.toFixed(2)),
    totalQuantity: Number(totalQuantity.toFixed(2)),
    updatedAt: now.toISOString()
  });
}

/**
 * Delete a Gate Pass
 */
export async function deleteGatePass(id) {
  return await db.transaction('rw', db.gate_passes, db.items, db.stock_movements, async () => {
    const gp = await db.gate_passes.get(Number(id));
    if (gp && Array.isArray(gp.manifest) && gp.isStockDeducted === true) {
      const allDbItems = await db.items.toArray();
      for (const it of gp.manifest) {
        if (!it.itemId) continue;
        const matched = allDbItems.find(i => String(i.id) === String(it.itemId));
        if (matched) {
          const qty = Number(it.quantity) || Number(it.totalSqFt) || Number(it.sqFt) || Number(it.billedQuantity) || Number(it.pieces) || Number(it.meters) || 0;
          const cat = (matched.category || '').toLowerCase();
          const unit = (it.unit || matched.unit || '').toLowerCase();
          const isPiece = unit.includes('pc') || unit.includes('bag') || cat.includes('accessories') ||
            cat.includes('flower') || cat.includes('panel') || cat.includes('tukri') || cat.includes('kalm');
          const isBox = unit.includes('box');
          const dSqFt = (isPiece || isBox) ? (isPiece ? qty : 0) : qty;
          const dPieces = isPiece ? qty : 0;
          const dBoxes = isBox ? qty : 0;
          await adjustItemStock(
            matched.id,
            dSqFt,
            dBoxes,
            dPieces,
            'Gate Pass Reversal',
            gp.gatePassNo,
            `Cancelled Gate Pass #${gp.gatePassNo}`
          );
        }
      }
    }
    return await db.gate_passes.delete(Number(id));
  });
}
export async function bulkDeleteGatePasses(ids) {
  return await db.transaction('rw', db.gate_passes, async () => {
    for (const id of ids) {
      await db.gate_passes.delete(Number(id));
    }
  });
}

/**
 * Fetch all invoices for linking into gate pass (with items and customer details)
 */
export async function getInvoicesForLinking() {
  const allInvoices = await db.invoices.toArray();
  const allCustomers = await db.customers.toArray();
  const customerMap = {};
  allCustomers.forEach(c => {
    customerMap[c.id] = c;
    customerMap[c.name] = c;
  });

  return allInvoices
    .sort((a, b) => new Date(b.createdAt || b.date || 0) - new Date(a.createdAt || a.date || 0))
    .map(inv => {
      const cust = customerMap[inv.customerId] || customerMap[inv.customerName] || {};
      return {
        id: inv.id,
        invoiceNo: inv.invoiceNo,
        customerName: inv.customerName || "Customer",
        customerPhone: cust.phone || inv.customerPhone || "",
        destination: cust.city || cust.address || inv.deliveryAddress || "",
        carrier: inv.carrier || "",
        carriageCharges: inv.carriageCharges || 0,
        date: (inv.createdAt || inv.date || "").slice(0, 10),
        totalAmount: inv.grandTotal || inv.totalAmount || 0,
        paidAmount: inv.paidAmount || 0,
        balanceDue: inv.balanceDue || 0,
        items: (inv.items || []).map(it => ({
          name: it.name || it.itemName || "",
          quantity: it.quantity !== undefined && it.quantity !== "" ? it.quantity : (it.sqFt || it.totalSqFt || it.pieces || 0),
          unit: it.unit || (it.totalSqFt || it.sqFt ? "Sq.Ft" : "Pcs"),
          thicknessSutar: it.thicknessSutar || "4",
          size: it.dimensions || `${it.length || 0}ft × ${it.width || 0}ft`,
          pieces: it.pieces || 0,
          sqFt: it.totalSqFt || it.sqFt || 0
        }))
      };
    });
}

/**
 * Calculate live logistics KPIs for the gate pass dashboard
 */
export async function getLogisticsKPIs() {
  const all = await db.gate_passes.toArray();
  const todayStr = new Date().toISOString().slice(0, 10);

  let todayDispatches = 0;
  let inTransitCount = 0;
  let deliveredCount = 0;
  let totalSqFtDispatched = 0;

  all.forEach(gp => {
    const gpDate = (gp.date || gp.dispatchDate || gp.createdAt || "").slice(0, 10);
    const isToday = gpDate === todayStr;

    if (isToday) {
      todayDispatches += 1;
    }

    totalSqFtDispatched += Number(gp.totalSqFt || 0);

    if (gp.status === "Delivered") {
      deliveredCount += 1;
    } else if (gp.status === "In Transit" || gp.status === "Dispatched") {
      inTransitCount += 1;
    }
  });

  return {
    totalPasses: all.length,
    todayDispatches,
    inTransitCount,
    deliveredCount,
    totalSqFtDispatched: Number(totalSqFtDispatched.toFixed(2))
  };
}
