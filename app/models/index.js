const { Sequelize, DataTypes } = require('sequelize');

const text = (length = 120) => ({
  type: DataTypes.STRING(length),
  allowNull: false,
  validate: { notEmpty: true },
});
const date = () => ({ type: DataTypes.DATEONLY, allowNull: false });
const key = (allowNull = false) => ({ type: DataTypes.INTEGER, allowNull });
const price = () => ({
  type: DataTypes.DECIMAL(12, 2),
  allowNull: false,
  validate: { min: 0 },
});

const definitions = {
  goodsgroups: ['GoodsGroup', {
    name: text(),
    parent_id: key(true),
  }],
  goods: ['Goods', {
    name: text(),
    sku: { ...text(40), unique: true },
    goods_group: key(),
    unit: { ...text(30), defaultValue: 'шт.' },
  }],
  pricelists: ['PriceList', { name: text(), valid_from: date() }],
  pricelistgoods: ['PriceListGoods', {
    price_list_id: key(),
    goods_id: key(),
    price: price(),
  }, [{ unique: true, fields: ['price_list_id', 'goods_id'] }]],
  purchases: ['Purchase', {
    number: { ...text(40), unique: true },
    purchase_date: date(),
  }],
  purchasegoods: ['PurchaseGoods', {
    purchase_id: key(),
    goods_id: key(),
    quantity: { type: DataTypes.INTEGER, allowNull: false, validate: { min: 1 } },
    unit_price: price(),
  }, [{ unique: true, fields: ['purchase_id', 'goods_id'] }]],
};

function createDatabase(config) {
  const sequelize = new Sequelize(config);
  const models = {};
  for (const [tableName, [modelName, attributes, indexes = []]] of Object.entries(definitions)) {
    models[tableName] = sequelize.define(modelName, attributes, {
      tableName,
      underscored: true,
      indexes,
    });
  }
  require('./references.model')(models);
  return { sequelize, models };
}

module.exports = { createDatabase };
