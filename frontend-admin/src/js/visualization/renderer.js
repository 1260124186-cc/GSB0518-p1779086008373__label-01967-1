/**
 * 渲染器模块
 * 负责绘制密铺图形
 */

export class TessellationRenderer {
    constructor() {
        this.tiles = [];
        this.animatedTiles = [];
        this.animationProgress = 0;
        this.highlightedTile = null;

        // 渲染选项
        this.options = {
            showOutlines: true,
            outlineColor: 'rgba(0, 0, 0, 0.5)',
            outlineWidth: 1,
            showFill: true,
            fillOpacity: 0.8,
            showLabels: false,
            animationSpeed: 0.02
        };
    }

    /**
     * 设置瓷砖数据
     */
    setTiles(tiles) {
        this.tiles = tiles;
        this.animatedTiles = [];
        this.animationProgress = 1; // 设置为1以立即显示所有瓷砖
    }

    /**
     * 渲染所有瓷砖
     */
    render(ctx) {
        // 绘制瓷砖
        for (let i = 0; i < this.tiles.length; i++) {
            const tile = this.tiles[i];
            this.drawTile(ctx, tile, tile === this.highlightedTile);
        }
    }

    /**
     * 渲染带动画
     */
    renderAnimated(ctx, progress) {
        const tilesToShow = Math.floor(this.tiles.length * Math.min(progress, 1));

        for (let i = 0; i < tilesToShow; i++) {
            const tile = this.tiles[i];
            const tileProgress = Math.min((progress * this.tiles.length - i), 1);

            if (tileProgress > 0) {
                this.drawTileAnimated(ctx, tile, tileProgress);
            }
        }
    }

    /**
     * 绘制单个瓷砖
     */
    drawTile(ctx, tile, isHighlighted = false) {
        if (!tile.vertices || tile.vertices.length < 3) return;

        ctx.beginPath();
        ctx.moveTo(tile.vertices[0].x, tile.vertices[0].y);

        for (let i = 1; i < tile.vertices.length; i++) {
            ctx.lineTo(tile.vertices[i].x, tile.vertices[i].y);
        }
        ctx.closePath();

        // 如果瓷砖有图片，绘制图片
        if (tile.image && tile.type === 'image') {
            ctx.save();
            ctx.clip(); // 裁剪到瓷砖形状

            // 计算瓷砖边界
            const bounds = this.getTileBounds(tile);
            const tileWidth = bounds.maxX - bounds.minX;
            const tileHeight = bounds.maxY - bounds.minY;

            // 绘制图片，填满瓷砖区域
            ctx.drawImage(
                tile.image,
                bounds.minX,
                bounds.minY,
                tileWidth,
                tileHeight
            );

            ctx.restore();

            // 轮廓
            if (this.options.showOutlines) {
                ctx.beginPath();
                ctx.moveTo(tile.vertices[0].x, tile.vertices[0].y);
                for (let i = 1; i < tile.vertices.length; i++) {
                    ctx.lineTo(tile.vertices[i].x, tile.vertices[i].y);
                }
                ctx.closePath();
                ctx.strokeStyle = isHighlighted ? '#EF4444' : this.options.outlineColor;
                ctx.lineWidth = isHighlighted ? 3 : this.options.outlineWidth;
                ctx.stroke();
            }
        } else {
            // 填充
            if (this.options.showFill) {
                ctx.fillStyle = this.applyOpacity(
                    tile.color || '#6366F1',
                    this.options.fillOpacity
                );
                ctx.fill();
            }

            // 轮廓
            if (this.options.showOutlines) {
                ctx.strokeStyle = isHighlighted ? '#EF4444' : this.options.outlineColor;
                ctx.lineWidth = isHighlighted ? 3 : this.options.outlineWidth;
                ctx.stroke();
            }

            // 高亮效果
            if (isHighlighted) {
                ctx.fillStyle = 'rgba(255, 255, 255, 0.3)';
                ctx.fill();
            }
        }

        // 标签
        if (this.options.showLabels && tile.label) {
            this.drawLabel(ctx, tile);
        }
    }

