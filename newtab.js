var d = document;

function safeParse(key, fallback) {
    try { var val = localStorage.getItem(key); return val ? JSON.parse(val) : fallback; } catch (e) { return fallback; }
}

var state = {
    theme: localStorage.getItem('theme') || 'light',
    customTextColor: localStorage.getItem('customTextColor') || null,
    clockSize: localStorage.getItem('clockSize') || '110',
    clockPosition: safeParse('clockPos', { x: 50, y: 15 }),
    todos: safeParse('todos', []),
    wallpaper: localStorage.getItem('wallpaper') || null,
    engineIndex: parseInt(localStorage.getItem('engineIndex')) || 0,
    minimalMode: localStorage.getItem('minimalMode') === 'true',
    categories: safeParse('navCategories', [
        { name: 'AI', sites: [{ name: 'ChatGPT', url: 'https://chat.openai.com' }] },
        { name: '工具', sites: [{ name: 'GitHub', url: 'https://github.com' }] },
        { name: '娱乐', sites: [{ name: 'B站', url: 'https://bilibili.com' }] }
    ])
};

function saveState() {
    try {
        localStorage.setItem('theme', state.theme);
        if (state.customTextColor) localStorage.setItem('customTextColor', state.customTextColor); else localStorage.removeItem('customTextColor');
        localStorage.setItem('clockSize', state.clockSize);
        localStorage.setItem('clockPos', JSON.stringify(state.clockPosition));
        localStorage.setItem('todos', JSON.stringify(state.todos));
        localStorage.setItem('engineIndex', state.engineIndex);
        localStorage.setItem('minimalMode', state.minimalMode);
        localStorage.setItem('navCategories', JSON.stringify(state.categories));
    } catch(e) {}
}

function applyTheme() {
    d.documentElement.setAttribute('data-theme', state.theme);
    if (state.customTextColor) d.documentElement.style.setProperty('--text-color', state.customTextColor);
    else d.documentElement.style.removeProperty('--text-color');
    d.documentElement.style.setProperty('--clock-size', state.clockSize + 'px');
    if (state.wallpaper) d.body.style.backgroundImage = 'url(' + state.wallpaper + ')';
    else d.body.style.backgroundImage = '';
}
applyTheme();

function updateTime() {
    try {
        var now = new Date();
        var clock = d.getElementById('clock');
        if(clock) clock.innerText = String(now.getHours()).padStart(2, '0') + ':' + String(now.getMinutes()).padStart(2, '0');
        var hour = now.getHours();
        var greet = (hour < 6) ? '凌晨好' : (hour < 12) ? '早上好' : (hour < 14) ? '中午好' : (hour < 18) ? '下午好' : '晚上好';
        var greetEl = d.getElementById('greeting');
        if(greetEl) greetEl.innerText = greet;
    } catch(e) {}
}
setInterval(updateTime, 1000); updateTime();

/* ================= 极简模式 ================= */
function applyMinimalMode() {
    var btn = d.getElementById('toggleMinimalBtn');
    if (state.minimalMode) {
        d.body.classList.add('minimal-mode');
        if (btn) btn.innerText = '关闭极简模式';
    } else {
        d.body.classList.remove('minimal-mode');
        if (btn) btn.innerText = '开启极简模式';
        var header = d.getElementById('clockContainer');
        if (header) { header.style.left = state.clockPosition.x + '%'; header.style.top = state.clockPosition.y + '%'; }
    }
}
applyMinimalMode();

var toggleMinBtn = d.getElementById('toggleMinimalBtn');
if (toggleMinBtn) {
    toggleMinBtn.onclick = function() {
        state.minimalMode = !state.minimalMode; saveState(); applyMinimalMode();
        d.getElementById('settingsDrawer').classList.remove('open'); d.getElementById('overlay').classList.remove('active');
    };
}
var exitMinBtn = d.getElementById('exitMinimalBtn');
if (exitMinBtn) { exitMinBtn.onclick = function() { state.minimalMode = false; saveState(); applyMinimalMode(); }; }

