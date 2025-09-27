import './style.css'
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { DRACOLoader } from 'three/examples/jsm/loaders/DRACOLoader.js';
import { Octree } from 'three/examples/jsm/math/Octree.js';
import { Capsule } from 'three/examples/jsm/math/Capsule.js';
import Stats from 'three/examples/jsm/libs/stats.module.js';
import gsap from 'gsap';
import Sound from './sound/index.js';
import MoveOne from './player/move_one.js';
import Modal from './modal/index.js';

class App {
  constructor() {
    this.BASE_PATH = import.meta.env.VITE_BASE_PATH || '';
    this.sound = new Sound();
    this.modal = new Modal(this.sound);
    this.octree = new Octree();
    this.CAPSULE_RADIUS = 1;
    this.CAPSULE_HEIGHT = 4;
    this.characterCapsule = new Capsule(
      new THREE.Vector3(0, this.CAPSULE_RADIUS, 0),
      new THREE.Vector3(0, this.CAPSULE_HEIGHT, 0),
      this.CAPSULE_RADIUS
    )
    this.doms = {
      canvas: document.getElementById('canvas'),
      parent: document.querySelector('.loading'),
      loadingValue: document.querySelector('.loading-value'),
      startGame: document.querySelector('.loaded'),
      musicDom: document.querySelector('.right-music'),
      photoDom: document.querySelector('.right-camera'),
      lightDom: document.querySelector('.light-box'),
      messageDom: document.querySelector('.message-box')
    }
    this.sizes = {
      width: window.innerWidth,
      height: window.innerHeight,
    };
    this.cameraAniimations = {
      default: {
        pos: new THREE.Vector3(1.18, 79.06, 0.00007),
        zom: 0.06
      },
      center: {
        pos: new THREE.Vector3(1.18, 79.06, 0.00007),
        zom: 0.36
      },
      laset: {
        pos: new THREE.Vector3(56.74, 33.35, 56.90),
        zom: 1.56
      }
    }
    this.musicStatus = true;
    this.lightStatus = true;
    this.currentActionShowMore = {
      object: null,
      name: null,
    }
    this.currentAnimal = {
      object: null,
      name: null,
    }
    this.clock = new THREE.Clock();
    this.videoDom = []
    // this.initStats();
    this.initScene();
    this.initCamera();
    this.initRender();
    this.initControl();
    this.initLight();
    this.initLoader();
    this.initMaterial();
    this.initModel();
    this.initRaycaster();
    this.initEvent();
    this.animate();
  }
  initStats() {
    this.stats = new Stats();
    this.stats.showPanel(0);
    document.body.appendChild(this.stats.dom); // 0: fps, 1: ms, 2: mb, 3+: custom
  }
  initScene() {
    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color(0xaec972);
  }
  initCamera() {
    this._a = 50;
    const aspect = this.sizes.width / this.sizes.height;
    this.camera = new THREE.OrthographicCamera(
      -aspect * 50,
      aspect * 50,
      50,
      -50,
      1,
      1000
    );
    this.camera.position.copy(this.cameraAniimations.default.pos);
    this.camera.zoom = this.cameraAniimations.default.zom;
    this.cameraOffset = this.cameraAniimations.laset.pos.clone();
  }
  initRender() {
    this.renderer = new THREE.WebGLRenderer({
      canvas: this.doms.canvas,
      antialias: true
    });
    this.renderer.setSize(this.sizes.width, this.sizes.height);
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.7;
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    // this.renderer.setAnimationLoop(this.animate.bind(this));
  }
  initControl() {
    this.orbControl = new OrbitControls(this.camera, this.renderer.domElement);
    this.orbControl.enableDamping = true;
    this.orbControl.target.set(0, 10, 0);
    this.orbControl.enablePan = false;
    this.orbControl.maxPolarAngle = Math.PI / 2 - 0.3;
  }
  initLight() {
    this.lightColor = 0xffffff;
    this.ambientLight = new THREE.AmbientLight(this.lightColor, 2.7);
    this.directionLight = new THREE.DirectionalLight(this.lightColor, 1)
    this.directionLight.position.set(-120, 160, 50);
    this.directionLight.castShadow = true;
    this.directionLight.shadow.mapSize.width = 4096;
    this.directionLight.shadow.mapSize.height = 4096;
    const _n = 150;
    this.directionLight.shadow.camera.left = -_n;
    this.directionLight.shadow.camera.right = _n;
    this.directionLight.shadow.camera.top = _n;
    this.directionLight.shadow.camera.bottom = -_n;
    this.directionLight.shadow.normalBias = 0.2;
    this.scene.add(this.ambientLight, this.directionLight)
  }
  initLoader() {
    this.loadingManger = new THREE.LoadingManager();
    this.textureLoader = new THREE.TextureLoader(this.loadingManger);
    this.gltfLoader = new GLTFLoader(this.loadingManger);
    this.dracoLoader = new DRACOLoader(this.loadingManger);
    this.dracoLoader.setDecoderPath(`${this.BASE_PATH}/draco/`);
    this.dracoLoader.setDecoderConfig({ type: 'js' });
    this.gltfLoader.setDRACOLoader(this.dracoLoader);
    this.progress = { value: 0 };
    this.progressTo = gsap.quickTo(this.progress, 'value', {
      duration: 0.5,
      ease: 'power1.inOut',
      onUpdate: () => {
        this.doms.loadingValue.innerHTML = Math.round(this.progress.value)
      }
    })
    this.loadingManger.onProgress = (url, loaded, total) => {
      const targetValue = (loaded / total) * 100;
      this.progressTo(targetValue);
    }
  }
  initMaterial() {
    const roadTexture = this.textureLoader.load(`${this.BASE_PATH}/textures/road.png`);
    roadTexture.flipY = false;
    roadTexture.colorSpace = THREE.SRGBColorSpace;
    this.roadMaterial = new THREE.MeshBasicMaterial({ map: roadTexture });
    this.videoMaterial = new THREE.MeshBasicMaterial({ map: this.createVideoMaterial(`${this.BASE_PATH}/textures/item.mp4`), transparent: true, opacity: 1 });
    this.videoMaterial2 = new THREE.MeshBasicMaterial({ map: this.createVideoMaterial(`${this.BASE_PATH}/textures/item2.mp4`), transparent: true, opacity: 0.5 });
  }
  createVideoMaterial(url) {
    const video = document.createElement('video');
    video.src = url;
    video.muted = true;
    video.loop = true;
    this.videoDom.push(video);
    // ios
    video.setAttribute('playsinline', '');
    video.setAttribute('autoPlay', '');
    video.setAttribute('preload', 'auto');
    const videoTexture = new THREE.VideoTexture(video);
    videoTexture.flipY = false;
    videoTexture.colorSpace = THREE.SRGBColorSpace;
    return videoTexture;
  }
  async initModel() {
    // 处理农场
    this.farmModel = await this.gltfLoader.loadAsync(`${this.BASE_PATH}/model/farm.glb`);
    this.handleFarmModel();
    // 处理道路
    this.farmRoadModel = await this.gltfLoader.loadAsync(`${this.BASE_PATH}/model/road.glb`);
    this.handleFarmRoadModel();
    // 处理人物
    this.characterModel = await this.gltfLoader.loadAsync(`${this.BASE_PATH}/model/character.glb`);
    this.handleCharacterModel();
    this.startAnimation();
    // 处理碰撞
    this.collicionModel = await this.gltfLoader.loadAsync(`${this.BASE_PATH}/model/pz.glb`);
    this.handCollisionModel();
  }
  handleFarmModel() {
    const farm = this.farmModel.scene;
    this.handleNode(farm, (node) => {
      if (node.name === '视频展示') node.material = this.videoMaterial;
      if (node.name === '视频展示2') node.material = this.videoMaterial2;
      if (node.name === '风车') gsap.to(node.rotation, { x: Math.PI * 2, duration: 10, repeat: -1, ease: 'linear' })
    })
    this.scene.add(farm);
  }
  handleFarmRoadModel() {
    const farmRoad = this.farmRoadModel.scene;
    this.handleNode(farmRoad, (node) => {
      node.material = this.roadMaterial;
    })
    this.scene.add(farmRoad);
  }
  handleCharacterModel() {
    const character = this.characterModel.scene;
    this.characterCapsule.start.copy(new THREE.Vector3(0, 4.25, 0)).add(new THREE.Vector3(0, this.CAPSULE_RADIUS, 0));
    this.characterCapsule.end.copy(new THREE.Vector3(0, 4.25, 0)).add(new THREE.Vector3(0, this.CAPSULE_HEIGHT, 0))
    this.characterMoveInstance = new MoveOne({
      instance: character,
      mixer: new THREE.AnimationMixer(character),
      spawnPosition: character.position.clone(),
    }, this.characterModel.animations, this.sound, {
      octree: this.octree,
      characterCapsule: this.characterCapsule,
      spawnCapsule: {
        start: this.characterCapsule.start.clone(),
        end: this.characterCapsule.end.clone(),
      },
    }, {
      camera: this.camera,
      cameraOffset: this.cameraOffset,
      orbControl: this.orbControl
    })
    this.scene.add(character);

    const geo = new THREE.CapsuleGeometry(this.CAPSULE_RADIUS, this.CAPSULE_HEIGHT, 4, 8);
    const mat = new THREE.MeshBasicMaterial({ color: 0xff0000, wireframe: true });
    const capsule = new THREE.Mesh(geo, mat);
    capsule.position.set(0, 4.25, 0);
    // character.add(capsule);
  }
  handleNode(parent, callBack) {
    parent.traverse((node) => {
      node.castShadow = true;
      node.receiveShadow = true;
      callBack && callBack(node);
    })
  }
  handCollisionModel() {
    const collicion = this.collicionModel.scene;
    this.octree.fromGraphNode(collicion);
  }
  startAnimation() {
    this.progressTo(100);
    const breathTimeline = gsap.timeline({ repeat: -1, yoyo: true });
    breathTimeline.to([".loading-bar", ".loading-text"], {
      duration: 2,
      color: "rgba(255, 255, 255, 0.3)",
      ease: "sine.inOut"
    }, 0).to(".loading-value", {
      duration: 2,
      color: "rgba(255, 255, 255, 0.8)",
      ease: "sine.inOut"
    }, 0).to('.loading', {
      duration: 2,
      backgroundColor: "rgba(174, 201, 114, 0.95)",
      ease: "sine.inOut"
    }, 0);
    gsap.to([this.camera.position, this.camera], {
      duration: 2,
      x: this.cameraAniimations.center.pos.x,
      y: this.cameraAniimations.center.pos.y,
      z: this.cameraAniimations.center.pos.z,
      zoom: this.cameraAniimations.center.zom,
      ease: 'power2.inOut',
      onUpdate: () => {
        this.camera.updateProjectionMatrix();
      }
    }, 0)

    // 第二个动画段：从center到laset
    gsap.to([this.camera.position, this.camera], {
      duration: 6, // 延长持续时间
      x: this.cameraAniimations.laset.pos.x,
      y: this.cameraAniimations.laset.pos.y,
      z: this.cameraAniimations.laset.pos.z,
      zoom: this.cameraAniimations.laset.zom,
      ease: 'power2.inOut',
      onUpdate: () => {
        this.camera.updateProjectionMatrix();
      }
    })
    this.doms.startGame.classList.add("active-cursor");
    gsap.to([".loaded", '.tip'], {
      duration: 1,
      opacity: 1,
      ease: "sine.inOut"
    });
  }
  initEvent() {
    this.doms.startGame.addEventListener('click', this.onStartGame.bind(this), false);
    this.doms.musicDom.addEventListener('click', this.onMusic.bind(this), false);
    this.doms.lightDom.addEventListener('click', this.onLight.bind(this), false);
    this.doms.photoDom.addEventListener('click', this.onPhoto.bind(this), false);
    this.doms.canvas.addEventListener('click', this.onCanvas.bind(this), false)
    window.addEventListener('mousemove', this.onMouseMove.bind(this), false)
    window.addEventListener('resize', this.onResize.bind(this), false);
    // 禁用右键菜单（上下文菜单）
    window.addEventListener('contextmenu', function (e) {
      e.preventDefault();
    });

    // 禁用双击事件（防止缩放）
    window.addEventListener('dblclick', function (e) {
      e.preventDefault();
    });

    // 额外措施：防止触摸设备上的长按选择
    window.addEventListener('touchstart', function (e) {
      if (e.touches.length > 1) {
        e.preventDefault();
      }
    });

    // 防止触摸设备上的手势缩放
    window.addEventListener('gesturestart', function (e) {
      e.preventDefault();
    });

    window.addEventListener('gesturechange', function (e) {
      e.preventDefault();
    });

    window.addEventListener('gestureend', function (e) {
      e.preventDefault();
    });
  }
  onStartGame() {
    this.sound.play('btn');
    gsap.to(".loading", {
      duration: 2,
      opacity: 0,
      ease: "sine.inOut",
      onComplete: () => {
        this.doms.parent.remove();
        this.sound.play('bgm');
        this.videoDom.forEach((item) => {
          item.play();
        })
      }
    })
    const startGameLine = gsap.timeline();
    startGameLine.to(".controls", {
      duration: 2,
      opacity: 1,
      ease: "sine.inOut"
    }).to(".right-music", {
      rotation: 360,
      duration: 10,
      repeat: -1,
      ease: "linear"
    }, "<"); // "<" 表示与上一个动画同时开始
  }
  onMusic() {
    this.sound.play('btn');
    const child_dom = this.doms.musicDom.children[0];
    this.musicStatus = !this.musicStatus;
    switch (this.musicStatus) {
      case true:
        this.sound.play('bgm');
        child_dom.src = `${this.BASE_PATH}/assets/music.png`
        break;
      case false:
        this.sound.stop('bgm');
        child_dom.src = `${this.BASE_PATH}/assets/stop_music.png`
        break;
    }
  }
  onLight() {
    this.sound.play('btn');
    const child_dom = this.doms.lightDom.children[0];
    this.lightStatus = !this.lightStatus;
    switch (this.lightStatus) {
      case true:
        this.changeLight(true)
        child_dom.src = `${this.BASE_PATH}/assets/light.png`
        break;
      case false:
        this.changeLight(false)
        child_dom.src = `${this.BASE_PATH}/assets/night.png`
        break;
    }
  }
  changeLight(flag) {
    gsap.to(this.ambientLight.color, {
      r: flag ? 1.0 : 0.25,
      g: flag ? 1.0 : 0.31,
      b: flag ? 1.0 : 0.78,
      duration: 1,
      ease: "power2.inOut",
    });

    gsap.to(this.ambientLight, {
      intensity: flag ? 2.7 : 0.9,
      duration: 1,
      ease: "power2.inOut",
    });

    gsap.to(this.directionLight, {
      intensity: flag ? 1 : 0.8,
      duration: 1,
      ease: "power2.inOut",
    });

    gsap.to(this.directionLight.color, {
      r: flag ? 1.0 : 0.25,
      g: flag ? 1.0 : 0.41,
      b: flag ? 1.0 : 0.88,
      duration: 1,
      ease: "power2.inOut",
    });
  }
  onPhoto() {
    if (this.characterMoveInstance) {
      this.sound.play('btn')
      this.characterMoveInstance.isCamera = !this.characterMoveInstance.isCamera;
      this.doms.messageDom.children[0].innerHTML = this.characterMoveInstance.isCamera ? '切换到跟随视角' : '切换到上帝视角';
      gsap.to(".message-box", {
        opacity: 1,
        duration: 3,
        ease: "sine.inOut",
        onComplete: () => {
          gsap.to(".message-box", {
            opacity: 0,
            duration: 1,
            ease: "sine.inOut"
          })
        }
      })
    }
  }
  onCanvas() {
    if (this.currentActionShowMore.object) {
      this.sound.play('btn');
      if (this.currentActionShowMore.name.includes('关于我')) {
        this.modal.openModal('about')
      } else if (this.currentActionShowMore.name.includes('关于项目')) {
        this.modal.openModal('item')
      } else if (this.currentActionShowMore.name === '视频展示') {
        this.modal.openModal('other1')
      }
      else if (this.currentActionShowMore.name === '视频展示2') {
        this.modal.openModal('other2')
      }
      else if (this.currentActionShowMore.name === '视频展示3') {
        this.modal.openModal('other3')
      }
    } else if (this.currentAnimal.object) {
      this.sound.play('click');
      // 让动物 放大缩小
      gsap.to(this.currentAnimal.object.scale, {
        x: 1.2,
        y: 1.2,
        z: 1.2,
        duration: 0.5,
        yoyo: true,
        repeat: 1,
        onComplete: () => {
          this.currentAnimal.object = null;
          this.currentAnimal.name = null;
        }
      })
    }
  }
  onMouseMove(event) {
    this.mouse.x = (event.clientX / window.innerWidth) * 2 - 1;
    this.mouse.y = -(event.clientY / window.innerHeight) * 2 + 1;
  }
  initRaycaster() {
    this.raycaster = new THREE.Raycaster();
    this.mouse = new THREE.Vector2();
  }
  checkRaycast() {
    if (!this.farmModel) return;
    this.raycaster.setFromCamera(this.mouse, this.camera);
    const intersects = this.raycaster.intersectObjects(this.farmModel.scene.children, true);
    if (intersects.length > 0) {
      const intersect = intersects[0];
      if (intersect.object.parent.name.includes('展示牌')) {
        this.currentActionShowMore.object = intersect.object.parent;
        this.currentActionShowMore.name = intersect.object.name;
        document.body.style.cursor = 'pointer';
      } else if (intersect.object.name.includes('animal')) {
        this.doms.canvas.classList.add('cursor-pointer');
        document.body.style.cursor = 'pointer';
        this.currentAnimal.object = intersect.object;
        this.currentAnimal.name = intersect.object.name;
      } else if (intersect.object.name.includes('视频展示')) {
        this.currentActionShowMore.object = intersect.object;
        this.currentActionShowMore.name = intersect.object.name;
        document.body.style.cursor = 'pointer';
      } else {
        this.currentActionShowMore.object = null;
        this.currentActionShowMore.name = null;
        this.currentAnimal.object = null;
        this.currentAnimal.name = null;
        document.body.style.cursor = 'default';
      }
    }
  }
  onResize() {
    this.sizes.width = window.innerWidth;
    this.sizes.height = window.innerHeight;
    const aspect = this.sizes.width / this.sizes.height;
    this.camera.left = -aspect * this._a;
    this.camera.right = aspect * this._a;
    this.camera.top = this._a;
    this.camera.bottom = -this._a;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(this.sizes.width, this.sizes.height);
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  }
  animate() {
    const delta = this.clock.getDelta();
    this.checkRaycast();
    // this.stats.update();
    this.orbControl.update();
    this.renderer.render(this.scene, this.camera);
    requestAnimationFrame(this.animate.bind(this));
  }
}

new App();