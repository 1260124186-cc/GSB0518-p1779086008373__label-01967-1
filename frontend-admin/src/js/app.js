/**
 * 密铺分析系统 - 主应用入口
 */

// 导入模块
import { TessellationAnalyzer } from './tessellation/analyzer.js';
import { TessellationValidator } from './tessellation/validator.js';
import { SubstitutionSystem } from './tessellation/substitution.js';
import { EinsteinTileSystem } from './tessellation/einstein.js';
import { CanvasManager } from './visualization/canvas.js';
import { TessellationRenderer } from './visualization/renderer.js';
import { toast } from './ui/toast.js';
import { modal } from './ui/modal.js';
import { FileUploader } from './ui/upload.js';
import { TutorialSystem } from './education/tutorial.js';

/**
 * 主应用类
 */
class TessellationApp {
    constructor() {
        // 核心模块
        this.analyzer = new TessellationAnalyzer();
        this.validator = new TessellationValidator();
        this.substitution = new SubstitutionSystem();
        this.einstein = new EinsteinTileSystem();

        // 可视化模块
        this.canvasManager = null;
        this.renderer = new TessellationRenderer();

        // 替换法则画布
        this.substitutionCanvas = null;
        this.substitutionRenderer = new TessellationRenderer();

        // 爱因斯坦画布
        this.einsteinCanvas = null;
        this.einsteinRenderer = new TessellationRenderer();

        // UI 组件
        this.fileUploader = null;
        this.tutorial = new TutorialSystem();

        // 状态
        this.currentTab = 'analysis';
        this.selectedShape = null; // 初始不选中任何形状
        this.uploadedImage = null; // 上传的图片文件
        this.loadedImage = null;   // 加载的图片对象
        this.analysisResult = null;
        this.isAnalyzing = false;
        this.isAnimating = false;

        // 自定义形状
        this.customShapeVertices = null;
        this.customShapeSides = 6;

        // 全局引用
        window.toast = toast;
        window.modal = modal;
    }

    /**
     * 初始化应用
     */
    async init() {
        try {
            this.initNavigation();
            this.initCanvas();
            this.initFileUploader();
            this.initShapeSelector();
            this.initAnalysisPanel();
            this.initSubstitutionPanel();
            this.initEinsteinPanel();
            this.initEducationPanel();

            // 隐藏加载动画
            this.hideLoading();

            // 初始化预览
            this.initEinsteinPreviews();

            // 等待DOM完全渲染后
            requestAnimationFrame(() => {
                this.canvasManager.resize();
                this.substitutionCanvas?.resize();
                this.einsteinCanvas?.resize();
                // 初始状态不绘制预览，显示提示
            });

            toast.success('系统已就绪', '欢迎使用密铺分析系统');
        } catch (error) {
            console.error('初始化失败:', error);
            toast.error('初始化失败，请刷新页面重试');
        }
    }

    /**
     * 初始化导航
     */
    initNavigation() {
        const tabs = document.querySelectorAll('.nav-tab');

        tabs.forEach(tab => {
            tab.addEventListener('click', () => {
                const targetTab = tab.dataset.tab;
                this.switchTab(targetTab);

                tabs.forEach(t => t.classList.remove('active'));
                tab.classList.add('active');
            });
        });
    }

    /**
     * 切换标签页
     */
    switchTab(tabId) {
        const panels = document.querySelectorAll('.panel');
        panels.forEach(panel => panel.classList.remove('active'));

        const targetPanel = document.getElementById(`panel-${tabId}`);
        if (targetPanel) {
            targetPanel.classList.add('active');
        }

        this.currentTab = tabId;

        // 调整相应的画布大小并渲染
        setTimeout(() => {
            switch (tabId) {
                case 'analysis':
                    this.canvasManager?.resize();
                    break;
                case 'substitution':
                    this.substitutionCanvas?.resize();
                    // 如果还没有生成过，自动应用一次
                    if (this.substitutionRenderer.getTileCount() === 0) {
                        this.applySubstitution();
                    } else {
                        this.substitutionCanvas?.render();
                    }
                    break;
                case 'einstein':
                    this.einsteinCanvas?.resize();
                    this.einsteinCanvas?.render();
                    break;
                case 'education':
                    this.tutorial.initSectionContent(this.tutorial.currentSection);
                    break;
            }
        }, 100);
    }

    /**
     * 初始化主画布
     */
    initCanvas() {
        // 主分析画布
        this.canvasManager = new CanvasManager('tessellation-canvas');
        this.canvasManager.onRender = (ctx) => {
            this.renderer.render(ctx);
        };

        // 画布控制按钮
        document.getElementById('zoom-in')?.addEventListener('click', () => {
            this.canvasManager.zoom(1.2);
        });

        document.getElementById('zoom-out')?.addEventListener('click', () => {
            this.canvasManager.zoom(0.8);
        });

        document.getElementById('reset-view')?.addEventListener('click', () => {
            this.canvasManager.resetView();
        });

        document.getElementById('toggle-animation')?.addEventListener('click', () => {
            this.toggleAnimation();
        });

        // 替换法则画布
        this.substitutionCanvas = new CanvasManager('substitution-canvas');
        this.substitutionCanvas.onRender = (ctx) => {
            this.substitutionRenderer.render(ctx);
        };

        // 爱因斯坦画布
        this.einsteinCanvas = new CanvasManager('einstein-canvas');
        this.einsteinCanvas.onRender = (ctx) => {
            this.einsteinRenderer.render(ctx);
        };
    }