    /**
     * 获取瓷砖边界
     */
    getTileBounds(tile) {
        let minX = Infinity, minY = Infinity;
        let maxX = -Infinity, maxY = -Infinity;

        for (const v of tile.vertices) {
            minX = Math.min(minX, v.x);
            minY = Math.min(minY, v.y);
            maxX = Math.max(maxX, v.x);
            maxY = Math.max(maxY, v.y);
        }

        return { minX, minY, maxX, maxY };
    }

    /**
     * 绘制带动画的瓷砖
     */
    drawTileAnimated(ctx, tile, progress) {
        if (!tile.vertices || tile.vertices.length < 3) return;

        const center = this.getTileCenter(tile);

        ctx.save();
        ctx.translate(center.x, center.y);
        ctx.scale(progress, progress);
        ctx.globalAlpha = progress;
        ctx.translate(-center.x, -center.y);

        this.drawTile(ctx, tile);

        ctx.restore();
    }

    /**
     * 获取瓷砖中心
     */
    getTileCenter(tile) {
        let cx = 0, cy = 0;
        for (const v of tile.vertices) {
            cx += v.x;
            cy += v.y;
        }
        return {
            x: cx / tile.vertices.length,
            y: cy / tile.vertices.length
        };
    }

    /**
     * 绘制标签
     */
    drawLabel(ctx, tile) {
        const center = this.getTileCenter(tile);

        ctx.font = '12px Arial';
        ctx.fillStyle = '#333';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(tile.label, center.x, center.y);
    }

    /**
     * 应用透明度到颜色
     */
    applyOpacity(color, opacity) {
        if (color.startsWith('#')) {
            const r = parseInt(color.slice(1, 3), 16);
            const g = parseInt(color.slice(3, 5), 16);
            const b = parseInt(color.slice(5, 7), 16);
            return `rgba(${r}, ${g}, ${b}, ${opacity})`;
        }
        return color;
    }

    /**
     * 绘制预设形状
     */
    drawShape(ctx, shape, x, y, size, rotation = 0, color = '#6366F1') {
        ctx.save();
        ctx.translate(x, y);
        ctx.rotate(rotation);

        ctx.beginPath();

        switch (shape) {
            case 'triangle':
                this.drawTriangle(ctx, size);
                break;
            case 'square':
                this.drawSquare(ctx, size);
                break;
            case 'hexagon':
                this.drawPolygon(ctx, 6, size);
                break;
            case 'pentagon':
                this.drawPolygon(ctx, 5, size);
                break;
            case 'hat':
                this.drawHat(ctx, size);
                break;
            case 'turtle':
                this.drawTurtle(ctx, size);
                break;
            case 'spectre':
                this.drawSpectre(ctx, size);
                break;
            case 'chevron':
                this.drawChevron(ctx, size);
                break;
            case 'comet':
                this.drawComet(ctx, size);
                break;
            case 'equilateral':
                this.drawEquilateral(ctx, size);
                break;
            default:
                this.drawSquare(ctx, size);
        }

        ctx.fillStyle = this.applyOpacity(color, this.options.fillOpacity);
        ctx.fill();

        if (this.options.showOutlines) {
            ctx.strokeStyle = this.options.outlineColor;
            ctx.lineWidth = this.options.outlineWidth;
            ctx.stroke();
        }

        ctx.restore();
    }

    /**
     * 绘制三角形
     */
    drawTriangle(ctx, size) {
        const h = size * Math.sqrt(3) / 2;
        ctx.moveTo(0, -h * 2 / 3);
        ctx.lineTo(-size / 2, h / 3);
        ctx.lineTo(size / 2, h / 3);
        ctx.closePath();
    }

    /**
     * 绘制正方形
     */
    drawSquare(ctx, size) {
        const half = size / 2;
        ctx.rect(-half, -half, size, size);
    }

