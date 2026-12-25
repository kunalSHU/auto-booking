const postgres = require ('pg-promise')();

const db = postgres({
    host: process.env.DB_HOST || "localhost",
    port: process.env.DB_PORT || 5432,
    database: process.env.DB_NAME || "AutoMobile",
    user: process.env.DB_USER || "postgres",
    password: process.env.DB_PASSWORD || "postgres",
    // Neon (and most hosted Postgres) requires SSL; local Postgres usually doesn't
    ssl: process.env.DB_SSL === "true" ? { rejectUnauthorized: true } : false
});

module.exports = db;