import Database from 'better-sqlite3';
import { app } from 'electron';
import path from 'path';
import * as fs from 'fs';
// O sqlite-vec precisará ser carregado depois, mas estamos configurando a fundação SQLite pura primeiro.

let dbInstance: Database.Database | null = null;

export const initDb = () => {
  if (dbInstance) return dbInstance;

  const dbDir = path.join(app.getPath('userData'), 'LocalBrain');
  if (!fs.existsSync(dbDir)) {
    fs.mkdirSync(dbDir, { recursive: true });
  }

  const dbPath = path.join(dbDir, 'database.sqlite');
  dbInstance = new Database(dbPath);
  dbInstance.pragma('journal_mode = WAL');

  // Schema initialization
  dbInstance.exec(`
    CREATE TABLE IF NOT EXISTS pessoas (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      nome TEXT NOT NULL,
      tag TEXT,
      info_rapida TEXT,
      data_criacao DATETIME DEFAULT CURRENT_TIMESTAMP
    );

    CREATE TABLE IF NOT EXISTS notas (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      titulo TEXT,
      conteudo TEXT,
      resumo_ia TEXT,
      tipo TEXT,
      topicos TEXT,
      timestamp DATETIME DEFAULT CURRENT_TIMESTAMP
    );

    CREATE TABLE IF NOT EXISTS participantes (
      nota_id INTEGER,
      pessoa_id INTEGER,
      relacao_tipo TEXT,
      FOREIGN KEY(nota_id) REFERENCES notas(id),
      FOREIGN KEY(pessoa_id) REFERENCES pessoas(id),
      PRIMARY KEY (nota_id, pessoa_id, relacao_tipo)
    );

    CREATE TABLE IF NOT EXISTS config (
      key TEXT PRIMARY KEY,
      value TEXT
    );
  `);
  return dbInstance;
};

export const getDb = () => {
  if (!dbInstance) throw new Error('Database not initialized');
  return dbInstance;
};
