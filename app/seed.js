const config = require('./config');
const { createDatabase } = require('./models');

async function seed() {
  const { sequelize, models } = createDatabase(config.database);
  try {
    await sequelize.sync();
    await sequelize.transaction(async transaction => {
      async function record(table, where, defaults = {}) {
        const [row] = await models[table].findOrCreate({ where, defaults, transaction });
        return row;
      }

      const group1 = await record('goodsgroups', { name: 'Group 1', parent_id: null });
      const group2 = await record('goodsgroups', { name: 'Group 2', parent_id: null });
      const group3 = await record('goodsgroups', { name: 'Group 3', parent_id: null });
      const storage = await record('goodsgroups', { name: 'Group 2.1', parent_id: group2.id });
      await record('goodsgroups', { name: 'Group 2.2', parent_id: group2.id });
      await record('goodsgroups', { name: 'Group 2.3', parent_id: group2.id });
      await record('goodsgroups', { name: 'Group 3.1', parent_id: group3.id });
      await record('goodsgroups', { name: 'Group 3.2', parent_id: group3.id });
      const ssd = await record('goods', { sku: 'SSD-500' }, { name: 'SSD 500 ГБ', goods_group: storage.id });
      const mouse = await record('goods', { sku: 'MOUSE-USB' }, { name: 'Мышь USB', goods_group: group1.id });
      const list = await record('pricelists', { name: 'Основной', valid_from: '2026-12-01' });
      await record('pricelistgoods', { price_list_id: list.id, goods_id: ssd.id }, { price: '4200.00' });
      await record('pricelistgoods', { price_list_id: list.id, goods_id: mouse.id }, { price: '850.00' });
      const purchase = await record('purchases', { number: 'SALE-001' }, { purchase_date: '2026-12-04' });
      await record('purchasegoods', { purchase_id: purchase.id, goods_id: ssd.id }, { quantity: 2, unit_price: '4200.00' });
      await record('purchasegoods', { purchase_id: purchase.id, goods_id: mouse.id }, { quantity: 1, unit_price: '850.00' });
    });
    console.log('Добавлены демонстрационные группы, товары, прайс-лист и продажа.');
  } finally {
    await sequelize.close();
  }
}

seed().catch(error => {
  console.error(error.message);
  process.exitCode = 1;
});