/* ================= 时钟拖拽 ================= */
var header = d.getElementById('clockContainer');
if (header) { header.style.left = state.clockPosition.x + '%'; header.style.top = state.clockPosition.y + '%'; }
var isEditMode = false, isDragging = false, startMouseX, startMouseY, startPercentX, startPercentY;
var toggleEditBtn = d.getElementById('toggleClockEdit');
if(toggleEditBtn) {
    toggleEditBtn.addEventListener('click', function() {
        isEditMode = !isEditMode;
        if (header) header.classList.toggle('editing', isEditMode);
        this.innerText = isEditMode ? '保存并关闭' : '开启移动模式';
        if (!isEditMode) saveState();
        d.getElementById('settingsDrawer').classList.remove('open'); d.getElementById('overlay').classList.remove('active');
    });
}
var resetClockBtn = d.getElementById('resetClockPos');
if(resetClockBtn) {
    resetClockBtn.addEventListener('click', function() {
        state.clockPosition = { x: 50, y: 15 };
        if (header) { header.style.left = '50%'; header.style.top = '15%'; }
        saveState();
    });
}
if (header) {
    header.addEventListener('mousedown', function(e) {
        if (!isEditMode || state.minimalMode) return;
        isDragging = true; startMouseX = e.clientX; startMouseY = e.clientY;
        startPercentX = state.clockPosition.x; startPercentY = state.clockPosition.y;
    });
}
d.addEventListener('mousemove', function(e) {
    if (!isDragging) return;
    state.clockPosition.x = startPercentX + ((e.clientX - startMouseX) / window.innerWidth) * 100;
    state.clockPosition.y = startPercentY + ((e.clientY - startMouseY) / window.innerHeight) * 100;
    if (header) { header.style.left = state.clockPosition.x + '%'; header.style.top = state.clockPosition.y + '%'; }
});
d.addEventListener('mouseup', function() { if (isDragging) { isDragging = false; saveState(); } });

/* ================= 搜索 ================= */
var engines = [{ url: 'https://www.baidu.com/s?wd=' }, { url: 'https://www.google.com/search?q=' }, { url: 'https://www.bing.com/search?q=' }];
var engineSelect = d.getElementById('engineSelect'), searchInput = d.getElementById('searchInput');
if (engineSelect) {
    engineSelect.selectedIndex = state.engineIndex;
    engineSelect.addEventListener('change', function() { state.engineIndex = parseInt(this.value); saveState(); });
}
function doSearch() {
    var q = searchInput.value.trim(); if (!q) return;
    if (q.indexOf('http://') === 0 || q.indexOf('https://') === 0 || /^([\w-]+\.)+[\w-]+(\/[\w-.\/?%&=]*)?$/.test(q)) {
        if (q.indexOf('http') !== 0) q = 'https://' + q; window.location.replace(q);
    } else { window.location.replace(engines[state.engineIndex].url + encodeURIComponent(q)); }
}
if (searchInput) searchInput.addEventListener('keydown', function(e) { if (e.key === 'Enter') doSearch(); });
if (d.getElementById('searchBtn')) d.getElementById('searchBtn').addEventListener('click', doSearch);

/* ================= 待办 ================= */
var todoInput = d.getElementById('todoInput'), todoList = d.getElementById('todoList');
function renderTodos() {
    if (!todoList) return;
    todoList.innerHTML = '';
    state.todos.forEach(function(todo, index) {
        var li = d.createElement('li'); li.className = 'todo-item';
        li.innerHTML = `<span class="todo-text" style="${todo.done ? 'text-decoration: line-through; opacity: 0.5;' : ''}">${todo.text}</span><span class="todo-del">×</span>`;
        li.onclick = function(e) {
            if (e.target.classList.contains('todo-del')) state.todos.splice(index, 1);
            else todo.done = !todo.done;
            saveState(); renderTodos();
        };
        todoList.appendChild(li);
    });
}
if (todoInput) {
    todoInput.addEventListener('keydown', function(e) {
        if (e.key === 'Enter') {
            var text = todoInput.value.trim();
            if (text) { state.todos.push({ text: text, done: false }); todoInput.value = ''; saveState(); renderTodos(); }
        }
    });
}
renderTodos();

