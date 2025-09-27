import * as THREE from 'three';

export default class MoveOne {
    constructor(models, animations, sound, colider, cameraInfo) {
        this.isCamera = true;
        this.model = models.instance;
        this.mixer = models.mixer;
        this.spawnPosition = models.spawnPosition;
        this.spawnCapsule = colider.spawnCapsule;
        this.animations = animations;
        this.currentAction = {
            instance: null,
            name: null,
        }
        this.sound = sound;
        this.octree = colider.octree;
        this.capsule = colider.characterCapsule;
        this.camera = cameraInfo.camera;
        this.cameraOffset = cameraInfo.cameraOffset;
        this.orbControl = cameraInfo.orbControl;
        this.clock = new THREE.Clock();
        this.GRAVITY = 30;
        this.angle = 0;
        this.playerVelocity = new THREE.Vector3();
        this.playerOnFloor = false;
        this.playerDirection = new THREE.Vector3();
        this.moveState = {};
        this.moveSpeed = 3;
        this.mobileControlsDom = {
            forward: document.querySelector('.up-arrow'),
            backward: document.querySelector('.down-arrow'),
            left: document.querySelector('.left-arrow'),
            right: document.querySelector('.right-arrow'),
        }
        this.cameraFollowSpeed = 0.05;
        this.lookAtFollowSpeed = 0.08;
        this.currentCameraOffset = new THREE.Vector3().copy(this.cameraOffset);
        this.initMobileControls();
        this.initAnimation();
        this.init();
        this.animate();
    }
    initMobileControls() {
        this.mobileControlsDom.forward.addEventListener('touchstart', () => {
            this.moveState.forward = true;
            this.sound.playFoot('foot');
        })
        this.mobileControlsDom.backward.addEventListener('touchstart', () => {
            this.moveState.backward = true;
            this.sound.playFoot('foot');
        })
        this.mobileControlsDom.left.addEventListener('touchstart', () => {
            this.moveState.left = true;
            this.sound.playFoot('foot');
        })
        this.mobileControlsDom.right.addEventListener('touchstart', () => {
            this.moveState.right = true;
            this.sound.playFoot('foot');
        })
        this.mobileControlsDom.forward.addEventListener('touchend', () => {
            this.moveState.forward = false;
            if (!this.isMoving()) {
                this.sound.stop('foot');
            }
        })
        this.mobileControlsDom.backward.addEventListener('touchend', () => {
            this.moveState.backward = false;
            if (!this.isMoving()) {
                this.sound.stop('foot');
            }
        })
        this.mobileControlsDom.left.addEventListener('touchend', () => {
            this.moveState.left = false;
            if (!this.isMoving()) {
                this.sound.stop('foot');
            }
        })
        this.mobileControlsDom.right.addEventListener('touchend', () => {
            this.moveState.right = false;
            if (!this.isMoving()) {
                this.sound.stop('foot');
            }
        })
    }
    initAnimation() {
        this.actions = {
            Idle: this.mixer.clipAction(this.animations[1]),
            Walk: this.mixer.clipAction(this.animations[5]),
            Run: this.mixer.clipAction(this.animations[3]),
            Jump: this.mixer.clipAction(this.animations[2]),
        };

        // 初始化所有动画
        for (const m in this.actions) {
            this.actions[m].enabled = true;
            this.actions[m].setEffectiveTimeScale(1);
            this.actions[m].setLoop(THREE.LoopRepeat);
            if (m !== 'Idle') {
                this.actions[m].setEffectiveWeight(0);
            } else {
                this.actions[m].setEffectiveWeight(1);
            }
        }

        // 设置跳跃动画只播放一次
        this.actions.Jump.setLoop(THREE.LoopOnce);
        this.actions.Jump.clampWhenFinished = true;

        this.currentAction.instance = this.actions.Idle;
        this.currentAction.instance.play();
        this.currentAction.name = 'Idle';
    }
    init() {
        window.addEventListener('keydown', e => {
            const key = event.key.toLowerCase();
            switch (key) {
                case 'w':
                    this.moveState.forward = true;
                    this.sound.playFoot('foot');
                    break;
                case 's':
                    this.moveState.backward = true;
                    this.sound.playFoot('foot');
                    break;
                case 'a':
                    this.moveState.left = true;
                    this.sound.playFoot('foot');
                    break;
                case 'd':
                    this.moveState.right = true;
                    this.sound.playFoot('foot');
                    break;
                default:
                    break;
            }
        });
        window.addEventListener('keyup', e => {
            const key = event.key.toLowerCase();
            switch (key) {
                case 'w':
                    this.moveState.forward = false;
                    if (!this.isMoving()) {
                        this.sound.stop('foot');
                    }
                    break;
                case 's':
                    this.moveState.backward = false;
                    if (!this.isMoving()) {
                        this.sound.stop('foot');
                    }
                    break;
                case 'a':
                    this.moveState.left = false;
                    if (!this.isMoving()) {
                        this.sound.stop('foot');
                    }
                    break;
                case 'd':
                    this.moveState.right = false;
                    if (!this.isMoving()) {
                        this.sound.stop('foot');
                    }
                    break;
                default:
                    break;
            }
        });
    }
    isMoving() {
        return this.moveState.forward || this.moveState.backward ||
            this.moveState.left || this.moveState.right;
    }
    handleContinuousMovement(deltaTime) {
        if (!this.model) return;

        // 保存当前Y轴速度
        const currentY = this.playerVelocity.y;

        // 重置水平速度（但不是Y轴速度）
        this.playerVelocity.x = 0;
        this.playerVelocity.z = 0;

        if (this.moveState.forward) {
            this.playerVelocity.z += this.moveSpeed;
        }
        if (this.moveState.backward) {
            this.playerVelocity.z -= this.moveSpeed;
        }
        if (this.moveState.left) {
            this.playerVelocity.x -= this.moveSpeed;
        }
        if (this.moveState.right) {
            this.playerVelocity.x += this.moveSpeed;
        }

        // 恢复Y轴速度
        this.playerVelocity.y = currentY;
    }

