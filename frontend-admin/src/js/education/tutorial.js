/**
 * 教育展示模块
 * 提供密铺相关的教育内容和交互式演示
 */

export class TutorialSystem {
    constructor() {
        this.currentSection = 'history';
        this.canvases = {};
        this.animations = {};
        this.isAnimating = false;
        this.substitutionAnimationId = null;
        this.aperiodicAnimationId = null;
    }

    /**
     * 初始化教育模块
     */
    init() {
        this.setupNavigation();
        this.initCanvases();
        this.renderInitialContent();
    }

    /**
     * 设置导航
     */
    setupNavigation() {
        const navItems = document.querySelectorAll('.edu-nav-item');

        navItems.forEach(item => {
            item.addEventListener('click', () => {
                const section = item.dataset.section;
                this.switchSection(section);

                navItems.forEach(nav => nav.classList.remove('active'));
                item.classList.add('active');
            });
        });
    }

    /**
     * 切换内容区域
     */
    switchSection(sectionId) {
        this.stopAllAnimations();

        const sections = document.querySelectorAll('.edu-section');
        sections.forEach(section => section.classList.remove('active'));

        const targetSection = document.getElementById(`edu-${sectionId}`);
        if (targetSection) {
            targetSection.classList.add('active');
        }

        this.currentSection = sectionId;
        this.initSectionContent(sectionId);
    }

    /**
     * 初始化 Canvas 元素
     */
    initCanvases() {
        this.canvases.aperiodicDemo = document.getElementById('aperiodic-demo-canvas');

        for (let i = 0; i <= 3; i++) {
            this.canvases[`stage${i}`] = document.getElementById(`stage-${i}`);
        }

        this.canvases.einsteinStory = document.getElementById('einstein-story-canvas');
        this.bindDemoButtons();
    }

    /**
     * 绑定演示按钮
     */
    bindDemoButtons() {
        const periodicBtn = document.getElementById('demo-periodic');
        const aperiodicBtn = document.getElementById('demo-aperiodic');

        if (periodicBtn) {
            periodicBtn.addEventListener('click', () => {
                this.showPeriodicDemo();
                // 切换按钮激活状态
                periodicBtn.classList.add('btn-primary');
                periodicBtn.classList.remove('btn-secondary');
                if (aperiodicBtn) {
                    aperiodicBtn.classList.remove('btn-primary');
                    aperiodicBtn.classList.add('btn-secondary');
                }
            });
        }
        if (aperiodicBtn) {
            aperiodicBtn.addEventListener('click', () => {
                this.showAperiodicDemo();
                // 切换按钮激活状态
                aperiodicBtn.classList.add('btn-primary');
                aperiodicBtn.classList.remove('btn-secondary');
                if (periodicBtn) {
                    periodicBtn.classList.remove('btn-primary');
                    periodicBtn.classList.add('btn-secondary');
                }
            });
        }

        const animateBtn = document.getElementById('animate-substitution');
        if (animateBtn) {
            animateBtn.addEventListener('click', () => this.playSubstitutionAnimation());
        }
    }

    /**
     * 渲染初始内容
     */
    renderInitialContent() {
        this.initSectionContent('history');
    }

    /**
     * 初始化区域内容
     */
    initSectionContent(sectionId) {
        switch (sectionId) {
            case 'aperiodic':
                this.initAperiodicDemo();
                break;
            case 'substitution-demo':
                this.initSubstitutionDemo();
                break;
            case 'einstein-story':
                this.renderEinsteinStory();
                break;
        }
    }

    /**
     * 初始化非周期性演示
     */
    initAperiodicDemo() {
        this.showAperiodicDemo();
    }

