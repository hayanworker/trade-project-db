const { QueryTypes } = require('sequelize');
const { HttpError, positiveInteger } = require('./controllers/crud');

const definitions = [
  {
    path: '/goods/:id/goodsgroup', title: 'Группа выбранного товара',
    parameter: 'id', model: 'goodsgroups', single: true,
    sql: 'SELECT gg.* FROM goodsgroups gg JOIN goods g ON g.goods_group = gg.id WHERE g.id = :id',
  },
  {
    path: '/goodsgroups/:id/goods', title: 'Товары выбранной группы',
    parameter: 'id', model: 'goods',
    sql: 'SELECT g.* FROM goods g WHERE g.goods_group = :id ORDER BY g.id',
  },
  {
    path: '/goodsgroups/:id/children', title: 'Дочерние группы',
    parameter: 'id', model: 'goodsgroups',
    sql: 'SELECT gg.* FROM goodsgroups gg WHERE gg.parent_id = :id ORDER BY gg.id',
  },
  {
    path: '/pricelists/:id/goods', title: 'Товары, включённые в прайс-лист',
    parameter: 'id', model: 'goods',
    sql: 'SELECT g.* FROM goods g JOIN pricelistgoods plg ON plg.goods_id = g.id WHERE plg.price_list_id = :id ORDER BY g.id',
  },
  {
    path: '/purchases/:id/items', title: 'Строки выбранной продажи',
    parameter: 'id', model: 'purchasegoods',
    sql: 'SELECT pg.* FROM purchasegoods pg WHERE pg.purchase_id = :id ORDER BY pg.id',
  },
  {
    path: '/goods/:id/purchases', title: 'Продажи выбранного товара',
    parameter: 'id', model: 'purchases',
    sql: 'SELECT p.* FROM purchases p JOIN purchasegoods pg ON pg.purchase_id = p.id WHERE pg.goods_id = :id ORDER BY p.id',
  },
  {
    path: '/goods/:id/prices', title: 'Цены на выбранный товар',
    parameter: 'id', model: 'pricelistgoods',
    sql: 'SELECT plg.* FROM pricelistgoods plg WHERE plg.goods_id = :id ORDER BY plg.id',
  },
];

function registerQueries(router, sequelize, models) {
  for (const definition of definitions) {
    const { path, sql, parameter, model, single } = definition;
    router.get(path, async (req, res) => {
      const value = positiveInteger(req.params[parameter], parameter);
      const rows = await sequelize.query(sql, {
        replacements: { [parameter]: value },
        type: QueryTypes.SELECT,
        model: models[model],
        mapToModel: true,
      });
      if (single && rows.length === 0) throw new HttpError(404, 'Запись не найдена');
      res.json(single ? rows[0] : rows);
    });
  }
}

module.exports = { definitions, registerQueries };
