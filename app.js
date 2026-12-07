let allGames = [];
let currentCategory = 'all';
let currentGame = null;

// Carregar favorits guardats al navegador
let favorites = JSON.parse(localStorage.getItem('qlyxtar_favs')) || [];

const API_SOURCES = [
    'https://gamemonetize.com/feed.php?format=0&num=300',
    'https://catalog.api.gamedistribution.com/api/v2.0/rss/All/?collection=All&categories=All&tags=All&subType=all&type=all&mobile=all&rewarded=all&amount=200&page=1&format=json'
];

// --- TEMA CLAR / FOSC ---
function initTheme() {
    const savedTheme = localStorage.getItem('qlyxtar_theme');
    const toggleBtn = document.getElementById('themeToggle');
    if (savedTheme === 'dark') {
        document.body.classList.add('dark-theme');
        if (toggleBtn) toggleBtn.innerText = '☀️';
    } else {
        if (toggleBtn) toggleBtn.innerText = '🌙';
    }
}

function toggleTheme() {
    const isDark = document.body.classList.toggle('dark-theme');
    localStorage.setItem('qlyxtar_theme', isDark ? 'dark' : 'light');
    document.getElementById('themeToggle').innerText = isDark ? '☀️' : '🌙';
}

// --- CÀRREGA DE JOCS ---
async function fetchAllGames() {
    // Si ja els tenim en memòria d'aquesta sessió, els carreguem a l'instant
    const cached = sessionStorage.getItem('qlyxtar_all_games');
    if (cached) {
        allGames = JSON.parse(cached);
        return allGames;
    }

    const results = await Promise.allSettled([
        fetch(API_SOURCES[0]).then(res => res.json()),
        fetch(API_SOURCES[1]).then(res => res.json())
    ]);

    let combinedGames = [];

    if (results[0].status === 'fulfilled' && Array.isArray(results[0].value)) {
        const gmGames = results[0].value.map(g => ({
            id: 'gm_' + (g.id || g.title),
            title: g.title,
            category: g.category || 'Arcade',
            thumb: g.thumb,
            url: g.url,
            description: g.description
        }));
        combinedGames.push(...gmGames);
    }

    if (results[1].status === 'fulfilled' && Array.isArray(results[1].value)) {
        const gdGames = results[1].value.map(g => ({
            id: 'gd_' + (g.Md5 || g.Title),
            title: g.Title,
            category: (g.Category && g.Category[0]) ? g.Category[0] : 'Action',
            thumb: (g.Asset && g.Asset[0]) ? g.Asset[0] : '',
            url: g.Url,
            description: g.Description
        }));
        combinedGames.push(...gdGames);
    }

    const uniqueMap = new Map();
    combinedGames.forEach(game => {
        if (game.title && game.thumb && game.url) {
            uniqueMap.set(game.title.toLowerCase().trim(), game);
        }
    });

    allGames = Array.from(uniqueMap.values()).sort(() => Math.random() - 0.5);
    
    // Guardem una còpia a sessionStorage perquè game.html carregui al mil·lisegon
    try {
        sessionStorage.setItem('qlyxtar_all_games', JSON.stringify(allGames.slice(0, 350)));
    } catch (e) {}

    return allGames;
}

// --- CREAR TARGETA DE JOC ---
function createGameCard(game, isFeatured = false, showFavBtn = true) {
    const card = document.createElement('div');
    card.className = `game-card ${isFeatured ? 'featured' : ''}`;
    const isFav = favorites.includes(game.id);

    card.innerHTML = `
        ${showFavBtn ? `<button class="fav-card-btn" onclick="toggleFavorite(event, '${game.id}')" title="Afegir a favorits">${isFav ? '❤️' : '🤍'}</button>` : ''}
        <img src="${game.thumb}" alt="${game.title}" loading="lazy" onerror="this.src='https://via.placeholder.com/300?text=Qlyxtar'">
        <div class="game-overlay">
            <span class="game-title">${game.title}</span>
            <span class="game-cat-tag">${game.category}</span>
        </div>
    `;

    card.onclick = () => openGamePage(game);
    return card;
}

// --- OBRIR PÀGINA DEL JOC (game.html) ---
function openGamePage(game) {
    sessionStorage.setItem('qlyxtar_current_game', JSON.stringify(game));
    window.location.href = `game.html?id=${encodeURIComponent(game.id)}`;
}

// --- LÒGICA DE LA PORTADA (index.html) ---
async function initHomePage() {
    const loader = document.getElementById('loader');
    updateFavCounter();

    try {
        await fetchAllGames();
        if (allGames.length === 0) throw new Error('Cap joc');
        loader.style.display = 'none';
        document.getElementById('statsBar').style.display = 'block';
        renderHomeGrid(allGames);
    } catch (error) {
        loader.innerHTML = "⚠️ Error de connexió (CORS). Obre la web amb Live Server o puja-la a internet.";
    }
}

