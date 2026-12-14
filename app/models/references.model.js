module.exports = function registerReferences(models) {
  const {
    goodsgroups: groups,
    goods,
    pricelists: lists,
    pricelistgoods: listItems,
    purchases,
    purchasegoods: saleItems,
  } = models;

  const links = [
    [groups, groups, 'parent_id', 'children', 'parent', 'SET NULL'],
    [groups, goods, 'goods_group', 'goods', 'goodsgroup', 'RESTRICT'],
    [lists, listItems, 'price_list_id', 'items', 'pricelist', 'CASCADE'],
    [goods, listItems, 'goods_id', 'prices', 'goods', 'RESTRICT'],
    [purchases, saleItems, 'purchase_id', 'items', 'purchase', 'CASCADE'],
    [goods, saleItems, 'goods_id', 'sales', 'goods', 'RESTRICT'],
  ];

  for (const [parent, child, foreignKey, children, owner, onDelete] of links) {
    parent.hasMany(child, { as: children, foreignKey, onDelete, onUpdate: 'CASCADE' });
    child.belongsTo(parent, { as: owner, foreignKey, onDelete, onUpdate: 'CASCADE' });
  }
};
