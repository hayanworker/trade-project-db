const { ForeignKeyConstraintError, UniqueConstraintError, ValidationError } = require('sequelize');

class HttpError extends Error {
  constructor(status, message) {
    super(message);
    this.status = status;
  }
}

function positiveInteger(value, name) {
  const number = Number(value);
  if (!/^[1-9]\d*$/.test(String(value)) || !Number.isSafeInteger(number) || number > 2147483647) {
    throw new HttpError(400, 'Ожидается положительное целое число: ' + name);
  }
  return number;
}

function crud(model) {
  const fields = Object.keys(model.rawAttributes).filter(key => !['id', 'createdAt', 'updatedAt'].includes(key));

  function attributes(body) {
    if (!body || Array.isArray(body) || typeof body !== 'object') {
      throw new HttpError(400, 'Передайте JSON-объект');
    }
    const keys = Object.keys(body);
    if (!keys.length) throw new HttpError(400, 'Добавьте хотя бы одно поле записи');
    if (keys.some(key => !fields.includes(key))) throw new HttpError(400, 'В запросе есть неизвестные поля');
    return body;
  }

  async function getRecord(id) {
    const record = await model.findByPk(positiveInteger(id, 'id'));
    if (!record) throw new HttpError(404, 'Запись не найдена');
    return record;
  }

  return {
    async create(req, res) {
      res.status(201).json(await model.create(attributes(req.body), { fields }));
    },
    async findAll(req, res) {
      const order = [['id', 'ASC']];
      if (req.query.page === undefined && req.query.size === undefined) {
        res.json(await model.findAll({ order }));
        return;
      }
      const page = positiveInteger(req.query.page ?? 1, 'page');
      const size = positiveInteger(req.query.size ?? 20, 'size');
      if (size > 100) throw new HttpError(400, 'Размер страницы должен быть от 1 до 100');
      const result = await model.findAndCountAll({ order, limit: size, offset: (page - 1) * size });
      res.json({ page, size, total: result.count, items: result.rows });
    },
    async findOne(req, res) {
      res.json(await getRecord(req.params.id));
    },
    async update(req, res) {
      const record = await getRecord(req.params.id);
      res.json(await record.update(attributes(req.body), { fields }));
    },
    async remove(req, res) {
      const record = await getRecord(req.params.id);
      await record.destroy();
      res.status(204).end();
    },
    async removeAll(req, res) {
      if (req.query.confirm !== 'all') throw new HttpError(400, 'Для массового удаления укажите confirm=all');
      res.json({ deleted: await model.destroy({ where: {} }) });
    },
  };
}

function handleError(error, req, res, next) {
  if (res.headersSent) return next(error);
  if (error instanceof HttpError) return res.status(error.status).json({ error: error.message });
  if (error instanceof ForeignKeyConstraintError) return res.status(409).json({ error: 'Операция нарушает связь с другой записью' });
  if (error instanceof UniqueConstraintError) return res.status(409).json({ error: 'Запись с таким ключом уже существует' });
  if (error instanceof ValidationError) return res.status(400).json({ error: 'Проверьте значения полей' });
  if (error.status === 400) return res.status(400).json({ error: 'Некорректное тело запроса' });
  console.error(error.message);
  return res.status(500).json({ error: 'Внутренняя ошибка сервера' });
}

module.exports = { crud, handleError, HttpError, positiveInteger };