function renderHomeGrid(games) {
    const grid = document.getElementById('gamesGrid');
    const countSpan = document.getElementById('gamesCount');
    grid.innerHTML = '';
    countSpan.innerText = games.length;

    if (games.length === 0) {
        grid.innerHTML = '<p style="color:white; grid-column: 1/-1; text-align:center; font-size: 1.2rem; margin-top: 30px;">No s\'han trobat jocs.</p>';
        return;
    }

    games.forEach((game, index) => {
        const isFeatured = (index === 0 || index % 14 === 7);
        grid.appendChild(createGameCard(game, isFeatured, true));
    });
}

// --- LÒGICA DE LA PÀGINA DE JOC (game.html) ---
async function initGamePage() {
    await fetchAllGames();

    // Recuperem el joc seleccionat
    const savedGame = sessionStorage.getItem('qlyxtar_current_game');
    const params = new URLSearchParams(window.location.search);
    const urlId = params.get('id');

    if (savedGame) {
        currentGame = JSON.parse(savedGame);
    } else if (urlId && allGames.length > 0) {
        currentGame = allGames.find(g => g.id === urlId) || allGames[0];
    } else if (allGames.length > 0) {
        currentGame = allGames[0];
    }

    if (currentGame) {
        document.title = `${currentGame.title} - Qlyxtar`;
        document.getElementById('gameFrame').src = currentGame.url;
        document.getElementById('gameTitle').innerText = currentGame.title;
        document.getElementById('gameCategory').innerText = currentGame.category;
        document.getElementById('gameThumbSmall').src = currentGame.thumb;
        document.getElementById('gameDesc').innerText = currentGame.description || "Gaudeix jugant gratis a Qlyxtar!";
        updatePageFavBtn();
    }

    // Omplim els laterals (12 jocs a l'esquerra, 12 a la dreta) i 24 jocs més a sota
    const otherGames = allGames.filter(g => !currentGame || g.id !== currentGame.id)
                               .sort(() => Math.random() - 0.5);

    const leftContainer = document.getElementById('leftGames');
    const rightContainer = document.getElementById('rightGames');
    const bottomContainer = document.getElementById('bottomGames');

    otherGames.slice(0, 12).forEach(g => leftContainer.appendChild(createGameCard(g, false, false)));
    otherGames.slice(12, 24).forEach(g => rightContainer.appendChild(createGameCard(g, false, false)));
    otherGames.slice(24, 52).forEach((g, idx) => bottomContainer.appendChild(createGameCard(g, idx === 0, true)));
}

// --- FAVORITS ---
function toggleFavorite(event, gameId) {
    event.stopPropagation();
    const index = favorites.indexOf(gameId);
    if (index === -1) {
        favorites.push(gameId);
    } else {
        favorites.splice(index, 1);
    }
    localStorage.setItem('qlyxtar_favs', JSON.stringify(favorites));
    
    if (document.getElementById('favCount')) {
        updateFavCounter();
        filterGames();
    }
    if (document.getElementById('pageFavBtn')) {
        updatePageFavBtn();
    }
}

function togglePageFavorite() {
    if (!currentGame) return;
    toggleFavorite(new Event('click'), currentGame.id);
}

function updateFavCounter() {
    const el = document.getElementById('favCount');
    if (el) el.innerText = favorites.length;
}

function updatePageFavBtn() {
    const btn = document.getElementById('pageFavBtn');
    if (!btn || !currentGame) return;
    const isFav = favorites.includes(currentGame.id);
    btn.innerText = isFav ? '❤️ A favorits' : '🤍 Guardar a favorits';
}

// --- CERCA I FILTRES ---
function selectCategory(category, btnElement) {
    currentCategory = category;
    document.querySelectorAll('.cat-btn').forEach(btn => btn.classList.remove('active'));
    btnElement.classList.add('active');
    filterGames();
}

function filterGames() {
    const searchInput = document.getElementById('searchInput');
    if (!searchInput) return;
    const searchText = searchInput.value.toLowerCase();

    const filtered = allGames.filter(game => {
        const matchesSearch = game.title.toLowerCase().includes(searchText);
        if (currentCategory === 'favorites') {
            return matchesSearch && favorites.includes(game.id);
        }
        const matchesCat = currentCategory === 'all' || 
                           (game.category && game.category.toLowerCase().includes(currentCategory.toLowerCase()));
        return matchesSearch && matchesCat;
    });

    renderHomeGrid(filtered);
}

function resetHome() {
    const searchInput = document.getElementById('searchInput');
    if (searchInput) searchInput.value = '';
    const firstBtn = document.querySelector('.cat-btn');
    if (firstBtn) selectCategory('all', firstBtn);
}

function playRandomGame() {
    if (allGames.length === 0) return;
    const randomIndex = Math.floor(Math.random() * allGames.length);
    openGamePage(allGames[randomIndex]);
}

function toggleFullscreen() {
    const wrapper = document.getElementById('iframeWrapper');
    if (wrapper.requestFullscreen) {
        wrapper.requestFullscreen();
    } else if (wrapper.webkitRequestFullscreen) {
        wrapper.webkitRequestFullscreen();
    }
}

// --- INICI AUTOMÀTIC SEGONS LA PÀGINA ---
initTheme();
if (document.getElementById('gameFrame')) {
    initGamePage();
} else {
    initHomePage();
}