    /**
     * 绘制正多边形
     */
    drawPolygon(ctx, sides, size) {
        for (let i = 0; i < sides; i++) {
            const angle = (2 * Math.PI * i) / sides - Math.PI / 2;
            const x = size * Math.cos(angle);
            const y = size * Math.sin(angle);

            if (i === 0) {
                ctx.moveTo(x, y);
            } else {
                ctx.lineTo(x, y);
            }
        }
        ctx.closePath();
    }

    /**
     * 绘制帽子形
     */
    drawHat(ctx, size) {
        const vertices = this.getHatVertices(size);
        ctx.moveTo(vertices[0].x, vertices[0].y);
        for (let i = 1; i < vertices.length; i++) {
            ctx.lineTo(vertices[i].x, vertices[i].y);
        }
        ctx.closePath();
    }

    /**
     * 绘制鬼影形
     */
    drawSpectre(ctx, size) {
        const vertices = this.getSpectreVertices(size);
        ctx.moveTo(vertices[0].x, vertices[0].y);
        for (let i = 1; i < vertices.length; i++) {
            ctx.lineTo(vertices[i].x, vertices[i].y);
        }
        ctx.closePath();
    }

    /**
     * 绘制海龟形
     */
    drawTurtle(ctx, size) {
        const vertices = this.getTurtleVertices(size);
        ctx.moveTo(vertices[0].x, vertices[0].y);
        for (let i = 1; i < vertices.length; i++) {
            ctx.lineTo(vertices[i].x, vertices[i].y);
        }
        ctx.closePath();
    }

    /**
     * 绘制V字肩章
     */
    drawChevron(ctx, size) {
        const vertices = this.getChevronVertices(size);
        ctx.moveTo(vertices[0].x, vertices[0].y);
        for (let i = 1; i < vertices.length; i++) {
            ctx.lineTo(vertices[i].x, vertices[i].y);
        }
        ctx.closePath();
    }

    /**
     * 绘制彗星形
     */
    drawComet(ctx, size) {
        const vertices = this.getCometVertices(size);
        ctx.moveTo(vertices[0].x, vertices[0].y);
        for (let i = 1; i < vertices.length; i++) {
            ctx.lineTo(vertices[i].x, vertices[i].y);
        }
        ctx.closePath();
    }

    /**
     * 绘制等边多边形
     */
    drawEquilateral(ctx, size) {
        const vertices = this.getEquilateralVertices(size);
        ctx.moveTo(vertices[0].x, vertices[0].y);
        for (let i = 1; i < vertices.length; i++) {
            ctx.lineTo(vertices[i].x, vertices[i].y);
        }
        ctx.closePath();
    }

    /**
     * 获取海龟形顶点
     */
    getTurtleVertices(size) {
        const scale = size / 2;
        return [
            { x: 0 * scale, y: -1.2 * scale },
            { x: 0.8 * scale, y: -0.8 * scale },
            { x: 1.2 * scale, y: 0 * scale },
            { x: 0.8 * scale, y: 0.6 * scale },
            { x: 0.4 * scale, y: 1.2 * scale },
            { x: -0.4 * scale, y: 1.2 * scale },
            { x: -0.8 * scale, y: 0.6 * scale },
            { x: -1.2 * scale, y: 0 * scale },
            { x: -0.8 * scale, y: -0.8 * scale }
        ];
    }

    /**
     * 获取V字肩章顶点
     */
    getChevronVertices(size) {
        const scale = size / 2;
        return [
            { x: 0 * scale, y: -1.2 * scale },
            { x: 1 * scale, y: 0 * scale },
            { x: 0 * scale, y: 1.2 * scale },
            { x: -0.4 * scale, y: 0.6 * scale },
            { x: 0 * scale, y: 0 * scale },
            { x: -0.4 * scale, y: -0.6 * scale }
        ];
    }

