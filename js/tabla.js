/**
 * tabla.js  — Entry Point
 * Inicializa el juego coordinando los módulos:
 *   SudokuEstado  → estado compartido
 *   SudokuLogica  → algoritmos (validación, generación, resolución)
 *   SudokuUI      → renderizado (tablero, cronómetro, modal, tiempos)
 *   SudokuAudio   → sonidos (Tone.js)
 *   SudokuEventos → event listeners (teclado, botones, header)
 */

document.addEventListener('DOMContentLoaded', () => {

    // 1. Inicializar audio
    SudokuAudio.init();

    // 2. Auto-guardar la partida al salir / cambiar de página
    //    Solo guarda si el tablero NO está completo (evitar restaurar un juego ya terminado)
    window.addEventListener('beforeunload', () => {
        if (SudokuLogica.tableroEstaCompleto()) return; // juego terminado, no guardar

        const estado = {
            sudoku:           SudokuEstado.getSudoku(),
            celdasFijas:      SudokuEstado.getCeldasFijas(),
            tiempoSegundos:   SudokuEstado.getTiempo(),
            notas:            SudokuEstado.getNotas(),
            erroresCometidos: SudokuEstado.getErrores(),
            historial:        SudokuEstado.getHistorial()
        };
        localStorage.setItem('partidaEnCurso', JSON.stringify(estado));
    });

    // 3. Vincular eventos (antes de renderizar para que los listeners existan)
    SudokuEventos.vincularTeclado();
    SudokuEventos.vincularBotonesPanel();
    SudokuEventos.vincularHeader();

    // 4. Restaurar partida guardada o generar una nueva
    const estadoGuardado = localStorage.getItem('partidaEnCurso');
    if (estadoGuardado) {
        const estado = JSON.parse(estadoGuardado);
        SudokuEstado.setSudoku(estado.sudoku);
        SudokuEstado.setCeldasFijas(estado.celdasFijas);
        SudokuEstado.setTiempo(estado.tiempoSegundos || 0);
        SudokuEstado.setNotas(estado.notas || Array.from({ length: 9 }, () => Array.from({ length: 9 }, () => [])));
        SudokuEstado.setErrores(estado.erroresCometidos || 0);
        SudokuEstado.setHistorial(estado.historial || []);
        localStorage.removeItem('partidaEnCurso'); // consumir

        // Comenzar pausado al restaurar
        SudokuEstado.setPausado(true);
        const tablero = document.getElementById('sudoku-tablero');
        if (tablero) tablero.classList.add('tablero-pausado');

        const errTxt = document.getElementById('errores-texto');
        if (errTxt) errTxt.textContent = SudokuEstado.getErrores();

        SudokuUI.renderizarTablero(SudokuEventos.seleccionarCelda);
        SudokuUI.actualizarUICronometro();
        SudokuUI.iniciarCronometro();
    } else {
        SudokuLogica.generarTableroNuevo('medio');
        SudokuUI.renderizarTablero(SudokuEventos.seleccionarCelda);
        SudokuUI.actualizarUICronometro();
        SudokuUI.iniciarCronometro();
    }

    // 5. Renderizar panel de mejores tiempos
    SudokuUI.renderizarTiempos();
});
