import Info from './info';
export default class Modal {
    constructor(sound) {
        this.sound = sound;
        // 获取DOM元素
        this.closeModalButton = document.getElementById('closeModal');
        this.modalOverlay = document.getElementById('modalOverlay');
        // this.cancelButton = document.getElementById('cancelButton');
        this.confirmButton = document.getElementById('confirmButton');
        this.modalTitle = document.querySelector('.modal-title')
        this.modalContent = document.querySelector('.modal-content')
        // 添加关闭弹窗的事件监听
        this.closeModalButton.addEventListener('click', this.closeModal.bind(this), false);
        this.confirmButton.addEventListener('click', this.closeModal.bind(this), false);
        // 点击遮罩层也可以关闭弹窗
        this.modalOverlay.addEventListener('click', (e) => {
            if (e.target === modalOverlay) {
                this.closeModal();
            }
        });
    }
    openModal(name) {
        const options = Info[name];
        this.sound.play('btn');
        this.modalOverlay.classList.add('active');
        this.modalTitle.textContent = options.title;
        this.modalContent.innerHTML = options.content;
    }
    /**
     * 关闭模态框的方法
     * 该方法会移除模态框遮罩层的'active'类，从而关闭模态框
     */
    closeModal() {
        this.sound.play('btn');
        this.modalOverlay.classList.remove('active');
    }
}