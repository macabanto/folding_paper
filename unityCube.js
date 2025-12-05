// unityCube.js
import * as THREE from 'three';

/**
 * UnityCube - Orientation cube component
 * 
 * A self-contained mini-scene that displays an orientation cube
 * in the corner of the viewport. Handles its own rendering and
 * click detection, but doesn't control the main scene.
 */
export class UnityCube {
  constructor({ size = 150, margin = 20 } = {}) {
    this.size = size;
    this.margin = margin;
    
    // Create mini scene
    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color(0x2a2a2a);
    
    // Create mini camera
    this.camera = new THREE.PerspectiveCamera(50, 1, 0.1, 100);
    this.camera.position.set(0, 0, 4);
    this.camera.lookAt(0, 0, 0);
    
    // Create raycaster for click detection
    this.raycaster = new THREE.Raycaster();
    
    // Create the cube
    this._createCube();
    
    // Setup lighting
    this._setupLighting();
  }
  
  _createCube() {
    // Cube geometry
    const geometry = new THREE.BoxGeometry(1.5, 1.5, 1.5);
    const material = new THREE.MeshStandardMaterial({
      color: 0x808080,
      metalness: 0.3,
      roughness: 0.6
    });
    
    this.cube = new THREE.Mesh(geometry, material);
    this.scene.add(this.cube);
    
    // Add edges for better visibility
    const edges = new THREE.EdgesGeometry(geometry);
    const edgeMaterial = new THREE.LineBasicMaterial({ color: 0x000000, linewidth: 2 });
    const edgeLines = new THREE.LineSegments(edges, edgeMaterial);
    this.cube.add(edgeLines);
    
    // Add text labels to each face
    this._addFaceLabels();
  }
  
  _addFaceLabels() {
    // Create canvas for text texture
    const createTextTexture = (text) => {
      const canvas = document.createElement('canvas');
      canvas.width = 128;
      canvas.height = 128;
      const ctx = canvas.getContext('2d');
      
      // Background
      ctx.fillStyle = 'rgba(255, 255, 255, 0.1)';
      ctx.fillRect(0, 0, 128, 128);
      
      // Text
      ctx.fillStyle = '#ffffff';
      ctx.font = 'bold 48px Arial';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(text, 64, 64);
      
      const texture = new THREE.CanvasTexture(canvas);
      return texture;
    };
    
    // Face labels with positions and rotations
    const faceData = [
      { text: 'F', position: [0, 0, 0.76], rotation: [0, 0, 0] },           // Front
      { text: 'B', position: [0, 0, -0.76], rotation: [0, Math.PI, 0] },    // Back
      { text: 'R', position: [0.76, 0, 0], rotation: [0, Math.PI/2, 0] },   // Right
      { text: 'L', position: [-0.76, 0, 0], rotation: [0, -Math.PI/2, 0] }, // Left
      { text: 'T', position: [0, 0.76, 0], rotation: [-Math.PI/2, 0, 0] },  // Top
      { text: 'D', position: [0, -0.76, 0], rotation: [Math.PI/2, 0, 0] }   // Bottom (Down)
    ];
    
    faceData.forEach(({ text, position, rotation }) => {
      const texture = createTextTexture(text);
      const material = new THREE.MeshBasicMaterial({
        map: texture,
        transparent: true,
        opacity: 0.8
      });
      
      const plane = new THREE.Mesh(
        new THREE.PlaneGeometry(1.2, 1.2),
        material
      );
      
      plane.position.set(...position);
      plane.rotation.set(...rotation);
      
      this.cube.add(plane);
    });
  }
  
  _setupLighting() {
    const ambient = new THREE.AmbientLight(0xffffff, 0.6);
    this.scene.add(ambient);
    
    const directional = new THREE.DirectionalLight(0xffffff, 0.5);
    directional.position.set(2, 2, 2);
    this.scene.add(directional);
  }
  
  /**
   * Get the viewport bounds in BROWSER coordinates (for click detection)
   * Browser coordinates: (0,0) is TOP-LEFT
   * @returns {Object} { left, right, top, bottom }
   */
  getDomBounds() {
    // Top-right corner in browser coordinates
    const left = window.innerWidth - this.size - this.margin;
    const top = this.margin; // Distance from top
    
    return {
      left,
      right: left + this.size,
      top,
      bottom: top + this.size
    };
  }
  
  /**
   * Get the viewport bounds in WEBGL coordinates (for rendering)
   * WebGL coordinates: (0,0) is BOTTOM-LEFT
   * @returns {Object} { left, bottom, width, height }
   */
  getWebGLBounds() {
    // Top-right corner in WebGL coordinates means:
    // - left: same as browser (distance from left edge)
    // - bottom: distance from BOTTOM edge (not top!)
    const left = window.innerWidth - this.size - this.margin;
    const bottom = window.innerHeight - this.size - this.margin; // Distance from bottom
    
    return {
      left,
      bottom,
      width: this.size,
      height: this.size
    };
  }
  
