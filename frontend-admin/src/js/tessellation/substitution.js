/**
 * 替换法则模块
 * 用于构建和应用密铺替换规则
 */

export class SubstitutionSystem {
    constructor() {
        this.rules = new Map();
        this.history = [];
        this.currentIteration = 0;
    }

    /**
     * 初始化替换系统
     * @param {string} ruleType - 规则类型
     */
    initialize(ruleType) {
        this.rules.clear();
        this.history = [];
        this.currentIteration = 0;

        switch (ruleType) {
            case 'hat':
                this.initHatRules();
                break;
            case 'spectre':
                this.initSpectreRules();
                break;
            case 'penrose':
                this.initPenroseRules();
                break;
            default:
                this.initGenericRules();
        }

        return this;
    }

    /**
     * 帽子瓷砖替换法则
     */
    initHatRules() {
        // H-metatile (帽子形元瓷砖)
        this.rules.set('H', {
            name: 'Hat Metatile',
            factor: Math.sqrt(7),
            children: [
                { type: 'H', transform: { x: 0, y: 0, rotation: 0, scale: 1/Math.sqrt(7) } },
                { type: 'H', transform: { x: 1, y: 0, rotation: Math.PI/3, scale: 1/Math.sqrt(7) } },
                { type: 'H', transform: { x: 0.5, y: 0.866, rotation: -Math.PI/3, scale: 1/Math.sqrt(7) } },
                { type: 'T', transform: { x: 0.5, y: 0.289, rotation: 0, scale: 1/Math.sqrt(7) } }
            ],
            vertices: this.getHatVertices()
        });

        // T-metatile (三角形元瓷砖)
        this.rules.set('T', {
            name: 'Triangle Metatile',
            factor: Math.sqrt(7),
            children: [
                { type: 'T', transform: { x: 0, y: 0, rotation: 0, scale: 1/Math.sqrt(7) } },
                { type: 'T', transform: { x: 0.5, y: 0, rotation: Math.PI, scale: 1/Math.sqrt(7) } },
                { type: 'H', transform: { x: 0.25, y: 0.433, rotation: 0, scale: 1/Math.sqrt(7) } }
            ],
            vertices: this.getTriangleVertices()
        });

        // P-metatile (平行四边形)
        this.rules.set('P', {
            name: 'Parallelogram Metatile',
            factor: Math.sqrt(7),
            children: [
                { type: 'P', transform: { x: 0, y: 0, rotation: 0, scale: 1/Math.sqrt(7) } },
                { type: 'H', transform: { x: 0.5, y: 0, rotation: 0, scale: 1/Math.sqrt(7) } },
                { type: 'H', transform: { x: 0, y: 0.5, rotation: Math.PI/2, scale: 1/Math.sqrt(7) } }
            ],
            vertices: this.getParallelogramVertices()
        });

        // F-metatile (F形)
        this.rules.set('F', {
            name: 'F Metatile',
            factor: Math.sqrt(7),
            children: [
                { type: 'F', transform: { x: 0, y: 0, rotation: 0, scale: 1/Math.sqrt(7) } },
                { type: 'H', transform: { x: 0.5, y: 0, rotation: 0, scale: 1/Math.sqrt(7) } },
                { type: 'T', transform: { x: 0.25, y: 0.433, rotation: Math.PI/3, scale: 1/Math.sqrt(7) } }
            ],
            vertices: this.getFVertices()
        });
    }

    /**
     * 鬼影瓷砖替换法则
     */
    initSpectreRules() {
        const phi = (1 + Math.sqrt(5)) / 2; // 黄金比例
        const factor = 2 + Math.sqrt(3);

        this.rules.set('S', {
            name: 'Spectre',
            factor: factor,
            children: this.generateSpectreChildren(factor),
            vertices: this.getSpectreVertices()
        });

        this.rules.set('Mystic', {
            name: 'Mystic',
            factor: factor,
            children: [
                { type: 'Mystic', transform: { x: 0, y: 0, rotation: 0, scale: 1/factor } },
                { type: 'S', transform: { x: 1, y: 0, rotation: Math.PI/6, scale: 1/factor } },
                { type: 'S', transform: { x: 0.5, y: 0.866, rotation: -Math.PI/6, scale: 1/factor } },
                { type: 'S', transform: { x: -0.5, y: 0.866, rotation: Math.PI/3, scale: 1/factor } }
            ],
            vertices: this.getMysticVertices()
        });
    }

