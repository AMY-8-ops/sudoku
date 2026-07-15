document.addEventListener("DOMContentLoaded", () => {
    const tablero = document.getElementById("sudoku-tablero");

    // Estado del juego
    let sudoku = Array.from({length: 9}, () => Array(9).fill(0));
    let celdasFijas = Array.from({length: 9}, () => Array(9).fill(false));
    let celdaSeleccionada = null; // Guardará el elemento del DOM

    // Cronómetro y Pausa
    let tiempoSegundos = 0;
    let intervaloCronometro = null;
    let juegoPausado = false;

    // Configuración de Sonidos (Tone.js)
    let juegoMuteado = false;
    let synthClick, synthIngreso, synthError;
    if (typeof Tone !== 'undefined') {
        synthClick = new Tone.Synth().toDestination();
        synthIngreso = new Tone.Synth({
            oscillator: { type: "triangle" },
            envelope: { attack: 0.01, decay: 0.1, sustain: 0, release: 0.1 }
        }).toDestination();
        synthError = new Tone.Synth({
            oscillator: { type: "sawtooth" },
            envelope: { attack: 0.05, decay: 0.2, sustain: 0.2, release: 0.5 }
        }).toDestination();
        Tone.Destination.volume.value = -12; // Bajar volumen general
    }

    function reproducirSonido(tipo) {
        if (juegoMuteado || typeof Tone === 'undefined') return;
        if (Tone.context.state !== 'running') Tone.start();
        
        if (tipo === 'click' && synthClick) synthClick.triggerAttackRelease("C5", "32n");
        else if (tipo === 'ingreso' && synthIngreso) synthIngreso.triggerAttackRelease("E5", "16n");
        else if (tipo === 'error' && synthError) synthError.triggerAttackRelease("C3", "8n");
        else if (tipo === 'victoria' && synthIngreso) {
            const now = Tone.now();
            synthIngreso.triggerAttackRelease("C5", "8n", now);
            synthIngreso.triggerAttackRelease("E5", "8n", now + 0.15);
            synthIngreso.triggerAttackRelease("G5", "8n", now + 0.3);
            synthIngreso.triggerAttackRelease("C6", "2n", now + 0.45);
        }
    }

    // Restaurar partida en curso o generar una nueva
    let estadoGuardado = localStorage.getItem("partidaEnCurso");
    if (estadoGuardado) {
        let estado = JSON.parse(estadoGuardado);
        sudoku = estado.sudoku;
        celdasFijas = estado.celdasFijas;
        tiempoSegundos = estado.tiempoSegundos || 0;
        localStorage.removeItem("partidaEnCurso"); // Consumir
        
        juegoPausado = true; // Empezar pausado al volver
        tablero.classList.add("tablero-pausado");
        renderizarTablero();
        iniciarCronometro();
    } else {
        generarTableroNuevo();
        renderizarTablero();
    }

    // Auto-guardar la partida si recargan o cambian de página (ej. ir a Colección)
    window.addEventListener("beforeunload", () => {
        const estado = {
            sudoku: sudoku,
            celdasFijas: celdasFijas,
            tiempoSegundos: tiempoSegundos
        };
        localStorage.setItem("partidaEnCurso", JSON.stringify(estado));
    });

    function iniciarCronometro() {
        if (intervaloCronometro) clearInterval(intervaloCronometro);
        intervaloCronometro = setInterval(() => {
            if (!juegoPausado) {
                tiempoSegundos++;
                actualizarUICronometro();
            }
        }, 1000);
    }

    function actualizarUICronometro() {
        const cronoUI = document.getElementById("cronometro");
        if (cronoUI) {
            let m = Math.floor(tiempoSegundos / 60).toString().padStart(2, '0');
            let s = (tiempoSegundos % 60).toString().padStart(2, '0');
            cronoUI.textContent = `${m}:${s}`;
        }
    }

    function generarTableroNuevo(dificultad = 'medio') {
        // Reiniciar tiempo y estado
        tiempoSegundos = 0;
        juegoPausado = false;
        tablero.classList.remove("tablero-pausado");
        actualizarUICronometro();
        iniciarCronometro();
        // Limpiar matrices
        for (let i = 0; i < 9; i++) {
            for (let j = 0; j < 9; j++) {
                sudoku[i][j] = 0;
                celdasFijas[i][j] = false;
            }
        }

        // Llenar los 3 bloques diagonales de forma independiente y aleatoria
        llenarBloqueDiagonal(0, 0);
        llenarBloqueDiagonal(3, 3);
        llenarBloqueDiagonal(6, 6);

        // Usar backtracking para resolver el resto del tablero y tener una partida válida completa
        resolverSudoku();

        // Ocultar K celdas aleatoriamente según la dificultad
        let celdasAQuitar = 45; // medio
        if (dificultad === 'facil') celdasAQuitar = 30;
        else if (dificultad === 'dificil') celdasAQuitar = 55;

        while (celdasAQuitar > 0) {
            let i = Math.floor(Math.random() * 9);
            let j = Math.floor(Math.random() * 9);
            if (sudoku[i][j] !== 0) {
                sudoku[i][j] = 0;
                celdasAQuitar--;
            }
        }

        // Registrar qué celdas quedaron con números para marcarlas como fijas
        for (let i = 0; i < 9; i++) {
            for (let j = 0; j < 9; j++) {
                if (sudoku[i][j] !== 0) {
                    celdasFijas[i][j] = true;
                }
            }
        }
    }

    function llenarBloqueDiagonal(filaInicio, colInicio) {
        let numeros = [1, 2, 3, 4, 5, 6, 7, 8, 9];
        // Mezclar aleatoriamente el arreglo
        for (let i = numeros.length - 1; i > 0; i--) {
            const j = Math.floor(Math.random() * (i + 1));
            [numeros[i], numeros[j]] = [numeros[j], numeros[i]];
        }

        let index = 0;
        for (let i = 0; i < 3; i++) {
            for (let j = 0; j < 3; j++) {
                sudoku[filaInicio + i][colInicio + j] = numeros[index];
                index++;
            }
        }
    }

    function renderizarTablero() {
        tablero.innerHTML = "";
        celdaSeleccionada = null;

        for (let i = 0; i < 9; i++) {
            for (let j = 0; j < 9; j++) {
                const celda = document.createElement("div");
                celda.classList.add("celda");

                celda.dataset.fila = i;
                celda.dataset.col = j;

                if (j === 2 || j === 5) celda.classList.add("borde-derecha");
                if (i === 2 || i === 5) celda.classList.add("borde-abajo");

                if (sudoku[i][j] !== 0) {
                    celda.textContent = sudoku[i][j];
                    celda.classList.add("fija");
                }

                celda.addEventListener("click", () => seleccionarCelda(celda));
                tablero.appendChild(celda);
            }
        }
    }

    function seleccionarCelda(celda) {
        if (juegoPausado) return; // Bloquear clics si está pausado
        
        const todasLasCeldas = document.querySelectorAll(".celda");
        todasLasCeldas.forEach(c => {
            c.classList.remove("seleccionada", "resaltada");
        });

        celdaSeleccionada = celda;
        celda.classList.add("seleccionada");
        celda.classList.add("animar-click");
        setTimeout(() => celda.classList.remove("animar-click"), 150);
        
        reproducirSonido('click');

        const filaSelec = celda.dataset.fila;
        const colSelec = celda.dataset.col;

        todasLasCeldas.forEach(c => {
            if (c !== celda) {
                if (c.dataset.fila === filaSelec || c.dataset.col === colSelec) {
                    c.classList.add("resaltada");
                }
            }
        });
    }

    function actualizarUI() {
        const celdas = document.querySelectorAll(".celda");
        celdas.forEach(celda => {
            const i = celda.dataset.fila;
            const j = celda.dataset.col;
            if (sudoku[i][j] !== 0) {
                celda.textContent = sudoku[i][j];
            } else {
                celda.textContent = "";
            }
            // Validar para colorear errores (incluso en las pre-existentes no fijas)
            verificarCeldaUI(celda, i, j);
        });
    }

    function verificarCeldaUI(celda, i, j) {
        celda.classList.remove("error");
        let valor = sudoku[i][j];
        if (valor === 0) return;

        // Retiramos temporalmente el valor para validarlo contra los demás
        sudoku[i][j] = 0;
        let esValido = validarFila(i, valor) && validarColumna(j, valor) && validarCuadrante(i, j, valor);
        sudoku[i][j] = valor;

        if (!esValido) {
            celda.classList.add("error");
        }
    }

    function validarFila(i, valor) {
        for (let j = 0; j < 9; j++) {
            if (sudoku[i][j] == valor) return false;
        }
        return true;
    }

    function validarColumna(j, valor) {
        for (let i = 0; i < 9; i++) {
            if (sudoku[i][j] == valor) return false;
        }
        return true;
    }

    function subCuadranteActual(pos) {
        if (pos <= 2) return 3;
        else if (pos <= 5) return 6;
        else return 9;
    }

    function validarCuadrante(i, j, valor) {
        let posI = subCuadranteActual(i);
        let posJ = subCuadranteActual(j);

        for (let k = posI - 3; k < posI; k++) {
            for (let l = posJ - 3; l < posJ; l++) {
                if (sudoku[k][l] == valor) {
                    return false;
                }
            }
        }
        return true;
    }

    function resolverSudoku() {
        for (let i = 0; i < 9; i++) {
            for (let j = 0; j < 9; j++) {
                if (sudoku[i][j] == 0) {
                    for (let valor = 1; valor <= 9; valor++) {
                        if (validarFila(i, valor) && validarColumna(j, valor) && validarCuadrante(i, j, valor)) {
                            sudoku[i][j] = valor;
                            if (resolverSudoku()) return true;
                            sudoku[i][j] = 0;
                        }
                    }
                    return false; // Backtracking
                }
            }
        }
        return true;
    }

    // Interacción de teclado (ingresar números)
    document.addEventListener("keydown", (e) => {
        if (juegoPausado) return; // Bloquear teclado si está pausado
        if (!celdaSeleccionada) return;

        const i = celdaSeleccionada.dataset.fila;
        const j = celdaSeleccionada.dataset.col;

        // Si es una celda inicial, no permitir cambiar
        if (celdasFijas[i][j]) return;

        if (e.key >= "1" && e.key <= "9") {
            let valor = parseInt(e.key);
            sudoku[i][j] = valor;
            celdaSeleccionada.textContent = valor;
            
            // Verificar si el número introducido provoca error o no para el sonido
            sudoku[i][j] = 0;
            let esValido = validarFila(i, valor) && validarColumna(j, valor) && validarCuadrante(i, j, valor);
            sudoku[i][j] = valor;
            
            if (esValido) {
                reproducirSonido('ingreso');
            } else {
                reproducirSonido('error');
            }
            
            verificarCeldaUI(celdaSeleccionada, i, j);
            
            // Verificación automática de victoria
            let incompleto = false;
            let errores = false;
            for (let x = 0; x < 9; x++) {
                for (let y = 0; y < 9; y++) {
                    if (sudoku[x][y] === 0) incompleto = true;
                    else {
                        let v = sudoku[x][y];
                        sudoku[x][y] = 0;
                        if (!(validarFila(x, v) && validarColumna(y, v) && validarCuadrante(x, y, v))) {
                            errores = true;
                        }
                        sudoku[x][y] = v;
                    }
                }
            }
            if (!incompleto && !errores) {
                juegoPausado = true;
                reproducirSonido('victoria');
                alert(`¡Felicidades! Has resuelto el Sudoku correctamente en ${document.getElementById('cronometro').textContent}.`);
            }

            // También tenemos que reverificar las otras celdas por si arreglamos un error de choque
            const todasLasCeldas = document.querySelectorAll(".celda");
            todasLasCeldas.forEach(c => {
                let ci = c.dataset.fila;
                let cj = c.dataset.col;
                if (sudoku[ci][cj] !== 0) {
                    verificarCeldaUI(c, ci, cj);
                } else {
                    c.classList.remove("error");
                }
            });

        } else if (e.key === "Backspace" || e.key === "Delete") {
            sudoku[i][j] = 0;
            celdaSeleccionada.textContent = "";
            celdaSeleccionada.classList.remove("error");

            // Reverificamos las demás
            const todasLasCeldas = document.querySelectorAll(".celda");
            todasLasCeldas.forEach(c => {
                let ci = c.dataset.fila;
                let cj = c.dataset.col;
                if (sudoku[ci][cj] !== 0) {
                    verificarCeldaUI(c, ci, cj);
                } else {
                    c.classList.remove("error");
                }
            });
        }
    });

    // Escuchar cuando el menú se renderiza para vincular los botones
    document.addEventListener("headerCargado", () => {
        actualizarUICronometro(); // Actualizar cronómetro al cargar el header
        
        const links = document.querySelectorAll('.menu-desplegable a');
        let btnResolver = null;
        let btnNuevaPartida = null;
        let btnPausarReanudar = null;
        let btnImprimir = null;
        let btnLimpiar = null;
        const btnNivel = document.getElementById('btn-nivel');
        const btnVolumen = document.getElementById('btn-volumen');

        if (btnVolumen) {
            btnVolumen.addEventListener("click", () => {
                juegoMuteado = !juegoMuteado;
                if (juegoMuteado) {
                    btnVolumen.classList.add("muteado");
                } else {
                    btnVolumen.classList.remove("muteado");
                    if (typeof Tone !== 'undefined' && Tone.context.state !== 'running') {
                        Tone.start();
                    }
                }
            });
        }

        if (btnNivel) {
            btnNivel.addEventListener("click", (e) => {
                e.preventDefault();
                let actual = btnNivel.dataset.nivel;
                if (actual === 'facil') {
                    btnNivel.dataset.nivel = 'medio';
                    btnNivel.textContent = 'Nivel: Medio';
                } else if (actual === 'medio') {
                    btnNivel.dataset.nivel = 'dificil';
                    btnNivel.textContent = 'Nivel: Difícil';
                } else {
                    btnNivel.dataset.nivel = 'facil';
                    btnNivel.textContent = 'Nivel: Fácil';
                }
            });
        }

        links.forEach(link => {
            const text = link.textContent.trim();
            if (text === 'Resolver') btnResolver = link;
            else if (text === 'Nueva Partida') btnNuevaPartida = link;
            else if (text === 'Reanudar' || text === 'Pausar') btnPausarReanudar = link;
            else if (text === 'Imprimir') btnImprimir = link;
            else if (text === 'Limpiar') btnLimpiar = link;
        });

        if (btnPausarReanudar) {
            // Sincronizar el texto del botón con el estado inicial
            btnPausarReanudar.textContent = juegoPausado ? "Reanudar" : "Pausar";
        }

        if (btnResolver) {
            btnResolver.addEventListener("click", (e) => {
                e.preventDefault(); // Evitar el scroll up del href="#"
                
                if (juegoPausado) return; // Ignorar petición si está pausado

                // Limpiar la matriz antes de resolver eliminando los errores actuales del usuario
                for (let i = 0; i < 9; i++) {
                    for (let j = 0; j < 9; j++) {
                        if (!celdasFijas[i][j]) {
                            sudoku[i][j] = 0;
                        }
                    }
                }

                let resuelto = resolverSudoku();
                if (resuelto) {
                    actualizarUI();
                    // Limpiar selecciones
                    const todasLasCeldas = document.querySelectorAll(".celda");
                    todasLasCeldas.forEach(c => c.classList.remove("seleccionada", "resaltada", "error"));
                    celdaSeleccionada = null;
                    
                    // Detener tiempo si se resuelve automáticamente
                    juegoPausado = true;
                } else {
                    alert("No tiene solución");
                }
            });
        }

        if (btnNuevaPartida) {
            btnNuevaPartida.addEventListener("click", (e) => {
                e.preventDefault();
                const btnNivel = document.getElementById('btn-nivel');
                const dificultad = btnNivel ? btnNivel.dataset.nivel : 'medio';

                generarTableroNuevo(dificultad);
                renderizarTablero();

                // Ocultar el menú desplegable automáticamente al crear nueva partida
                const menu = document.getElementById('menu');
                const btnHamburguesa = document.getElementById('hamburguesa');
                if (menu) menu.classList.remove('activo');
                if (btnHamburguesa) btnHamburguesa.classList.remove('activo');
            });
        }

        if (btnPausarReanudar) {
            btnPausarReanudar.addEventListener("click", (e) => {
                e.preventDefault();
                juegoPausado = !juegoPausado;
                
                if (juegoPausado) {
                    btnPausarReanudar.textContent = "Reanudar";
                    tablero.classList.add("tablero-pausado");
                } else {
                    btnPausarReanudar.textContent = "Pausar";
                    tablero.classList.remove("tablero-pausado");
                }
                
                const menu = document.getElementById('menu');
                const btnHamburguesa = document.getElementById('hamburguesa');
                if (menu) menu.classList.remove('activo');
                if (btnHamburguesa) btnHamburguesa.classList.remove('activo');
            });
        }

        if (btnImprimir) {
            btnImprimir.addEventListener("click", (e) => {
                e.preventDefault();
                window.print();
            });
        }

        if (btnLimpiar) {
            btnLimpiar.addEventListener("click", (e) => {
                e.preventDefault();
                for (let i = 0; i < 9; i++) {
                    for (let j = 0; j < 9; j++) {
                        if (!celdasFijas[i][j]) {
                            sudoku[i][j] = 0;
                        }
                    }
                }
                actualizarUI();
                const todasLasCeldas = document.querySelectorAll(".celda");
                todasLasCeldas.forEach(c => c.classList.remove("seleccionada", "resaltada", "error"));
                celdaSeleccionada = null;
            });
        }


        const btnGuardar = document.getElementById('btn-guardar');
        if (btnGuardar) {
            actualizarTextoGuardar(btnGuardar);
            btnGuardar.addEventListener("click", (e) => {
                e.preventDefault();
                let guardados = JSON.parse(localStorage.getItem('sudokusGuardados') || '[]');
                if (guardados.length >= 8) {
                    alert("Ya has guardado el máximo de 8 sudokus. Ve a la colección para imprimirlos o limpiarlos.");
                    return;
                }

                // Guardar la matriz con solo los números fijos
                let matrizGuardar = Array.from({ length: 9 }, () => Array(9).fill(0));
                for (let i = 0; i < 9; i++) {
                    for (let j = 0; j < 9; j++) {
                        if (celdasFijas[i][j]) {
                            matrizGuardar[i][j] = sudoku[i][j];
                        }
                    }
                }

                guardados.push(matrizGuardar);
                localStorage.setItem('sudokusGuardados', JSON.stringify(guardados));
                actualizarTextoGuardar(btnGuardar);
            });
        }
    });

    function actualizarTextoGuardar(btn) {
        if (!btn) return;
        let guardados = JSON.parse(localStorage.getItem('sudokusGuardados') || '[]');
        btn.textContent = `Guardar (${guardados.length}/8)`;
    }
});
