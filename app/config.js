require('dotenv').config();

const config = {
  database: {
    dialect: 'postgres',
    host: process.env.PGHOST || '127.0.0.1',
    port: Number(process.env.PGPORT || 5432),
    database: process.env.PGDATABASE || 'trade_app',
    username: process.env.PGUSER || 'trade_user',
    password: process.env.PGPASSWORD || undefined,
    logging: false,
  },
  port: Number(process.env.PORT || 8080),
  host: process.env.HOST || '127.0.0.1',
};

module.exports = config;