    /**
     * 获取彗星形顶点
     */
    getCometVertices(size) {
        const scale = size / 2;
        return [
            { x: 0 * scale, y: -1.4 * scale },
            { x: 0.6 * scale, y: -0.6 * scale },
            { x: 1.2 * scale, y: -0.2 * scale },
            { x: 0.8 * scale, y: 0.4 * scale },
            { x: 0.4 * scale, y: 1.2 * scale },
            { x: -0.4 * scale, y: 1.2 * scale },
            { x: -0.8 * scale, y: 0.4 * scale },
            { x: -0.6 * scale, y: -0.4 * scale }
        ];
    }

    /**
     * 获取等边多边形顶点
     */
    getEquilateralVertices(size) {
        const scale = size / 2;
        const vertices = [];
        const n = 14;
        for (let i = 0; i < n; i++) {
            const angle = (2 * Math.PI * i) / n - Math.PI / 2;
            const r = scale * (1 + 0.15 * Math.sin(3 * angle));
            vertices.push({
                x: r * Math.cos(angle),
                y: r * Math.sin(angle)
            });
        }
        return vertices;
    }

    /**
     * 获取帽子形顶点
     */
    getHatVertices(size) {
        const scale = size / 2;
        return [
            { x: 0 * scale, y: -1.3 * scale },
            { x: 0.5 * scale, y: -0.43 * scale },
            { x: 1 * scale, y: -0.43 * scale },
            { x: 1.5 * scale, y: 0.43 * scale },
            { x: 1 * scale, y: 0.43 * scale },
            { x: 0.5 * scale, y: 1.3 * scale },
            { x: 0 * scale, y: 1.3 * scale },
            { x: -0.5 * scale, y: 0.43 * scale },
            { x: -1 * scale, y: 0.43 * scale },
            { x: -1.5 * scale, y: -0.43 * scale },
            { x: -1 * scale, y: -0.43 * scale },
            { x: -0.5 * scale, y: -1.3 * scale }
        ];
    }

    /**
     * 获取鬼影形顶点
     */
    getSpectreVertices(size) {
        const scale = size / 2;
        return [
            { x: 0 * scale, y: -1 * scale },
            { x: 0.5 * scale, y: -0.5 * scale },
            { x: 1 * scale, y: -1 * scale },
            { x: 1.25 * scale, y: -0.25 * scale },
            { x: 1 * scale, y: 0 * scale },
            { x: 1 * scale, y: 0.5 * scale },
            { x: 0.75 * scale, y: 1 * scale },
            { x: 0.25 * scale, y: 0.75 * scale },
            { x: 0 * scale, y: 1 * scale },
            { x: -0.25 * scale, y: 0.75 * scale },
            { x: -0.25 * scale, y: 0.25 * scale },
            { x: -0.5 * scale, y: 0 * scale },
            { x: -0.25 * scale, y: -0.5 * scale }
        ];
    }

    /**
     * 绘制密铺预览
     */
    drawTessellationPreview(ctx, shape, centerX, centerY, tileSize, count = 7) {
        const positions = this.getPreviewPositions(shape, tileSize, count);

        for (const pos of positions) {
            this.drawShape(
                ctx,
                shape,
                centerX + pos.x,
                centerY + pos.y,
                tileSize,
                pos.rotation,
                pos.color
            );
        }
    }

    /**
     * 获取预览位置
     */
    getPreviewPositions(shape, size, count) {
        const positions = [];
        const colors = ['#6366F1', '#8B5CF6', '#A855F7', '#D946EF', '#EC4899'];

        switch (shape) {
            case 'triangle':
                return this.getTrianglePositions(size, count, colors);
            case 'square':
                return this.getSquarePositions(size, count, colors);
            case 'hexagon':
                return this.getHexagonPositions(size, count, colors);
            default:
                return this.getGenericPositions(size, count, colors);
        }
    }

