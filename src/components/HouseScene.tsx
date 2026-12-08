import { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';

function disposeObject(root: THREE.Object3D) {
  root.traverse((object) => {
    const mesh = object as THREE.Mesh;
    mesh.geometry?.dispose();
    if (Array.isArray(mesh.material)) mesh.material.forEach((material) => material.dispose());
    else mesh.material?.dispose();
  });
}

export default function HouseScene() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [unavailable, setUnavailable] = useState(false);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
        canvas,
        antialias: true,
        alpha: true,
        powerPreference: 'low-power',
      });
    } catch {
      setUnavailable(true);
      return;
    }

    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(34, 1, 0.1, 100);
    camera.position.set(4, 2.7, 5.5);
    camera.lookAt(0, 0, 0);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5));
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.12;

    scene.add(new THREE.AmbientLight(0xdce9d5, 1.2));
    const keyLight = new THREE.DirectionalLight(0xf5f5f0, 4);
    keyLight.position.set(4, 6, 4);
    scene.add(keyLight);
    const limeLight = new THREE.PointLight(0xb6ff00, 25, 8);
    limeLight.position.set(-3, 1, 0);
    scene.add(limeLight);
    const greenLight = new THREE.PointLight(0x156442, 11, 7);
    greenLight.position.set(2, -1, 3);
    scene.add(greenLight);

    const house = new THREE.Group();
    house.position.y = -0.15;
    scene.add(house);
    const metal = (color: string, metalness = 0.78, roughness = 0.24) =>
      new THREE.MeshStandardMaterial({ color, metalness, roughness });
    const darkMetal = metal('#202723', 0.88, 0.2);
    const facade = metal('#535b55', 0.82, 0.27);
    const windowMaterial = new THREE.MeshStandardMaterial({
      color: '#b6ff00',
      emissive: '#87b900',
      emissiveIntensity: 0.4,
      metalness: 0.4,
      roughness: 0.18,
    });
    const glowMaterial = new THREE.MeshBasicMaterial({ color: '#b6ff00' });

    function box(width: number, height: number, depth: number, material: THREE.Material, position: THREE.Vector3) {
      const mesh = new THREE.Mesh(new THREE.BoxGeometry(width, height, depth), material);
      mesh.position.copy(position);
      mesh.castShadow = true;
      mesh.receiveShadow = true;
      house.add(mesh);
      return mesh;
    }

    const platform = new THREE.Mesh(new THREE.CylinderGeometry(1.85, 2.15, 0.24, 8), metal('#111613', 0.8, 0.23));
    platform.rotation.x = -Math.PI / 2;
    platform.position.y = -1.32;
    house.add(platform);
    const ring = new THREE.Mesh(new THREE.TorusGeometry(1.72, 0.012, 8, 80), glowMaterial);
    ring.rotation.x = -Math.PI / 2;
    ring.position.y = -1.16;
    house.add(ring);

    box(1.75, 1.8, 1.45, facade, new THREE.Vector3(0, -0.2, 0));
    const roof = new THREE.Mesh(new THREE.ConeGeometry(1.38, 1.2, 4), darkMetal);
    roof.position.y = 1.03;
    roof.rotation.y = Math.PI / 4;
    roof.castShadow = true;
    house.add(roof);
    const spire = new THREE.Mesh(new THREE.ConeGeometry(0.035, 0.44, 4), glowMaterial);
    spire.position.y = 1.65;
    spire.rotation.y = Math.PI / 4;
    house.add(spire);

    [-0.52, 0, 0.52].forEach((x) => box(0.25, 0.72, 0.035, windowMaterial, new THREE.Vector3(x, -0.1, 0.74)));
    box(0.28, 0.74, 0.045, metal('#0b100d', 0.6, 0.28), new THREE.Vector3(0, -0.69, 0.75));
    box(0.08, 1.82, 0.035, glowMaterial, new THREE.Vector3(0.89, -0.18, 0));
    const sideLine = house.children[house.children.length - 1] as THREE.Mesh;
    sideLine.rotation.y = Math.PI / 2;
    [-0.7, 0.7].forEach((x) => box(0.035, 0.16, 0.03, new THREE.MeshBasicMaterial({ color: '#f5f5f0' }), new THREE.Vector3(x, -0.62, 0.77)));

    const baseLight = new THREE.Mesh(
      new THREE.CircleGeometry(2.75, 64),
      new THREE.MeshBasicMaterial({ color: '#b6ff00', transparent: true, opacity: 0.026, depthWrite: false }),
    );
    baseLight.rotation.x = -Math.PI / 2;
    baseLight.position.y = -1.47;
    scene.add(baseLight);

    if (!reducedMotion) {
      const positions = new Float32Array(45 * 3);
      for (let index = 0; index < 45; index += 1) {
        const angle = index * 2.399963;
        const radius = 1.4 + (index % 7) * 0.28;
        positions[index * 3] = Math.cos(angle) * radius;
        positions[index * 3 + 1] = ((index * 17) % 31) / 10 - 1.45;
        positions[index * 3 + 2] = Math.sin(angle) * radius;
      }
      const particleGeometry = new THREE.BufferGeometry();
      particleGeometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
      const particles = new THREE.Points(
        particleGeometry,
        new THREE.PointsMaterial({ color: '#c6ff4c', size: 0.022, transparent: true, opacity: 0.48, sizeAttenuation: true }),
      );
      scene.add(particles);
    }

    const pointer = new THREE.Vector2();
    const targetRotation = new THREE.Vector2();
    const clock = new THREE.Clock();
    let animationFrame = 0;
    let pageScroll = 0;
    let disposed = false;

    const resize = () => {
      const width = Math.max(1, canvas.clientWidth);
      const height = Math.max(1, canvas.clientHeight);
      renderer.setSize(width, height, false);
      camera.aspect = width / height;
      camera.updateProjectionMatrix();
      if (reducedMotion) renderer.render(scene, camera);
    };

    const onPointerMove = (event: PointerEvent) => {
      const bounds = canvas.getBoundingClientRect();
      pointer.set((event.clientX - bounds.left) / bounds.width * 2 - 1, -((event.clientY - bounds.top) / bounds.height * 2 - 1));
      targetRotation.set(pointer.y * 0.12, pointer.x * 0.32);
      if (reducedMotion) {
        house.rotation.set(targetRotation.x, targetRotation.y, 0);
        renderer.render(scene, camera);
      }
    };
    const onScroll = () => {
      pageScroll = Math.min(1, Math.max(0, window.scrollY / Math.max(1, window.innerHeight)));
    };

    const observer = new ResizeObserver(resize);
    observer.observe(canvas);
    canvas.addEventListener('pointermove', onPointerMove, { passive: true });
    window.addEventListener('scroll', onScroll, { passive: true });
    resize();
    onScroll();

    function render() {
      if (disposed || document.hidden) {
        animationFrame = window.requestAnimationFrame(render);
        return;
      }
      const elapsed = clock.getElapsedTime();
      house.rotation.x += (targetRotation.x - house.rotation.x) * 0.035;
      house.rotation.y += (targetRotation.y + elapsed * 0.045 - house.rotation.y) * 0.025;
      house.position.y = -0.15 + Math.sin(elapsed * 0.5) * 0.045 - pageScroll * 0.12;
      renderer.render(scene, camera);
      animationFrame = window.requestAnimationFrame(render);
    }

    if (reducedMotion) renderer.render(scene, camera);
    else animationFrame = window.requestAnimationFrame(render);

    return () => {
      disposed = true;
      window.cancelAnimationFrame(animationFrame);
      observer.disconnect();
      canvas.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('scroll', onScroll);
      disposeObject(scene);
      renderer.dispose();
    };
  }, []);

  return (
    <div className="house-scene" role="img" aria-label="Original interactive 3D architectural house model">
      <canvas ref={canvasRef} />
      {unavailable && <div className="scene-fallback"><span>3D PREVIEW UNAVAILABLE</span><strong>HOUSE / 001</strong></div>}
    </div>
  );
}
