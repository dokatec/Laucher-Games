import sqlite3 from 'sqlite3';
import path from 'path';
import { app } from 'electron';

export interface Game {
    id?: number;
    title: string;
    cover_image: string;
    executable_path: string;
    arguments?: string;
    category?: 'PC' | 'EMULATOR';
}

const dbPath = path.join(app.getPath('userData'), 'games_library.db');

const db = new sqlite3.Database(dbPath, (err) => {
    if (err) {
        console.error('Erro ao abrir o banco de dados:', err.message);
    }
});

db.serialize(() => {
    db.run(`
    CREATE TABLE IF NOT EXISTS games (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      title TEXT NOT NULL,
      cover_image TEXT,
      executable_path TEXT NOT NULL,
      arguments TEXT DEFAULT '',
      category TEXT DEFAULT 'PC'
    )
  `);

    db.run(`ALTER TABLE games ADD COLUMN category TEXT DEFAULT 'PC'`, () => { });
});

export function getGames(): Promise<Game[]> {
    return new Promise((resolve, reject) => {
        db.all('SELECT * FROM games ORDER BY id DESC', [], (err, rows: Game[]) => {
            if (err) reject(err);
            else resolve(rows);
        });
    });
}

export function addGame(game: Game): Promise<void> {
    return new Promise((resolve, reject) => {
        const { title, cover_image, executable_path, arguments: args, category } = game;
        const sql = `INSERT INTO games (title, cover_image, executable_path, arguments, category) VALUES (?, ?, ?, ?, ?)`;

        db.run(sql, [title, cover_image, executable_path, args || '', category || 'PC'], function (err) {
            if (err) reject(err);
            else resolve();
        });
    });
}

// Função para excluir o jogo do SQLite
export function deleteGame(id: number): Promise<void> {
    return new Promise((resolve, reject) => {
        db.run('DELETE FROM games WHERE id = ?', [id], function (err) {
            if (err) reject(err);
            else resolve();
        });
    });
}