    /**
     * 初始化文件上传
     */
    initFileUploader() {
        this.fileUploader = new FileUploader({
            onFileSelect: (file) => {
                toast.info(`已选择文件: ${file.name}`);
                this.uploadedImage = file;

                // 取消形状选中
                this.selectedShape = null;
                document.querySelectorAll('.shape-btn').forEach(b => b.classList.remove('selected'));

                // 隐藏提示，显示图片密铺
                document.getElementById('canvas-overlay')?.classList.add('hidden');
                this.drawImageTessellation(file);
            },
            onFileRemove: () => {
                toast.info('已移除文件');
                this.uploadedImage = null;
                this.loadedImage = null;

                // 显示提示
                if (!this.selectedShape) {
                    document.getElementById('canvas-overlay')?.classList.remove('hidden');
                    this.renderer.setTiles([]);
                    this.canvasManager.render();
                }
            }
        });
    }

    /**
     * 绘制图片密铺
     */
    drawImageTessellation(file) {
        const reader = new FileReader();
        reader.onload = (e) => {
            const img = new Image();
            img.onload = () => {
                // 保存图片对象以便后续使用
                this.loadedImage = img;
                // 使用图片生成密铺
                const tiles = this.generateImageTiles(img);
                this.renderer.setTiles(tiles);
                this.renderer.fitToView(this.canvasManager);
                this.canvasManager.render();
                document.getElementById('tile-count').textContent = tiles.length;
            };
            img.src = e.target.result;
        };
        reader.readAsDataURL(file);
    }

    /**
     * 重新绘制当前密铺（根据上传的图片或选中的形状）
     */
    redrawCurrentTessellation() {
        if (this.uploadedImage && this.loadedImage) {
            // 如果有上传的图片，重新绘制图片密铺
            const tiles = this.generateImageTiles(this.loadedImage);
            this.renderer.setTiles(tiles);
            this.renderer.fitToView(this.canvasManager);
            this.canvasManager.render();
            document.getElementById('tile-count').textContent = tiles.length;
        } else if (this.selectedShape === 'custom') {
            // 自定义形状
            this.drawCustomShapePreview();
        } else if (this.selectedShape) {
            // 如果选中了形状，重新绘制形状密铺
            this.drawShapePreview(this.selectedShape);
        }
    }

    /**
     * 从图片生成密铺瓷砖
     */
    generateImageTiles(img) {
        const tiles = [];
        const options = this.getTransformOptions();
        const { allowRotation, allowMirror, allowTranslation } = options;

        // 计算瓷砖大小（保持图片宽高比）
        const maxSize = 80;
        const aspectRatio = img.width / img.height;
        let tileWidth, tileHeight;

        if (aspectRatio >= 1) {
            tileWidth = maxSize;
            tileHeight = maxSize / aspectRatio;
        } else {
            tileHeight = maxSize;
            tileWidth = maxSize * aspectRatio;
        }

        // 如果不允许平移，只显示一个瓷砖
        if (!allowTranslation) {
            const hw = tileWidth / 2;
            const hh = tileHeight / 2;
            tiles.push({
                type: 'image',
                vertices: [
                    { x: -hw, y: -hh },
                    { x: hw, y: -hh },
                    { x: hw, y: hh },
                    { x: -hw, y: hh }
                ],
                image: img
            });
            return tiles;
        }

        const count = 5;

        for (let row = -count; row <= count; row++) {
            for (let col = -count; col <= count; col++) {
                const x = col * tileWidth;
                const y = row * tileHeight;

                // 创建矩形瓷砖
                const hw = tileWidth / 2;
                const hh = tileHeight / 2;

                let vertices = [
                    { x: x - hw, y: y - hh },
                    { x: x + hw, y: y - hh },
                    { x: x + hw, y: y + hh },
                    { x: x - hw, y: y + hh }
                ];

                // 应用镜像
                if (allowMirror && (row + col) % 2 === 1) {
                    vertices = [
                        { x: x + hw, y: y - hh },
                        { x: x - hw, y: y - hh },
                        { x: x - hw, y: y + hh },
                        { x: x + hw, y: y + hh }
                    ];
                }

                // 应用旋转
                if (allowRotation && (row + col) % 4 !== 0) {
                    const rotation = ((row + col) % 4) * Math.PI / 2;
                    const cos = Math.cos(rotation);
                    const sin = Math.sin(rotation);
                    vertices = vertices.map(v => ({
                        x: x + (v.x - x) * cos - (v.y - y) * sin,
                        y: y + (v.x - x) * sin + (v.y - y) * cos
                    }));
                }

                tiles.push({
                    type: 'image',
                    vertices: vertices,
                    image: img
                });
            }
        }

        return tiles;
    }

    /**
     * 初始化形状选择器
     */
    initShapeSelector() {
        const shapeButtons = document.querySelectorAll('.shape-btn');

        shapeButtons.forEach(btn => {
            btn.addEventListener('click', () => {
                const shape = btn.dataset.shape;
                this.selectShape(shape);

                shapeButtons.forEach(b => b.classList.remove('selected'));
                btn.classList.add('selected');
            });
        });

        // 自定义形状功能
        this.initCustomShapeEditor();
    }

    /**
     * 初始化自定义形状编辑器
     */
    initCustomShapeEditor() {
        const toggleBtn = document.getElementById('toggle-custom-shape');
        const editor = document.getElementById('custom-shape-editor');
        const applyBtn = document.getElementById('apply-custom-shape');

        toggleBtn?.addEventListener('click', () => {
            const isHidden = editor.style.display === 'none';
            editor.style.display = isHidden ? 'block' : 'none';
            toggleBtn.classList.toggle('active', isHidden);
        });

        applyBtn?.addEventListener('click', () => {
            this.applyCustomShape();
        });
    }

