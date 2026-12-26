const postgres = require ('pg-promise')();

const dbConfig = process.env.DATABASE_URL
    ? { connectionString: process.env.DATABASE_URL }
    : {
        host: process.env.DB_HOST || "localhost",
        port: process.env.DB_PORT || 5432,
        database: process.env.DB_NAME || "AutoMobile",
        user: process.env.DB_USER || "postgres",
        password: process.env.DB_PASSWORD || "postgres",
        // Neon (and most hosted Postgres) requires SSL; local Postgres usually doesn't
        ssl: process.env.DB_SSL === "true" ? { rejectUnauthorized: true } : false
    };

const db = postgres(dbConfig);

module.exports = db;