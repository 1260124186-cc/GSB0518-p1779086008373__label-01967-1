/**
 * 模态框组件
 */

export class Modal {
    constructor() {
        this.container = document.getElementById('modal-container');
        this.currentModal = null;
        this.onClose = null;

        // 点击背景关闭
        this.container?.addEventListener('click', (e) => {
            if (e.target === this.container) {
                this.close();
            }
        });

        // ESC 键关闭
        document.addEventListener('keydown', (e) => {
            if (e.key === 'Escape' && this.currentModal) {
                this.close();
            }
        });
    }

    /**
     * 显示模态框
     */
    show(options) {
        const {
            title = '',
            content = '',
            footer = null,
            size = 'medium',
            closable = true,
            onClose = null
        } = options;

        this.onClose = onClose;

        const modal = this.createModalElement(title, content, footer, size, closable);
        this.container.innerHTML = '';
        this.container.appendChild(modal);
        this.container.classList.add('active');
        this.currentModal = modal;

        document.body.style.overflow = 'hidden';

        return this;
    }

    /**
     * 创建模态框元素
     */
    createModalElement(title, content, footer, size, closable) {
        const modal = document.createElement('div');
        modal.className = `modal modal-${size}`;

        modal.innerHTML = `
            <div class="modal-header">
                <h3 class="modal-title">${title}</h3>
                ${closable ? `
                    <button class="modal-close">
                        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                            <line x1="18" y1="6" x2="6" y2="18"/>
                            <line x1="6" y1="6" x2="18" y2="18"/>
                        </svg>
                    </button>
                ` : ''}
            </div>
            <div class="modal-body">
                ${typeof content === 'string' ? content : ''}
            </div>
            ${footer ? `<div class="modal-footer">${footer}</div>` : ''}
        `;

        if (content instanceof HTMLElement) {
            modal.querySelector('.modal-body').appendChild(content);
        }

        if (closable) {
            const closeBtn = modal.querySelector('.modal-close');
            closeBtn.addEventListener('click', () => this.close());
        }

        return modal;
    }

    /**
     * 关闭模态框
     */
    close() {
        if (!this.currentModal) return;

        this.container.classList.remove('active');
        this.currentModal = null;
        document.body.style.overflow = '';

        if (this.onClose) {
            this.onClose();
        }
    }

    /**
     * 确认对话框
     */
    confirm(options) {
        return new Promise((resolve) => {
            const {
                title = '确认',
                message = '',
                confirmText = '确定',
                cancelText = '取消',
                confirmType = 'primary'
            } = options;

            const footer = `
                <button class="btn btn-secondary" data-action="cancel">${cancelText}</button>
                <button class="btn btn-${confirmType}" data-action="confirm">${confirmText}</button>
            `;

            this.show({
                title,
                content: `<p>${message}</p>`,
                footer,
                closable: true,
                onClose: () => resolve(false)
            });

            const confirmBtn = this.currentModal.querySelector('[data-action="confirm"]');
            const cancelBtn = this.currentModal.querySelector('[data-action="cancel"]');

            confirmBtn.addEventListener('click', () => {
                this.close();
                resolve(true);
            });

            cancelBtn.addEventListener('click', () => {
                this.close();
                resolve(false);
            });
        });
    }

    /**
     * 提示对话框
     */
    alert(options) {
        return new Promise((resolve) => {
            const {
                title = '提示',
                message = '',
                buttonText = '确定'
            } = options;

            const footer = `
                <button class="btn btn-primary" data-action="ok">${buttonText}</button>
            `;

            this.show({
                title,
                content: `<p>${message}</p>`,
                footer,
                closable: true,
                onClose: () => resolve()
            });

            const okBtn = this.currentModal.querySelector('[data-action="ok"]');
            okBtn.addEventListener('click', () => {
                this.close();
                resolve();
            });
        });
    }
}

// 导出单例
export const modal = new Modal();
export default modal;