    /**
     * 应用自定义形状
     */
    applyCustomShape() {
        const sidesInput = document.getElementById('custom-sides');
        const verticesInput = document.getElementById('custom-vertices');

        let vertices = null;
        const sides = parseInt(sidesInput?.value) || 6;

        // 尝试解析自定义顶点
        if (verticesInput?.value.trim()) {
            try {
                vertices = JSON.parse(verticesInput.value);
                if (!Array.isArray(vertices) || vertices.length < 3) {
                    toast.error('顶点数据格式错误，至少需要3个顶点');
                    return;
                }
                // 验证每个顶点都有 x 和 y
                for (const v of vertices) {
                    if (typeof v.x !== 'number' || typeof v.y !== 'number') {
                        toast.error('每个顶点必须包含数字类型的 x 和 y 坐标');
                        return;
                    }
                }
            } catch (e) {
                toast.error('JSON 格式错误，请检查顶点数据');
                return;
            }
        }

        // 清除预设形状选中状态
        document.querySelectorAll('.shape-btn').forEach(b => b.classList.remove('selected'));

        // 清除上传的图片
        if (this.uploadedImage) {
            this.uploadedImage = null;
            this.fileUploader?.removeFile();
        }

        // 设置自定义形状
        this.selectedShape = 'custom';
        this.customShapeVertices = vertices;
        this.customShapeSides = sides;

        document.getElementById('canvas-overlay')?.classList.add('hidden');

        // 绘制自定义形状
        this.drawCustomShapePreview();

        toast.success(`已应用自定义${vertices ? '多边形' : sides + '边形'}`);
    }

    /**
     * 绘制自定义形状预览
     */
    drawCustomShapePreview() {
        const options = this.getTransformOptions();
        const tiles = this.generateCustomShapeTiles(options);

        this.renderer.setTiles(tiles);

        if (this.canvasManager.width > 0 && this.canvasManager.height > 0) {
            this.renderer.fitToView(this.canvasManager);
        }

        this.canvasManager.render();
        document.getElementById('tile-count').textContent = tiles.length;
    }

    /**
     * 生成自定义形状瓷砖
     */
    generateCustomShapeTiles(options = {}) {
        const { allowRotation = true, allowMirror = false, allowTranslation = true } = options;
        const tiles = [];
        const colors = ['#6366F1', '#8B5CF6', '#A855F7', '#D946EF', '#EC4899'];
        const size = 30;

        // 获取基础顶点
        let baseVertices;
        if (this.customShapeVertices) {
            // 使用用户提供的顶点
            baseVertices = this.customShapeVertices;
        } else {
            // 生成正多边形顶点
            const sides = this.customShapeSides || 6;
            baseVertices = [];
            for (let i = 0; i < sides; i++) {
                const angle = (2 * Math.PI * i / sides) - Math.PI / 2;
                baseVertices.push({
                    x: Math.cos(angle),
                    y: Math.sin(angle)
                });
            }
        }

        // 计算边界框以确定间距
        let minX = Infinity, maxX = -Infinity, minY = Infinity, maxY = -Infinity;
        for (const v of baseVertices) {
            minX = Math.min(minX, v.x);
            maxX = Math.max(maxX, v.x);
            minY = Math.min(minY, v.y);
            maxY = Math.max(maxY, v.y);
        }
        const width = (maxX - minX) * size;
        const height = (maxY - minY) * size;

        if (!allowTranslation) {
            // 只显示一个瓷砖
            const vertices = baseVertices.map(v => ({
                x: v.x * size,
                y: v.y * size
            }));
            tiles.push({
                type: 'custom',
                vertices: vertices,
                color: colors[0]
            });
            return tiles;
        }

        const count = 4;
        let colorIndex = 0;

        for (let row = -count; row <= count; row++) {
            for (let col = -count; col <= count; col++) {
                const offsetX = (row % 2) * (width / 2);
                const x = col * width * 1.05 + offsetX;
                const y = row * height * 0.9;

                let rotation = 0;
                if (allowRotation && (row + col) % 2 === 1) {
                    rotation = Math.PI / baseVertices.length;
                }

                const cos = Math.cos(rotation);
                const sin = Math.sin(rotation);

                let vertices = baseVertices.map(v => {
                    const rx = v.x * cos - v.y * sin;
                    const ry = v.x * sin + v.y * cos;
                    return {
                        x: rx * size + x,
                        y: ry * size + y
                    };
                });

                // 镜像
                if (allowMirror && (row + col) % 3 === 0) {
                    vertices = vertices.map(v => ({
                        x: 2 * x - v.x,
                        y: v.y
                    }));
                }

                tiles.push({
                    type: 'custom',
                    vertices: vertices,
                    color: colors[colorIndex % colors.length]
                });
                colorIndex++;
            }
        }

        return tiles;
    }

    /**
     * 选择形状
     */
    selectShape(shape) {
        this.selectedShape = shape;

        // 清除上传的图片
        if (this.uploadedImage) {
            this.uploadedImage = null;
            this.fileUploader?.removeFile();
        }

        document.getElementById('canvas-overlay')?.classList.add('hidden');

        // 绘制预览
        this.drawShapePreview(shape);
    }

    /**
     * 绘制形状预览
     */
    drawShapePreview(shape) {
        const options = this.getTransformOptions();
        const tiles = this.generateShapeTiles(shape, 3, options);

        this.renderer.setTiles(tiles);

        // 确保画布尺寸有效
        if (this.canvasManager.width > 0 && this.canvasManager.height > 0) {
            this.renderer.fitToView(this.canvasManager);
        }

        this.canvasManager.render();

        document.getElementById('tile-count').textContent = tiles.length;
    }