/* ================= 导航分类 ================= */
var catList = d.getElementById('category-list');
function renderCategories() {
    if (!catList) return; catList.innerHTML = '';
    state.categories.forEach(function(cat) {
        var div = d.createElement('div'); div.className = 'category-item';
        div.innerText = cat.name; div.onclick = function() { openFullNav(cat); }; catList.appendChild(div);
    });
    var addBtn = d.createElement('div'); addBtn.className = 'category-item add-category-btn'; addBtn.innerText = '+';
    addBtn.onclick = function() {
        var name = prompt("请输入新分类的名称：");
        if (name && name.trim()) { state.categories.push({ name: name.trim(), sites: [] }); saveState(); renderCategories(); }
    };
    catList.appendChild(addBtn);
}
function openFullNav(cat) {
    d.getElementById('fullNavTitle').innerText = cat.name;
    var navGrid = d.getElementById('navGrid'); navGrid.innerHTML = '';
    cat.sites.forEach(function(site, sIndex) {
        var a = d.createElement('a'); a.href = site.url; a.className = 'site-card'; a.target = '_blank';
        a.innerHTML = '<div class="site-icon">' + (site.name ? site.name.charAt(0).toUpperCase() : '?') + '</div><div class="site-name">' + site.name + '</div>';
        var del = d.createElement('div'); del.className = 'delete-site'; del.innerText = '×';
        del.onclick = function(e) { e.preventDefault(); e.stopPropagation(); cat.sites.splice(sIndex, 1); saveState(); openFullNav(cat); };
        a.appendChild(del); navGrid.appendChild(a);
    });
    d.getElementById('fullNav').classList.remove('hidden');
}
if(d.getElementById('closeFullNav')) d.getElementById('closeFullNav').onclick = function() { d.getElementById('fullNav').classList.add('hidden'); };
if(d.getElementById('addSiteBtn')) d.getElementById('addSiteBtn').onclick = function() {
    var name = d.getElementById('siteName').value.trim(), url = d.getElementById('siteUrl').value.trim();
    if (!url) return; if (!url.startsWith('http')) url = 'https://' + url;
    var cat = state.categories.find(c => c.name === d.getElementById('fullNavTitle').innerText);
    if (cat) { cat.sites.push({ name: name || '未命名', url: url }); saveState(); openFullNav(cat); }
    d.getElementById('siteName').value = ''; d.getElementById('siteUrl').value = '';
};
renderCategories();

/* ================= 热搜 & 名言 ================= */
var tabBtns = d.querySelectorAll('.tab-btn'), trendingList = d.getElementById('trending-list'), quoteList = d.getElementById('quote-list');
tabBtns.forEach(function(btn) {
    btn.onclick = function() {
        tabBtns.forEach(b => b.classList.remove('active')); btn.classList.add('active');
        if (btn.dataset.tab === 'trending') { trendingList.classList.remove('hidden'); quoteList.classList.add('hidden'); }
        else { trendingList.classList.add('hidden'); quoteList.classList.remove('hidden'); }
    };
});
var quotes = [
    { text: "求知若饥，虚心若愚。", author: "史蒂夫·乔布斯" },
    { text: "如果你不热爱它，你就不会成功。", author: "埃隆·马斯克" },
    { text: "法律不仅仅是条文，更是常识和常情。", author: "罗翔" },
    { text: "我们最容易犯的错误，就是用我们的认知去丈量这个世界。", author: "刘慈欣" },
    { text: "真正的英雄主义，是在认清生活真相之后依然热爱生活。", author: "罗曼·罗兰" }
];
var randomQuote = quotes[Math.floor(Math.random() * quotes.length)];
if (quoteList) quoteList.innerHTML = `“${randomQuote.text}”<br><span style="text-align: right; display: block; margin-top: 10px;">—— ${randomQuote.author}</span>`;

if (trendingList) {
    fetch('https://api.vvhan.com/api/hotlist/wbHot')
        .then(res => res.json()).then(data => {
            var list = data.data.slice(0, 8);
            trendingList.innerHTML = list.map((item, index) => {
                var color = index < 3 ? '#ff4757' : 'var(--text-color)';
                return `<li style="color: ${color}"><a href="${item.url}" target="_blank" style="color: inherit;">${index + 1}. ${item.title}</a></li>`;
            }).join('');
        }).catch(() => { trendingList.innerHTML = '<li style="opacity: 0.6;">热搜获取失败</li>'; });
}

