/**
 * Canvas 管理模块
 * 负责 Canvas 的初始化、事件处理和基础渲染
 */

export class CanvasManager {
    constructor(canvasId) {
        this.canvas = document.getElementById(canvasId);
        this.ctx = this.canvas?.getContext('2d');

        this.width = 0;
        this.height = 0;

        // 视图变换
        this.transform = {
            x: 0,
            y: 0,
            scale: 1,
            rotation: 0
        };

        // 交互状态
        this.isDragging = false;
        this.lastMousePos = { x: 0, y: 0 };

        // 动画状态
        this.isAnimating = false;
        this.animationId = null;

        // 回调函数
        this.onRender = null;
        this.onResize = null;

        if (this.canvas) {
            this.init();
        }
    }

    /**
     * 初始化 Canvas
     */
    init() {
        this.resize();
        this.setupEventListeners();
        window.addEventListener('resize', () => this.resize());
    }

    /**
     * 调整 Canvas 大小
     */
    resize() {
        const container = this.canvas.parentElement;
        if (!container) return;

        const dpr = window.devicePixelRatio || 1;

        // 获取容器尺寸，设置最小值确保canvas可见
        this.width = Math.max(container.clientWidth || 400, 400);
        this.height = Math.max(container.clientHeight || 300, 300);

        this.canvas.width = this.width * dpr;
        this.canvas.height = this.height * dpr;
        this.canvas.style.width = `${this.width}px`;
        this.canvas.style.height = `${this.height}px`;

        // 重置变换后再设置缩放
        this.ctx.setTransform(1, 0, 0, 1, 0, 0);
        this.ctx.scale(dpr, dpr);

        // 重置视图到中心
        this.transform.x = this.width / 2;
        this.transform.y = this.height / 2;

        if (this.onResize) {
            this.onResize(this.width, this.height);
        }

        this.render();
    }

    /**
     * 设置事件监听器
     */
    setupEventListeners() {
        // 鼠标事件
        this.canvas.addEventListener('mousedown', (e) => this.onMouseDown(e));
        this.canvas.addEventListener('mousemove', (e) => this.onMouseMove(e));
        this.canvas.addEventListener('mouseup', () => this.onMouseUp());
        this.canvas.addEventListener('mouseleave', () => this.onMouseUp());

        // 触摸事件
        this.canvas.addEventListener('touchstart', (e) => this.onTouchStart(e));
        this.canvas.addEventListener('touchmove', (e) => this.onTouchMove(e));
        this.canvas.addEventListener('touchend', () => this.onTouchEnd());

        // 滚轮事件
        this.canvas.addEventListener('wheel', (e) => this.onWheel(e));
    }

    /**
     * 鼠标按下
     */
    onMouseDown(e) {
        this.isDragging = true;
        this.lastMousePos = this.getMousePos(e);
        this.canvas.style.cursor = 'grabbing';
    }

    /**
     * 鼠标移动
     */
    onMouseMove(e) {
        if (!this.isDragging) return;

        const pos = this.getMousePos(e);
        const dx = pos.x - this.lastMousePos.x;
        const dy = pos.y - this.lastMousePos.y;

        this.transform.x += dx;
        this.transform.y += dy;

        this.lastMousePos = pos;
        this.render();
    }

    /**
     * 鼠标松开
     */
    onMouseUp() {
        this.isDragging = false;
        this.canvas.style.cursor = 'grab';
    }

    /**
     * 触摸开始
     */
    onTouchStart(e) {
        e.preventDefault();
        if (e.touches.length === 1) {
            this.isDragging = true;
            this.lastMousePos = {
                x: e.touches[0].clientX,
                y: e.touches[0].clientY
            };
        }
    }

    /**
     * 触摸移动
     */
    onTouchMove(e) {
        e.preventDefault();
        if (!this.isDragging || e.touches.length !== 1) return;

        const pos = {
            x: e.touches[0].clientX,
            y: e.touches[0].clientY
        };

        const dx = pos.x - this.lastMousePos.x;
        const dy = pos.y - this.lastMousePos.y;

        this.transform.x += dx;
        this.transform.y += dy;

        this.lastMousePos = pos;
        this.render();
    }

    /**
     * 触摸结束
     */
    onTouchEnd() {
        this.isDragging = false;
    }

    /**
     * 滚轮缩放
     */
    onWheel(e) {
        e.preventDefault();

        const pos = this.getMousePos(e);
        const delta = -e.deltaY * 0.001;
        const newScale = Math.max(0.1, Math.min(10, this.transform.scale * (1 + delta)));

        // 以鼠标位置为中心缩放
        const scaleFactor = newScale / this.transform.scale;
        this.transform.x = pos.x - (pos.x - this.transform.x) * scaleFactor;
        this.transform.y = pos.y - (pos.y - this.transform.y) * scaleFactor;
        this.transform.scale = newScale;

        this.render();
    }

