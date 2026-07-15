// Esperamos a que la página cargue completamente
document.addEventListener("DOMContentLoaded", function () {

    // Buscar si existe el contenedor del header en esta página, y si existe, llenarlo
    const headerContainer = document.getElementById('header-container');
    if (headerContainer) {
        fetch('includes/header.html')
            .then(response => response.text())
            .then(data => {
                headerContainer.innerHTML = data;
                // Disparamos un evento personalizado para saber que el header ya está en el DOM
                document.dispatchEvent(new Event('headerCargado'));
            });
    }

    // Buscar si existe el contenedor del footer en esta página, y si existe, llenarlo
    const footerContainer = document.getElementById('footer-container');
    if (footerContainer) {
        fetch('includes/footer.html')
            .then(response => response.text())
            .then(data => {
                footerContainer.innerHTML = data;
            });
    }

});