/* ================= 设置抽屉 ================= */
if(d.getElementById('settingsBtn')) d.getElementById('settingsBtn').onclick = function() { d.getElementById('settingsDrawer').classList.add('open'); d.getElementById('overlay').classList.add('active'); };
if(d.getElementById('closeSettings')) d.getElementById('closeSettings').onclick = d.getElementById('overlay').onclick = function() { d.getElementById('settingsDrawer').classList.remove('open'); d.getElementById('overlay').classList.remove('active'); };
d.querySelectorAll('.s-tab-btn').forEach(function(btn) {
    btn.onclick = function() {
        d.querySelectorAll('.s-tab-btn').forEach(b => b.classList.remove('active'));
        d.querySelectorAll('.settings-panel').forEach(p => p.classList.add('hidden'));
        btn.classList.add('active'); d.getElementById('panel-' + btn.dataset.stab).classList.remove('hidden');
    };
});
if(d.getElementById('uploadWallpaperBtn')) d.getElementById('uploadWallpaperBtn').onclick = function() { d.getElementById('wallpaperInput').click(); };
if(d.getElementById('wallpaperInput')) d.getElementById('wallpaperInput').onchange = function(e) {
    var file = e.target.files[0]; if (file) {
        var reader = new FileReader();
        reader.onload = function(ev) { state.wallpaper = ev.target.result; try { localStorage.setItem('wallpaper', state.wallpaper); } catch(err) {} applyTheme(); };
        reader.readAsDataURL(file);
    }
};
if(d.getElementById('resetWallpaperBtn')) d.getElementById('resetWallpaperBtn').onclick = function() { state.wallpaper = null; localStorage.removeItem('wallpaper'); applyTheme(); };
if(d.getElementById('clockSizeInput')) {
    d.getElementById('clockSizeInput').value = state.clockSize;
    d.getElementById('clockSizeInput').oninput = function(e) { state.clockSize = e.target.value; d.documentElement.style.setProperty('--clock-size', state.clockSize + 'px'); saveState(); };
}
if(state.customTextColor && d.getElementById('textColorInput')) d.getElementById('textColorInput').value = state.customTextColor;
if(d.getElementById('textColorInput')) d.getElementById('textColorInput').oninput = function(e) { state.customTextColor = e.target.value; d.documentElement.style.setProperty('--text-color', state.customTextColor); saveState(); };
if(d.getElementById('themeToggle')) d.getElementById('themeToggle').onclick = function() { state.theme = state.theme === 'light' ? 'dark' : 'light'; applyTheme(); saveState(); };
if(d.getElementById('addCategoryBtn')) d.getElementById('addCategoryBtn').onclick = function() {
    var name = d.getElementById('newCategoryInput').value.trim();
    if (name) { state.categories.push({ name: name, sites: [] }); saveState(); renderCategories(); d.getElementById('newCategoryInput').value = ''; }
};

/* ================= 天气 ================= */
var weatherContent = d.getElementById('weather-content');
if (weatherContent) {
    var cityMap = { 'Chaozhou': '潮州', 'Guangzhou': '广州', 'Shenzhen': '深圳', 'Beijing': '北京', 'Shanghai': '上海', 'Hangzhou': '杭州', 'Chengdu': '成都', 'Wuhan': '武汉' };
    if (navigator.geolocation) {
        navigator.geolocation.getCurrentPosition(
            function(position) {
                fetch('https://wttr.in/' + position.coords.latitude + ',' + position.coords.longitude + '?format=j1&lang=zh')
                    .then(res => res.json()).then(data => {
                        var current = data.current_condition[0], area = data.nearest_area[0].areaName[0].value;
                        if (cityMap[area]) area = cityMap[area]; else if (area.length <= 3 && /^[A-Za-z]+$/.test(area)) area = "当前定位";
                        var desc = current.lang_zh ? current.lang_zh[0].value : current.weatherDesc[0].value;
                        weatherContent.innerHTML = '<div style="font-size: 32px; font-weight: bold; margin-bottom: 8px;">' + area + '</div><div style="font-size: 24px;">' + current.temp_C + '°C ' + desc + '</div>';
                    }).catch(() => { weatherContent.innerText = '天气获取失败'; });
            },
            function() {
                fetch('https://wttr.in/?format=j1&lang=zh').then(res => res.json()).then(data => {
                    var current = data.current_condition[0], area = data.nearest_area[0].areaName[0].value;
                    if (cityMap[area]) area = cityMap[area]; else area = "IP定位";
                    weatherContent.innerHTML = '<div style="font-size: 32px; font-weight: bold; margin-bottom: 8px;">' + area + '</div><div style="font-size: 24px;">' + current.temp_C + '°C ' + (current.lang_zh ? current.lang_zh[0].value : '') + '</div>';
                }).catch(() => { weatherContent.innerText = '需要定位权限'; });
            }
        );
    } else { weatherContent.innerText = '不支持定位'; }
}

