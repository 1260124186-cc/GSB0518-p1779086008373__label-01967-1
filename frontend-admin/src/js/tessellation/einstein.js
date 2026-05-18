/**
 * 爱因斯坦瓷砖模块
 * 专门处理爱因斯坦瓷砖（单一非周期密铺瓷砖）
 */

export class EinsteinTileSystem {
    constructor() {
        this.tiles = [];
        this.tileType = 'hat';
        this.chirality = 'both'; // 'both', 'left', 'right'
        this.scale = 30;
    }

    /**
     * 设置瓷砖类型
     */
    setTileType(type) {
        this.tileType = type;
        this.tiles = [];
        return this;
    }

    /**
     * 设置手性选项
     */
    setChirality(chirality) {
        this.chirality = chirality;
        return this;
    }

    /**
     * 获取瓷砖顶点（统一使用这个方法，确保左右一致）
     */
    getVertices(type = this.tileType) {
        switch (type) {
            case 'hat':
                return this.getHatVertices();
            case 'turtle':
                return this.getTurtleVertices();
            case 'spectre':
                return this.getSpectreVertices();
            case 'chevron':
                return this.getChevronVertices();
            case 'comet':
                return this.getCometVertices();
            case 'equilateral':
                return this.getEquilateralVertices();
            default:
                return this.getHatVertices();
        }
    }

    /**
     * 生成密铺
     */
    generate(iterations = 3, allowTranslation = true) {
        this.tiles = [];
        const colors = ['#6366F1', '#8B5CF6', '#A855F7', '#D946EF', '#EC4899'];
        const baseVertices = this.getVertices();

        if (!allowTranslation) {
            // 不允许平移，只显示一个
            this.tiles.push({
                type: this.tileType,
                vertices: this.transformVertices(baseVertices, 0, 0, 0, this.scale),
                color: colors[0],
                rotationDir: 'none'
            });
            return this.tiles;
        }

        // 根据瓷砖类型生成紧密密铺
        const count = 3 + iterations;
        let colorIndex = 0;

        // 计算紧密排列的间距
        const spacing = this.scale * 1.8;
        const vSpacing = this.scale * 1.6;

        for (let row = -count; row <= count; row++) {
            for (let col = -count; col <= count; col++) {
                const offsetX = (row % 2) * (spacing / 2);
                const x = col * spacing + offsetX;
                const y = row * vSpacing;

                // 根据手性选项决定旋转方向
                // left = 左旋（逆时针），right = 右旋（顺时针）
                let rotationDir = 'right'; // 默认顺时针
                let baseRotation = 0;

                if (this.chirality === 'left') {
                    // 仅左旋：所有瓷砖使用逆时针旋转
                    rotationDir = 'left';
                    baseRotation = -((row + col) % 6) * Math.PI / 3; // 负角度 = 逆时针
                } else if (this.chirality === 'right') {
                    // 仅右旋：所有瓷砖使用顺时针旋转
                    rotationDir = 'right';
                    baseRotation = ((row + col) % 6) * Math.PI / 3; // 正角度 = 顺时针
                } else {
                    // both: 交替左旋和右旋
                    if ((row + col) % 2 === 0) {
                        rotationDir = 'left';
                        baseRotation = -((row + col) % 6) * Math.PI / 3;
                    } else {
                        rotationDir = 'right';
                        baseRotation = ((row + col) % 6) * Math.PI / 3;
                    }
                }

                const vertices = this.transformVertices(
                    baseVertices,
                    x, y,
                    baseRotation,
                    this.scale
                );

                this.tiles.push({
                    type: this.tileType,
                    vertices: vertices,
                    color: colors[colorIndex % colors.length],
                    rotationDir: rotationDir
                });
                colorIndex++;
            }
        }

        return this.tiles;
    }

    /**
     * 变换顶点
     */
    transformVertices(vertices, x, y, rotation, scale) {
        const cos = Math.cos(rotation);
        const sin = Math.sin(rotation);

        return vertices.map(v => {
            return {
                x: (v.x * cos - v.y * sin) * scale + x,
                y: (v.x * sin + v.y * cos) * scale + y
            };
        });
    }

    // 顶点定义 - 这些顶点会被 renderer.js 的 drawShape 方法使用
    // 确保与 renderer.js 中的形状一致
    getHatVertices() {
        const scale = 1;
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

    getTurtleVertices() {
        const scale = 1;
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

    getSpectreVertices() {
        const scale = 1;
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

    getChevronVertices() {
        const scale = 1;
        return [
            { x: 0 * scale, y: -1.2 * scale },
            { x: 1 * scale, y: 0 * scale },
            { x: 0 * scale, y: 1.2 * scale },
            { x: -0.4 * scale, y: 0.6 * scale },
            { x: 0 * scale, y: 0 * scale },
            { x: -0.4 * scale, y: -0.6 * scale }
        ];
    }

    getCometVertices() {
        const scale = 1;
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

    getEquilateralVertices() {
        const vertices = [];
        const n = 14;
        for (let i = 0; i < n; i++) {
            const angle = (2 * Math.PI * i) / n - Math.PI / 2;
            const r = 1 + 0.15 * Math.sin(3 * angle);
            vertices.push({
                x: r * Math.cos(angle),
                y: r * Math.sin(angle)
            });
        }
        return vertices;
    }

    /**
     * 获取统计信息
     */
    getStatistics() {
        const typeNames = {
            'hat': '帽子形',
            'turtle': '海龟形',
            'spectre': '鬼影形',
            'chevron': 'V字肩章',
            'comet': '彗星形',
            'equilateral': '等边多边形'
        };

        let leftCount = 0;
        let rightCount = 0;
        for (const tile of this.tiles) {
            if (tile.rotationDir === 'left') leftCount++;
            else if (tile.rotationDir === 'right') rightCount++;
        }

        const symmetryMap = {
            'both': '双手性（左右旋交替）',
            'left': '仅左旋（逆时针）',
            'right': '仅右旋（顺时针）'
        };

        return {
            tileType: typeNames[this.tileType] || this.tileType,
            totalCount: this.tiles.length,
            symmetry: symmetryMap[this.chirality] || '-',
            leftRotationCount: leftCount,
            rightRotationCount: rightCount
        };
    }
}

export default EinsteinTileSystem;
