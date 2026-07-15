document.addEventListener("DOMContentLoaded", () => {
    const contenedor = document.getElementById("coleccion-container");
    const msjVacio = document.getElementById("coleccion-vacia");
    const btnImprimir = document.getElementById("btn-imprimir-coleccion");
    const btnBorrar = document.getElementById("btn-borrar-coleccion");

    // Extraer los sudokus del localStorage
    let guardados = JSON.parse(localStorage.getItem('sudokusGuardados') || '[]');

    if (guardados.length === 0) {
        msjVacio.style.display = "block";
        btnImprimir.style.display = "none";
        btnBorrar.style.display = "none";
    } else {
        guardados.forEach((matriz, index) => {
            renderizarSudokuGuardado(matriz, index + 1);
        });
    }

    // Acción para imprimir
    btnImprimir.addEventListener("click", () => {
        window.print();
    });

    // Acción para vaciar la carpeta
    btnBorrar.addEventListener("click", () => {
        if (confirm("¿Estás seguro de que quieres borrar todos los sudokus guardados? Esta acción no se puede deshacer.")) {
            localStorage.removeItem('sudokusGuardados');
            contenedor.innerHTML = "";
            msjVacio.style.display = "block";
            btnImprimir.style.display = "none";
            btnBorrar.style.display = "none";
        }
    });

    // Función que reutiliza el HTML/CSS original para renderizar los sudokus idénticos
    function renderizarSudokuGuardado(matriz, numero) {
        // Contenedor principal de esta partida
        const wrapper = document.createElement("div");
        wrapper.classList.add("sudoku-wrapper");

        // Título de la partida
        const titulo = document.createElement("h2");
        titulo.textContent = `SUDOKU #${numero}`;
        wrapper.appendChild(titulo);

        // Crear el tablero
        const tablero = document.createElement("div");
        tablero.classList.add("sudoku-tablero");

        // Rellenar las 81 celdas
        for (let i = 0; i < 9; i++) {
            for (let j = 0; j < 9; j++) {
                const celda = document.createElement("div");
                celda.classList.add("celda");
                
                // Mismos estilos de bordes gruesos
                if (j === 2 || j === 5) celda.classList.add("borde-derecha");
                if (i === 2 || i === 5) celda.classList.add("borde-abajo");

                // Si hay número guardado, mostrarlo como fijo
                if (matriz[i][j] !== 0) {
                    celda.textContent = matriz[i][j];
                    celda.classList.add("fija"); 
                }

                tablero.appendChild(celda);
            }
        }

        wrapper.appendChild(tablero);
        contenedor.appendChild(wrapper);
    }
});