/* ================= IndexedDB 视频背景 ================= */
const VIDEO_DB = 'fu_newtab_db', VIDEO_STORE = 'media', VIDEO_KEY = 'bgVideo';
let currentVideoURL = null;
const bgVideo = d.getElementById('bgVideo');

function openVideoDB() {
    return new Promise((res, rej) => {
        const req = indexedDB.open(VIDEO_DB, 1);
        req.onupgradeneeded = () => {
            const db = req.result;
            if (!db.objectStoreNames.contains(VIDEO_STORE)) db.createObjectStore(VIDEO_STORE);
        };
        req.onsuccess = () => res(req.result);
        req.onerror = () => rej(req.error);
    });
}
async function saveVideoBlob(blob) {
    const db = await openVideoDB();
    return new Promise((res, rej) => {
        const tx = db.transaction(VIDEO_STORE, 'readwrite');
        tx.objectStore(VIDEO_STORE).put({ blob, updatedAt: Date.now() }, VIDEO_KEY);
        tx.oncomplete = () => { db.close(); res(); };
        tx.onerror = () => { db.close(); rej(tx.error); };
    });
}
async function getVideoRecord() {
    const db = await openVideoDB();
    return new Promise((res, rej) => {
        const tx = db.transaction(VIDEO_STORE, 'readonly');
        const rq = tx.objectStore(VIDEO_STORE).get(VIDEO_KEY);
        rq.onsuccess = () => { db.close(); res(rq.result || null); };
        rq.onerror = () => { db.close(); rej(rq.error); };
    });
}
async function deleteVideoBlob() {
    const db = await openVideoDB();
    return new Promise((res, rej) => {
        const tx = db.transaction(VIDEO_STORE, 'readwrite');
        tx.objectStore(VIDEO_STORE).delete(VIDEO_KEY);
        tx.oncomplete = () => { db.close(); res(); };
        tx.onerror = () => { db.close(); rej(tx.error); };
    });
}

function mountVideo(blob) {
    if (currentVideoURL) URL.revokeObjectURL(currentVideoURL);
    currentVideoURL = URL.createObjectURL(blob);
    bgVideo.src = currentVideoURL;
    bgVideo.load();
    bgVideo.play().catch(()=>{});
    bgVideo.classList.add('active'); // ✅ 显示视频
    d.body.classList.add('has-video-bg');
    d.body.style.backgroundImage = 'none';
}

function unmountVideo() {
    if (currentVideoURL) { URL.revokeObjectURL(currentVideoURL); currentVideoURL = null; }
    bgVideo.removeAttribute('src'); 
    bgVideo.load();
    bgVideo.classList.remove('active'); // ✅ 隐藏视频
    d.body.classList.remove('has-video-bg');
    applyTheme(); // ✅ 恢复壁纸/渐变
}

(async function restoreVideoBg(){
    try { 
        const rec = await getVideoRecord(); 
        if (rec && rec.blob) mountVideo(rec.blob); 
    } catch(e) {}
})();

const uploadVideoBtn = d.getElementById('uploadVideoBtn'), videoInput = d.getElementById('videoInput');
if (uploadVideoBtn && videoInput) {
    uploadVideoBtn.onclick = () => videoInput.click();
    videoInput.onchange = async (e) => {
        const file = e.target.files[0];
        if (!file) return;
        if (!/video\/(mp4|webm)/.test(file.type)) { alert('请选择 MP4 或 WebM 视频'); return; }
        await saveVideoBlob(file); 
        mountVideo(file);
        videoInput.value = '';
    };
}
if (d.getElementById('clearVideoBtn')) {
    d.getElementById('clearVideoBtn').onclick = async () => { 
        await deleteVideoBlob(); 
        unmountVideo(); 
    };
}

// 用户首次点击补播（浏览器自动播放策略）
d.addEventListener('click', function once(){
    if (bgVideo && bgVideo.paused && bgVideo.src) bgVideo.play().catch(()=>{});
}, { once: true });