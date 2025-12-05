// main.js
import * as THREE from 'three';
import { TrackballControls } from 'three/examples/jsm/controls/TrackballControls.js';
import { UnityCube } from './unityCube.js';

// ===== MAIN SCENE SETUP =====
const scene = new THREE.Scene();
scene.background = new THREE.Color(0x1a1a1a);

// Camera
const camera = new THREE.PerspectiveCamera(
    75, // FOV
    window.innerWidth / window.innerHeight, // Aspect ratio
    0.1, // Near plane
    1000 // Far plane
);
camera.position.set(5, 5, 5);

// Renderer
const renderer = new THREE.WebGLRenderer({ antialias: true });
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.autoClear = false; // Important! We'll manually clear for multi-scene rendering
document.body.appendChild(renderer.domElement);

// Lighting
const ambientLight = new THREE.AmbientLight(0xffffff, 0.6);
scene.add(ambientLight);

const directionalLight = new THREE.DirectionalLight(0xffffff, 0.8);
directionalLight.position.set(10, 10, 10);
scene.add(directionalLight);

// Trackball controls
const controls = new TrackballControls(camera, renderer.domElement);
controls.rotateSpeed = 2.0;
controls.noZoom = false;
controls.noPan = false;

// Create square sheet of paper
const paperGeometry = new THREE.PlaneGeometry(5, 5);
const paperMaterialRed = new THREE.MeshStandardMaterial({
    color: 0xff4760,
    side: THREE.FrontSide,
    roughness: 0.8,
    metalness: 0.1
});
const paperMaterialBlue = new THREE.MeshStandardMaterial({
    color: 0x78aeff, // Blue - your favourite colour!
    side: THREE.BackSide,
    roughness: 0.8,
    metalness: 0.1
});

const paper_red = new THREE.Mesh(paperGeometry, paperMaterialRed);
const paper_blue = new THREE.Mesh(paperGeometry, paperMaterialBlue);
scene.add(paper_red);
scene.add(paper_blue);

// Add grid to the paper
const gridHelper = new THREE.GridHelper(10, 20, 0xcccccc, 0xcccccc);
gridHelper.rotation.x = Math.PI / 2; // Rotate to align with the plane
scene.add(gridHelper);

// ===== UNITY CUBE =====
const unityCube = new UnityCube({ size: 150, margin: 20 });

// ===== FACE SNAPPING SYSTEM =====

// Define standard camera positions for each view
const viewPositions = {
    front: new THREE.Vector3(0, 0, 10),
    back: new THREE.Vector3(0, 0, -10),
    right: new THREE.Vector3(10, 0, 0),
    left: new THREE.Vector3(-10, 0, 0),
    top: new THREE.Vector3(0, 10, 0),
    bottom: new THREE.Vector3(0, -10, 0)
};

// Animation state
let isAnimating = false;
let animationProgress = 0;
const startCameraPosition = new THREE.Vector3();
const targetCameraPosition = new THREE.Vector3();
const startCameraQuaternion = new THREE.Quaternion();
const targetCameraQuaternion = new THREE.Quaternion();

/**
 * Snap camera to a standard view
 * @param {string} viewName - View to snap to ('front', 'back', etc.)
 */
function snapToView(viewName) {
    if (isAnimating) return; // Don't start new animation while one is running
    
    const targetPosition = viewPositions[viewName];
    if (!targetPosition) {
        console.warn(`Unknown view: ${viewName}`);
        return;
    }
    
    // Store starting state
    startCameraPosition.copy(camera.position);
    startCameraQuaternion.copy(camera.quaternion);
    
    // Calculate target quaternion (camera looking at origin from target position)
    targetCameraPosition.copy(targetPosition);
    const lookAtMatrix = new THREE.Matrix4();
    lookAtMatrix.lookAt(targetPosition, new THREE.Vector3(0, 0, 0), new THREE.Vector3(0, 1, 0));
    targetCameraQuaternion.setFromRotationMatrix(lookAtMatrix);
    
    // Start animation
    isAnimating = true;
    animationProgress = 0;
    
    console.log(`Snapping to ${viewName} view`);
}

/**
 * Update camera animation (called every frame)
 */
function updateCameraAnimation() {
    if (!isAnimating) return;
    
    // Increment progress
    animationProgress += 0.02; // Speed of animation
    
    // Ease in-out cubic
    const t = animationProgress;
    const eased = t < 0.5 
        ? 4 * t * t * t 
        : 1 - Math.pow(-2 * t + 2, 3) / 2;
    
    if (animationProgress >= 1) {
        // Animation complete
        camera.position.copy(targetCameraPosition);
        camera.quaternion.copy(targetCameraQuaternion);
        isAnimating = false;
        animationProgress = 0;
    } else {
        // Interpolate position
        camera.position.lerpVectors(startCameraPosition, targetCameraPosition, eased);
        
        // Interpolate rotation (slerp for smooth rotation)
        camera.quaternion.slerpQuaternions(startCameraQuaternion, targetCameraQuaternion, eased);
    }
    
    camera.updateMatrixWorld();
}

// ===== EVENT LISTENERS =====

renderer.domElement.addEventListener('click', (event) => {
    // Ask unity cube if it was clicked
    const faceInfo = unityCube.raycast(event.clientX, event.clientY);
    
    if (faceInfo) {
        console.log('Unity cube clicked:', faceInfo.viewName);
        // Unity cube says "this face was clicked!"
        // Main scene decides what to do - snap to that view
        snapToView(faceInfo.viewName);
    }
});

renderer.domElement.addEventListener('mousemove', (event) => {
    // Check if hovering over unity cube for cursor change
    if (unityCube.isHovering(event.clientX, event.clientY)) {
        renderer.domElement.style.cursor = 'pointer';
    } else {
        renderer.domElement.style.cursor = 'default';
    }
});

// ===== ANIMATION LOOP =====

function animate() {
    requestAnimationFrame(animate);
    
    // Update camera animation if active
    if (isAnimating) {
        updateCameraAnimation();
    } else {
        // Normal TrackballControls update when not animating
        controls.update();
    }
    
    // Sync unity cube rotation with main camera
    unityCube.syncRotation(camera);
    
    // Clear and render main scene (full viewport)
    renderer.setViewport(0, 0, window.innerWidth, window.innerHeight);
    renderer.setScissor(0, 0, window.innerWidth, window.innerHeight);
    renderer.setScissorTest(true);
    renderer.clear();
    renderer.render(scene, camera);
    
    // Render unity cube
    unityCube.render(renderer);
}

animate();

// ===== WINDOW RESIZE =====

window.addEventListener('resize', () => {
    camera.aspect = window.innerWidth / window.innerHeight;
    camera.updateProjectionMatrix();
    renderer.setSize(window.innerWidth, window.innerHeight);
});