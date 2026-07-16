/**
 * sudoku-estado.js
 * Módulo de Estado del Juego.
 * Toda la lógica compartida entre módulos vive aquí.
 */

const SudokuEstado = (() => {

    // ─── Tablero ─────────────────────────────────────────────────────────────
    let sudoku      = Array.from({ length: 9 }, () => Array(9).fill(0));
    let celdasFijas = Array.from({ length: 9 }, () => Array(9).fill(false));
    let notas       = Array.from({ length: 9 }, () => Array.from({ length: 9 }, () => []));

    // ─── Historial / Errores ─────────────────────────────────────────────────
    let historial        = [];
    let erroresCometidos = 0;
    let resueltoConBoton = false;

    // ─── Cronómetro / Pausa ──────────────────────────────────────────────────
    let tiempoSegundos      = 0;
    let intervaloCronometro = null;
    let juegoPausado        = false;

    // ─── Celda seleccionada (nodo DOM) ───────────────────────────────────────
    let celdaSeleccionada = null;

    // ─── Récords ─────────────────────────────────────────────────────────────
    let mejoresTiempos = JSON.parse(localStorage.getItem('mejoresTiemposSudoku')) || [];

    // ─── Audio / Modos ───────────────────────────────────────────────────────
    let juegoMuteado = false;
    let modoNotas    = false;

    return {
        /* ── Tablero ── */
        getSudoku:         ()       => sudoku,
        setSudoku:         (v)      => { sudoku = v; },
        getCelda:          (i, j)   => sudoku[i][j],
        setCelda:          (i, j, v)=> { sudoku[i][j] = v; },

        /* ── Celdas fijas ── */
        getCeldasFijas:    ()       => celdasFijas,
        setCeldasFijas:    (v)      => { celdasFijas = v; },
        esFija:            (i, j)   => celdasFijas[i][j],
        marcarFija:        (i, j, v)=> { celdasFijas[i][j] = v; },

        /* ── Notas ── */
        getNotas:          ()       => notas,
        setNotas:          (v)      => { notas = v; },
        getNotasCelda:     (i, j)   => notas[i][j],

        /* ── Historial ── */
        getHistorial:      ()       => historial,
        setHistorial:      (v)      => { historial = v; },
        pushHistorial:     (e)      => historial.push(e),
        popHistorial:      ()       => historial.pop(),

        /* ── Errores ── */
        getErrores:        ()       => erroresCometidos,
        setErrores:        (v)      => { erroresCometidos = v; },
        incErrores:        ()       => { erroresCometidos++; },

        /* ── Boton resolver ── */
        getResueltoConBoton: ()     => resueltoConBoton,
        setResueltoConBoton: (v)    => { resueltoConBoton = v; },

        /* ── Cronómetro ── */
        getTiempo:         ()       => tiempoSegundos,
        setTiempo:         (v)      => { tiempoSegundos = v; },
        incTiempo:         ()       => { tiempoSegundos++; },
        getIntervalo:      ()       => intervaloCronometro,
        setIntervalo:      (v)      => { intervaloCronometro = v; },

        /* ── Pausa ── */
        isPausado:         ()       => juegoPausado,
        setPausado:        (v)      => { juegoPausado = v; },

        /* ── Celda seleccionada ── */
        getCeldaSeleccionada:  ()   => celdaSeleccionada,
        setCeldaSeleccionada:  (v)  => { celdaSeleccionada = v; },

        /* ── Récords ── */
        getMejoresTiempos: ()       => mejoresTiempos,
        setMejoresTiempos: (v)      => { mejoresTiempos = v; },
        guardarMejoresTiempos: ()   => {
            localStorage.setItem('mejoresTiemposSudoku', JSON.stringify(mejoresTiempos));
        },

        /* ── Audio ── */
        isMuteado:         ()       => juegoMuteado,
        setMuteado:        (v)      => { juegoMuteado = v; },

        /* ── Modo notas ── */
        getModoNotas:      ()       => modoNotas,
        setModoNotas:      (v)      => { modoNotas = v; },

        /* ── Reiniciar estado para nueva partida ── */
        reiniciar() {
            tiempoSegundos   = 0;
            juegoPausado     = false;
            erroresCometidos = 0;
            historial        = [];
            resueltoConBoton = false;
            modoNotas        = false;
            sudoku       = Array.from({ length: 9 }, () => Array(9).fill(0));
            celdasFijas  = Array.from({ length: 9 }, () => Array(9).fill(false));
            notas        = Array.from({ length: 9 }, () => Array.from({ length: 9 }, () => []));
            celdaSeleccionada = null;
        }
    };
})();
