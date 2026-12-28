const { ipcRenderer } = require('electron');

interface Game {
  id?: number;
  title: string;
  executable_path: string;
  cover_image: string;
  arguments?: string;
  category?: 'PC' | 'EMULATOR';
}

let allGames: Game[] = [];
let activeCategoryFilter: 'ALL' | 'PC' | 'EMULATOR' = 'ALL';

const modal = document.getElementById('modal-add') as HTMLDialogElement;
const formGame = document.getElementById('form-game') as HTMLFormElement;

async function loadGames() {
  try {
    allGames = await ipcRenderer.invoke('get-games');
    applyFilters();
  } catch (error) {
    console.error('Erro ao carregar jogos:', error);
  }
}

function applyFilters() {
  const searchInput = document.getElementById('search-input') as HTMLInputElement;
  const query = searchInput ? searchInput.value.toLowerCase().trim() : '';

  const filtered = allGames.filter(game => {
    const matchesCategory = activeCategoryFilter === 'ALL' || (game.category || 'PC') === activeCategoryFilter;
    const matchesSearch = game.title.toLowerCase().includes(query);
    return matchesCategory && matchesSearch;
  });

  renderGrid(filtered);
}

function renderGrid(games: Game[]) {
  const grid = document.getElementById('game-grid')!;
  grid.innerHTML = '';

  if (!games || games.length === 0) {
    grid.innerHTML = `
      <div style="grid-column: 1/-1; padding: 40px 0; text-align: center; color: var(--text-muted);">
        <i class="fa-solid fa-gamepad" style="font-size: 3rem; margin-bottom: 16px; opacity: 0.5;"></i>
        <p style="font-size: 1.1rem;">Nenhum jogo encontrado.</p>
      </div>
    `;
    return;
  }

  games.forEach(game => {
    const card = document.createElement('div');
    card.className = 'game-card';

    const fallbackImage = 'https://via.placeholder.com/460x215/1b2838/8f98a0?text=Sem+Capa';
    let coverUrl = game.cover_image || fallbackImage;
    if (coverUrl.includes(':\\') || coverUrl.startsWith('/')) {
      coverUrl = `file:///${coverUrl.replace(/\\/g, '/')}`;
    }

    card.innerHTML = `
      <button class="btn-delete" data-id="${game.id}" title="Excluir da Biblioteca">
        <i class="fa-solid fa-trash-can"></i>
      </button>
      <div class="cover-wrapper">
        <img src="${coverUrl}" alt="${game.title}" class="cover-img" onerror="this.src='${fallbackImage}'" />
        <div class="card-overlay">
          <div class="game-title">${game.title}</div>
          <button class="btn-play" data-path="${encodeURIComponent(game.executable_path)}" data-args="${encodeURIComponent(game.arguments || '')}">
            <i class="fa-solid fa-play"></i> JOGAR
          </button>
        </div>
      </div>
    `;
    grid.appendChild(card);
  });

  // Evento JOGAR
  document.querySelectorAll('.btn-play').forEach(btn => {
    btn.addEventListener('click', (e) => {
      const target = e.currentTarget as HTMLButtonElement;
      const path = decodeURIComponent(target.getAttribute('data-path') || '');
      const args = decodeURIComponent(target.getAttribute('data-args') || '');
      ipcRenderer.send('launch-game', { path, args });
    });
  });

  // Evento EXCLUIR
  document.querySelectorAll('.btn-delete').forEach(btn => {
    btn.addEventListener('click', async (e) => {
      e.stopPropagation();
      const target = e.currentTarget as HTMLButtonElement;
      const id = Number(target.getAttribute('data-id'));

      if (confirm('Deseja realmente remover este jogo da biblioteca?')) {
        await ipcRenderer.invoke('delete-game', id);
        loadGames();
      }
    });
  });
}

// Controle de Modal Fluido
function openModal() {
  if (!modal) return;
  modal.showModal();
  requestAnimationFrame(() => {
    modal.style.opacity = '1';
    modal.style.transform = 'scale(1) translateY(0)';
  });
}

function closeModalWithAnimation() {
  if (!modal || !modal.open) return;
  modal.style.opacity = '0';
  modal.style.transform = 'scale(0.92) translateY(12px)';

  setTimeout(() => {
    modal.close();
  }, 220);
}

// Listeners dos Filtros
document.querySelectorAll('.nav-item').forEach(item => {
  item.addEventListener('click', (e) => {
    e.preventDefault();
    document.querySelectorAll('.nav-item').forEach(nav => nav.classList.remove('active'));

    const target = e.currentTarget as HTMLElement;
    target.classList.add('active');

    activeCategoryFilter = (target.getAttribute('data-filter') as any) || 'ALL';

    const titleElem = document.getElementById('section-category-title');
    if (titleElem) {
      if (activeCategoryFilter === 'PC') titleElem.textContent = 'PC Games';
      else if (activeCategoryFilter === 'EMULATOR') titleElem.textContent = 'Emuladores';
      else titleElem.textContent = 'Todos os Jogos';
    }

    applyFilters();
  });
});

document.getElementById('search-input')?.addEventListener('input', () => applyFilters());

document.getElementById('btn-add')?.addEventListener('click', () => openModal());
document.getElementById('btn-modal-close')?.addEventListener('click', () => closeModalWithAnimation());
document.getElementById('btn-modal-cancel')?.addEventListener('click', () => closeModalWithAnimation());

// Seletores Nativos de Arquivo
document.getElementById('btn-browse-exe')?.addEventListener('click', async () => {
  const filePath = await ipcRenderer.invoke('select-file', [
    { name: 'Executáveis', extensions: ['exe', 'bat', 'cmd', 'lnk'] }
  ]);
  if (filePath) (document.getElementById('executable_path') as HTMLInputElement).value = filePath;
});

document.getElementById('btn-browse-cover')?.addEventListener('click', async () => {
  const filePath = await ipcRenderer.invoke('select-file', [
    { name: 'Imagens', extensions: ['png', 'jpg', 'jpeg', 'webp'] }
  ]);
  if (filePath) (document.getElementById('cover_image') as HTMLInputElement).value = filePath;
});

document.getElementById('btn-browse-rom')?.addEventListener('click', async () => {
  const filePath = await ipcRenderer.invoke('select-file', [
    { name: 'Todos os Arquivos', extensions: ['*'] }
  ]);
  if (filePath) (document.getElementById('arguments') as HTMLInputElement).value = filePath;
});

// Formulário de Cadastro
formGame?.addEventListener('submit', async (e) => {
  e.preventDefault();

  const gameData: Game = {
    title: (document.getElementById('title') as HTMLInputElement).value,
    category: (document.getElementById('category') as HTMLSelectElement).value as 'PC' | 'EMULATOR',
    executable_path: (document.getElementById('executable_path') as HTMLInputElement).value,
    cover_image: (document.getElementById('cover_image') as HTMLInputElement).value,
    arguments: (document.getElementById('arguments') as HTMLInputElement).value
  };

  await ipcRenderer.invoke('add-game', gameData);
  formGame.reset();
  closeModalWithAnimation();
  loadGames();
});

loadGames();