    /**
     * 彭罗斯瓷砖替换法则 - 双块非周期集（风筝形 + 飞镖形）
     */
    initPenroseRules() {
        const phi = (1 + Math.sqrt(5)) / 2;

        // Kite (风筝形) - 胖菱形
        this.rules.set('Kite', {
            name: 'Kite',
            factor: phi,
            children: [
                { type: 'Kite', transform: { x: 0, y: 0, rotation: 0, scale: 1/phi } },
                { type: 'Kite', transform: { x: 0.6, y: 0.2, rotation: 2*Math.PI/5, scale: 1/phi } },
                { type: 'Dart', transform: { x: 0.3, y: 0.5, rotation: Math.PI/5, scale: 1/phi } }
            ],
            vertices: this.getKiteVertices()
        });

        // Dart (飞镖形) - 瘦菱形
        this.rules.set('Dart', {
            name: 'Dart',
            factor: phi,
            children: [
                { type: 'Kite', transform: { x: 0, y: 0, rotation: 0, scale: 1/phi } },
                { type: 'Dart', transform: { x: 0.4, y: 0.3, rotation: Math.PI, scale: 1/phi } }
            ],
            vertices: this.getDartVertices()
        });
    }

    /**
     * 通用替换法则
     */
    initGenericRules() {
        this.rules.set('Generic', {
            name: 'Generic Tile',
            factor: 2,
            children: [
                { type: 'Generic', transform: { x: 0, y: 0, rotation: 0, scale: 0.5 } },
                { type: 'Generic', transform: { x: 0.5, y: 0, rotation: 0, scale: 0.5 } },
                { type: 'Generic', transform: { x: 0, y: 0.5, rotation: 0, scale: 0.5 } },
                { type: 'Generic', transform: { x: 0.5, y: 0.5, rotation: 0, scale: 0.5 } }
            ],
            vertices: [
                { x: 0, y: 0 },
                { x: 1, y: 0 },
                { x: 1, y: 1 },
                { x: 0, y: 1 }
            ]
        });
    }

    /**
     * 应用一次替换
     * @param {Array} tiles - 当前瓷砖列表
     * @returns {Array} 替换后的瓷砖列表
     */
    applySubstitution(tiles) {
        const newTiles = [];

        for (const tile of tiles) {
            const rule = this.rules.get(tile.type);
            if (!rule) continue;

            for (const child of rule.children) {
                const newTile = this.createChildTile(tile, child, rule.factor);
                newTiles.push(newTile);
            }
        }

        this.currentIteration++;
        this.history.push({
            iteration: this.currentIteration,
            tileCount: newTiles.length,
            tiles: newTiles.slice(0, 100) // 只保存前100个用于历史记录
        });

        return newTiles;
    }

    /**
     * 创建子瓷砖
     */
    createChildTile(parent, childSpec, factor) {
        const parentTransform = parent.transform || { x: 0, y: 0, rotation: 0, scale: 1 };
        const childTransform = childSpec.transform;

        // 组合变换
        const cos = Math.cos(parentTransform.rotation);
        const sin = Math.sin(parentTransform.rotation);

        const newX = parentTransform.x +
            (childTransform.x * cos - childTransform.y * sin) * parentTransform.scale;
        const newY = parentTransform.y +
            (childTransform.x * sin + childTransform.y * cos) * parentTransform.scale;

        return {
            type: childSpec.type,
            transform: {
                x: newX,
                y: newY,
                rotation: parentTransform.rotation + childTransform.rotation,
                scale: parentTransform.scale * childTransform.scale
            },
            vertices: this.rules.get(childSpec.type)?.vertices || [],
            color: this.getTileColor(childSpec.type)
        };
    }

    /**
     * 执行多次替换
     * @param {number} iterations - 迭代次数
     * @param {string} startType - 起始瓷砖类型
     * @returns {Array} 替换结果
     */
    iterate(iterations, startType = 'H') {
        let tiles = [{
            type: startType,
            transform: { x: 0, y: 0, rotation: 0, scale: 50 },
            vertices: this.rules.get(startType)?.vertices || [],
            color: this.getTileColor(startType)
        }];

        for (let i = 0; i < iterations; i++) {
            tiles = this.applySubstitution(tiles);
        }

        // 将变换应用到顶点，生成实际坐标
        return tiles.map(tile => ({
            ...tile,
            vertices: this.transformVertices(tile.vertices, tile.transform)
        }));
    }

    /**
     * 将变换应用到顶点
     */
    transformVertices(vertices, transform) {
        if (!vertices || !transform) return vertices;

        const { x, y, rotation, scale } = transform;
        const cos = Math.cos(rotation);
        const sin = Math.sin(rotation);

        return vertices.map(v => ({
            x: x + (v.x * cos - v.y * sin) * scale,
            y: y + (v.x * sin + v.y * cos) * scale
        }));
    }

