import 'fake-indexeddb/auto';
import test from 'node:test';
import assert from 'node:assert/strict';
import { db } from '../src/db/index.js';
import {
  createGatePass,
  deductGatePassStock,
  deleteGatePass,
  findMatchingStockItem,
  validateAndMatchStockItem
} from '../src/modules/mod_04_gate_pass/gatePassService.js';

async function resetDb() {
  await db.items.clear();
  await db.gate_passes.clear();
  await db.stock_movements.clear();
}

test('Gate Pass Stock Deduction - Exact Variant Matching & Validation', async (t) => {
  await t.test('1. Same name, different dimensions: only the exact dimension must be deducted (normalizes 12x24 and 24x12)', async () => {
    await resetDb();
    const id12x24 = await db.items.add({
      name: 'Badal Grey',
      standardSize: '12x24',
      sutarThickness: '4',
      category: 'Marble',
      unit: 'Sq.Ft',
      length: 2,
      width: 1,
      stockSqFt: 500,
      stockPieces: 250
    });
    const id12x12 = await db.items.add({
      name: 'Badal Grey',
      standardSize: '12x12',
      sutarThickness: '4',
      category: 'Marble',
      unit: 'Sq.Ft',
      length: 1,
      width: 1,
      stockSqFt: 500,
      stockPieces: 500
    });

    const gp = await createGatePass({
      customerName: 'Test Customer',
      manifest: [
        { name: 'Badal Grey', size: '24×12', quantity: 100, unit: 'Sq.Ft' }
      ]
    });

    assert.equal(gp.isStockDeducted, true);
    const item12x24 = await db.items.get(id12x24);
    const item12x12 = await db.items.get(id12x12);
    assert.equal(item12x24.stockSqFt, 400);
    assert.equal(item12x12.stockSqFt, 500);
  });

  await t.test('2. Same name and dimensions, different sutar: only the exact sutar must be deducted when specified', async () => {
    await resetDb();
    const id4Sutar = await db.items.add({
      name: 'Sunny White',
      standardSize: '12x24',
      sutarThickness: '4',
      category: 'Marble',
      unit: 'Sq.Ft',
      length: 2,
      width: 1,
      stockSqFt: 300,
      stockPieces: 150
    });
    const id6Sutar = await db.items.add({
      name: 'Sunny White',
      standardSize: '12x24',
      sutarThickness: '6',
      category: 'Marble',
      unit: 'Sq.Ft',
      length: 2,
      width: 1,
      stockSqFt: 300,
      stockPieces: 150
    });

    const gp = await createGatePass({
      customerName: 'Test Customer',
      manifest: [
        { name: 'Sunny White', size: '12x24', thicknessSutar: '6', quantity: 50, unit: 'Sq.Ft' }
      ]
    });

    assert.equal(gp.isStockDeducted, true);
    assert.equal((await db.items.get(id4Sutar)).stockSqFt, 300);
    assert.equal((await db.items.get(id6Sutar)).stockSqFt, 250);
  });

  await t.test('3. Missing dimension: show warning, do not deduct', async () => {
    await resetDb();
    const id = await db.items.add({
      name: 'Ziarat White',
      standardSize: '12x24',
      category: 'Marble',
      unit: 'Sq.Ft',
      stockSqFt: 400
    });

    const gp = await createGatePass({
      customerName: 'Test Customer',
      manifest: [
        { name: 'Ziarat White', quantity: 40, unit: 'Sq.Ft' }
      ]
    });

    const storedGp = await db.gate_passes.get(gp.id);
    assert.equal(storedGp.isStockDeducted, false);
    assert.equal((await db.items.get(id)).stockSqFt, 400);

    const res = await deductGatePassStock(storedGp);
    assert.equal(res.isStockDeducted, false);
    assert.match(res.stockDeductionWarning, /Missing dimensions/i);
  });

  await t.test('4. No matching inventory item: show warning, do not deduct', async () => {
    await resetDb();
    const id = await db.items.add({
      name: 'Badal Grey',
      standardSize: '12x24',
      category: 'Marble',
      unit: 'Sq.Ft',
      stockSqFt: 400
    });

    const gp = await createGatePass({
      customerName: 'Test Customer',
      manifest: [
        { name: 'Badal', size: '12x24', quantity: 40, unit: 'Sq.Ft' } // substring must NOT match
      ]
    });

    const storedGp = await db.gate_passes.get(gp.id);
    assert.equal(storedGp.isStockDeducted, false);
    assert.equal((await db.items.get(id)).stockSqFt, 400);

    const res = await deductGatePassStock(storedGp);
    assert.equal(res.isStockDeducted, false);
    assert.match(res.stockDeductionWarning, /No exact inventory match/i);
  });

  await t.test('5. Multiple exact matches: show ambiguity warning, do not deduct', async () => {
    await resetDb();
    const id1 = await db.items.add({
      name: 'Tavera',
      standardSize: '12x24',
      sutarThickness: '4',
      category: 'Marble',
      unit: 'Sq.Ft',
      stockSqFt: 200
    });
    const id2 = await db.items.add({
      name: 'Tavera',
      standardSize: '12x24',
      sutarThickness: '4',
      category: 'Marble',
      unit: 'Sq.Ft',
      stockSqFt: 300
    });

    const gp = await createGatePass({
      customerName: 'Test Customer',
      manifest: [
        { name: 'Tavera', size: '12x24', thicknessSutar: '4', quantity: 25, unit: 'Sq.Ft' }
      ]
    });

    const storedGp = await db.gate_passes.get(gp.id);
    assert.equal(storedGp.isStockDeducted, false);
    assert.equal((await db.items.get(id1)).stockSqFt, 200);
    assert.equal((await db.items.get(id2)).stockSqFt, 300);

    const res = await deductGatePassStock(storedGp);
    assert.equal(res.isStockDeducted, false);
    assert.match(res.stockDeductionWarning, /Ambiguous inventory match/i);
  });

  await t.test('6. One unmatched item among multiple manifest items: no item should be deducted', async () => {
    await resetDb();
    const id1 = await db.items.add({
      name: 'Badal Grey',
      standardSize: '12x24',
      category: 'Marble',
      unit: 'Sq.Ft',
      stockSqFt: 500
    });

    const gp = await createGatePass({
      customerName: 'Test Customer',
      manifest: [
        { name: 'Badal Grey', size: '12x24', quantity: 50, unit: 'Sq.Ft' },
        { name: 'NonExistent Stone', size: '12x12', quantity: 20, unit: 'Sq.Ft' }
      ]
    });

    const storedGp = await db.gate_passes.get(gp.id);
    assert.equal(storedGp.isStockDeducted, false);
    assert.equal((await db.items.get(id1)).stockSqFt, 500);
    assert.equal(await db.stock_movements.count(), 0);
  });

  await t.test('7. Successful dispatch: deduct exactly once, and printing an already deducted Gate Pass does not deduct again', async () => {
    await resetDb();
    const id = await db.items.add({
      name: 'Verona',
      standardSize: '12x24',
      category: 'Marble',
      unit: 'Sq.Ft',
      length: 2,
      width: 1,
      stockSqFt: 500,
      stockPieces: 250
    });

    const gp = await createGatePass({
      customerName: 'Test Customer',
      manifest: [
        { name: 'Verona', size: '12x24', quantity: 100, unit: 'Sq.Ft' }
      ]
    });

    assert.equal(gp.isStockDeducted, true);
    assert.equal((await db.items.get(id)).stockSqFt, 400);
    assert.equal(await db.stock_movements.count(), 1);

    // Simulate printing an already deducted Gate Pass
    const reprintRes = await deductGatePassStock(gp.id);
    assert.equal(reprintRes.isStockDeducted, true);
    assert.equal((await db.items.get(id)).stockSqFt, 400);
    assert.equal(await db.stock_movements.count(), 1);
  });

  await t.test('8. Wrong itemId/code provided: never blindly trust ID, and reversal uses exact saved itemId', async () => {
    await resetDb();
    const id12x24 = await db.items.add({
      name: 'Badal Grey',
      standardSize: '12x24',
      category: 'Marble',
      unit: 'Sq.Ft',
      stockSqFt: 500
    });
    const id12x12 = await db.items.add({
      name: 'Badal Grey',
      standardSize: '12x12',
      category: 'Marble',
      unit: 'Sq.Ft',
      stockSqFt: 500
    });

    // Wrong itemId pointing to 12x12 when manifest says 12x24
    const allItems = await db.items.toArray();
    const badMatch = findMatchingStockItem(
      { itemId: id12x12, name: 'Badal Grey', size: '12x24' },
      allItems
    );
    assert.equal(badMatch, null);

    // Correct dispatch & deletion reversal
    const gp = await createGatePass({
      customerName: 'Test Customer',
      manifest: [
        { itemId: id12x24, name: 'Badal Grey', size: '12x24', quantity: 80, unit: 'Sq.Ft' }
      ]
    });
    assert.equal((await db.items.get(id12x24)).stockSqFt, 420);

    await deleteGatePass(gp.id);
    assert.equal((await db.items.get(id12x24)).stockSqFt, 500);
    assert.equal((await db.items.get(id12x12)).stockSqFt, 500);
  });
});