    updatePlayer(deltaTime) {
        if (!this.model) return;

        if (this.model.position.y < -20) {
            this.respawnCharacter();
            return;
        }

        // 应用重力
        if (!this.playerOnFloor) {
            this.playerVelocity.y -= this.GRAVITY * deltaTime;
        }

        // 应用移动
        const deltaVector = this.playerVelocity.clone().multiplyScalar(0.025);
        this.capsule.translate(deltaVector);

        this.playerCollisions();
        this.model.position.copy(this.capsule.start);
        this.model.position.y -= 2.2
        if (this.playerVelocity.length() > 0) {
            const angle = Math.atan2(-this.playerVelocity.x, -this.playerVelocity.z);
            this.model.rotation.y = angle;
        }
        
        if (this.isCamera) {
            this.updateCamera()
        }
    }
    playerCollisions() {
        const result = this.octree.capsuleIntersect(this.capsule);

        this.playerOnFloor = false;

        if (result) {
            this.playerOnFloor = result.normal.y > 0;

            if (result.depth >= 1e-10) {
                this.capsule.translate(result.normal.multiplyScalar(result.depth));
            }

            // 修复：只在需要时调整速度，而不是完全重置
            if (this.playerOnFloor) {
                // 当站在地面上时，将Y轴速度设为0（防止下沉）
                this.playerVelocity.y = Math.max(this.playerVelocity.y, 0);

                // 保留水平速度，允许爬坡
                // 可以根据坡度适当调整水平速度
                const slopeFactor = Math.max(0.5, result.normal.y); // 坡度越大，移动越容易
                this.playerVelocity.x *= slopeFactor;
                this.playerVelocity.z *= slopeFactor;
            } else {
                // 如果是侧面碰撞，调整水平速度
                const dot = this.playerVelocity.dot(result.normal);
                if (dot < 0) {
                    this.playerVelocity.addScaledVector(result.normal, -dot);
                }
            }
        }
    }
    respawnCharacter() {
        this.model.position.copy(this.spawnPosition);

        this.capsule.start = this.spawnCapsule.start.clone();
        this.capsule.end = this.spawnCapsule.end.clone();
        this.playerVelocity.set(0, 0, 0);
    }
    updateAnimation() {
        const isMoving = this.isMoving();
        let targetActionName = isMoving ? 'Walk' : 'Idle';

        if (this.currentAction.name === targetActionName) return;

        this.switchToAction(targetActionName);
    }

    switchToAction(targetActionName) {
        const targetAction = this.actions[targetActionName];
        const oldAction = this.currentAction.instance;

        const fadeDuration = 0.3;

        // 停止当前动画
        oldAction.fadeOut(fadeDuration);

        // 播放新动画
        targetAction.reset();
        targetAction.setEffectiveWeight(1);
        targetAction.fadeIn(fadeDuration);
        targetAction.play();

        this.currentAction.instance = targetAction;
        this.currentAction.name = targetActionName;
    }
    updateCamera() {
        if (!this.model) return;

        // 计算目标位置
        const targetCameraPosition = new THREE.Vector3(
            this.model.position.x + this.cameraOffset.x,
            this.model.position.y + this.cameraOffset.y,
            this.model.position.z + this.cameraOffset.z
        );

        const lookAtTarget = new THREE.Vector3(
            this.model.position.x,
            this.model.position.y + 1.5,
            this.model.position.z
        );

        // 平滑移动相机位置
        this.camera.position.lerp(targetCameraPosition, this.cameraFollowSpeed);

        // 创建平滑的看向效果
        const currentLookDirection = new THREE.Vector3();
        this.camera.getWorldDirection(currentLookDirection);

        const targetLookDirection = new THREE.Vector3()
            .subVectors(lookAtTarget, this.camera.position)
            .normalize();

        // 球面线性插值用于更自然的旋转
        const smoothedDirection = new THREE.Vector3();
        smoothedDirection.lerpVectors(currentLookDirection, targetLookDirection, this.lookAtFollowSpeed);

        const finalLookAt = new THREE.Vector3()
            .copy(this.camera.position)
            .add(smoothedDirection);

        this.camera.lookAt(finalLookAt);

        // 平滑更新轨道控制器目标
        if (this.orbControl) {
            this.orbControl.target.lerp(lookAtTarget, this.lookAtFollowSpeed);
            this.orbControl.update();
        }
    }
    animate() {
        const delta = this.clock.getDelta();
        if (this.mixer) {
            this.mixer.update(delta);
        }
        // 正确的执行顺序：先处理输入，再更新物理
        this.handleContinuousMovement(delta);
        this.updatePlayer(delta);
        this.updateAnimation();
        requestAnimationFrame(() => this.animate());
    }
}