    /**
     * 获取变换选项
     */
    getTransformOptions() {
        return {
            allowRotation: document.getElementById('allow-rotation')?.checked ?? true,
            allowMirror: document.getElementById('allow-mirror')?.checked ?? false,
            allowTranslation: document.getElementById('allow-translation')?.checked ?? true
        };
    }

    /**
     * 生成形状瓷砖
     */
    generateShapeTiles(shape, iterations = 2, options = {}) {
        const { allowRotation = true, allowMirror = false, allowTranslation = true } = options;

        // 如果不允许平移，只显示单个或少量瓷砖
        const actualIterations = allowTranslation ? iterations : 1;

        switch (shape) {
            case 'triangle':
                return this.generateTriangleTessellation(actualIterations, allowRotation, allowMirror, allowTranslation);
            case 'square':
                return this.generateSquareTessellation(actualIterations, allowRotation, allowMirror, allowTranslation);
            case 'hexagon':
                return this.generateHexagonTessellation(actualIterations, allowRotation, allowMirror, allowTranslation);
            case 'pentagon':
                return this.generatePentagonTessellation(actualIterations, allowRotation, allowMirror, allowTranslation);
            case 'hat':
            case 'spectre':
            case 'turtle':
            case 'chevron':
            case 'comet':
            case 'equilateral':
                this.einstein.setTileType(shape);
                this.einstein.setChirality(allowMirror ? 'both' : 'right');
                return this.einstein.generate(actualIterations, allowTranslation);
            default:
                return this.generateSquareTessellation(actualIterations, allowRotation, allowMirror, allowTranslation);
        }
    }

    /**
     * 生成三角形密铺（正三角形可以完美密铺）
     */
    generateTriangleTessellation(iterations, allowRotation, allowMirror, allowTranslation = true) {
        const tiles = [];
        const colors = ['#6366F1', '#8B5CF6', '#A855F7', '#D946EF', '#EC4899'];
        const size = 40;
        const h = size * Math.sqrt(3) / 2;

        // 如果不允许平移，只显示一个瓷砖
        if (!allowTranslation) {
            const vertices = this.getTriangleVertices(0, 0, size, false);
            tiles.push({
                type: 'triangle',
                vertices: vertices,
                color: colors[0]
            });
            return tiles;
        }

        const rows = 4 + iterations * 2;
        const cols = 6 + iterations * 3;

        let colorIndex = 0;

        for (let row = -rows; row <= rows; row++) {
            for (let col = -cols; col <= cols; col++) {
                const baseX = col * size;
                const baseY = row * h * 2;
                const offsetY = (col % 2 === 0) ? 0 : h;

                const upVertices = this.getTriangleVertices(baseX, baseY + offsetY, size, false);
                tiles.push({
                    type: 'triangle',
                    vertices: upVertices,
                    color: colors[colorIndex % colors.length]
                });
                colorIndex++;

                if (allowRotation) {
                    const downVertices = this.getTriangleVertices(baseX + size/2, baseY + offsetY + h, size, true);
                    tiles.push({
                        type: 'triangle',
                        vertices: downVertices,
                        color: colors[colorIndex % colors.length]
                    });
                    colorIndex++;
                }
            }
        }

        return tiles;
    }

    /**
     * 获取三角形顶点
     */
    getTriangleVertices(cx, cy, size, inverted) {
        const h = size * Math.sqrt(3) / 2;
        if (inverted) {
            return [
                { x: cx, y: cy },
                { x: cx + size/2, y: cy - h },
                { x: cx - size/2, y: cy - h }
            ];
        } else {
            return [
                { x: cx, y: cy },
                { x: cx + size/2, y: cy + h },
                { x: cx - size/2, y: cy + h }
            ];
        }
    }

    /**
     * 生成正方形密铺
     */
    generateSquareTessellation(iterations, allowRotation, allowMirror, allowTranslation = true) {
        const tiles = [];
        const colors = ['#6366F1', '#8B5CF6', '#A855F7', '#D946EF', '#EC4899'];
        const size = 50;

        // 如果不允许平移，只显示一个瓷砖
        if (!allowTranslation) {
            const half = size / 2;
            tiles.push({
                type: 'square',
                vertices: [
                    { x: -half, y: -half },
                    { x: half, y: -half },
                    { x: half, y: half },
                    { x: -half, y: half }
                ],
                color: colors[0]
            });
            return tiles;
        }

        const count = 4 + iterations * 2;
        let colorIndex = 0;

        for (let row = -count; row <= count; row++) {
            for (let col = -count; col <= count; col++) {
                const x = col * size;
                const y = row * size;
                const rotation = allowRotation && ((row + col) % 2 === 1) ? Math.PI / 4 : 0;

                let vertices;
                if (rotation !== 0) {
                    const s = size / Math.sqrt(2);
                    vertices = [
                        { x: x, y: y - s },
                        { x: x + s, y: y },
                        { x: x, y: y + s },
                        { x: x - s, y: y }
                    ];
                } else {
                    const half = size / 2;
                    vertices = [
                        { x: x - half, y: y - half },
                        { x: x + half, y: y - half },
                        { x: x + half, y: y + half },
                        { x: x - half, y: y + half }
                    ];
                }

                tiles.push({
                    type: 'square',
                    vertices: vertices,
                    color: colors[colorIndex % colors.length],
                    rotation: rotation
                });
                colorIndex++;
            }
        }

        return tiles;
    }