    /**
     * 显示周期性密铺演示 - 正方形网格，带动画高亮重复单元
     */
    showPeriodicDemo() {
        const canvas = this.canvases.aperiodicDemo;
        if (!canvas) return;

        this.stopAllAnimations();

        const ctx = canvas.getContext('2d');
        const container = canvas.parentElement;
        canvas.width = container?.clientWidth || 600;
        canvas.height = 380;

        const centerX = canvas.width / 2;
        const centerY = canvas.height / 2 + 30;
        const size = 45;
        const colors = ['#6366F1', '#8B5CF6'];

        let highlightPhase = 0;

        const draw = () => {
            ctx.clearRect(0, 0, canvas.width, canvas.height);

            // 绘制标题
            ctx.font = 'bold 18px Arial';
            ctx.fillStyle = '#1F2937';
            ctx.textAlign = 'center';
            ctx.fillText('周期性密铺 - 正方形', centerX, 30);

            ctx.font = '14px Arial';
            ctx.fillStyle = '#6B7280';
            ctx.fillText('图案可以通过平移完全重复（高亮显示重复单元）', centerX, 55);

            // 绘制正方形网格
            for (let row = -3; row <= 3; row++) {
                for (let col = -5; col <= 5; col++) {
                    const x = centerX + col * size;
                    const y = centerY + row * size;
                    const colorIdx = (row + col + 10) % 2;

                    // 计算是否在高亮的重复单元内
                    const unitCol = Math.floor((col + 5) / 2);
                    const unitRow = Math.floor((row + 3) / 2);
                    const isHighlighted = ((unitCol + unitRow) % 3 === Math.floor(highlightPhase) % 3);

                    ctx.fillStyle = colors[colorIdx];
                    if (isHighlighted) {
                        ctx.fillStyle = colorIdx === 0 ? '#4F46E5' : '#7C3AED';
                        ctx.shadowColor = 'rgba(99, 102, 241, 0.5)';
                        ctx.shadowBlur = 10;
                    } else {
                        ctx.shadowBlur = 0;
                    }

                    ctx.fillRect(x - size / 2 + 1, y - size / 2 + 1, size - 2, size - 2);
                    ctx.shadowBlur = 0;
                }
            }

            // 绘制重复单元边框
            ctx.strokeStyle = '#EF4444';
            ctx.lineWidth = 3;
            ctx.setLineDash([8, 4]);
            const unitSize = size * 2;
            ctx.strokeRect(centerX - unitSize / 2, centerY - unitSize / 2, unitSize, unitSize);
            ctx.setLineDash([]);

            // 标注
            ctx.font = '12px Arial';
            ctx.fillStyle = '#EF4444';
            ctx.fillText('重复单元', centerX, centerY + unitSize / 2 + 20);

            highlightPhase += 0.02;
            this.aperiodicAnimationId = requestAnimationFrame(draw);
        };

        draw();
    }

    /**
     * 显示非周期性密铺演示 - 彭罗斯风格，带动画
     */
    showAperiodicDemo() {
        const canvas = this.canvases.aperiodicDemo;
        if (!canvas) return;

        this.stopAllAnimations();

        const ctx = canvas.getContext('2d');
        const container = canvas.parentElement;
        canvas.width = container?.clientWidth || 600;
        canvas.height = 380;

        const centerX = canvas.width / 2;
        const centerY = canvas.height / 2 + 30;

        let rotation = 0;

        const draw = () => {
            ctx.clearRect(0, 0, canvas.width, canvas.height);

            // 绘制标题
            ctx.font = 'bold 18px Arial';
            ctx.fillStyle = '#1F2937';
            ctx.textAlign = 'center';
            ctx.fillText('非周期性密铺 - 五重对称', centerX, 30);

            ctx.font = '14px Arial';
            ctx.fillStyle = '#6B7280';
            ctx.fillText('图案永远不会完全重复，但具有五重旋转对称性', centerX, 55);

            // 绘制彭罗斯风格的菱形密铺
            this.drawPenroseTiling(ctx, centerX, centerY, 120, 4, rotation);

            // 绘制中心标记
            ctx.beginPath();
            ctx.arc(centerX, centerY, 5, 0, Math.PI * 2);
            ctx.fillStyle = '#EF4444';
            ctx.fill();

            // 绘制五重对称轴
            ctx.strokeStyle = 'rgba(239, 68, 68, 0.3)';
            ctx.lineWidth = 1;
            ctx.setLineDash([5, 5]);
            for (let i = 0; i < 5; i++) {
                const angle = (Math.PI * 2 / 5) * i - Math.PI / 2 + rotation * 0.1;
                ctx.beginPath();
                ctx.moveTo(centerX, centerY);
                ctx.lineTo(centerX + Math.cos(angle) * 140, centerY + Math.sin(angle) * 140);
                ctx.stroke();
            }
            ctx.setLineDash([]);

            rotation += 0.005;
            this.aperiodicAnimationId = requestAnimationFrame(draw);
        };

        draw();
    }

