const { definitions } = require('./queries');

const tags = {
  goodsgroups: 'Товарные группы',
  goods: 'Товары',
  pricelists: 'Прайс-листы',
  pricelistgoods: 'Строки прайс-листов',
  purchases: 'Продажи',
  purchasegoods: 'Строки продаж',
};

function json(schema) {
  return { 'application/json': { schema } };
}

function response(description, schema) {
  return schema ? { description, content: json(schema) } : { description };
}

function fieldSchema(attribute) {
  const type = attribute.type.key;
  if (type === 'INTEGER') return { type: 'integer', nullable: attribute.allowNull === true };
  if (type === 'DECIMAL') return { type: 'string', pattern: '^\\d+(\\.\\d{1,2})?$', example: '1250.00' };
  if (type === 'DATEONLY') return { type: 'string', format: 'date' };
  if (type === 'DATE') return { type: 'string', format: 'date-time' };
  return { type: 'string', maxLength: attribute.type.options?.length ?? 255 };
}

function buildOpenApi(models) {
  const id = { name: 'id', in: 'path', required: true, description: 'Идентификатор записи',
    schema: { type: 'integer', minimum: 1 } };
  const page = { name: 'page', in: 'query', schema: { type: 'integer', minimum: 1, default: 1 } };
  const size = { name: 'size', in: 'query', schema: { type: 'integer', minimum: 1, maximum: 100, default: 20 } };
  const paths = {};
  const reference = name => ({ $ref: '#/components/schemas/' + name });
  const errors = {
    400: response('Некорректный запрос', reference('Error')),
    404: response('Запись не найдена', reference('Error')),
    409: response('Конфликт ключей или связей', reference('Error')),
  };
  const schemas = {
    Error: { type: 'object', required: ['error'], properties: { error: { type: 'string' } } },
  };

  for (const [route, model] of Object.entries(models)) {
    const name = model.name;
    const tag = tags[route];
    const list = { type: 'array', items: reference(name) };
    const properties = Object.fromEntries(
      Object.entries(model.rawAttributes).map(([field, attribute]) => [field, fieldSchema(attribute)]),
    );
    const { id: ignoredId, createdAt, updatedAt, ...input } = properties;
    const required = Object.keys(input).filter(field => {
      const attribute = model.rawAttributes[field];
      return !attribute.allowNull && attribute.defaultValue === undefined;
    });
    schemas[name] = { type: 'object', properties };
    schemas[name + 'Create'] = { type: 'object', required, properties: input, additionalProperties: false };
    const patch = { type: 'object', properties: input, minProperties: 1, additionalProperties: false };
    const paged = { type: 'object', properties: {
      page: { type: 'integer' }, size: { type: 'integer' }, total: { type: 'integer' }, items: list,
    }};
    const base = '/api/' + route;
    paths[base] = {
      get: { tags: [tag], summary: 'Получить список (с пагинацией или без неё)', parameters: [page, size],
        responses: { 200: response('Список записей', { oneOf: [list, paged] }), 400: errors[400] } },
      post: { tags: [tag], summary: 'Создать запись', requestBody: { required: true, content: json(reference(name + 'Create')) },
        responses: { 201: response('Новая запись', reference(name)), 400: errors[400], 409: errors[409] } },
      delete: { tags: [tag], summary: 'Удалить все записи',
        parameters: [{ name: 'confirm', in: 'query', required: true, schema: { type: 'string', enum: ['all'] } }],
        responses: { 200: response('Число удалённых записей', { type: 'object', properties: { deleted: { type: 'integer' } } }),
          400: errors[400], 409: errors[409] } },
    };
    paths[base + '/{id}'] = {
      parameters: [id],
      get: { tags: [tag], summary: 'Получить запись по ID',
        responses: { 200: response('Запись', reference(name)), 400: errors[400], 404: errors[404] } },
      put: { tags: [tag], summary: 'Обновить запись', requestBody: { required: true, content: json(patch) },
        responses: { 200: response('Обновлённая запись', reference(name)), ...errors } },
      delete: { tags: [tag], summary: 'Удалить запись по ID',
        responses: { 204: response('Запись удалена'), 400: errors[400], 404: errors[404], 409: errors[409] } },
    };
  }
  for (const { path, title, model, single } of definitions) {
    const schema = reference(models[model].name);
    paths['/api' + path.replace(':id', '{id}')] = {
      get: { tags: ['SQL-запросы'], summary: title, parameters: [id],
        responses: { 200: response('Результат', single ? schema : { type: 'array', items: schema }),
          400: errors[400], ...(single ? { 404: errors[404] } : {}) } },
    };
  }
  return {
    openapi: '3.0.3',
    info: { title: 'Учёт товаров и продаж', version: '1.0.0', description: 'Учебный API для лабораторных работ по базам данных.' },
    paths,
    components: { schemas },
  };
}

module.exports = buildOpenApi;
