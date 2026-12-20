// Copies all DuitFlow data from one PostgreSQL database into an empty one.
// The source is opened read-only. Everything is written in one transaction and
// compared row by row before it is committed.
import dotenv from 'dotenv';
import pg from 'pg';

dotenv.config();

const { SOURCE_DATABASE_URL, TARGET_DATABASE_URL } = process.env;
if (!SOURCE_DATABASE_URL || !TARGET_DATABASE_URL) {
  throw new Error('SOURCE_DATABASE_URL and TARGET_DATABASE_URL are required');
}

// Parents before children, so foreign keys are satisfied.
const TABLES = ['users', 'user_wallets', 'accounts', 'transactions', 'goals'];

const connect = async (value) => {
  const url = new URL(value);
  if (!['localhost', '127.0.0.1'].includes(url.hostname)) {
    // Encrypted; libpq semantics so providers with a private CA also work.
    url.searchParams.set('sslmode', 'require');
    url.searchParams.set('uselibpqcompat', 'true');
  }
  const client = new pg.Client({ connectionString: url.toString(), connectionTimeoutMillis: 20000 });
  await client.connect();
  return client;
};

const tableNames = async (client) => (await client.query(
  `SELECT table_name FROM information_schema.tables
   WHERE table_schema = 'public' AND table_type = 'BASE TABLE'`
)).rows.map((row) => row.table_name);

const columnsOf = async (client, table) => (await client.query(
  `SELECT column_name FROM information_schema.columns
   WHERE table_schema = 'public' AND table_name = $1 ORDER BY ordinal_position`, [table]
)).rows.map((row) => row.column_name);

// Cast every column to text so dates and money are never converted by JavaScript.
const readRows = async (client, table, columns) => (await client.query({
  text: `SELECT ${columns.map((c) => `"${c}"::text`).join(', ')} FROM "${table}" ORDER BY "${table}".id`,
  rowMode: 'array'
})).rows;

const source = await connect(SOURCE_DATABASE_URL);
let target;
try {
  target = await connect(TARGET_DATABASE_URL);
  await source.query('BEGIN ISOLATION LEVEL REPEATABLE READ READ ONLY');
  await target.query('BEGIN');

  const extra = (await tableNames(source)).filter((name) => !TABLES.includes(name));
  if (extra.length) console.warn(`Not copied (unknown tables): ${extra.join(', ')}`);

  const targetTables = await tableNames(target);
  for (const table of TABLES) {
    if (!targetTables.includes(table)) {
      throw new Error(`Target has no "${table}" table. Start the API once against it first.`);
    }
    const { rows } = await target.query(`SELECT EXISTS (SELECT 1 FROM "${table}") AS filled`);
    if (rows[0].filled) throw new Error(`Target table "${table}" already has data; nothing was copied.`);
  }

  for (const table of TABLES) {
    const columns = await columnsOf(source, table);
    const targetColumns = await columnsOf(target, table);
    const unknown = columns.filter((c) => !targetColumns.includes(c));
    if (!columns.length || unknown.length) {
      throw new Error(`Column mismatch in "${table}": ${unknown.join(', ') || 'table missing in source'}`);
    }

    const rows = await readRows(source, table, columns);
    const names = columns.map((c) => `"${c}"`).join(', ');
    const marks = columns.map((_, i) => `$${i + 1}`).join(', ');
    for (const row of rows) {
      await target.query(`INSERT INTO "${table}" (${names}) VALUES (${marks})`, row);
    }

    const copied = await readRows(target, table, columns);
    if (JSON.stringify(copied) !== JSON.stringify(rows)) {
      throw new Error(`Verification failed for "${table}"; nothing was saved.`);
    }
    await target.query(
      `SELECT setval(pg_get_serial_sequence('${table}', 'id'),
       COALESCE((SELECT MAX(id) FROM "${table}"), 1), EXISTS (SELECT 1 FROM "${table}"))`
    );
    console.log(`${table}: ${rows.length} rows copied and verified`);
  }

  await target.query('COMMIT');
  console.log('Done.');
} catch (error) {
  await target?.query('ROLLBACK').catch(() => {});
  throw error;
} finally {
  await source.end();
  await target?.end();
}
