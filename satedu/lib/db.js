import { neon } from '@neondatabase/serverless';

let _sql;
let _ready;

export function sql() {
  if (!_sql) {
    if (!process.env.DATABASE_URL) throw Object.assign(new Error('DATABASE_URL chưa được cấu hình'), { status: 503, publicMessage: 'Hệ thống đang được cấu hình, vui lòng quay lại sau.' });
    _sql = process.env.DATABASE_DRIVER === 'pg' ? pgTagged() : neon(process.env.DATABASE_URL);
  }
  return _sql;
}

// Chạy với Postgres thường (máy cá nhân / kiểm thử): DATABASE_DRIVER=pg, cần `npm install pg`.
function pgTagged() {
  let pool;
  return async (strings, ...values) => {
    if (!pool) { const { default: pg } = await import('pg'); pool = new pg.Pool({ connectionString: process.env.DATABASE_URL }); }
    const text = strings.reduce((acc, s, i) => acc + '$' + i + s);
    return (await pool.query(text, values)).rows;
  };
}

// Tạo bảng nếu chưa có (chạy một lần mỗi lần khởi động function).
export function ready() {
  if (!_ready) _ready = migrate().catch((e) => { _ready = null; throw e; });
  return _ready;
}

async function migrate() {
  const q = sql();
  await q`CREATE TABLE IF NOT EXISTS users (
    id SERIAL PRIMARY KEY,
    email TEXT UNIQUE NOT NULL,
    name TEXT NOT NULL,
    password_hash TEXT,
    google_sub TEXT UNIQUE,
    target INT,
    exam_date DATE,
    baseline INT,
    premium_until TIMESTAMPTZ,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now())`;
  await q`CREATE TABLE IF NOT EXISTS sessions (
    token_hash TEXT PRIMARY KEY,
    user_id INT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    expires_at TIMESTAMPTZ NOT NULL)`;
  await q`CREATE TABLE IF NOT EXISTS attempts (
    id SERIAL PRIMARY KEY,
    user_id INT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    test_id TEXT NOT NULL,
    answers JSONB NOT NULL,
    rw INT, math INT, total INT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now())`;
  await q`CREATE TABLE IF NOT EXISTS practice_answers (
    id SERIAL PRIMARY KEY,
    user_id INT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    qid TEXT NOT NULL,
    given TEXT,
    correct BOOLEAN NOT NULL,
    time_s INT NOT NULL DEFAULT 0,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now())`;
  await q`CREATE TABLE IF NOT EXISTS orders (
    id SERIAL PRIMARY KEY,
    code TEXT UNIQUE NOT NULL,
    user_id INT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    plan TEXT NOT NULL,
    amount INT NOT NULL,
    status TEXT NOT NULL DEFAULT 'pending',
    paid_at TIMESTAMPTZ,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now())`;
  await q`CREATE TABLE IF NOT EXISTS payments (
    id SERIAL PRIMARY KEY,
    sepay_id TEXT UNIQUE NOT NULL,
    order_code TEXT,
    amount BIGINT,
    content TEXT,
    raw JSONB,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now())`;
  await q`CREATE TABLE IF NOT EXISTS tutor_usage (
    user_id INT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    day DATE NOT NULL,
    count INT NOT NULL DEFAULT 0,
    PRIMARY KEY (user_id, day))`;
  await q`CREATE INDEX IF NOT EXISTS attempts_user_idx ON attempts(user_id)`;
  await q`CREATE INDEX IF NOT EXISTS practice_user_idx ON practice_answers(user_id)`;
}