    /**
     * 获取瓷砖颜色
     */
    getTileColor(type) {
        const colors = {
            // 帽子瓷砖系列（爱因斯坦瓷砖）
            'H': '#6366F1',      // 帽子形 - 靛蓝
            'T': '#8B5CF6',      // 三角形元瓷砖 - 紫色
            'P': '#A855F7',      // 平行四边形 - 紫红
            'F': '#D946EF',      // F形 - 粉紫
            // 鬼影瓷砖系列（爱因斯坦瓷砖）
            'S': '#10B981',      // 鬼影形 - 绿色
            'Mystic': '#14B8A6', // 神秘形 - 青色
            // 彭罗斯瓷砖系列（双块非周期集）
            'Kite': '#F59E0B',   // 风筝形 - 橙色
            'Dart': '#EF4444',   // 飞镖形 - 红色
            // 通用
            'Generic': '#3B82F6'
        };
        return colors[type] || '#6B7280';
    }

    /**
     * 验证收敛性
     */
    validateConvergence() {
        if (this.history.length < 2) {
            return { isConvergent: true, growthRate: null };
        }

        const rates = [];
        for (let i = 1; i < this.history.length; i++) {
            const rate = this.history[i].tileCount / this.history[i - 1].tileCount;
            rates.push(rate);
        }

        const avgRate = rates.reduce((a, b) => a + b, 0) / rates.length;
        const variance = rates.reduce((sum, r) => sum + Math.pow(r - avgRate, 2), 0) / rates.length;

        return {
            isConvergent: variance < 0.1,
            growthRate: avgRate,
            variance: variance
        };
    }

    /**
     * 获取统计信息
     */
    getStatistics() {
        const lastHistory = this.history[this.history.length - 1];

        return {
            currentIteration: this.currentIteration,
            totalTiles: lastHistory?.tileCount || 0,
            convergence: this.validateConvergence(),
            history: this.history.map(h => ({
                iteration: h.iteration,
                tileCount: h.tileCount
            }))
        };
    }

    // 顶点生成方法
    getHatVertices() {
        // 帽子形 - 爱因斯坦瓷砖（单块非周期密铺）
        const scale = 0.4;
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

    getTriangleVertices() {
        return [
            { x: 0, y: 0 },
            { x: 1, y: 0 },
            { x: 0.5, y: 0.866 }
        ];
    }

    getParallelogramVertices() {
        return [
            { x: 0, y: 0 },
            { x: 1, y: 0 },
            { x: 1.5, y: 0.866 },
            { x: 0.5, y: 0.866 }
        ];
    }

    getFVertices() {
        return [
            { x: 0, y: 0 },
            { x: 0.5, y: 0 },
            { x: 0.5, y: 0.5 },
            { x: 1, y: 0.5 },
            { x: 1, y: 1 },
            { x: 0.5, y: 1 },
            { x: 0.5, y: 1.5 },
            { x: 0, y: 1.5 }
        ];
    }

    getSpectreVertices() {
        // 鬼影形 - 爱因斯坦瓷砖（单块非周期密铺，无需镜像）
        const scale = 0.4;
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

    getMysticVertices() {
        return this.getSpectreVertices().map(v => ({
            x: v.x * 1.2,
            y: v.y * 1.2
        }));
    }

    generateSpectreChildren(factor) {
        const children = [];
        const count = 9;

        for (let i = 0; i < count; i++) {
            const angle = (2 * Math.PI * i) / count;
            children.push({
                type: 'S',
                transform: {
                    x: 0.5 * Math.cos(angle),
                    y: 0.5 * Math.sin(angle),
                    rotation: angle + Math.PI / 6,
                    scale: 1 / factor
                }
            });
        }

        return children;
    }

    getKiteVertices() {
        // 彭罗斯风筝形 - 胖菱形，角度为 72° 和 144°
        const scale = 0.8;
        const angle36 = Math.PI / 5;  // 36度
        const angle72 = 2 * Math.PI / 5;  // 72度

        return [
            { x: 0, y: -scale },  // 顶点
            { x: scale * Math.sin(angle72), y: -scale * Math.cos(angle72) },  // 右上
            { x: 0, y: scale * 0.6 },  // 底部（内凹点）
            { x: -scale * Math.sin(angle72), y: -scale * Math.cos(angle72) }  // 左上
        ];
    }

    getDartVertices() {
        // 彭罗斯飞镖形 - 瘦菱形，角度为 36° 和 216°
        const scale = 0.8;
        const angle36 = Math.PI / 5;  // 36度

        return [
            { x: 0, y: -scale },  // 顶点
            { x: scale * Math.sin(angle36), y: -scale * Math.cos(angle36) },  // 右
            { x: 0, y: scale * 0.3 },  // 底部（内凹点，更深）
            { x: -scale * Math.sin(angle36), y: -scale * Math.cos(angle36) }  // 左
        ];
    }
}

export default SubstitutionSystem;
