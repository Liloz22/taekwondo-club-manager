const { app, BrowserWindow, ipcMain } = require('electron');
const path = require('path');
const db = require('./database');

let mainWindow;

function createWindow() {
    mainWindow = new BrowserWindow({
        width: 950,
        height: 800,
        webPreferences: {
            nodeIntegration: true,
            contextIsolation: false
        },
        icon: path.join(__dirname, 'icon.ico'),
        title: "Tigris Taekwondo Center"
    });

    mainWindow.loadFile('index.html');
}

app.whenReady().then(createWindow);

// توليد Player ID تلقائي
function generatePlayerId() {
    return new Promise((resolve) => {
        const year = new Date().getFullYear();
        db.get("SELECT COUNT(*) as count FROM players", (err, row) => {
            const count = (row?.count || 0) + 1;
            resolve(`${String(count).padStart(3, '0')}`);
        });
    });
}

// إضافة لاعب جديد
ipcMain.handle("add-player", async (event, data) => {
    return new Promise(async (resolve, reject) => {
        const playerId = await generatePlayerId();
        
        const sql = `
            INSERT INTO players 
            (player_id,player_code, name, birth_place, birth_date, belt, weight, father, mother, address, mobile, reg_date, image)
            VALUES (?, ?,?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
        `;
        const values = [
            playerId,
            data.player_code || null,
            data.name || null,
            data.birth_place || null,
            data.birth_date || null,
            data.belt || null,
            data.weight || null,
            data.father || null,
            data.mother || null,
            data.address || null,
            data.mobile || null,
            data.reg_date || null,
            data.image || null
        ];

        db.run(sql, values, function(err) {
            if (err) reject(err.message);
            else resolve({ success: true, playerId, id: this.lastID });
        });
    });
});

// جلب بيانات لاعب للطباعة
ipcMain.handle("get-player-for-print", async (event, playerId) => {
    return new Promise((resolve, reject) => {
        db.get("SELECT * FROM players WHERE player_id = ?", [playerId], (err, row) => {
            if (err) reject(err.message);
            else resolve(row);
        });
    });
});

// فتح نافذة الطباعة
ipcMain.handle("print-card", async (event, playerId) => {
    const player = await new Promise((resolve, reject) => {
        db.get("SELECT * FROM players WHERE player_id = ?", [playerId], (err, row) => {
            if (err) reject(err);
            else resolve(row);
        });
    });
    
    if (!player) throw new Error("Player not found");

    const printWindow = new BrowserWindow({
        width: 500,
        height: 400,
        show: true,
        webPreferences: {
            nodeIntegration: true,
            contextIsolation: false
        },
        parent: mainWindow,
        modal: true,
        frame: true,
        title: "Print ID Card"
    });

    printWindow.loadFile('print.html');
    
    printWindow.webContents.on('did-finish-load', () => {
        printWindow.webContents.send('player-data', player);
        
        // طباعة تلقائية بعد تحميل البيانات
        setTimeout(() => {
            printWindow.webContents.print({
                silent: false,
                printBackground: true,
                pageSize: { width: 105000, height: 70000 },
                margins: { marginType: 'none' }
            });
        }, 500);
    });
    
    return "Print window opened";
});


// البحث عن لاعب
ipcMain.handle("search-player", async (event, searchText) => {
    return new Promise((resolve, reject) => {
        const sql = `SELECT * FROM players WHERE name LIKE ? OR player_code LIKE ?`;
        const searchParam = `%${searchText}%`;
        db.all(sql, [searchParam, searchParam], (err, rows) => {
            if (err) reject(err.message);
            else resolve(rows);
        });
    });
});

// جلب جميع اللاعبين
ipcMain.handle("get-all-players", async () => {
    return new Promise((resolve, reject) => {
        db.all("SELECT * FROM players ORDER BY created_at DESC", (err, rows) => {
            if (err) reject(err.message);
            else resolve(rows);
        });
    });
});

// حذف لاعب
ipcMain.handle("delete-player", async (event, playerId) => {
    return new Promise((resolve, reject) => {
        db.run("DELETE FROM players WHERE player_id = ?", [playerId], function(err) {
            if (err) reject(err.message);
            else resolve({ success: true, deleted: this.changes });
        });
    });
});

app.on('window-all-closed', () => {
    if (process.platform !== 'darwin') app.quit();
});