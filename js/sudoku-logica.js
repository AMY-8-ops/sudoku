/**
 * sudoku-logica.js
 * Módulo de Lógica del Juego.
 * Algoritmos de validación, resolución y generación del tablero.
 * Depende de: SudokuEstado
 */

const SudokuLogica = (() => {

    // ─── Validadores para el backtracking (requieren [i][j]=0 antes de llamar) ─

    function validarFila(i, valor) {
        const sudoku = SudokuEstado.getSudoku();
        for (let j = 0; j < 9; j++) {
            if (sudoku[i][j] === valor) return false;
        }
        return true;
    }

    function validarColumna(j, valor) {
        const sudoku = SudokuEstado.getSudoku();
        for (let i = 0; i < 9; i++) {
            if (sudoku[i][j] === valor) return false;
        }
        return true;
    }

    function inicioCuadrante(pos) {
        return Math.floor(pos / 3) * 3;
    }

    function validarCuadrante(i, j, valor) {
        const sudoku = SudokuEstado.getSudoku();
        const fi = inicioCuadrante(i);
        const fj = inicioCuadrante(j);
        for (let k = fi; k < fi + 3; k++) {
            for (let l = fj; l < fj + 3; l++) {
                if (sudoku[k][l] === valor) return false;
            }
        }
        return true;
    }

    // ─── Verificación de celda individual (para colorear errores en la UI) ──────

    /**
     * Verifica si el valor en [i][j] tiene conflicto con algún vecino.
     * NOTA: Temporalmente pone [i][j]=0 para excluirse a sí misma de la búsqueda,
     * luego restaura. Es atómica: siempre restaura antes de retornar.
     */
    function esCeldaValida(i, j) {
        const sudoku = SudokuEstado.getSudoku();
        const valor = sudoku[i][j];
        if (valor === 0) return true;          // vacía = no hay conflicto visible

        // Excluir la propia celda durante la búsqueda de duplicados
        sudoku[i][j] = 0;
        let ok;
        try {
            ok = validarFila(i, valor)
              && validarColumna(j, valor)
              && validarCuadrante(i, j, valor);
        } finally {
            sudoku[i][j] = valor;              // siempre restaurar, pase lo que pase
        }
        return ok;
    }

    // ─── Verificación de victoria — NUNCA muta el tablero ────────────────────

    /**
     * Verifica si el tablero está completo y es 100% válido.
     *
     * Estrategia: usa Sets para detectar duplicados en filas, columnas y bloques.
     * JAMÁS modifica el array del estado. Es una lectura pura.
     *
     * Retorna true solo si:
     *   • Todas las celdas están llenas (≠ 0)
     *   • Cada fila      contiene los dígitos 1-9 sin repetir
     *   • Cada columna   contiene los dígitos 1-9 sin repetir
     *   • Cada bloque 3x3 contiene los dígitos 1-9 sin repetir
     */
    function tableroEstaCompleto() {
        const sudoku = SudokuEstado.getSudoku();

        // 1. Comprobar que no hay celdas vacías
        for (let i = 0; i < 9; i++) {
            for (let j = 0; j < 9; j++) {
                if (sudoku[i][j] === 0) return false;
            }
        }

        // 2. Validar filas
        for (let i = 0; i < 9; i++) {
            const visto = new Set();
            for (let j = 0; j < 9; j++) {
                const v = sudoku[i][j];
                if (visto.has(v)) return false;
                visto.add(v);
            }
        }

        // 3. Validar columnas
        for (let j = 0; j < 9; j++) {
            const visto = new Set();
            for (let i = 0; i < 9; i++) {
                const v = sudoku[i][j];
                if (visto.has(v)) return false;
                visto.add(v);
            }
        }

        // 4. Validar los 9 bloques 3×3
        for (let br = 0; br < 3; br++) {
            for (let bc = 0; bc < 3; bc++) {
                const visto = new Set();
                for (let i = 0; i < 3; i++) {
                    for (let j = 0; j < 3; j++) {
                        const v = sudoku[br * 3 + i][bc * 3 + j];
                        if (visto.has(v)) return false;
                        visto.add(v);
                    }
                }
            }
        }

        return true;
    }

    // ─── Resolución (backtracking) ────────────────────────────────────────────

    function resolverSudoku() {
        const sudoku = SudokuEstado.getSudoku();
        for (let i = 0; i < 9; i++) {
            for (let j = 0; j < 9; j++) {
                if (sudoku[i][j] === 0) {
                    for (let valor = 1; valor <= 9; valor++) {
                        if (validarFila(i, valor) && validarColumna(j, valor) && validarCuadrante(i, j, valor)) {
                            sudoku[i][j] = valor;
                            if (resolverSudoku()) return true;
                            sudoku[i][j] = 0;
                        }
                    }
                    return false;
                }
            }
        }
        return true;
    }

    // ─── Generación ──────────────────────────────────────────────────────────

    function llenarBloqueDiagonal(filaInicio, colInicio) {
        const sudoku = SudokuEstado.getSudoku();
        const numeros = [1, 2, 3, 4, 5, 6, 7, 8, 9];
        for (let i = numeros.length - 1; i > 0; i--) {
            const j = Math.floor(Math.random() * (i + 1));
            [numeros[i], numeros[j]] = [numeros[j], numeros[i]];
        }
        let idx = 0;
        for (let i = 0; i < 3; i++) {
            for (let j = 0; j < 3; j++) {
                sudoku[filaInicio + i][colInicio + j] = numeros[idx++];
            }
        }
    }

    function generarTableroNuevo(dificultad = 'medio') {
        SudokuEstado.reiniciar();

        llenarBloqueDiagonal(0, 0);
        llenarBloqueDiagonal(3, 3);
        llenarBloqueDiagonal(6, 6);
        resolverSudoku();

        let celdasAQuitar = dificultad === 'facil' ? 30 : dificultad === 'dificil' ? 55 : 45;
        const sudoku = SudokuEstado.getSudoku();
        while (celdasAQuitar > 0) {
            const i = Math.floor(Math.random() * 9);
            const j = Math.floor(Math.random() * 9);
            if (sudoku[i][j] !== 0) {
                sudoku[i][j] = 0;
                celdasAQuitar--;
            }
        }

        for (let i = 0; i < 9; i++) {
            for (let j = 0; j < 9; j++) {
                SudokuEstado.marcarFija(i, j, sudoku[i][j] !== 0);
            }
        }
    }

    // ─── Exposición pública ───────────────────────────────────────────────────
    return {
        validarFila,
        validarColumna,
        validarCuadrante,
        esCeldaValida,
        tableroEstaCompleto,
        resolverSudoku,
        generarTableroNuevo
    };
})();
