import './buildInfo';
import './disableDoubleTap';
import './styles/style.css';
import { runOnce } from './ts/game';

// UI editor: dev builds only, opened with ?editor. Production builds drop this branch and the editor code.
if(import.meta.env.DEV && new URLSearchParams(window.location.search).has('editor')) {
    void import('./ts/editor/startEditor').then(({ startEditor }) => startEditor());
}

if(document.readyState === 'complete') {
    runOnce();
} else {
    window.addEventListener('load', () => runOnce(), { once: true });
}