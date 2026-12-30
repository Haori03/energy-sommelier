/* Общие функции Энергетического сомелье. Работает на статическом хостинге и Firebase Spark. */
(function (global) {
  'use strict';
  const normalize = value => String(value || '').normalize('NFKC').toLocaleLowerCase('ru').replace(/ё/g, 'е').replace(/[^\p{L}\p{N}]+/gu, ' ').trim().replace(/\s+/g, ' ');
  function nutrition(per100, volumeMl) {
    const n = Number(per100), v = Number(volumeMl);
    return Number.isFinite(n) && Number.isFinite(v) && n >= 0 && v > 0 ? Math.round(n * v / 100 * 100) / 100 : null;
  }
  async function findDuplicate(db, name, brand, excludeId) {
    const n = normalize(name), b = normalize(brand);
    if (!n) return null;
    const snap = await db.collection('energydrinks').get();
    for (const doc of snap.docs) {
      if (excludeId && doc.id === excludeId) continue;
      const d = doc.data();
      if (normalize(d.name) === n && normalize(d.brand) === b) return { id: doc.id, name: d.name, brand: d.brand || '' };
    }
    return null;
  }
  function makeNutritionFields(caffeinePer100, taurinePer100, volumeMl) {
    const volume = Number(volumeMl) || null;
    const caffeine = caffeinePer100 === '' || caffeinePer100 == null ? null : Number(caffeinePer100);
    const taurine = taurinePer100 === '' || taurinePer100 == null ? null : Number(taurinePer100);
    return {
      canVolumeMl: volume,
      caffeinePer100: Number.isFinite(caffeine) ? caffeine : null,
      taurinePer100: Number.isFinite(taurine) ? taurine : null,
      caffeinePerCan: nutrition(caffeine, volume),
      taurinePerCan: nutrition(taurine, volume),
      // Старые версии сайта читают эти поля. Теперь они означают мг на 100 мл.
      caffeine: Number.isFinite(caffeine) ? caffeine : null,
      taurine: Number.isFinite(taurine) ? taurine : null
    };
  }
  function getNutritionText(drink) {
    const vol = Number(drink.canVolumeMl || drink.volumeMl || 0);
    const caf100 = drink.caffeinePer100;
    const tau100 = drink.taurinePer100;
    const cafCan = drink.caffeinePerCan ?? nutrition(caf100, vol);
    const tauCan = drink.taurinePerCan ?? nutrition(tau100, vol);
    const parts = [];
    if (caf100 != null) parts.push(`Кофеин: ${caf100} мг/100 мл${cafCan != null ? ` · ${cafCan} мг в банке` : ''}`);
    else if (drink.caffeine != null) parts.push(`Кофеин: ${drink.caffeine} мг (старое значение, база не указана)`);
    if (tau100 != null) parts.push(`Таурин: ${tau100} мг/100 мл${tauCan != null ? ` · ${tauCan} мг в банке` : ''}`);
    else if (drink.taurine != null) parts.push(`Таурин: ${drink.taurine} мг (старое значение, база не указана)`);
    if (vol) parts.push(`Объём: ${vol} мл`);
    return parts.join(' · ');
  }
  global.EnergyCommon = { normalize, nutrition, findDuplicate, makeNutritionFields, getNutritionText };
})(window);