    /**
     * 三角形密铺位置
     */
    getTrianglePositions(size, count, colors) {
        const positions = [];
        const h = size * Math.sqrt(3) / 2;

        for (let row = -1; row <= 1; row++) {
            for (let col = -2; col <= 2; col++) {
                const x = col * size / 2;
                const y = row * h;
                const flipped = (row + col) % 2 !== 0;

                positions.push({
                    x,
                    y,
                    rotation: flipped ? Math.PI : 0,
                    color: colors[Math.abs(row * 3 + col) % colors.length]
                });
            }
        }

        return positions;
    }

    /**
     * 正方形密铺位置
     */
    getSquarePositions(size, count, colors) {
        const positions = [];

        for (let row = -1; row <= 1; row++) {
            for (let col = -1; col <= 1; col++) {
                positions.push({
                    x: col * size,
                    y: row * size,
                    rotation: 0,
                    color: colors[(row + 1) * 3 + (col + 1) % colors.length]
                });
            }
        }

        return positions;
    }

    /**
     * 六边形密铺位置
     */
    getHexagonPositions(size, count, colors) {
        const positions = [];
        const w = size * 1.5;
        const h = size * Math.sqrt(3);

        positions.push({ x: 0, y: 0, rotation: 0, color: colors[0] });

        for (let i = 0; i < 6; i++) {
            const angle = (Math.PI / 3) * i;
            positions.push({
                x: w * Math.cos(angle),
                y: w * Math.sin(angle),
                rotation: 0,
                color: colors[(i + 1) % colors.length]
            });
        }

        return positions;
    }

    /**
     * 通用密铺位置
     */
    getGenericPositions(size, count, colors) {
        const positions = [];

        positions.push({ x: 0, y: 0, rotation: 0, color: colors[0] });

        const ringCount = 6;
        for (let i = 0; i < ringCount; i++) {
            const angle = (Math.PI * 2 / ringCount) * i;
            const dist = size * 1.8;
            positions.push({
                x: dist * Math.cos(angle),
                y: dist * Math.sin(angle),
                rotation: angle + Math.PI / 6,
                color: colors[(i + 1) % colors.length]
            });
        }

        return positions;
    }

    /**
     * 高亮瓷砖
     */
    highlightTile(tile) {
        this.highlightedTile = tile;
    }

    /**
     * 清除高亮
     */
    clearHighlight() {
        this.highlightedTile = null;
    }

    /**
     * 更新渲染选项
     */
    setOptions(options) {
        this.options = { ...this.options, ...options };
    }

    /**
     * 获取瓷砖数量
     */
    getTileCount() {
        return this.tiles.length;
    }

    /**
     * 获取边界框
     */
    getBounds() {
        if (this.tiles.length === 0) {
            return { minX: 0, minY: 0, maxX: 0, maxY: 0 };
        }

        let minX = Infinity, minY = Infinity;
        let maxX = -Infinity, maxY = -Infinity;

        for (const tile of this.tiles) {
            for (const v of tile.vertices) {
                minX = Math.min(minX, v.x);
                minY = Math.min(minY, v.y);
                maxX = Math.max(maxX, v.x);
                maxY = Math.max(maxY, v.y);
            }
        }

        return { minX, minY, maxX, maxY };
    }

    /**
     * 自动适配视图
     */
    fitToView(canvasManager) {
        const bounds = this.getBounds();
        const padding = 50;

        const boundsWidth = bounds.maxX - bounds.minX;
        const boundsHeight = bounds.maxY - bounds.minY;

        if (boundsWidth === 0 || boundsHeight === 0) {
            return;
        }

        const scaleX = (canvasManager.width - padding * 2) / boundsWidth;
        const scaleY = (canvasManager.height - padding * 2) / boundsHeight;
        const scale = Math.min(scaleX, scaleY, 2);

        const centerX = (bounds.minX + bounds.maxX) / 2;
        const centerY = (bounds.minY + bounds.maxY) / 2;

        canvasManager.transform.scale = scale;
        canvasManager.transform.x = canvasManager.width / 2 - centerX * scale;
        canvasManager.transform.y = canvasManager.height / 2 - centerY * scale;
    }
}

export default TessellationRenderer;
