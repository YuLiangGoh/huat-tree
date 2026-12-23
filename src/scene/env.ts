/** Procedural lighting: a dim room with paper lamps, baked into an environment map. */
import * as THREE from 'three';

export function studio(renderer: THREE.WebGLRenderer, scene: THREE.Scene, night = false): THREE.Texture {
  const room = new THREE.Scene();
  const shell = new THREE.Mesh(new THREE.SphereGeometry(50, 32, 16), new THREE.ShaderMaterial({
    side: THREE.BackSide,
    uniforms: { top: { value: new THREE.Color(night ? '#141a3a' : '#c9dcec') }, mid: { value: new THREE.Color(night ? '#4a1518' : '#f3e2cc') }, low: { value: new THREE.Color(night ? '#1c0a0b' : '#8a5a48') } },
    vertexShader: 'varying vec3 p; void main(){ p = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
    fragmentShader: 'varying vec3 p; uniform vec3 top, mid, low; void main(){ vec3 c = p.y > 0. ? mix(mid, top, pow(p.y, .6)) : mix(mid, low, pow(-p.y, .5)); gl_FragColor = vec4(c * ' + (night ? '.5' : '.62') + ', 1.); }',
  }));
  room.add(shell);
  const lamp = (w: number, h: number, x: number, y: number, z: number, c: string, i: number) => {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color: new THREE.Color(c).multiplyScalar(i), side: THREE.DoubleSide }));
    m.position.set(x, y, z); m.lookAt(0, 0, 0); room.add(m);
  };
  lamp(16, 22, -20, 14, 22, '#fff4e0', night ? 3 : 9);
  lamp(8, 26, 26, 8, 10, '#ffe0b8', night ? 5 : 5);
  lamp(30, 6, 0, 30, 0, '#ffffff', night ? 2 : 5);
  lamp(10, 10, 0, -4, -28, '#ffb27a', night ? 4 : 3);
  const pm = new THREE.PMREMGenerator(renderer);
  const tex = pm.fromScene(room, 0.03, 0.1, 100).texture;
  scene.environment = tex;
  pm.dispose();
  return tex;
}
