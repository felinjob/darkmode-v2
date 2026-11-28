import * as THREE from 'three';

/**
 * Estúdio Fotográfico de Produto com Softboxes Amplos (calibrado para fazer o aço inox
 * escovado dos obturadores brilhar em prata vivo e destacar as cores reais do plástico ABS).
 */
export function createDarkStudioEnvironment(renderer: THREE.WebGLRenderer): THREE.Texture {
  const pmrem = new THREE.PMREMGenerator(renderer);
  pmrem.compileEquirectangularShader();

  const studioScene = new THREE.Scene();
  studioScene.background = new THREE.Color(0x0b0d12);

  const addSoftbox = (
    color: number,
    intensity: number,
    size: [number, number],
    pos: [number, number, number],
    lookAt: [number, number, number] = [0, 0, 0]
  ) => {
    const geo = new THREE.PlaneGeometry(size[0], size[1]);
    const mat = new THREE.MeshBasicMaterial({
      color: new THREE.Color(color).multiplyScalar(intensity),
      side: THREE.DoubleSide,
    });
    const panel = new THREE.Mesh(geo, mat);
    panel.position.set(pos[0], pos[1], pos[2]);
    panel.lookAt(lookAt[0], lookAt[1], lookAt[2]);
    studioScene.add(panel);
  };

  // Grande Softbox Zenital Principal (posicionado exatamente no ângulo de reflexão especular da câmera!)
  addSoftbox(0xf4f7ff, 3.6, [14, 9], [0, 8.0, -1.5]);

  // Segundo Softbox Frontal-Superior (ilumina o obturador inclinado a 38° em prata brilhante!)
  addSoftbox(0xe8f0ff, 2.9, [12, 6], [-1.5, 6.2, 6.5]);

  // Luz de Borda Quente Âmbar-Cobre à direita
  addSoftbox(0xff7838, 3.4, [7.5, 6.0], [7.5, 2.5, -2.5]);

  // Luz de Borda Fria Ciano-Cobalto à esquerda
  addSoftbox(0x5ec8ff, 2.4, [7.0, 7.0], [-7.8, 3.0, 1.8]);

  // Rebatedor inferior suave
  addSoftbox(0x262b38, 1.1, [16, 16], [0, -6.0, 0]);

  const envRT = pmrem.fromScene(studioScene, 0.03);

  studioScene.traverse((obj) => {
    if (obj instanceof THREE.Mesh) {
      obj.geometry.dispose();
      if (Array.isArray(obj.material)) obj.material.forEach((m) => m.dispose());
      else obj.material.dispose();
    }
  });
  pmrem.dispose();

  return envRT.texture;
}
