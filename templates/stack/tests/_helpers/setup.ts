/**
 * @file setup.ts
 * @author {{owner}} (@{{github}})
 * @created {{created}}
 * @description Global test setup: a valid env so modules that read it can load.
 * @whererun [SERVER]
 */

process.env.APP_URL ??= "http://localhost:3000";
process.env.DATABASE_URL ??= "postgres://test@localhost/test";