    /**
     * 绘制彭罗斯密铺
     */
    drawPenroseTiling(ctx, cx, cy, radius, depth, rotation) {
        const colors = ['#6366F1', '#8B5CF6', '#A855F7', '#D946EF', '#EC4899'];
        const phi = (1 + Math.sqrt(5)) / 2;

        // 绘制菱形瓷砖
        const drawRhombus = (x, y, size, angle, type, colorIdx) => {
            ctx.save();
            ctx.translate(x, y);
            ctx.rotate(angle + rotation * 0.1);

            // 两种菱形：胖菱形(72°)和瘦菱形(36°)
            const halfAngle = type === 'fat' ? Math.PI / 5 : Math.PI / 10;
            const h = size * Math.sin(halfAngle);
            const w = size * Math.cos(halfAngle);

            ctx.beginPath();
            ctx.moveTo(0, -h);
            ctx.lineTo(w, 0);
            ctx.lineTo(0, h);
            ctx.lineTo(-w, 0);
            ctx.closePath();

            ctx.fillStyle = colors[colorIdx % colors.length];
            ctx.fill();
            ctx.strokeStyle = 'rgba(255, 255, 255, 0.6)';
            ctx.lineWidth = 1.5;
            ctx.stroke();

            ctx.restore();
        };

        // 从中心向外绘制
        // 中心五个胖菱形
        for (let i = 0; i < 5; i++) {
            const angle = (Math.PI * 2 / 5) * i - Math.PI / 2;
            const dist = radius * 0.25;
            const x = cx + Math.cos(angle) * dist * 0.5;
            const y = cy + Math.sin(angle) * dist * 0.5;
            drawRhombus(x, y, radius * 0.3, angle, 'fat', i);
        }

        // 第二圈 - 交替胖瘦菱形
        for (let i = 0; i < 10; i++) {
            const angle = (Math.PI * 2 / 10) * i - Math.PI / 2 + Math.PI / 10;
            const dist = radius * 0.55;
            const x = cx + Math.cos(angle) * dist;
            const y = cy + Math.sin(angle) * dist;
            const type = i % 2 === 0 ? 'thin' : 'fat';
            drawRhombus(x, y, radius * 0.25, angle + Math.PI / 2, type, i);
        }

        // 第三圈
        for (let i = 0; i < 15; i++) {
            const angle = (Math.PI * 2 / 15) * i - Math.PI / 2;
            const dist = radius * 0.85;
            const x = cx + Math.cos(angle) * dist;
            const y = cy + Math.sin(angle) * dist;
            const type = i % 3 === 0 ? 'fat' : 'thin';
            drawRhombus(x, y, radius * 0.22, angle, type, i);
        }

        // 最外圈
        for (let i = 0; i < 20; i++) {
            const angle = (Math.PI * 2 / 20) * i - Math.PI / 2 + Math.PI / 20;
            const dist = radius * 1.1;
            const x = cx + Math.cos(angle) * dist;
            const y = cy + Math.sin(angle) * dist;
            const type = i % 2 === 0 ? 'thin' : 'fat';
            drawRhombus(x, y, radius * 0.18, angle + Math.PI / 4, type, i);
        }
    }

    /**
     * 初始化替换法则演示
     */
    initSubstitutionDemo() {
        // 绘制所有阶段的静态图
        for (let i = 0; i <= 3; i++) {
            this.renderSubstitutionStage(i);
        }
    }

