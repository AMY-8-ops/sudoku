const { app, BrowserWindow } = require('electron');
const path = require('path');

function createWindow() {
    const mainWindow = new BrowserWindow({
        width: 1000,
        height: 800,
        minWidth: 800,
        minHeight: 600,
        backgroundColor: '#1E1E47', // Fondo para evitar destellos blancos
        autoHideMenuBar: true, // Ocultar el menú de Windows (Archivo, Editar...)
        webPreferences: {
            nodeIntegration: false,
            contextIsolation: true
        }
    });

    // Cargar el index.html principal del juego
    mainWindow.loadFile('index.html');
}

app.whenReady().then(() => {
    createWindow();

    app.on('activate', function () {
        if (BrowserWindow.getAllWindows().length === 0) createWindow();
    });
});

app.on('window-all-closed', function () {
    if (process.platform !== 'darwin') app.quit();
});
