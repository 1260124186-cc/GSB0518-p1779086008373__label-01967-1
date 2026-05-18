/**
 * Toast 消息通知组件
 */

export class Toast {
    constructor() {
        this.container = document.getElementById('toast-container');
        this.toasts = [];
        this.defaultDuration = 3000;
    }

    /**
     * 显示 Toast 消息
     * @param {Object} options - 配置选项
     */
    show(options) {
        const {
            type = 'info',
            title = '',
            message = '',
            duration = this.defaultDuration,
            closable = true
        } = options;

        const toast = this.createToastElement(type, title, message, closable);
        this.container.appendChild(toast);
        this.toasts.push(toast);

        // 自动关闭
        if (duration > 0) {
            setTimeout(() => this.close(toast), duration);
        }

        return toast;
    }

    /**
     * 创建 Toast 元素
     */
    createToastElement(type, title, message, closable) {
        const toast = document.createElement('div');
        toast.className = `toast ${type}`;
        
        const iconSvg = this.getIcon(type);
        
        toast.innerHTML = `
            <svg class="toast-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                ${iconSvg}
            </svg>
            <div class="toast-content">
                ${title ? `<div class="toast-title">${title}</div>` : ''}
                ${message ? `<div class="toast-message">${message}</div>` : ''}
            </div>
            ${closable ? `
                <button class="toast-close">
                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                        <line x1="18" y1="6" x2="6" y2="18"/>
                        <line x1="6" y1="6" x2="18" y2="18"/>
                    </svg>
                </button>
            ` : ''}
        `;

        if (closable) {
            const closeBtn = toast.querySelector('.toast-close');
            closeBtn.addEventListener('click', () => this.close(toast));
        }

        return toast;
    }

    /**
     * 获取图标 SVG
     */
    getIcon(type) {
        const icons = {
            success: '<path d="M22 11.08V12a10 10 0 1 1-5.93-9.14"/><polyline points="22 4 12 14.01 9 11.01"/>',
            warning: '<path d="M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z"/><line x1="12" y1="9" x2="12" y2="13"/><line x1="12" y1="17" x2="12.01" y2="17"/>',
            error: '<circle cx="12" cy="12" r="10"/><line x1="15" y1="9" x2="9" y2="15"/><line x1="9" y1="9" x2="15" y2="15"/>',
            info: '<circle cx="12" cy="12" r="10"/><line x1="12" y1="16" x2="12" y2="12"/><line x1="12" y1="8" x2="12.01" y2="8"/>'
        };
        return icons[type] || icons.info;
    }

    /**
     * 关闭 Toast
     */
    close(toast) {
        if (!toast || !toast.parentElement) return;

        toast.style.animation = 'slideOut 0.3s ease forwards';
        
        setTimeout(() => {
            if (toast.parentElement) {
                toast.parentElement.removeChild(toast);
            }
            const index = this.toasts.indexOf(toast);
            if (index > -1) {
                this.toasts.splice(index, 1);
            }
        }, 300);
    }

    /**
     * 关闭所有 Toast
     */
    closeAll() {
        [...this.toasts].forEach(toast => this.close(toast));
    }

    // 便捷方法
    success(message, title = '成功') {
        return this.show({ type: 'success', title, message });
    }

    warning(message, title = '警告') {
        return this.show({ type: 'warning', title, message });
    }

    error(message, title = '错误') {
        return this.show({ type: 'error', title, message });
    }

    info(message, title = '提示') {
        return this.show({ type: 'info', title, message });
    }
}

// 添加淡出动画样式
const style = document.createElement('style');
style.textContent = `
    @keyframes slideOut {
        from {
            transform: translateX(0);
            opacity: 1;
        }
        to {
            transform: translateX(100%);
            opacity: 0;
        }
    }
`;
document.head.appendChild(style);

// 导出单例
export const toast = new Toast();
export default toast;
