/**
 * sudoku-audio.js
 * Módulo de Audio.
 * Inicialización de sintetizadores Tone.js y reproducción de sonidos.
 * Depende de: SudokuEstado
 */

const SudokuAudio = (() => {

    let synthClick, synthIngreso, synthError;

    function init() {
        if (typeof Tone === 'undefined') return;

        synthClick = new Tone.Synth().toDestination();

        synthIngreso = new Tone.Synth({
            oscillator: { type: 'triangle' },
            envelope: { attack: 0.01, decay: 0.1, sustain: 0, release: 0.1 }
        }).toDestination();

        synthError = new Tone.Synth({
            oscillator: { type: 'sawtooth' },
            envelope: { attack: 0.05, decay: 0.2, sustain: 0.2, release: 0.5 }
        }).toDestination();

        Tone.Destination.volume.value = -12;
    }

    function reproducirSonido(tipo) {
        if (SudokuEstado.isMuteado() || typeof Tone === 'undefined') return;
        if (Tone.context.state !== 'running') Tone.start();

        switch (tipo) {
            case 'click':
                if (synthClick) synthClick.triggerAttackRelease('C5', '32n');
                break;
            case 'ingreso':
                if (synthIngreso) synthIngreso.triggerAttackRelease('E5', '16n');
                break;
            case 'error':
                if (synthError) synthError.triggerAttackRelease('C3', '8n');
                break;
            case 'victoria':
                if (synthIngreso) {
                    const now = Tone.now();
                    synthIngreso.triggerAttackRelease('C5', '8n', now);
                    synthIngreso.triggerAttackRelease('E5', '8n', now + 0.15);
                    synthIngreso.triggerAttackRelease('G5', '8n', now + 0.30);
                    synthIngreso.triggerAttackRelease('C6', '2n', now + 0.45);
                }
                break;
        }
    }

    return { init, reproducirSonido };
})();
