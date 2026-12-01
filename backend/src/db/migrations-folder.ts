import path from 'node:path';

// backend/drizzle, tanto rodando de src/db (testes) quanto de dist/db (scripts compilados).
export const MIGRATIONS_FOLDER = path.join(__dirname, '..', '..', 'drizzle');