    /**
     * 渲染单个替换阶段 - 使用帽子形瓷砖
     */
    renderSubstitutionStage(stage) {
        const canvas = this.canvases[`stage${stage}`];
        if (!canvas) return;

        const ctx = canvas.getContext('2d');
        canvas.width = 130;
        canvas.height = 130;

        ctx.clearRect(0, 0, 130, 130);

        const centerX = 65;
        const centerY = 65;

        // 根据阶段绘制不同数量的帽子形瓷砖
        const baseSize = 40 / Math.pow(1.6, stage);
        const colors = ['#6366F1', '#8B5CF6', '#A855F7', '#D946EF', '#EC4899'];

        if (stage === 0) {
            // 初始：单个帽子
            this.drawHatTile(ctx, centerX, centerY, baseSize * 1.5, 0, colors[0]);
        } else {
            // 递归绘制替换后的瓷砖
            this.drawSubstitutedHats(ctx, centerX, centerY, 45, stage, 0);
        }
    }

    /**
     * 递归绘制替换后的帽子瓷砖
     */
    drawSubstitutedHats(ctx, x, y, size, depth, colorIdx) {
        const colors = ['#6366F1', '#8B5CF6', '#A855F7', '#D946EF', '#EC4899'];

        if (depth === 0) {
            this.drawHatTile(ctx, x, y, size * 0.6, 0, colors[colorIdx % colors.length]);
            return;
        }

        // 替换规则：一个帽子变成4个更小的帽子
        const newSize = size / 1.8;
        const offsets = [
            { dx: 0, dy: -size * 0.35, rot: 0 },
            { dx: size * 0.35, dy: 0, rot: Math.PI / 3 },
            { dx: 0, dy: size * 0.35, rot: Math.PI * 2 / 3 },
            { dx: -size * 0.35, dy: 0, rot: Math.PI }
        ];

        offsets.forEach((offset, i) => {
            this.drawSubstitutedHats(
                ctx,
                x + offset.dx,
                y + offset.dy,
                newSize,
                depth - 1,
                colorIdx + i + 1
            );
        });
    }

    /**
     * 绘制帽子形瓷砖
     */
    drawHatTile(ctx, x, y, size, rotation, color) {
        ctx.save();
        ctx.translate(x, y);
        ctx.rotate(rotation);

        const scale = size / 30;

        ctx.beginPath();
        ctx.moveTo(0 * scale, -20 * scale);
        ctx.lineTo(10 * scale, -7 * scale);
        ctx.lineTo(17 * scale, -7 * scale);
        ctx.lineTo(25 * scale, 7 * scale);
        ctx.lineTo(17 * scale, 7 * scale);
        ctx.lineTo(10 * scale, 20 * scale);
        ctx.lineTo(0 * scale, 20 * scale);
        ctx.lineTo(-10 * scale, 7 * scale);
        ctx.lineTo(-17 * scale, 7 * scale);
        ctx.lineTo(-25 * scale, -7 * scale);
        ctx.lineTo(-17 * scale, -7 * scale);
        ctx.lineTo(-10 * scale, -20 * scale);
        ctx.closePath();

        ctx.fillStyle = color;
        ctx.fill();
        ctx.strokeStyle = 'rgba(255, 255, 255, 0.7)';
        ctx.lineWidth = 1;
        ctx.stroke();

        ctx.restore();
    }

    /**
     * 播放替换动画 - 平滑过渡动画
     */
    playSubstitutionAnimation() {
        if (this.isAnimating) return;

        this.isAnimating = true;

        // 重置所有画布样式
        for (let i = 0; i <= 3; i++) {
            const canvas = this.canvases[`stage${i}`];
            if (canvas) {
                canvas.style.opacity = '0.4';
                canvas.style.transform = 'scale(0.9)';
                canvas.style.transition = 'all 0.5s ease';
            }
        }

        let currentStage = 0;
        const stageColors = ['#6366F1', '#8B5CF6', '#A855F7', '#D946EF'];

        const animateStage = () => {
            // 高亮当前阶段
            for (let i = 0; i <= 3; i++) {
                const canvas = this.canvases[`stage${i}`];
                if (canvas) {
                    if (i === currentStage) {
                        canvas.style.opacity = '1';
                        canvas.style.transform = 'scale(1.15)';
                        canvas.style.boxShadow = `0 0 20px ${stageColors[i]}`;
                    } else if (i < currentStage) {
                        canvas.style.opacity = '0.7';
                        canvas.style.transform = 'scale(1)';
                        canvas.style.boxShadow = 'none';
                    } else {
                        canvas.style.opacity = '0.4';
                        canvas.style.transform = 'scale(0.9)';
                        canvas.style.boxShadow = 'none';
                    }
                }
            }

            // 在当前阶段画布上绘制动画效果
            this.animateStageTransition(currentStage);

            currentStage++;

            if (currentStage <= 3) {
                setTimeout(animateStage, 1200);
            } else {
                // 动画结束，重置
                setTimeout(() => {
                    for (let i = 0; i <= 3; i++) {
                        const canvas = this.canvases[`stage${i}`];
                        if (canvas) {
                            canvas.style.opacity = '1';
                            canvas.style.transform = 'scale(1)';
                            canvas.style.boxShadow = 'none';
                        }
                    }
                    this.isAnimating = false;
                }, 800);
            }
        };

        animateStage();
    }

