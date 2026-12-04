import './buildInfo';
import './disableDoubleTap';
import './styles/style.css';
import { runOnce } from './ts/game';

// UI editor: dev builds only, opened with ?editor. Production builds drop this branch and the editor code.
// It shows the game in a frame of its page (editor.html): opened directly, ?editor goes there.
const editorRequested: boolean = import.meta.env.DEV && new URLSearchParams(window.location.search).has('editor');

if(editorRequested && window.parent === window) {
    window.location.replace('./editor.html');
} else {
    if(editorRequested) {
        void import('./ts/editor/startEditor').then(({ startEditor }) => startEditor());
    }
    if(document.readyState === 'complete') {
        runOnce();
    } else {
        window.addEventListener('load', () => runOnce(), { once: true });
    }
}