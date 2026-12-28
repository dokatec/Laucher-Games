import { spawn } from 'child_process';
import path from 'path';

export function launchGame(executablePath: string, launchArgs: string = '') {
    const argsArray = launchArgs ? launchArgs.split(' ') : [];

    // Suporte a emuladores: se o caminho for uma ROM, passa como argumento para o executável
    const child = spawn(executablePath, argsArray, {
        detached: true,
        stdio: 'ignore',
        cwd: path.dirname(executablePath)
    });

    child.unref(); // Permite que o launcher continue rodando independente do jogo
}