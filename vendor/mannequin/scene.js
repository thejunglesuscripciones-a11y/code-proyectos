// Reemplazo mínimo del scene.js de mannequin.js para FAM Club:
// solo comparte la escena; el render, la cámara y las luces los arma coach3d.js.
import * as THREE from "three";
const scene = new THREE.Scene();
const renderer = null, camera = null, light = null, controls = null, clock = new THREE.Clock();
function createStage(){ return { scene }; }
function getStage(){ return { scene }; }
function systemAnimate(){}
export { renderer, scene, camera, light, controls, createStage, getStage, systemAnimate, clock };