    /**
     * 获取鼠标位置
     */
    getMousePos(e) {
        const rect = this.canvas.getBoundingClientRect();
        return {
            x: e.clientX - rect.left,
            y: e.clientY - rect.top
        };
    }

    /**
     * 缩放
     */
    zoom(factor) {
        const newScale = Math.max(0.1, Math.min(10, this.transform.scale * factor));

        // 以画布中心为中心缩放
        const centerX = this.width / 2;
        const centerY = this.height / 2;
        const scaleFactor = newScale / this.transform.scale;

        this.transform.x = centerX - (centerX - this.transform.x) * scaleFactor;
        this.transform.y = centerY - (centerY - this.transform.y) * scaleFactor;
        this.transform.scale = newScale;

        this.render();
    }

    /**
     * 重置视图
     */
    resetView() {
        this.transform = {
            x: this.width / 2,
            y: this.height / 2,
            scale: 1,
            rotation: 0
        };
        this.render();
    }

    /**
     * 清空画布
     */
    clear() {
        this.ctx.clearRect(0, 0, this.width, this.height);
    }

    /**
     * 应用变换
     */
    applyTransform() {
        this.ctx.save();
        this.ctx.translate(this.transform.x, this.transform.y);
        this.ctx.scale(this.transform.scale, this.transform.scale);
        this.ctx.rotate(this.transform.rotation);
    }

    /**
     * 恢复变换
     */
    restoreTransform() {
        this.ctx.restore();
    }

    /**
     * 渲染
     */
    render() {
        if (!this.ctx) return;

        this.clear();

        // 绘制背景网格
        this.drawGrid();

        if (this.onRender) {
            this.applyTransform();
            this.onRender(this.ctx);
            this.restoreTransform();
        }
    }

    /**
     * 绘制背景网格
     */
    drawGrid() {
        const gridSize = 50 * this.transform.scale;
        const offsetX = this.transform.x % gridSize;
        const offsetY = this.transform.y % gridSize;

        this.ctx.strokeStyle = 'rgba(200, 200, 200, 0.3)';
        this.ctx.lineWidth = 1;

        // 垂直线
        for (let x = offsetX; x < this.width; x += gridSize) {
            this.ctx.beginPath();
            this.ctx.moveTo(x, 0);
            this.ctx.lineTo(x, this.height);
            this.ctx.stroke();
        }

        // 水平线
        for (let y = offsetY; y < this.height; y += gridSize) {
            this.ctx.beginPath();
            this.ctx.moveTo(0, y);
            this.ctx.lineTo(this.width, y);
            this.ctx.stroke();
        }
    }

    /**
     * 开始动画
     */
    startAnimation(callback) {
        this.isAnimating = true;

        const animate = (timestamp) => {
            if (!this.isAnimating) return;

            callback(timestamp);
            this.render();

            this.animationId = requestAnimationFrame(animate);
        };

        this.animationId = requestAnimationFrame(animate);
    }

    /**
     * 停止动画
     */
    stopAnimation() {
        this.isAnimating = false;
        if (this.animationId) {
            cancelAnimationFrame(this.animationId);
            this.animationId = null;
        }
    }

    /**
     * 切换动画
     */
    toggleAnimation(callback) {
        if (this.isAnimating) {
            this.stopAnimation();
        } else {
            this.startAnimation(callback);
        }
        return this.isAnimating;
    }

    /**
     * 屏幕坐标转世界坐标
     */
    screenToWorld(screenX, screenY) {
        return {
            x: (screenX - this.transform.x) / this.transform.scale,
            y: (screenY - this.transform.y) / this.transform.scale
        };
    }

    /**
     * 世界坐标转屏幕坐标
     */
    worldToScreen(worldX, worldY) {
        return {
            x: worldX * this.transform.scale + this.transform.x,
            y: worldY * this.transform.scale + this.transform.y
        };
    }

    /**
     * 导出为图片
     */
    exportImage(format = 'png') {
        return this.canvas.toDataURL(`image/${format}`);
    }

    /**
     * 进入全屏
     */
    async enterFullscreen() {
        try {
            await this.canvas.parentElement.requestFullscreen();
        } catch (err) {
            console.error('全屏失败:', err);
        }
    }

    /**
     * 退出全屏
     */
    async exitFullscreen() {
        try {
            await document.exitFullscreen();
        } catch (err) {
            console.error('退出全屏失败:', err);
        }
    }

    /**
     * 切换全屏
     */
    toggleFullscreen() {
        if (document.fullscreenElement) {
            this.exitFullscreen();
        } else {
            this.enterFullscreen();
        }
    }

    /**
     * 销毁
     */
    destroy() {
        this.stopAnimation();
        window.removeEventListener('resize', this.resize);
    }
}

export default CanvasManager;
