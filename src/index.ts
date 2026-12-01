import './buildInfo';
import './disableDoubleTap';
import './styles/style.css';
import { run } from './ts/game';

window.onload = function() {
    run();
};