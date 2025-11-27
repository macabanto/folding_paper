import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { OBJLoader } from 'three/addons/loaders/OBJLoader.js';

const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera( 75, window.innerWidth / window.innerHeight, 0.1, 1000 );

const renderer = new THREE.WebGLRenderer();
renderer.setSize( window.innerWidth, window.innerHeight );
renderer.setAnimationLoop( animate );
document.body.appendChild( renderer.domElement );

const controls = new OrbitControls( camera, renderer.domElement );
controls.enableDamping = true;
controls.dampingFactor = 0.5;

// Add lighting (important for seeing the model properly!)
const light = new THREE.DirectionalLight(0xffffff, 1);
light.position.set(5, 5, 5);
scene.add(light);
scene.add(new THREE.AmbientLight(0xffffff, 0.5));

camera.position.set(0, 0, 5);

// Load your OBJ
const loader = new OBJLoader();
loader.load(
  '/models/paper-crane.obj', // Update this to match your filename
  
  function (obj) {
    // The loaded object might need materials
    obj.traverse(function (child) {
      if (child instanceof THREE.Mesh) {
        child.material = new THREE.MeshStandardMaterial({ 
          color: 0x00ff00,
          flatShading: true // Good for seeing geometry structure
        });
      }
    });
    
    scene.add(obj);
    console.log('Model loaded!', obj);
  },
  
  function (xhr) {
    console.log((xhr.loaded / xhr.total * 100) + '% loaded');
  },
  
  function (error) {
    console.error('Error loading:', error);
  }
);

function animate() {
  controls.update();
  renderer.render( scene, camera );
}