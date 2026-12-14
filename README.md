# Учёт товаров и продаж

Учебное приложение по дисциплине «Базы данных». Оно хранит иерархию товарных групп, товары, прайс-листы и продажи в PostgreSQL. API на Express и Sequelize поддерживает CRUD, постраничную выборку и семь параметризованных SQL-запросов.

## Запуск через Docker Compose

1. Скопируйте .env.example в .env.
2. Укажите собственный пароль PostgreSQL в PGPASSWORD.
3. Выполните docker compose up --build -d.
4. Для демонстрационных данных выполните docker compose exec api npm run seed.

Swagger UI доступен по адресу [http://localhost:8080/api-docs/](http://localhost:8080/api-docs/). Порт API публикуется только на локальном интерфейсе. Если вы меняете PORT, используйте его в адресе.

## Запуск с локальным PostgreSQL

Создайте отдельную базу trade_app и роль, которая может создавать в ней таблицы. Укажите настройки подключения в .env. Для запуска нужен Node.js 20 или новее.

~~~sh
npm ci
npm run seed
npm start
~~~

Команда seed добавляет демонстрационные данные. Она работает и при повторном выполнении. Обычный запуск создаёт отсутствующие таблицы и сохраняет существующие данные.

## Схема

~~~mermaid
erDiagram
  GOODSGROUPS o|--o{ GOODSGROUPS : parent_id
  GOODSGROUPS ||--o{ GOODS : goods_group
  PRICELISTS ||--o{ PRICELISTGOODS : price_list_id
  GOODS ||--o{ PRICELISTGOODS : goods_id
  PURCHASES ||--o{ PURCHASEGOODS : purchase_id
  GOODS ||--o{ PURCHASEGOODS : goods_id
~~~

## Использование API

CRUD доступен для goodsgroups, goods, pricelists, pricelistgoods, purchases и purchasegoods. Коллекции находятся по адресам /api/<сущность>, отдельные записи — по /api/<сущность>/{id}. DELETE для всей коллекции требует confirm=all.

~~~sh
curl "http://localhost:8080/api/goods?page=1&size=10"
curl "http://localhost:8080/api/goods/1/goodsgroup"
curl "http://localhost:8080/api/goodsgroups/2/children"
~~~

Идентификаторы в примерах относятся к демонстрационным данным в новой базе. Чтобы узнать значения в текущей базе, сначала запросите соответствующие коллекции.

Полный контракт в формате OpenAPI 3.0.3 доступен по адресу [http://localhost:8080/openapi.json](http://localhost:8080/openapi.json). Swagger UI позволяет посылать запросы и смотреть ответы. При проверке изменений прогоните создание, чтение, обновление и удаление тестовой записи, затем проверьте связанный запрос.

## Автор

Бекиров Кемал, группа И-1-25. Учебная работа.
