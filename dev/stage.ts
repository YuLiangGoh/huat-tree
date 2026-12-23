import '../src/fonts.css';
import { Stage } from '../src/scene/stage';
import { starter } from '../src/state';
const q = new URLSearchParams(location.search), s = starter();
s.night = q.has('night'); s.species = (q.get('tree') as never) ?? s.species; s.heightCm = +(q.get('h') ?? 90);
const stage = new Stage(document.getElementById('c') as HTMLCanvasElement);
stage.apply(s, 388);
(window as never as { stage: Stage }).stage = stage;