    /**
     * 生成六边形密铺（蜂窝状）
     */
    generateHexagonTessellation(iterations, allowRotation, allowMirror, allowTranslation = true) {
        const tiles = [];
        const colors = ['#6366F1', '#8B5CF6', '#A855F7', '#D946EF', '#EC4899'];
        const size = 30;

        // 如果不允许平移，只显示一个瓷砖（尖顶，与左侧图标一致）
        if (!allowTranslation) {
            const vertices = this.getHexagonVertices(0, 0, size, -Math.PI / 6);
            tiles.push({
                type: 'hexagon',
                vertices: vertices,
                color: colors[0]
            });
            return tiles;
        }

        const count = 3 + iterations * 2;
        let colorIndex = 0;

        if (allowRotation) {
            // 允许旋转：平顶六边形密铺（旋转30度更紧密）
            const w = size * Math.sqrt(3);
            const h = size * 1.5;

            for (let row = -count; row <= count; row++) {
                for (let col = -count; col <= count; col++) {
                    const offsetX = (row % 2) * (w / 2);
                    const x = col * w + offsetX;
                    const y = row * h;

                    const vertices = this.getHexagonVertices(x, y, size, Math.PI / 6);

                    tiles.push({
                        type: 'hexagon',
                        vertices: vertices,
                        color: colors[colorIndex % colors.length]
                    });
                    colorIndex++;
                }
            }
        } else {
            // 不允许旋转：尖顶六边形（与左侧图标一致）
            const w = size * 1.5;
            const h = size * Math.sqrt(3);

            for (let row = -count; row <= count; row++) {
                for (let col = -count; col <= count; col++) {
                    const x = col * w;
                    const y = row * h + (col % 2 === 0 ? 0 : h / 2);

                    const vertices = this.getHexagonVertices(x, y, size, -Math.PI / 6);

                    tiles.push({
                        type: 'hexagon',
                        vertices: vertices,
                        color: colors[colorIndex % colors.length]
                    });
                    colorIndex++;
                }
            }
        }

        return tiles;
    }

    /**
     * 获取六边形顶点
     */
    getHexagonVertices(cx, cy, size, rotation = 0) {
        const vertices = [];
        for (let i = 0; i < 6; i++) {
            const angle = (Math.PI / 3) * i + rotation;
            vertices.push({
                x: cx + size * Math.cos(angle),
                y: cy + size * Math.sin(angle)
            });
        }
        return vertices;
    }

    /**
     * 生成五边形密铺（正五边形）
     * 注意：正五边形无法完美密铺平面，使用边对边贴合的排列
     */
    generatePentagonTessellation(iterations, allowRotation, allowMirror, allowTranslation = true) {
        const tiles = [];
        const colors = ['#6366F1', '#8B5CF6', '#A855F7', '#D946EF', '#EC4899'];
        const size = 20;

        // 如果不允许平移，只显示一个瓷砖
        if (!allowTranslation) {
            const vertices = this.getRegularPentagonVertices(0, 0, size, 0);
            tiles.push({
                type: 'pentagon',
                vertices: vertices,
                color: colors[0]
            });
            return tiles;
        }

        let colorIndex = 0;

        if (allowRotation) {
            // 允许旋转：两个五边形边对边贴合（一个朝上，一个朝下）
            const r = size;
            const angle36 = Math.PI / 5;

            // 内切圆半径（从中心到边中点的距离）
            const apothem = r * Math.cos(angle36);

            // 两个边对边贴合的五边形中心距离
            const edgeToEdgeDist = 2 * apothem;

            // 边长
            const sideLength = 2 * r * Math.sin(angle36);

            // 水平间距（一对五边形的宽度）
            const pairWidth = sideLength;
            const hSpacing = pairWidth * 1.05;

            // 垂直间距
            const vSpacing = edgeToEdgeDist + r * 0.4;

            const count = 5 + iterations;

            for (let row = -count; row <= count; row++) {
                for (let col = -count; col <= count; col++) {
                    const offsetX = (row % 2) * (hSpacing / 2);
                    const x = col * hSpacing + offsetX;
                    const y = row * vSpacing;

                    // 第一个五边形（顶点朝上）
                    tiles.push({
                        type: 'pentagon',
                        vertices: this.getRegularPentagonVertices(x, y - edgeToEdgeDist / 2, size, 0),
                        color: colors[colorIndex % colors.length]
                    });
                    colorIndex++;

                    // 第二个五边形（顶点朝下，底边与第一个的底边贴合）
                    tiles.push({
                        type: 'pentagon',
                        vertices: this.getRegularPentagonVertices(x, y + edgeToEdgeDist / 2, size, Math.PI),
                        color: colors[colorIndex % colors.length]
                    });
                    colorIndex++;
                }
            }
        } else {
            // 不允许旋转：简单网格排列（与左侧图标方向一致）
            const spacing = size * 2.2;
            const count = 4 + iterations;

            for (let row = -count; row <= count; row++) {
                for (let col = -count; col <= count; col++) {
                    const offsetX = (row % 2) * (spacing / 2);
                    const x = col * spacing + offsetX;
                    const y = row * spacing * 0.85;

                    const vertices = this.getRegularPentagonVertices(x, y, size, 0);

                    tiles.push({
                        type: 'pentagon',
                        vertices: vertices,
                        color: colors[colorIndex % colors.length]
                    });
                    colorIndex++;
                }
            }
        }

        return tiles;
    }

    /**
     * 获取正五边形顶点
     */
    getRegularPentagonVertices(cx, cy, size, rotation = 0) {
        const vertices = [];
        for (let i = 0; i < 5; i++) {
            // 从顶部开始（-90度），顺时针
            const angle = (Math.PI * 2 * i / 5) - Math.PI / 2 + rotation;
            vertices.push({
                x: cx + size * Math.cos(angle),
                y: cy + size * Math.sin(angle)
            });
        }
        return vertices;
    }

