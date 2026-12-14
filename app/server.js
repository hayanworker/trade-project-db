const express = require('express');
const swaggerUi = require('swagger-ui-express');
const config = require('./config');
const { createDatabase } = require('./models');
const { crud, handleError, HttpError } = require('./controllers/crud');
const { registerQueries } = require('./queries');
const buildOpenApi = require('./openapi');

function buildApp(database) {
  const { sequelize, models } = database;
  const app = express();
  app.disable('x-powered-by');
  app.use(express.json({ limit: '100kb' }));
  const router = express.Router();
  registerQueries(router, sequelize, models);
  for (const [name, model] of Object.entries(models)) {
    const controller = crud(model);
    router.route('/' + name).get(controller.findAll).post(controller.create).delete(controller.removeAll);
    router.route('/' + name + '/:id').get(controller.findOne).put(controller.update).delete(controller.remove);
  }
  app.use('/api', router);
  const api = buildOpenApi(models);
  app.get('/openapi.json', (req, res) => res.json(api));
  app.use('/api-docs', swaggerUi.serve, swaggerUi.setup(api, { swaggerOptions: { docExpansion: 'none' } }));
  app.get('/', (req, res) => res.redirect('/api-docs/'));
  app.use((req, res, next) => next(new HttpError(404, 'Маршрут не найден')));
  app.use(handleError);
  return app;
}

async function start() {
  const database = createDatabase(config.database);
  await database.sequelize.authenticate();
  await database.sequelize.sync();
  const server = buildApp(database).listen(config.port, config.host, () => {
    console.log('Trade API listening on http://' + config.host + ':' + config.port + '/api-docs/');
  });
  const shutdown = () => server.close(() => database.sequelize.close());
  process.on('SIGINT', shutdown);
  process.on('SIGTERM', shutdown);
}

if (require.main === module) {
  start().catch(error => {
    console.error(error.message);
    process.exitCode = 1;
  });
}
module.exports = { buildApp };
