import { loadLetters } from './lettering';
import './enamel.css';
import { openTitle } from './front';
void loadLetters().then(() => openTitle(true));
