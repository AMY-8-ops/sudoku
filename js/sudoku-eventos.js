/**
 * sudoku-eventos.js
 * Módulo de Eventos.
 * Maneja todos los event listeners: teclado, botones del panel y header.
 * Depende de: SudokuEstado, SudokuLogica, SudokuUI, SudokuAudio
 */

const SudokuEventos = (() => {

    // ─── Selección de celda ───────────────────────────────────────────────────

    function seleccionarCelda(celda) {
        if (SudokuEstado.isPausado()) return;

        document.querySelectorAll('.celda').forEach(c => c.classList.remove('seleccionada'));

        SudokuEstado.setCeldaSeleccionada(celda);
        celda.classList.add('seleccionada');
        celda.classList.add('animar-click');
        setTimeout(() => celda.classList.remove('animar-click'), 150);

        SudokuAudio.reproducirSonido('click');
        SudokuUI.actualizarResaltados();
    }

    // ─── Victoria ─────────────────────────────────────────────────────────────

    function manejarVictoria() {
        SudokuEstado.setPausado(true);
        SudokuUI.detenerCronometro();
        SudokuAudio.reproducirSonido('victoria');

        // Deshabilitar botón de pausa
        const btnPausa = document.getElementById('btn-pausar-reanudar-header');
        if (btnPausa) btnPausa.disabled = true;

        // Calcular si es nuevo récord (solo si no fue con el botón resolver)
        let esNuevoRecord = false;
        if (!SudokuEstado.getResueltoConBoton()) {
            const tiempoActual    = SudokuEstado.getTiempo();
            const mejoresTiempos  = SudokuEstado.getMejoresTiempos();
            const peorTiempo      = mejoresTiempos.length < 5 ? Infinity : mejoresTiempos[mejoresTiempos.length - 1];

            if (tiempoActual < peorTiempo || mejoresTiempos.length < 5) {
                esNuevoRecord = true;
            }

            mejoresTiempos.push(tiempoActual);
            mejoresTiempos.sort((a, b) => a - b);
            if (mejoresTiempos.length > 5) mejoresTiempos.pop();
            SudokuEstado.setMejoresTiempos(mejoresTiempos);
            SudokuEstado.guardarMejoresTiempos();
            SudokuUI.renderizarTiempos();
        }

        // Leer tiempo formateado del cronómetro
        const cronoUI = document.getElementById('cronometro');
        const tiempoTexto = cronoUI ? cronoUI.textContent : '00:00';

        SudokuUI.mostrarModalVictoria(tiempoTexto, esNuevoRecord, () => {
            const btnNivel   = document.getElementById('btn-nivel');
            const dificultad = btnNivel ? btnNivel.dataset.nivel : 'medio';
            iniciarNuevaPartida(dificultad);
        });
    }

    // ─── Nueva partida ────────────────────────────────────────────────────────

    function iniciarNuevaPartida(dificultad = 'medio') {
        SudokuLogica.generarTableroNuevo(dificultad);
        SudokuUI.renderizarTablero(seleccionarCelda);
        SudokuUI.actualizarUICronometro();
        SudokuUI.iniciarCronometro();
        SudokuUI.renderizarTiempos();

        // Restaurar botón de notas
        const btnNotas = document.getElementById('btn-notas');
        if (btnNotas) {
            btnNotas.classList.remove('activo');
            btnNotas.textContent = 'Notas (Off)';
        }

        // Restaurar tablero (quitar blur si estaba pausado)
        const tablero = document.getElementById('sudoku-tablero');
        if (tablero) tablero.classList.remove('tablero-pausado');

        // Restaurar iconos pausa
        const btnPausa = document.getElementById('btn-pausar-reanudar-header');
        if (btnPausa) {
            const iconoPausa = btnPausa.querySelector('.icono-pausa');
            const iconoPlay  = btnPausa.querySelector('.icono-play');
            if (iconoPausa) iconoPausa.style.display = 'block';
            if (iconoPlay)  iconoPlay.style.display  = 'none';
        }

        // Actualizar contador de errores
        const errTxt = document.getElementById('errores-texto');
        if (errTxt) errTxt.textContent = '0';
    }

    // ─── Teclado ─────────────────────────────────────────────────────────────

    function vincularTeclado() {
        document.addEventListener('keydown', (e) => {
            if (SudokuEstado.isPausado()) return;

            const celdaSeleccionada = SudokuEstado.getCeldaSeleccionada();
            if (!celdaSeleccionada) return;

            let i = parseInt(celdaSeleccionada.dataset.fila);
            let j = parseInt(celdaSeleccionada.dataset.col);

            // ── Movimiento con flechas / WASD ──────────────────────────────
            let moved = false;
            if (e.key === 'ArrowUp'    || e.key === 'w' || e.key === 'W') { i = Math.max(0, i - 1); moved = true; }
            else if (e.key === 'ArrowDown'  || e.key === 's' || e.key === 'S') { i = Math.min(8, i + 1); moved = true; }
            else if (e.key === 'ArrowLeft'  || e.key === 'a' || e.key === 'A') { j = Math.max(0, j - 1); moved = true; }
            else if (e.key === 'ArrowRight' || e.key === 'd' || e.key === 'D') { j = Math.min(8, j + 1); moved = true; }

            if (moved) {
                e.preventDefault();
                const nuevaCelda = document.querySelector(`.celda[data-fila="${i}"][data-col="${j}"]`);
                if (nuevaCelda) seleccionarCelda(nuevaCelda);
                return;
            }

            // ── No modificar celdas fijas ──────────────────────────────────
            if (SudokuEstado.esFija(i, j)) return;

            const filaReal = parseInt(celdaSeleccionada.dataset.fila);
            const colReal  = parseInt(celdaSeleccionada.dataset.col);

            // ── Ingresar número ────────────────────────────────────────────
            if (e.key >= '1' && e.key <= '9') {
                const valor = parseInt(e.key);

                if (SudokuEstado.getModoNotas()) {
                    // Modo notas
                    const notasCelda = SudokuEstado.getNotasCelda(filaReal, colReal);
                    const index = notasCelda.indexOf(valor);
                    if (index !== -1) {
                        notasCelda.splice(index, 1);
                        SudokuEstado.pushHistorial({ tipo: 'nota', i: filaReal, j: colReal, valor, added: false });
                    } else {
                        notasCelda.push(valor);
                        SudokuEstado.pushHistorial({ tipo: 'nota', i: filaReal, j: colReal, valor, added: true });
                    }
                    SudokuAudio.reproducirSonido('click');
                    SudokuUI.actualizarUI();
                } else {
                    // Modo normal
                    const valorAntiguo = SudokuEstado.getCelda(filaReal, colReal);
                    SudokuEstado.setCelda(filaReal, colReal, valor);
                    SudokuEstado.pushHistorial({ tipo: 'ingreso', i: filaReal, j: colReal, valorAntiguo, valorNuevo: valor });

                    // Sonido según validez
                    const esValido = SudokuLogica.esCeldaValida(filaReal, colReal);
                    if (esValido) {
                        SudokuAudio.reproducirSonido('ingreso');
                    } else {
                        SudokuAudio.reproducirSonido('error');
                        SudokuEstado.incErrores();
                        const errTxt = document.getElementById('errores-texto');
                        if (errTxt) errTxt.textContent = SudokuEstado.getErrores();
                    }

                    SudokuUI.actualizarUI();
                    SudokuUI.reverificarTodasLasCeldas();

                    // ── Verificar victoria ─────────────────────────────────
                    if (SudokuLogica.tableroEstaCompleto()) {
                        manejarVictoria();
                    }
                }
            }

            // ── Borrar celda ───────────────────────────────────────────────
            else if (e.key === 'Backspace' || e.key === 'Delete') {
                const fi = parseInt(celdaSeleccionada.dataset.fila);
                const fj = parseInt(celdaSeleccionada.dataset.col);
                const valActual = SudokuEstado.getCelda(fi, fj);
                const notasCelda = SudokuEstado.getNotasCelda(fi, fj);

                if (valActual !== 0) {
                    SudokuEstado.pushHistorial({ tipo: 'ingreso', i: fi, j: fj, valorAntiguo: valActual, valorNuevo: 0 });
                    SudokuEstado.setCelda(fi, fj, 0);
                } else if (notasCelda && notasCelda.length > 0) {
                    SudokuEstado.pushHistorial({ tipo: 'limpiar_notas', i: fi, j: fj, notasAnteriores: [...notasCelda] });
                    SudokuEstado.getNotas()[fi][fj] = [];
                }

                SudokuUI.actualizarUI();
                celdaSeleccionada.classList.remove('error');
                SudokuUI.reverificarTodasLasCeldas();
            }
        });
    }

    // ─── Botones del panel ────────────────────────────────────────────────────

    function vincularBotonesPanel() {
        // Notas
        const btnNotas = document.getElementById('btn-notas');
        if (btnNotas) {
            btnNotas.addEventListener('click', () => {
                const nuevoModo = !SudokuEstado.getModoNotas();
                SudokuEstado.setModoNotas(nuevoModo);
                btnNotas.classList.toggle('activo', nuevoModo);
                btnNotas.textContent = nuevoModo ? 'Notas (On)' : 'Notas (Off)';
            });
        }

        // Deshacer
        const btnDeshacer = document.getElementById('btn-deshacer');
        if (btnDeshacer) {
            btnDeshacer.addEventListener('click', () => {
                if (SudokuEstado.isPausado()) return;
                const historial = SudokuEstado.getHistorial();
                if (historial.length === 0) return;

                const lastAction = SudokuEstado.popHistorial();
                const { i, j } = lastAction;

                if (lastAction.tipo === 'ingreso') {
                    SudokuEstado.setCelda(i, j, lastAction.valorAntiguo);
                } else if (lastAction.tipo === 'nota') {
                    const notasCelda = SudokuEstado.getNotasCelda(i, j);
                    if (lastAction.added) {
                        const idx = notasCelda.indexOf(lastAction.valor);
                        if (idx !== -1) notasCelda.splice(idx, 1);
                    } else {
                        notasCelda.push(lastAction.valor);
                    }
                } else if (lastAction.tipo === 'limpiar_notas') {
                    SudokuEstado.getNotas()[i][j] = lastAction.notasAnteriores;
                }

                SudokuUI.actualizarUI();
                SudokuUI.reverificarTodasLasCeldas();
            });
        }

        // Borrar
        const btnBorrar = document.getElementById('btn-borrar');
        if (btnBorrar) {
            btnBorrar.addEventListener('click', () => {
                if (SudokuEstado.isPausado()) return;
                const celdaSeleccionada = SudokuEstado.getCeldaSeleccionada();
                if (!celdaSeleccionada) return;

                const i = parseInt(celdaSeleccionada.dataset.fila);
                const j = parseInt(celdaSeleccionada.dataset.col);
                if (SudokuEstado.esFija(i, j)) return;

                const valActual  = SudokuEstado.getCelda(i, j);
                const notasCelda = SudokuEstado.getNotasCelda(i, j);

                if (valActual !== 0) {
                    SudokuEstado.pushHistorial({ tipo: 'ingreso', i, j, valorAntiguo: valActual, valorNuevo: 0 });
                    SudokuEstado.setCelda(i, j, 0);
                } else if (notasCelda && notasCelda.length > 0) {
                    SudokuEstado.pushHistorial({ tipo: 'limpiar_notas', i, j, notasAnteriores: [...notasCelda] });
                    SudokuEstado.getNotas()[i][j] = [];
                }

                SudokuUI.actualizarUI();
                celdaSeleccionada.classList.remove('error');
                SudokuUI.reverificarTodasLasCeldas();
            });
        }

        // Resolver
        const btnResolver = document.getElementById('btn-resolver');
        if (btnResolver) {
            btnResolver.addEventListener('click', () => {
                if (SudokuEstado.isPausado()) return;
                SudokuEstado.setResueltoConBoton(true);

                // Limpiar celdas no fijas
                const sudoku      = SudokuEstado.getSudoku();
                const celdasFijas = SudokuEstado.getCeldasFijas();
                for (let i = 0; i < 9; i++) {
                    for (let j = 0; j < 9; j++) {
                        if (!celdasFijas[i][j]) sudoku[i][j] = 0;
                    }
                }

                const resuelto = SudokuLogica.resolverSudoku();
                if (resuelto) {
                    SudokuUI.actualizarUI();
                    document.querySelectorAll('.celda').forEach(c => c.classList.remove('seleccionada', 'resaltada', 'error'));
                    SudokuEstado.setCeldaSeleccionada(null);
                    SudokuEstado.setPausado(true);
                    SudokuUI.detenerCronometro();
                } else {
                    alert('Este sudoku no tiene solución.');
                }
            });
        }

        // Limpiar
        const btnLimpiar = document.getElementById('btn-limpiar');
        if (btnLimpiar) {
            btnLimpiar.addEventListener('click', () => {
                const celdasFijas = SudokuEstado.getCeldasFijas();
                for (let i = 0; i < 9; i++) {
                    for (let j = 0; j < 9; j++) {
                        if (!celdasFijas[i][j]) {
                            SudokuEstado.setCelda(i, j, 0);
                            SudokuEstado.getNotas()[i][j] = [];
                        }
                    }
                }
                SudokuEstado.setErrores(0);
                SudokuEstado.setHistorial([]);
                const errTxt = document.getElementById('errores-texto');
                if (errTxt) errTxt.textContent = '0';

                SudokuUI.actualizarUI();
                document.querySelectorAll('.celda').forEach(c => c.classList.remove('seleccionada', 'resaltada', 'error'));
                SudokuEstado.setCeldaSeleccionada(null);
            });
        }

        // Verificar
        const btnVerificar = document.getElementById('btn-verificar');
        if (btnVerificar) {
            btnVerificar.addEventListener('click', () => {
                if (SudokuEstado.isPausado()) return;

                const sudoku      = SudokuEstado.getSudoku();
                const celdasFijas = SudokuEstado.getCeldasFijas();

                // 1. ¿Hay celdas vacías?
                let hayVacias = false;
                for (let i = 0; i < 9; i++) {
                    for (let j = 0; j < 9; j++) {
                        if (!celdasFijas[i][j] && sudoku[i][j] === 0) {
                            hayVacias = true;
                            break;
                        }
                    }
                    if (hayVacias) break;
                }

                if (hayVacias) {
                    mostrarToast('incompleta', '⚠️', '¡El tablero está incompleto!');
                    return;
                }

                // 2. ¿Hay errores (celdas con conflicto)?
                SudokuUI.reverificarTodasLasCeldas();
                const celdaConError = document.querySelector('.celda.error');

                if (celdaConError) {
                    // Agitar el tablero para llamar la atención
                    const tablero = document.getElementById('sudoku-tablero');
                    if (tablero) {
                        tablero.classList.add('tablero-shake');
                        setTimeout(() => tablero.classList.remove('tablero-shake'), 500);
                    }
                    mostrarToast('error', '❌', '¡Hay errores en el tablero!');
                    return;
                }

                // 3. Tablero completo y sin errores → ¡Victoria!
                manejarVictoria();
            });
        }
    }

    // ─── Botones del header (cargados dinámicamente) ──────────────────────────

    function vincularHeader() {
        document.addEventListener('headerCargado', () => {
            SudokuUI.actualizarUICronometro();

            const tablero = document.getElementById('sudoku-tablero');

            // ── Volumen ───────────────────────────────────────────────────
            const btnVolumen = document.getElementById('btn-volumen');
            if (btnVolumen) {
                btnVolumen.addEventListener('click', () => {
                    const nuevoMute = !SudokuEstado.isMuteado();
                    SudokuEstado.setMuteado(nuevoMute);
                    btnVolumen.classList.toggle('muteado', nuevoMute);
                    if (!nuevoMute && typeof Tone !== 'undefined' && Tone.context.state !== 'running') {
                        Tone.start();
                    }
                });
            }

            // ── Pausa / Reanudar ──────────────────────────────────────────
            const btnPausa = document.getElementById('btn-pausar-reanudar-header');
            if (btnPausa) {
                const iconoPausa = btnPausa.querySelector('.icono-pausa');
                const iconoPlay  = btnPausa.querySelector('.icono-play');

                // Estado inicial
                if (SudokuEstado.isPausado()) {
                    if (iconoPausa) iconoPausa.style.display = 'none';
                    if (iconoPlay)  iconoPlay.style.display  = 'block';
                }

                btnPausa.addEventListener('click', (e) => {
                    e.preventDefault();
                    // No permitir reanudar si el juego ya terminó (pausado definitivamente)
                    // Se detecta por el hecho de que el intervalo es null y juegoPausado=true
                    const intervaloActual = SudokuEstado.getIntervalo();
                    const esPausaDefinitiva = SudokuEstado.isPausado() && intervaloActual === null;
                    if (esPausaDefinitiva) return;

                    const pausado = !SudokuEstado.isPausado();
                    SudokuEstado.setPausado(pausado);

                    if (iconoPausa) iconoPausa.style.display = pausado ? 'none'  : 'block';
                    if (iconoPlay)  iconoPlay.style.display  = pausado ? 'block' : 'none';
                    if (tablero)    tablero.classList.toggle('tablero-pausado', pausado);
                });
            }

            // ── Nivel ─────────────────────────────────────────────────────
            const btnNivel = document.getElementById('btn-nivel');
            if (btnNivel) {
                btnNivel.addEventListener('click', (e) => {
                    e.preventDefault();
                    const actual = btnNivel.dataset.nivel;
                    if (actual === 'facil')  { btnNivel.dataset.nivel = 'medio';   btnNivel.textContent = 'Nivel: Medio'; }
                    else if (actual === 'medio') { btnNivel.dataset.nivel = 'dificil'; btnNivel.textContent = 'Nivel: Difícil'; }
                    else                     { btnNivel.dataset.nivel = 'facil';   btnNivel.textContent = 'Nivel: Fácil'; }
                });
            }

            // ── Menú links ────────────────────────────────────────────────
            const links = document.querySelectorAll('.menu-desplegable a');
            links.forEach(link => {
                const text = link.textContent.trim();

                if (text === 'Nueva Partida') {
                    link.addEventListener('click', (e) => {
                        e.preventDefault();
                        const nivel      = document.getElementById('btn-nivel');
                        const dificultad = nivel ? nivel.dataset.nivel : 'medio';
                        iniciarNuevaPartida(dificultad);
                        // Cerrar menú
                        const menu          = document.getElementById('menu');
                        const hamburguesa   = document.getElementById('hamburguesa');
                        if (menu)        menu.classList.remove('activo');
                        if (hamburguesa) hamburguesa.classList.remove('activo');
                    });
                }

                if (text === 'Imprimir') {
                    link.addEventListener('click', (e) => {
                        e.preventDefault();
                        window.print();
                    });
                }
            });

            // ── Guardar ───────────────────────────────────────────────────
            const btnGuardar = document.getElementById('btn-guardar');
            if (btnGuardar) {
                SudokuUI.actualizarTextoGuardar(btnGuardar);
                btnGuardar.addEventListener('click', (e) => {
                    e.preventDefault();
                    const guardados = JSON.parse(localStorage.getItem('sudokusGuardados') || '[]');
                    if (guardados.length >= 8) {
                        alert('Ya has guardado el máximo de 8 sudokus. Ve a la colección para imprimirlos o limpiarlos.');
                        return;
                    }
                    // Guardar solo la matriz de celdas fijas
                    const matriz      = Array.from({ length: 9 }, () => Array(9).fill(0));
                    const celdasFijas = SudokuEstado.getCeldasFijas();
                    for (let i = 0; i < 9; i++) {
                        for (let j = 0; j < 9; j++) {
                            if (celdasFijas[i][j]) matriz[i][j] = SudokuEstado.getCelda(i, j);
                        }
                    }
                    guardados.push(matriz);
                    localStorage.setItem('sudokusGuardados', JSON.stringify(guardados));
                    SudokuUI.actualizarTextoGuardar(btnGuardar);
                });
            }
        });
    }

    // ─── Helper: Toast de verificación ────────────────────────────────────────

    let _toastTimer = null; // prevenir solapamiento de toasts

    /**
     * Muestra brevemente un toast con el resultado de verificar.
     * @param {'exito'|'error'|'incompleta'} tipo  — clase CSS de color
     * @param {string} icono  — emoji
     * @param {string} texto  — mensaje a mostrar
     */
    function mostrarToast(tipo, icono, texto) {
        const el      = document.getElementById('notif-verificar');
        const elIcono = document.getElementById('notif-icono');
        const elTexto = document.getElementById('notif-texto');
        if (!el) return;

        // Limpiar timer anterior si había un toast visible
        if (_toastTimer) {
            clearTimeout(_toastTimer);
            _toastTimer = null;
            el.classList.add('notif-oculta');
            el.classList.remove('notif-exito', 'notif-error', 'notif-incompleta', 'notif-saliendo');
        }

        // Configurar contenido y tipo
        if (elIcono) elIcono.textContent = icono;
        if (elTexto) elTexto.textContent = texto;
        el.className = `notif-verificar notif-${tipo}`;  // muestra + anima entrada

        // Auto-ocultar con animación de salida
        _toastTimer = setTimeout(() => {
            el.classList.add('notif-saliendo');
            setTimeout(() => {
                el.classList.add('notif-oculta');
                el.classList.remove('notif-saliendo');
                _toastTimer = null;
            }, 320);
        }, 2800);
    }

    // ─── Exposición pública ───────────────────────────────────────────────────
    return {
        seleccionarCelda,
        iniciarNuevaPartida,
        vincularTeclado,
        vincularBotonesPanel,
        vincularHeader
    };
})();
