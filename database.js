const sqlite3 = require('sqlite3').verbose();
const path = require('path');

const db = new sqlite3.Database(path.join(__dirname, 'club.db'), (err) => {
    if (err) {
        console.error("Database Error:", err.message);
    } else {
        console.log("Connected to club.db ✅");
    }
});

db.serialize(() => {
    db.run(`
        CREATE TABLE IF NOT EXISTS players (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            player_id TEXT UNIQUE,
            name TEXT NOT NULL,
            birth_place TEXT,
            birth_date TEXT,
            belt TEXT,
            weight REAL,
            father TEXT,
            mother TEXT,
            address TEXT,
            mobile TEXT,
            reg_date TEXT,
            image TEXT,
            created_at DATETIME DEFAULT CURRENT_TIMESTAMP
        )
    `, (err) => {
        if(err) console.error("Table error:", err.message);
        else console.log("Table 'players' ready ✅");
    });

    // 🔴 أضف الكود هنا 🔴
    db.run(`ALTER TABLE players ADD COLUMN player_code TEXT`, (err) => {
        if (err && !err.message.includes('duplicate column')) {
            console.log("Column player_code added or already exists");
        }
    });
});

module.exports = db;