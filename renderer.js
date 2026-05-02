const { ipcRenderer } = require('electron');

// التبويبات
function showTab(tab) {
    document.querySelectorAll('.tab-content').forEach(t => t.classList.remove('active'));
    document.querySelectorAll('.tab-btn').forEach(b => b.classList.remove('active'));
    
    if (tab === 'add') {
        document.getElementById('addTab').classList.add('active');
        document.querySelector('.tab-btn:first-child').classList.add('active');
    } else {
        document.getElementById('listTab').classList.add('active');
        document.querySelector('.tab-btn:last-child').classList.add('active');
        loadAllPlayers();
    }
}

// تحويل الصورة إلى Base64
document.getElementById('photoFile')?.addEventListener('change', function(e) {
    const file = e.target.files[0];
    if (file) {
        const reader = new FileReader();
        reader.onload = function(evt) {
            document.getElementById('image').value = evt.target.result;
        };
        reader.readAsDataURL(file);
    }
});

// إضافة لاعب جديد
async function addPlayer() {
    const data = {
        player_code: document.getElementById("player_code").value, 
        name: document.getElementById("name").value,
        birth_place: document.getElementById("birth_place").value,
        birth_date: document.getElementById("birth_date").value,
        belt: document.getElementById("belt").value,
        weight: document.getElementById("weight").value,
        father: document.getElementById("father").value,
        mother: document.getElementById("mother").value,
        address: document.getElementById("address").value,
        mobile: document.getElementById("mobile").value,
        reg_date: document.getElementById("reg_date").value,
        image: document.getElementById("image").value
    };

    if (!data.name || !data.birth_date) {
        alert("Please fill Name and Date of Birth at least!");
        return;
    }

    try {
        const result = await ipcRenderer.invoke("add-player", data);
        if (result.success) {
            alert(`Player Added Successfully! 🎉\nPlayer ID: ${result.playerId}`);
            
            const printConfirm = confirm("Do you want to print the ID card now?");
            if (printConfirm) {
                await ipcRenderer.invoke("print-card", result.playerId);
            }
            
            // تفريغ الحقول
            document.querySelectorAll("#addTab input, #addTab select").forEach(inp => {
                if (inp.type !== 'file') inp.value = "";
            });
            document.getElementById('photoFile').value = "";
            document.getElementById('image').value = "";
            
            // تحديث القائمة إذا كانت مفتوحة
            if (document.getElementById('listTab').classList.contains('active')) {
                loadAllPlayers();
            }
        } else {
            alert("Error: " + result);
        }
    } catch (err) {
        alert("Error: " + err);
    }
}

// تحميل جميع اللاعبين
async function loadAllPlayers() {
    try {
        const players = await ipcRenderer.invoke("get-all-players");
        displayPlayers(players);
    } catch (err) {
        console.error(err);
        document.getElementById('playersList').innerHTML = '<tr><td colspan="7">Error loading players</td></tr>';
    }
}

// البحث عن لاعبين
async function searchPlayers() {
    const searchText = document.getElementById('searchInput').value;
    if (searchText.trim() === '') {
        loadAllPlayers();
        return;
    }
    
    try {
        const players = await ipcRenderer.invoke("search-player", searchText);
        displayPlayers(players);
    } catch (err) {
        console.error(err);
    }
}

// عرض اللاعبين في الجدول
function displayPlayers(players) {
    const tbody = document.getElementById('playersList');
    if (!players || players.length === 0) {
        tbody.innerHTML = '<tr><td colspan="8" style="text-align:center;">No players found</td></tr>';
        return;
    }
    
    tbody.innerHTML = players.map(player => `
        <tr>
            <td style="font-family: monospace; font-size: 11px;">${player.player_id || '-'}</td>
            <td>${player.image ? `<img src="${player.image}" class="photo-preview" onerror="this.style.display='none'">` : '📷'}</td>
            <td style="font-family: monospace; font-size: 11px; font-weight: bold; color: #0f3460;">${player.player_code || '-'}</td>
            <td><strong>${player.name || '-'}</strong><br><small>${player.birth_place || ''} / ${player.birth_date || ''}</small></td>
            <td><span style="background:${getBeltColor(player.belt)}; padding:3px 8px; border-radius:15px; font-size:11px;">${player.belt || '-'}</span></td>
            <td>${player.mobile || '-'}</td>
            <td>${player.reg_date || '-'}</td>
            <td>
                <button class="print-btn" onclick="printCard('${player.player_id}')">🖨️ Print</button>
                <button class="delete-btn" onclick="deletePlayer('${player.player_id}')">🗑️ Delete</button>
            </td>
        </tr>
    `).join('');
}

function getBeltColor(belt) {
    if (!belt) return '#ccc';
    const b = belt.toLowerCase();
    if (b.includes('black')) return '#2c2c2c';
    if (b.includes('red')) return '#ff6b6b';
    if (b.includes('blue')) return '#4dabf7';
    if (b.includes('green')) return '#51cf66';
    if (b.includes('yellow')) return '#ffd43b';
    if (b.includes('orange')) return '#ffa94d';
    return '#e9ecef';
}

// طباعة بطاقة لاعب
async function printCard(playerId) {
    try {
        await ipcRenderer.invoke("print-card", playerId);
    } catch (err) {
        alert("Error printing: " + err);
    }
}

// حذف لاعب
async function deletePlayer(playerId) {
    if (!confirm(`Are you sure you want to delete player ${playerId}?`)) return;
    
    try {
        const result = await ipcRenderer.invoke("delete-player", playerId);
        if (result.success) {
            alert("Player deleted successfully");
            loadAllPlayers();
        }
    } catch (err) {
        alert("Error deleting: " + err);
    }
}

// تحميل القائمة عند فتح التبويب
window.loadAllPlayers = loadAllPlayers;
window.searchPlayers = searchPlayers;
window.printCard = printCard;
window.deletePlayer = deletePlayer;
window.showTab = showTab;
window.addPlayer = addPlayer;