    /**
     * 初始化分析面板
     */
    initAnalysisPanel() {
        const analyzeBtn = document.getElementById('analyze-btn');
        const exportBtn = document.getElementById('export-report');

        analyzeBtn?.addEventListener('click', () => this.runAnalysis());
        exportBtn?.addEventListener('click', () => this.exportReport());

        // 变换选项变化时重新绘制
        ['allow-rotation', 'allow-mirror', 'allow-translation'].forEach(id => {
            const checkbox = document.getElementById(id);
            if (checkbox) {
                checkbox.addEventListener('change', () => {
                    this.redrawCurrentTessellation();
                });
                // 同时监听 click 事件作为备用
                checkbox.parentElement?.addEventListener('click', () => {
                    setTimeout(() => {
                        this.redrawCurrentTessellation();
                    }, 10);
                });
            }
        });

        // 可折叠区域 - 点击标题或按钮都可以展开/收起
        document.querySelectorAll('.result-section-title').forEach(title => {
            title.addEventListener('click', (e) => {
                const btn = title.querySelector('.toggle-btn');
                if (!btn) return;

                const targetId = btn.dataset.target;
                const target = document.getElementById(targetId);

                if (target) {
                    target.classList.toggle('collapsed');
                    btn.classList.toggle('collapsed');
                }
            });
        });
    }

    /**
     * 运行分析
     */
    async runAnalysis() {
        if (this.isAnalyzing) return;

        const analyzeBtn = document.getElementById('analyze-btn');
        analyzeBtn?.classList.add('loading');
        this.isAnalyzing = true;

        try {
            const options = {
                allowRotation: document.getElementById('allow-rotation')?.checked ?? true,
                allowMirror: document.getElementById('allow-mirror')?.checked ?? false,
                allowTranslation: document.getElementById('allow-translation')?.checked ?? true
            };

            const shape = { type: this.selectedShape };

            // 如果有上传的图像，尝试提取轮廓
            if (this.fileUploader.getFile()) {
                const contours = await this.fileUploader.extractContours();
                if (contours) {
                    shape.vertices = contours.vertices;
                }
            }

            this.analysisResult = await this.analyzer.analyze(shape, options);
            this.displayAnalysisResult(this.analysisResult);

            // 生成密铺可视化
            const tiles = this.generateShapeTiles(this.selectedShape, 3);
            this.renderer.setTiles(tiles);
            this.renderer.fitToView(this.canvasManager);
            this.canvasManager.render();

            document.getElementById('tile-count').textContent = tiles.length;

            toast.success('分析完成');
        } catch (error) {
            console.error('分析错误:', error);
            toast.error('分析失败，请重试');
        } finally {
            analyzeBtn?.classList.remove('loading');
            this.isAnalyzing = false;
        }
    }

    /**
     * 显示分析结果
     */
    displayAnalysisResult(result) {
        document.getElementById('result-placeholder').style.display = 'none';
        document.getElementById('result-sections').style.display = 'flex';

        // 类型徽章
        const typeContainer = document.getElementById('result-type');
        let typeBadges = '';

        if (result.isTessellatable) {
            typeBadges += `<span class="result-badge success">可密铺</span>`;
        } else {
            typeBadges += `<span class="result-badge danger">不可密铺</span>`;
        }

        if (result.type === 'periodic') {
            typeBadges += `<span class="result-badge info">周期性</span>`;
        } else if (result.type === 'aperiodic') {
            typeBadges += `<span class="result-badge warning">非周期性</span>`;
        }

        if (result.symmetryGroup) {
            typeBadges += `<span class="result-badge">${result.symmetryGroup}</span>`;
        }

        typeContainer.innerHTML = typeBadges;

        // 摘要
        document.getElementById('result-summary').innerHTML = `<p>${result.summary}</p>`;

        // 证明过程
        document.getElementById('proof-content').textContent = result.proof.join('\n');

        // 替换法则
        if (result.substitutionRules) {
            const rulesHtml = result.substitutionRules.map(rule => `
                <div class="substitution-rule">
                    <span>${rule.name}</span>
                    <span class="rule-arrow">→</span>
                    <span>${rule.components.join(' + ')}</span>
                </div>
            `).join('');
            document.getElementById('substitution-content').innerHTML = rulesHtml;
        } else {
            document.getElementById('substitution-content').innerHTML = '<p>无替换法则</p>';
        }

        // 元瓷砖
        if (result.metatiles && result.metatiles.length > 0) {
            const metatilesHtml = result.metatiles.map(mt => `
                <div class="metatile-item">
                    <div class="metatile-preview" style="background: ${mt.color}"></div>
                    <span class="metatile-name">${mt.name} (×${mt.count})</span>
                </div>
            `).join('');
            document.getElementById('metatile-content').innerHTML = metatilesHtml;
        } else {
            document.getElementById('metatile-content').innerHTML = '<p>无元瓷砖配置</p>';
        }
    }

