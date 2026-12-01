import './buildInfo';
import './disableDoubleTap';
import './styles/style.css';
import { runOnce } from './ts/game';

if(document.readyState === 'complete') {
    runOnce();
} else {
    window.addEventListener('load', () => runOnce(), { once: true });
}