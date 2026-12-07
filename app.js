let allGames = [];
let currentCategory = 'all';

// URL oficial del feed JSON de GameMonetize (carrega 60 jocs recents)
const FEED_URL = 'https://gamemonetize.com/feed.php?format=0&num=60';

// Jocs de reserva per si falla la connexió o es bloqueja per CORS en local
const fallbackGames = [
    {
        title: "Subway Surfers World",
        category: "Arcade",
        thumb: "https://img.gamemonetize.com/882348234/512x512.jpg",
        url: "https://html5.gamemonetize.com/demo/",
        description: "Corre i esquiva trens a tota velocitat."
    }
];

async function loadGames() {
    const loader = document.getElementById('loader');
    try {
        const response = await fetch(FEED_URL);
        if (!response.ok) throw new Error('Error carregant el feed');
        const data = await response.json();
        allGames = data;
        loader.style.display = 'none';
        renderGames(allGames);
    } catch (error) {
        console.warn("No s'ha pogut carregar l'API directa (possible bloqueig CORS en local):", error);
        loader.innerText = "Error de connexió amb GameMonetize. Revisa la consola o puja-ho a un servidor.";
    }
}

function renderGames(games) {
    const grid = document.getElementById('gamesGrid');
    grid.innerHTML = '';

    if (games.length === 0) {
        grid.innerHTML = '<p style="color:white; grid-column: 1/-1; text-align:center;">No s\'han trobat jocs amb aquesta cerca.</p>';
        return;
    }

    games.forEach((game, index) => {
        const card = document.createElement('div');
        // Fem que el 1r i el 8è joc siguin més grans com a Poki
        const isFeatured = (index === 0 || index === 7) ? 'featured' : '';
        card.className = `game-card ${isFeatured}`;
        
        card.innerHTML = `
            <img src="${game.thumb}" alt="${game.title}" loading="lazy">
            <div class="game-overlay">
                <span class="game-title">${game.title}</span>
            </div>
        `;

        card.onclick = () => openGame(game);
        grid.appendChild(card);
    });
}

function selectCategory(category, btnElement) {
    currentCategory = category;
    document.querySelectorAll('.cat-btn').forEach(btn => btn.classList.remove('active'));
    btnElement.classList.add('active');
    filterGames();
}

function filterGames() {
    const searchText = document.getElementById('searchInput').value.toLowerCase();
    
    const filtered = allGames.filter(game => {
        const matchesSearch = game.title.toLowerCase().includes(searchText);
        const matchesCat = currentCategory === 'all' || 
                           (game.category && game.category.toLowerCase().includes(currentCategory.toLowerCase()));
        return matchesSearch && matchesCat;
    });

    renderGames(filtered);
}

function resetHome() {
    document.getElementById('searchInput').value = '';
    const firstBtn = document.querySelector('.cat-btn');
    selectCategory('all', firstBtn);
}

function openGame(game) {
    const modal = document.getElementById('gameModal');
    const frame = document.getElementById('gameFrame');
    document.getElementById('modalTitle').innerText = game.title;
    document.getElementById('modalDesc').innerText = game.description || "Gaudeix jugant gratis a Qlyxtar!";
    
    frame.src = game.url;
    modal.style.display = 'flex';
}

function closeGame() {
    const modal = document.getElementById('gameModal');
    const frame = document.getElementById('gameFrame');
    frame.src = ''; // Atura el so del joc en tancar
    modal.style.display = 'none';
}

function toggleFullscreen() {
    const wrapper = document.getElementById('iframeWrapper');
    if (wrapper.requestFullscreen) {
        wrapper.requestFullscreen();
    } else if (wrapper.webkitRequestFullscreen) {
        wrapper.webkitRequestFullscreen();
    }
}

// Iniciar càrrega
loadGames();