  /**
   * Check if a click occurred within this cube's viewport and which face was clicked
   * @param {number} clientX - Mouse X position
   * @param {number} clientY - Mouse Y position
   * @returns {Object|null} { face: string, viewName: string, normal: Vector3 } or null
   */
  raycast(clientX, clientY) {
    const bounds = this.getDomBounds();
    
    console.log('=== RAYCAST DEBUG ===');
    console.log('Click at:', clientX, clientY);
    console.log('Bounds:', bounds);
    console.log('Window size:', window.innerWidth, window.innerHeight);
    
    // Check if click is within our viewport
    if (clientX < bounds.left || clientX > bounds.right ||
        clientY < bounds.top || clientY > bounds.bottom) {
      console.log('Click outside bounds - REJECTED');
      return null;
    }
    
    console.log('Click inside bounds - ACCEPTED');
    
    // Convert to normalized device coordinates relative to mini scene
    const x = ((clientX - bounds.left) / this.size) * 2 - 1;
    const y = -((clientY - bounds.top) / this.size) * 2 + 1;
    
    console.log('Normalized coords:', x, y);
    
    // Raycast against cube
    const mouse = new THREE.Vector2(x, y);
    this.raycaster.setFromCamera(mouse, this.camera);
    const intersects = this.raycaster.intersectObject(this.cube);
    
    console.log('Intersects:', intersects.length);
    
    if (intersects.length === 0) {
      console.log('No intersection with cube - REJECTED');
      return null;
    }
    
    // Get the face normal from the intersection
    const intersection = intersects[0];
    console.log('Intersection object:', intersection);
    
    let faceNormal;
    
    if (intersection.face && intersection.face.normal) {
      // Use face normal if available
      faceNormal = intersection.face.normal.clone();
      faceNormal.transformDirection(this.cube.matrixWorld);
      console.log('Using face.normal');
    } else if (intersection.normal) {
      // Fall back to using intersection normal (already in world space)
      faceNormal = intersection.normal.clone();
      console.log('Using intersection.normal');
    } else {
      // Calculate normal from intersection point
      faceNormal = intersection.point.clone().normalize();
      console.log('Calculated normal from point');
    }
    
    console.log('Face normal:', faceNormal);
    
    // Determine which standard view this is
    const viewName = this._getViewNameFromNormal(faceNormal);
    
    console.log('HIT! View:', viewName);
    console.log('===================');
    
    return {
      face: intersection.face,
      viewName,
      normal: faceNormal
    };
  }
  
  /**
   * Map face normal to standard view name
   * @param {Vector3} normal - Face normal vector
   * @returns {string} View name: 'front', 'back', 'left', 'right', 'top', 'bottom'
   */
  _getViewNameFromNormal(normal) {
    const absX = Math.abs(normal.x);
    const absY = Math.abs(normal.y);
    const absZ = Math.abs(normal.z);
    
    // Find which axis is dominant
    if (absX > absY && absX > absZ) {
      return normal.x > 0 ? 'right' : 'left';
    } else if (absY > absX && absY > absZ) {
      return normal.y > 0 ? 'top' : 'bottom';
    } else {
      return normal.z > 0 ? 'front' : 'back';
    }
  }
  
  /**
   * Sync the cube's rotation with the main camera
   * @param {Camera} mainCamera - The main scene camera
   */
  syncRotation(mainCamera) {
    // Mirror the main camera's rotation (inverted)
    this.cube.quaternion.copy(mainCamera.quaternion).invert();
  }
  
  /**
   * Check if mouse is hovering over the cube (for cursor changes)
   * @param {number} clientX - Mouse X position
   * @param {number} clientY - Mouse Y position
   * @returns {boolean} True if hovering
   */
  isHovering(clientX, clientY) {
    const bounds = this.getDomBounds();
    
    // Just check bounds, don't do full raycast
    if (clientX < bounds.left || clientX > bounds.right ||
        clientY < bounds.top || clientY > bounds.bottom) {
      return false;
    }
    
    // Quick raycast without logging
    const x = ((clientX - bounds.left) / this.size) * 2 - 1;
    const y = -((clientY - bounds.top) / this.size) * 2 + 1;
    const mouse = new THREE.Vector2(x, y);
    this.raycaster.setFromCamera(mouse, this.camera);
    const intersects = this.raycaster.intersectObject(this.cube);
    
    return intersects.length > 0;
  }
  
  /**
   * Render the unity cube
   * @param {WebGLRenderer} renderer - Three.js renderer
   */
  render(renderer) {
    const bounds = this.getWebGLBounds();
    
    // Set viewport and scissor for mini scene (WebGL coordinates)
    renderer.setViewport(
      bounds.left,
      bounds.bottom,
      bounds.width,
      bounds.height
    );
    renderer.setScissor(
      bounds.left,
      bounds.bottom,
      bounds.width,
      bounds.height
    );
    renderer.setScissorTest(true);
    
    // Clear depth buffer so cube renders on top
    renderer.clearDepth();
    
    // Render mini scene
    renderer.render(this.scene, this.camera);
  }
}