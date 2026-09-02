import './disableDoubleTap';
import './styles/style.css';
import 'core-js/stable';
import { run } from './ts/game';

window.onload = function() {
    run();
};