import { app, BrowserWindow, ipcMain, dialog } from 'electron';
import path from 'path';
import { getGames, addGame, deleteGame, Game } from './db';
import { launchGame } from './launcher';

let mainWindow: BrowserWindow | null;

function createWindow() {
    mainWindow = new BrowserWindow({
        width: 1280,
        height: 720,
        backgroundColor: '#101214',
        webPreferences: {
            nodeIntegration: true,
            contextIsolation: false
        }
    });

    mainWindow.loadFile(path.join(__dirname, '../renderer/index.html'));
}
app.commandLine.appendSwitch('ignore-certificate-errors');
app.whenReady().then(createWindow);

// IPC Handlers para o SQLite
ipcMain.handle('get-games', () => getGames());
ipcMain.handle('add-game', (_, game: Game) => addGame(game));
ipcMain.handle('delete-game', (_, id: number) => deleteGame(id));

ipcMain.on('launch-game', (_, { path, args }: { path: string; args: string }) => {
    launchGame(path, args);
});

// Selector de arquivo nativo do SO
ipcMain.handle('select-file', async (_, filters) => {
    if (!mainWindow) return null;
    const result = await dialog.showOpenDialog(mainWindow, {
        properties: ['openFile'],
        filters: filters || [{ name: 'Executáveis', extensions: ['exe', 'bat', 'cmd', 'lnk'] }]
    });
    return result.canceled ? null : result.filePaths[0];
});