    /**
     * 导出报告
     */
    exportReport() {
        if (!this.analysisResult) {
            toast.warning('请先进行分析');
            return;
        }

        const report = `
# 密铺分析报告

## 基本信息
- 图形类型: ${this.selectedShape}
- 分析时间: ${new Date().toLocaleString()}

## 分析结果
- 可密铺性: ${this.analysisResult.isTessellatable ? '是' : '否'}
- 密铺类型: ${this.analysisResult.type}

## 摘要
${this.analysisResult.summary}

## 证明过程
${this.analysisResult.proof.join('\n')}

## 替换法则
${this.analysisResult.substitutionRules?.map(r => `- ${r.name}: ${r.components.join(' + ')}`).join('\n') || '无'}
        `.trim();

        const blob = new Blob([report], { type: 'text/markdown' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `tessellation-report-${Date.now()}.md`;
        a.click();
        URL.revokeObjectURL(url);

        toast.success('报告已导出');
    }

    /**
     * 初始化替换法则面板
     */
    initSubstitutionPanel() {
        // 初始化自定义下拉框
        this.initCustomSelects();

        const ruleSelect = document.getElementById('substitution-rule');
        const iterationSlider = document.getElementById('iteration-slider');
        const iterationValue = document.getElementById('iteration-value');
        const applyBtn = document.getElementById('apply-substitution');
        const prevBtn = document.getElementById('prev-step');
        const nextBtn = document.getElementById('next-step');

        // 监听隐藏的 input 变化
        ruleSelect?.addEventListener('change', (e) => {
            const customEditor = document.getElementById('custom-rule-editor');
            if (customEditor) {
                customEditor.style.display = e.target.value === 'custom' ? 'block' : 'none';
            }
            // 选择法则后自动展示对应的图形演变
            if (e.target.value !== 'custom') {
                this.applySubstitution();
            }
        });

        iterationSlider?.addEventListener('input', (e) => {
            iterationValue.textContent = e.target.value;
        });

        applyBtn?.addEventListener('click', () => this.applySubstitution());
        prevBtn?.addEventListener('click', () => this.substitutionPrevStep());
        nextBtn?.addEventListener('click', () => this.substitutionNextStep());
    }

    /**
     * 初始化所有自定义下拉框
     */
    initCustomSelects() {
        document.querySelectorAll('.custom-select').forEach(select => {
            const trigger = select.querySelector('.custom-select-trigger');
            const dropdown = select.querySelector('.custom-select-dropdown');
            const options = select.querySelectorAll('.custom-select-option');
            const valueDisplay = select.querySelector('.custom-select-value');
            const hiddenInput = select.nextElementSibling;

            // 点击触发器切换下拉框
            trigger?.addEventListener('click', (e) => {
                e.stopPropagation();

                // 关闭其他下拉框
                document.querySelectorAll('.custom-select.open').forEach(s => {
                    if (s !== select) s.classList.remove('open');
                });

                select.classList.toggle('open');
            });

            // 点击选项
            options.forEach(option => {
                option.addEventListener('click', (e) => {
                    e.stopPropagation();

                    if (option.classList.contains('disabled')) return;

                    const value = option.dataset.value;
                    const text = option.textContent;

                    // 更新显示
                    if (valueDisplay) {
                        valueDisplay.textContent = text;
                        valueDisplay.classList.remove('placeholder');
                    }

                    // 更新选中状态
                    options.forEach(o => o.classList.remove('selected'));
                    option.classList.add('selected');

                    // 更新隐藏 input 的值并触发 change 事件
                    if (hiddenInput && hiddenInput.tagName === 'INPUT') {
                        hiddenInput.value = value;
                        hiddenInput.dispatchEvent(new Event('change'));
                    }

                    // 更新 data-value
                    select.dataset.value = value;

                    // 关闭下拉框
                    select.classList.remove('open');

                    // 如果是替换法则选择器，自动应用替换
                    if (select.id === 'substitution-rule-select' && value !== 'custom') {
                        this.applySubstitution();
                    }
                });
            });
        });

        // 点击外部关闭下拉框
        document.addEventListener('click', () => {
            document.querySelectorAll('.custom-select.open').forEach(s => {
                s.classList.remove('open');
            });
        });
    }

    /**
     * 应用替换法则
     */
    applySubstitution() {
        const ruleType = document.getElementById('substitution-rule')?.value || 'hat';
        const iterations = parseInt(document.getElementById('iteration-slider')?.value || '3');

        this.substitution.initialize(ruleType);

        // 播放动画：从第1步到目标步骤
        this.playSubstitutionAnimation(ruleType, iterations);
    }

    /**
     * 播放替换动画
     */
    playSubstitutionAnimation(ruleType, targetIterations) {
        let currentStep = 0;
        // 根据规则类型选择起始瓷砖类型
        let startType = 'H';
        if (ruleType === 'penrose') {
            startType = 'Kite';
        } else if (ruleType === 'spectre') {
            startType = 'S';
        }

        // 更新步骤显示
        document.getElementById('current-step').textContent = '0';
        document.getElementById('total-steps').textContent = targetIterations;

        const animateStep = () => {
            // 重新初始化并迭代到当前步骤
            this.substitution.initialize(ruleType);
            const tiles = this.substitution.iterate(currentStep, startType);

            // 渲染当前步骤
            this.substitutionRenderer.setTiles(tiles);
            this.substitutionRenderer.fitToView(this.substitutionCanvas);
            this.substitutionCanvas.render();

            // 更新统计
            const stats = this.substitution.getStatistics();
            document.getElementById('sub-tile-count').textContent = stats.totalTiles || (currentStep === 0 ? 1 : 0);

            const growthRate = stats.convergence.growthRate;
            document.getElementById('sub-area-ratio').textContent =
                (growthRate && !isNaN(growthRate)) ? growthRate.toFixed(2) : '-';
            document.getElementById('sub-convergence').textContent =
                stats.convergence.isConvergent ? '收敛' : '发散';

            document.getElementById('current-step').textContent = currentStep;

            currentStep++;

            if (currentStep <= targetIterations) {
                // 继续下一步动画
                setTimeout(animateStep, 600);
            } else {
                toast.success(`已生成 ${stats.totalTiles || 0} 个瓷砖`);
            }
        };

        // 开始动画
        animateStep();
    }

    /**
     * 替换上一步
     */
    substitutionPrevStep() {
        const current = parseInt(document.getElementById('current-step')?.textContent || '1');
        if (current > 0) {
            const newStep = current - 1;
            document.getElementById('iteration-slider').value = newStep;
            document.getElementById('iteration-value').textContent = newStep;
            this.renderSubstitutionStep(newStep);
        }
    }

    /**
     * 替换下一步
     */
    substitutionNextStep() {
        const current = parseInt(document.getElementById('current-step')?.textContent || '0');
        const max = parseInt(document.getElementById('iteration-slider')?.max || '8');
        if (current < max) {
            const newStep = current + 1;
            document.getElementById('iteration-slider').value = newStep;
            document.getElementById('iteration-value').textContent = newStep;
            this.renderSubstitutionStep(newStep);
        }
    }

    /**
     * 渲染指定步骤的替换结果
     */
    renderSubstitutionStep(step) {
        const ruleType = document.getElementById('substitution-rule')?.value || 'hat';
        // 根据规则类型选择起始瓷砖类型
        let startType = 'H';
        if (ruleType === 'penrose') {
            startType = 'Kite';
        } else if (ruleType === 'spectre') {
            startType = 'S';
        }

        this.substitution.initialize(ruleType);
        const tiles = this.substitution.iterate(step, startType);

        this.substitutionRenderer.setTiles(tiles);
        this.substitutionRenderer.fitToView(this.substitutionCanvas);
        this.substitutionCanvas.render();

        // 更新统计
        const stats = this.substitution.getStatistics();
        document.getElementById('sub-tile-count').textContent = stats.totalTiles || (step === 0 ? 1 : 0);

        const growthRate = stats.convergence.growthRate;
        document.getElementById('sub-area-ratio').textContent =
            (growthRate && !isNaN(growthRate)) ? growthRate.toFixed(2) : '-';
        document.getElementById('sub-convergence').textContent =
            stats.convergence.isConvergent ? '收敛' : '发散';

        document.getElementById('current-step').textContent = step;
        document.getElementById('total-steps').textContent = document.getElementById('iteration-slider')?.value || step;
    }

    /**
     * 初始化爱因斯坦面板
     */
    initEinsteinPanel() {
        const tileCards = document.querySelectorAll('.einstein-tile-card');
        const generateBtn = document.getElementById('generate-einstein');
        const chiralityInputs = document.querySelectorAll('input[name="chirality"]');

        tileCards.forEach(card => {
            card.addEventListener('click', () => {
                tileCards.forEach(c => c.classList.remove('selected'));
                card.classList.add('selected');
                this.einstein.setTileType(card.dataset.tile);
            });
        });

        // 手性选项变化时重新生成
        chiralityInputs.forEach(input => {
            input.addEventListener('change', () => {
                if (this.einsteinRenderer.getTileCount() > 0) {
                    this.generateEinsteinTessellation();
                }
            });
        });

        generateBtn?.addEventListener('click', () => this.generateEinsteinTessellation());
    }

    /**
     * 生成爱因斯坦密铺
     */
    generateEinsteinTessellation() {
        const chirality = document.querySelector('input[name="chirality"]:checked')?.value || 'both';

        this.einstein.setChirality(chirality);
        const tiles = this.einstein.generate(3);

        this.einsteinRenderer.setTiles(tiles);
        this.einsteinRenderer.fitToView(this.einsteinCanvas);
        this.einsteinCanvas.render();

        // 更新统计
        const stats = this.einstein.getStatistics();
        document.getElementById('einstein-type').textContent = stats.tileType;
        document.getElementById('einstein-count').textContent = stats.totalCount;
        document.getElementById('einstein-symmetry').textContent = stats.symmetry;

        toast.success(`已生成 ${stats.totalCount} 个瓷砖`);
    }

    /**
     * 初始化爱因斯坦预览
     */
    initEinsteinPreviews() {
        const previews = [
            { id: 'hat-preview', type: 'hat' },
            { id: 'turtle-preview', type: 'turtle' },
            { id: 'spectre-preview', type: 'spectre' },
            { id: 'chevron-preview', type: 'chevron' },
            { id: 'comet-preview', type: 'comet' },
            { id: 'equilateral-preview', type: 'equilateral' }
        ];

        previews.forEach(({ id, type }) => {
            const canvas = document.getElementById(id);
            if (canvas) {
                this.drawTilePreview(canvas, type);
            }
        });
    }

    /**
     * 绘制瓷砖预览
     */
    drawTilePreview(canvas, type) {
        const ctx = canvas.getContext('2d');
        const width = canvas.width;
        const height = canvas.height;

        ctx.clearRect(0, 0, width, height);

        const tmpRenderer = new TessellationRenderer();
        tmpRenderer.drawShape(ctx, type, width / 2, height / 2, 18, 0, '#6366F1');
    }

    /**
     * 初始化教育面板
     */
    initEducationPanel() {
        this.tutorial.init();
    }

    /**
     * 切换动画
     */
    toggleAnimation() {
        const btn = document.getElementById('toggle-animation');

        if (this.isAnimating) {
            this.canvasManager.stopAnimation();
            btn?.classList.remove('playing');
            this.isAnimating = false;
        } else {
            let progress = 0;
            this.canvasManager.startAnimation((timestamp) => {
                progress += 0.005;
                if (progress > 1) progress = 0;

                this.renderer.renderAnimated = progress;
                document.getElementById('iteration-count').textContent =
                    Math.floor(progress * 100);
            });
            btn?.classList.add('playing');
            this.isAnimating = true;
        }
    }

    /**
     * 隐藏加载动画
     */
    hideLoading() {
        const loading = document.getElementById('loading-overlay');
        if (loading) {
            loading.classList.add('hidden');
            setTimeout(() => {
                loading.style.display = 'none';
            }, 500);
        }
    }
}

// 应用启动
document.addEventListener('DOMContentLoaded', () => {
    const app = new TessellationApp();
    app.init();

    // 暴露到全局（用于调试）
    window.tessellationApp = app;
});

export default TessellationApp;