    /**
     * 阶段过渡动画
     */
    animateStageTransition(stage) {
        const canvas = this.canvases[`stage${stage}`];
        if (!canvas || stage >= 3) return;

        const ctx = canvas.getContext('2d');
        const nextCanvas = this.canvases[`stage${stage + 1}`];
        if (!nextCanvas) return;

        let progress = 0;
        const duration = 800;
        const startTime = Date.now();

        const animate = () => {
            const elapsed = Date.now() - startTime;
            progress = Math.min(elapsed / duration, 1);

            // 使用缓动函数
            const eased = 1 - Math.pow(1 - progress, 3);

            // 在当前画布上绘制脉冲效果
            this.renderSubstitutionStage(stage);

            ctx.fillStyle = `rgba(99, 102, 241, ${0.3 * (1 - eased)})`;
            ctx.fillRect(0, 0, 130, 130);

            if (progress < 1) {
                requestAnimationFrame(animate);
            }
        };

        animate();
    }

    /**
     * 渲染爱因斯坦故事画布
     */
    renderEinsteinStory() {
        const canvas = this.canvases.einsteinStory;
        if (!canvas) return;

        const ctx = canvas.getContext('2d');
        canvas.width = 300;
        canvas.height = 300;

        ctx.clearRect(0, 0, canvas.width, canvas.height);

        const centerX = canvas.width / 2;
        const centerY = canvas.height / 2;

        // 绘制帽子形瓷砖组合
        this.drawHatTileDemo(ctx, centerX, centerY);
    }

    /**
     * 绘制帽子瓷砖演示
     */
    drawHatTileDemo(ctx, cx, cy) {
        const colors = ['#6366F1', '#8B5CF6', '#A855F7', '#D946EF', '#EC4899', '#F472B6'];
        const size = 35;

        // 中心帽子
        this.drawHatTile(ctx, cx, cy, size, 0, colors[0]);

        // 周围的帽子
        const positions = [
            { x: cx + 55, y: cy, rot: Math.PI / 6 },
            { x: cx - 55, y: cy, rot: -Math.PI / 6 },
            { x: cx + 28, y: cy - 48, rot: Math.PI / 3 },
            { x: cx - 28, y: cy - 48, rot: -Math.PI / 3 },
            { x: cx + 28, y: cy + 48, rot: -Math.PI / 3 },
            { x: cx - 28, y: cy + 48, rot: Math.PI / 3 }
        ];

        positions.forEach((pos, i) => {
            this.drawHatTile(ctx, pos.x, pos.y, size * 0.75, pos.rot, colors[(i + 1) % colors.length]);
        });
    }

    /**
     * 停止所有动画
     */
    stopAllAnimations() {
        this.isAnimating = false;

        if (this.aperiodicAnimationId) {
            cancelAnimationFrame(this.aperiodicAnimationId);
            this.aperiodicAnimationId = null;
        }

        if (this.substitutionAnimationId) {
            cancelAnimationFrame(this.substitutionAnimationId);
            this.substitutionAnimationId = null;
        }

        Object.values(this.animations).forEach(id => {
            if (id) cancelAnimationFrame(id);
        });
        this.animations = {};
    }

    /**
     * 销毁
     */
    destroy() {
        this.stopAllAnimations();
    }
}

export default TutorialSystem;
