/**
 * sudoku-ui.js
 * Módulo de Interfaz de Usuario.
 * Renderizado del tablero, cronómetro, panel de tiempos y modal de victoria.
 * Depende de: SudokuEstado, SudokuLogica
 */

const SudokuUI = (() => {

    // ─── Cronómetro ──────────────────────────────────────────────────────────

    function iniciarCronometro() {
        const intervaloActual = SudokuEstado.getIntervalo();
        if (intervaloActual) clearInterval(intervaloActual);

        const nuevoIntervalo = setInterval(() => {
            if (!SudokuEstado.isPausado()) {
                SudokuEstado.incTiempo();
                actualizarUICronometro();
            }
        }, 1000);

        SudokuEstado.setIntervalo(nuevoIntervalo);
    }

    function detenerCronometro() {
        const intervalo = SudokuEstado.getIntervalo();
        if (intervalo) {
            clearInterval(intervalo);
            SudokuEstado.setIntervalo(null);
        }
    }

    function actualizarUICronometro() {
        const cronoUI = document.getElementById('cronometro');
        if (!cronoUI) return;
        const t = SudokuEstado.getTiempo();
        const m = Math.floor(t / 60).toString().padStart(2, '0');
        const s = (t % 60).toString().padStart(2, '0');
        cronoUI.textContent = `${m}:${s}`;
    }

    // ─── Renderizado del tablero ──────────────────────────────────────────────

    function construirNotasHTML(i, j) {
        const notasCelda = SudokuEstado.getNotasCelda(i, j);
        let html = '<div class="notas-grid">';
        for (let n = 1; n <= 9; n++) {
            html += notasCelda.includes(n)
                ? `<div class="nota-item">${n}</div>`
                : `<div class="nota-item"></div>`;
        }
        return html + '</div>';
    }

    function renderizarTablero(onCeldaClick) {
        const tablero = document.getElementById('sudoku-tablero');
        if (!tablero) return;
        tablero.innerHTML = '';
        SudokuEstado.setCeldaSeleccionada(null);

        for (let i = 0; i < 9; i++) {
            for (let j = 0; j < 9; j++) {
                const celda = document.createElement('div');
                celda.classList.add('celda');
                celda.dataset.fila = i;
                celda.dataset.col  = j;

                if (j === 2 || j === 5) celda.classList.add('borde-derecha');
                if (i === 2 || i === 5) celda.classList.add('borde-abajo');

                const valor = SudokuEstado.getCelda(i, j);
                if (valor !== 0) {
                    celda.textContent = valor;
                    if (SudokuEstado.esFija(i, j)) celda.classList.add('fija');
                } else {
                    const notasCelda = SudokuEstado.getNotasCelda(i, j);
                    if (notasCelda && notasCelda.length > 0) {
                        celda.innerHTML = construirNotasHTML(i, j);
                    }
                }

                celda.addEventListener('click', () => onCeldaClick(celda));
                tablero.appendChild(celda);
            }
        }
    }

    function actualizarUI() {
        const celdas = document.querySelectorAll('.celda');
        celdas.forEach(celda => {
            const i = parseInt(celda.dataset.fila);
            const j = parseInt(celda.dataset.col);
            const valor = SudokuEstado.getCelda(i, j);

            if (valor !== 0) {
                celda.textContent = valor;
            } else {
                const notasCelda = SudokuEstado.getNotasCelda(i, j);
                if (notasCelda && notasCelda.length > 0) {
                    celda.innerHTML = construirNotasHTML(i, j);
                } else {
                    celda.textContent = '';
                }
            }

            verificarCeldaUI(celda, i, j);
        });

        const celdaSeleccionada = SudokuEstado.getCeldaSeleccionada();
        if (celdaSeleccionada) actualizarResaltados();
    }

    function verificarCeldaUI(celda, i, j) {
        celda.classList.remove('error');
        if (!SudokuLogica.esCeldaValida(i, j)) {
            celda.classList.add('error');
        }
    }

    function reverificarTodasLasCeldas() {
        const celdas = document.querySelectorAll('.celda');
        celdas.forEach(c => {
            const i = parseInt(c.dataset.fila);
            const j = parseInt(c.dataset.col);
            if (SudokuEstado.getCelda(i, j) !== 0) {
                verificarCeldaUI(c, i, j);
            } else {
                c.classList.remove('error');
            }
        });
    }

    // ─── Resaltados ──────────────────────────────────────────────────────────

    function actualizarResaltados() {
        const celdaSeleccionada = SudokuEstado.getCeldaSeleccionada();
        if (!celdaSeleccionada) return;

        const celdas = document.querySelectorAll('.celda');
        celdas.forEach(c => c.classList.remove('resaltada', 'coincidente'));

        const filaSelec = parseInt(celdaSeleccionada.dataset.fila);
        const colSelec  = parseInt(celdaSeleccionada.dataset.col);
        const valorSelec = SudokuEstado.getCelda(filaSelec, colSelec);

        celdas.forEach(c => {
            if (c === celdaSeleccionada) return;
            const fi = parseInt(c.dataset.fila);
            const fj = parseInt(c.dataset.col);

            if (fi === filaSelec || fj === colSelec) {
                c.classList.add('resaltada');
            }
            if (valorSelec !== 0 && SudokuEstado.getCelda(fi, fj) === valorSelec) {
                c.classList.add('coincidente');
            }
        });
    }

    // ─── Panel de mejores tiempos ─────────────────────────────────────────────

    function renderizarTiempos() {
        const lista = document.getElementById('lista-tiempos');
        if (!lista) return;
        const tiempos = SudokuEstado.getMejoresTiempos();
        lista.innerHTML = '';

        if (tiempos.length === 0) {
            lista.innerHTML = '<li>Aún no hay récords</li>';
            return;
        }

        tiempos.forEach((t, i) => {
            const m = Math.floor(t / 60).toString().padStart(2, '0');
            const s = (t % 60).toString().padStart(2, '0');
            lista.innerHTML += `<li><span class="puesto">#${i + 1}</span> <span>${m}:${s}</span></li>`;
        });
    }

    // ─── Modal de Victoria ────────────────────────────────────────────────────

    function generarConfeti() {
        const contenedor = document.getElementById('modal-confeti');
        if (!contenedor) return;
        contenedor.innerHTML = '';
        const colores = ['#F5C227', '#B44BA8', '#fff', '#E63946', '#4CAF50', '#2196F3', '#FF9800'];
        for (let i = 0; i < 40; i++) {
            const pieza = document.createElement('div');
            pieza.classList.add('confeti-pieza');
            const color    = colores[Math.floor(Math.random() * colores.length)];
            const left     = Math.random() * 100;
            const duracion = 1.5 + Math.random() * 2;
            const retraso  = Math.random() * 1.2;
            const tamano   = 6 + Math.random() * 8;
            pieza.style.cssText = `
                left: ${left}%;
                width: ${tamano}px;
                height: ${tamano}px;
                background-color: ${color};
                animation-duration: ${duracion}s;
                animation-delay: ${retraso}s;
                border-radius: ${Math.random() > 0.5 ? '50%' : '2px'};
            `;
            contenedor.appendChild(pieza);
        }
    }

    function mostrarModalVictoria(tiempoTexto, esNuevoRecord, onNuevaPartida) {
        const modal = document.getElementById('modal-victoria');
        if (!modal) return;

        // Tiempo final
        const tiempoEl = document.getElementById('modal-tiempo-final');
        if (tiempoEl) tiempoEl.textContent = tiempoTexto;

        // Récord
        const recordBand  = document.getElementById('modal-record');
        const recordTexto = document.getElementById('modal-record-texto');
        if (recordBand) {
            if (esNuevoRecord) {
                recordBand.style.display = 'flex';
                if (recordTexto) {
                    const tiempos = SudokuEstado.getMejoresTiempos();
                    const pos = tiempos.indexOf(SudokuEstado.getTiempo()) + 1;
                    recordTexto.textContent = pos === 1 ? '¡Mejor tiempo!' : `¡Récord #${pos} en tabla!`;
                }
            } else {
                recordBand.style.display = 'none';
            }
        }

        generarConfeti();

        // Mostrar modal con animación
        modal.classList.remove('modal-oculto');
        void modal.offsetWidth; // Forzar reflow
        modal.classList.add('modal-visible');

        // Botón Nueva Partida — clonar para limpiar listeners anteriores
        const btnAceptar = document.getElementById('btn-modal-aceptar');
        if (btnAceptar) {
            const nuevoBtn = btnAceptar.cloneNode(true);
            btnAceptar.parentNode.replaceChild(nuevoBtn, btnAceptar);
            nuevoBtn.addEventListener('click', () => {
                modal.classList.remove('modal-visible');
                modal.classList.add('modal-oculto');

                // Rehabilitar botón de pausa
                const btnPausa = document.getElementById('btn-pausar-reanudar-header');
                if (btnPausa) {
                    btnPausa.disabled = false;
                    const iconoPausa = btnPausa.querySelector('.icono-pausa');
                    const iconoPlay  = btnPausa.querySelector('.icono-play');
                    if (iconoPausa) iconoPausa.style.display = 'block';
                    if (iconoPlay)  iconoPlay.style.display  = 'none';
                }

                if (typeof onNuevaPartida === 'function') onNuevaPartida();
            });
        }
    }

    function actualizarTextoGuardar(btn) {
        if (!btn) return;
        const guardados = JSON.parse(localStorage.getItem('sudokusGuardados') || '[]');
        btn.textContent = `Guardar (${guardados.length}/8)`;
    }

    // ─── Exposición pública ───────────────────────────────────────────────────
    return {
        iniciarCronometro,
        detenerCronometro,
        actualizarUICronometro,
        renderizarTablero,
        actualizarUI,
        verificarCeldaUI,
        reverificarTodasLasCeldas,
        actualizarResaltados,
        renderizarTiempos,
        mostrarModalVictoria,
        actualizarTextoGuardar
    };
})();
