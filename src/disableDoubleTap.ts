const gameEl = document.getElementById('gameDiv') || document.querySelector('canvas');

let lastTouchTime = 0;

if (gameEl) {
    gameEl.addEventListener('touchstart', function (e) {
        const now = Date.now();
        if (now - lastTouchTime < 300) {
            e.preventDefault();
        }
        lastTouchTime = now;
    }, { passive: false });

    gameEl.addEventListener('gesturestart', e => e.preventDefault(), { passive: false });
    gameEl.addEventListener('contextmenu', e => e.preventDefault());

    gameEl.addEventListener('touchmove', (e) => e.preventDefault(), { passive: false });
}