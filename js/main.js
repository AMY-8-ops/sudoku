// Escuchamos el evento personalizado que nos avisa que el header ya se cargó
document.addEventListener('headerCargado', () => {
  // Ahora sí seleccionamos los elementos por su ID
  const botonHamburguesa = document.getElementById('hamburguesa');
  const menuDesplegable = document.getElementById('menu');
  const btnVolumen = document.getElementById('btn-volumen');

  // Evento para el menú hamburguesa
  if (botonHamburguesa && menuDesplegable) {
    botonHamburguesa.addEventListener('click', () => {
      botonHamburguesa.classList.toggle('activo');
      menuDesplegable.classList.toggle('activo');
    });
  }

  // Evento para el botón de volumen
  if (btnVolumen) {
    btnVolumen.addEventListener('click', () => {
      btnVolumen.classList.toggle('muteado');
    });
  }
});