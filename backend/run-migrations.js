const { Client } = require('pg');
const { execFileSync } = require('child_process');
const fs = require('fs');
const path = require('path');

const host = process.env.DB_HOST || 'localhost';
const port = Number(process.env.DB_PORT || 5432);
const user = process.env.DB_USER || 'postgres';
const password = process.env.DB_PASSWORD || '1234';
const database = process.env.DB_NAME || 'gestion_absence_conge';

function createDatabaseIfNotExists() {
  const env = { ...process.env, PGPASSWORD: password };
  const check = execFileSync(
    'psql',
    ['-h', host, '-U', user, '-d', 'postgres', '-tAc', `SELECT 1 FROM pg_database WHERE datname = '${database}'`],
    { env, encoding: 'utf8' }
  );

  if (check.trim() !== '1') {
    execFileSync('createdb', ['-h', host, '-U', user, database], { env, stdio: 'inherit' });
  }
}

async function main() {
  const sql = fs.readFileSync(path.join(__dirname, 'migrations', '001_create_tables.sql'), 'utf8');

  createDatabaseIfNotExists();

  const dbClient = new Client({
    host,
    port,
    user,
    password,
    database
  });

  try {
    await dbClient.connect();
    await dbClient.query(sql);
    console.log('Migrations applied successfully.');
  } catch (err) {
    console.error('Migration failed:', err);
    process.exit(1);
  } finally {
    await dbClient.end();
  }
}

main();
