/**
 * 密铺分析器模块
 * 用于分析图形的密铺可行性
 */

export class TessellationAnalyzer {
    constructor() {
        this.tolerance = 0.001; // 数值精度容差
        this.maxIterations = 1000; // 最大迭代次数
    }

    /**
     * 分析图形是否可密铺
     * @param {Object} shape - 图形对象
     * @param {Object} options - 分析选项
     * @returns {Object} 分析结果
     */
    async analyze(shape, options = {}) {
        const {
            allowRotation = true,
            allowMirror = false,
            allowTranslation = true
        } = options;

        const result = {
            isTessellatable: false,
            type: 'unknown',
            periodicity: null,
            symmetryGroup: null,
            proof: [],
            substitutionRules: null,
            metatiles: null,
            summary: ''
        };

        // 步骤1：基本几何分析
        result.proof.push('步骤1：进行基本几何分析...');
        const geometry = this.analyzeGeometry(shape);
        result.proof.push(`- 图形类型：${geometry.type}`);
        result.proof.push(`- 边数：${geometry.edges}`);
        result.proof.push(`- 顶点角度：${geometry.angles.join('°, ')}°`);

        // 步骤2：检查内角和
        result.proof.push('\n步骤2：检查内角和条件...');
        const angleSum = geometry.angles.reduce((a, b) => a + b, 0);
        result.proof.push(`- 内角和：${angleSum}°`);

        if (!this.checkAngleCondition(geometry.angles)) {
            result.proof.push('- 结论：内角不满足360°整除条件，需要进一步分析');
        } else {
            result.proof.push('- 结论：内角满足密铺基本条件');
        }

        // 步骤3：检查边长匹配
        result.proof.push('\n步骤3：检查边长匹配条件...');
        const edgeCompatibility = this.checkEdgeCompatibility(shape, allowMirror);
        result.proof.push(`- 边长匹配性：${edgeCompatibility ? '满足' : '需要变换'}`);

        // 步骤4：确定密铺类型
        result.proof.push('\n步骤4：确定密铺类型...');

        // 检查是否为特殊的爱因斯坦瓷砖
        const einsteinCheck = this.checkEinsteinTile(shape);
        if (einsteinCheck.isEinstein) {
            result.isTessellatable = true;
            result.type = 'aperiodic';
            result.periodicity = {
                isPeriodic: false,
                reason: '该图形为爱因斯坦瓷砖，只能进行非周期性密铺'
            };
            result.proof.push(`- 检测到爱因斯坦瓷砖类型：${einsteinCheck.subtype}`);
            result.proof.push('- 该瓷砖具有非周期性密铺特性');
            result.substitutionRules = einsteinCheck.substitutionRules;
            result.metatiles = einsteinCheck.metatiles;
            result.summary = `该图形为${einsteinCheck.subtype}爱因斯坦瓷砖，只能以非周期方式密铺平面。`;
        } else {
            // 检查周期性密铺
            const periodicCheck = this.checkPeriodicTessellation(shape, allowRotation, allowMirror);

            if (periodicCheck.isPossible) {
                result.isTessellatable = true;
                result.type = 'periodic';
                result.periodicity = {
                    isPeriodic: true,
                    unitCell: periodicCheck.unitCell,
                    translationVectors: periodicCheck.translationVectors
                };
                result.symmetryGroup = periodicCheck.symmetryGroup;
                result.substitutionRules = periodicCheck.substitutionRules || null;
                result.metatiles = periodicCheck.metatiles || null;
                result.proof.push(`- 发现周期性密铺方案`);
                result.proof.push(`- 对称群：${periodicCheck.symmetryGroup}`);
                result.proof.push(`- 平移向量：${JSON.stringify(periodicCheck.translationVectors)}`);
                result.summary = `该图形可以进行周期性密铺，属于${periodicCheck.symmetryGroup}对称群。`;
            } else if (periodicCheck.reason) {
                // 已知不可密铺的形状（如五边形）
                result.isTessellatable = false;
                result.type = 'non-tessellatable';
                result.substitutionRules = periodicCheck.substitutionRules || null;
                result.metatiles = periodicCheck.metatiles || null;
                result.proof.push(`- ${periodicCheck.reason}`);
                result.proof.push('- 需要与其他形状组合才能密铺');
                result.summary = `${periodicCheck.reason}，需要与其他形状组合使用。`;
            } else {
                // 检查是否可能进行非周期性密铺
                const aperiodicCheck = this.checkAperiodicPossibility(shape);

                if (aperiodicCheck.isPossible) {
                    result.isTessellatable = true;
                    result.type = 'aperiodic';
                    result.periodicity = {
                        isPeriodic: false,
                        reason: aperiodicCheck.reason
                    };
                    result.proof.push('- 该图形可能支持非周期性密铺');
                    result.proof.push(`- 原因：${aperiodicCheck.reason}`);
                    result.summary = '该图形支持非周期性密铺方案。';
                } else {
                    result.isTessellatable = false;
                    result.type = 'non-tessellatable';
                    result.proof.push('- 该图形无法单独密铺平面');
                    result.summary = '该图形无法单独密铺整个平面，需要与其他形状组合使用。';
                }
            }
        }

        // 步骤5：生成替换法则（如果适用）
        if (result.type === 'aperiodic' && !result.substitutionRules) {
            result.proof.push('\n步骤5：构建替换法则...');
            result.substitutionRules = this.generateSubstitutionRules(shape);
            result.proof.push('- 替换法则已生成');
        }

        return result;
    }

    /**
     * 分析图形的基本几何属性
     */
    analyzeGeometry(shape) {
        const vertices = shape.vertices || this.getDefaultVertices(shape.type);
        const edges = vertices.length;
        const angles = this.calculateAngles(vertices);

        return {
            type: shape.type || 'polygon',
            edges,
            vertices,
            angles,
            area: this.calculateArea(vertices),
            perimeter: this.calculatePerimeter(vertices)
        };
    }

    /**
     * 获取预设形状的默认顶点
     */
    getDefaultVertices(shapeType) {
        const shapes = {
            triangle: [
                { x: 0, y: 0 },
                { x: 1, y: 0 },
                { x: 0.5, y: Math.sqrt(3) / 2 }
            ],
            square: [
                { x: 0, y: 0 },
                { x: 1, y: 0 },
                { x: 1, y: 1 },
                { x: 0, y: 1 }
            ],
            hexagon: this.generateRegularPolygon(6, 1),
            pentagon: this.generateRegularPolygon(5, 1),
            hat: this.getHatVertices(),
            spectre: this.getSpectreVertices()
        };

        return shapes[shapeType] || shapes.square;
    }

    /**
     * 生成正多边形顶点
     */
    generateRegularPolygon(n, radius) {
        const vertices = [];
        for (let i = 0; i < n; i++) {
            const angle = (2 * Math.PI * i) / n - Math.PI / 2;
            vertices.push({
                x: radius * Math.cos(angle),
                y: radius * Math.sin(angle)
            });
        }
        return vertices;
    }

    /**
     * 获取帽子形瓷砖顶点
     */
    getHatVertices() {
        // 帽子形瓷砖的13个顶点（简化版本）
        const scale = 1;
        return [
            { x: 0, y: 0 },
            { x: 1 * scale, y: 0 },
            { x: 1.5 * scale, y: 0.866 * scale },
            { x: 1 * scale, y: 1.732 * scale },
            { x: 0.5 * scale, y: 1.732 * scale },
            { x: 0, y: 2.598 * scale },
            { x: -0.5 * scale, y: 1.732 * scale },
            { x: -1 * scale, y: 1.732 * scale },
            { x: -1.5 * scale, y: 0.866 * scale },
            { x: -1 * scale, y: 0 },
            { x: -0.5 * scale, y: -0.866 * scale },
            { x: 0.5 * scale, y: -0.866 * scale },
            { x: 0.5 * scale, y: 0 }
        ];
    }

    /**
     * 获取鬼影形瓷砖顶点
     */
    getSpectreVertices() {
        // 鬼影形瓷砖的顶点
        const scale = 1;
        return [
            { x: 0, y: 0 },
            { x: 1 * scale, y: 0 },
            { x: 1.5 * scale, y: 0.5 * scale },
            { x: 2 * scale, y: 0 },
            { x: 2.5 * scale, y: 0.5 * scale },
            { x: 2 * scale, y: 1 * scale },
            { x: 2 * scale, y: 1.5 * scale },
            { x: 1.5 * scale, y: 2 * scale },
            { x: 1 * scale, y: 1.5 * scale },
            { x: 0.5 * scale, y: 2 * scale },
            { x: 0, y: 1.5 * scale },
            { x: 0, y: 1 * scale },
            { x: -0.5 * scale, y: 0.5 * scale }
        ];
    }

    /**
     * 计算多边形的内角
     */
    calculateAngles(vertices) {
        const angles = [];
        const n = vertices.length;

        for (let i = 0; i < n; i++) {
            const prev = vertices[(i - 1 + n) % n];
            const curr = vertices[i];
            const next = vertices[(i + 1) % n];

            const v1 = { x: prev.x - curr.x, y: prev.y - curr.y };
            const v2 = { x: next.x - curr.x, y: next.y - curr.y };

            const dot = v1.x * v2.x + v1.y * v2.y;
            const cross = v1.x * v2.y - v1.y * v2.x;
            let angle = Math.atan2(cross, dot);
            angle = (Math.PI - angle) * (180 / Math.PI);

            if (angle < 0) angle += 360;
            angles.push(Math.round(angle * 100) / 100);
        }

        return angles;
    }

    /**
     * 计算多边形面积
     */
    calculateArea(vertices) {
        let area = 0;
        const n = vertices.length;

        for (let i = 0; i < n; i++) {
            const j = (i + 1) % n;
            area += vertices[i].x * vertices[j].y;
            area -= vertices[j].x * vertices[i].y;
        }

        return Math.abs(area) / 2;
    }

    /**
     * 计算多边形周长
     */
    calculatePerimeter(vertices) {
        let perimeter = 0;
        const n = vertices.length;

        for (let i = 0; i < n; i++) {
            const j = (i + 1) % n;
            const dx = vertices[j].x - vertices[i].x;
            const dy = vertices[j].y - vertices[i].y;
            perimeter += Math.sqrt(dx * dx + dy * dy);
        }

        return perimeter;
    }

    /**
     * 检查角度是否满足密铺条件
     */
    checkAngleCondition(angles) {
        // 检查每个角度是否能与其他角度组合成360度
        for (const angle of angles) {
            if (360 % angle === 0 || this.canCombineTo360(angle, angles)) {
                return true;
            }
        }
        return false;
    }

    /**
     * 检查角度组合是否能达到360度
     */
    canCombineTo360(mainAngle, allAngles) {
        // 简化检查：使用动态规划检查是否能组合成360
        const target = 360;
        const dp = new Set([0]);

        for (let i = 0; i < 6; i++) { // 最多使用6个角度
            for (const angle of allAngles) {
                const newDp = new Set(dp);
                for (const sum of dp) {
                    if (sum + angle <= target) {
                        newDp.add(sum + angle);
                    }
                }
                dp.clear();
                for (const val of newDp) dp.add(val);
            }
        }

        return dp.has(target);
    }

    /**
     * 检查边长兼容性
     */
    checkEdgeCompatibility(shape, allowMirror) {
        const vertices = shape.vertices || this.getDefaultVertices(shape.type);
        const edges = this.calculateEdgeLengths(vertices);

        // 检查是否有匹配的边长
        const uniqueEdges = [...new Set(edges.map(e => Math.round(e * 1000) / 1000))];

        // 如果所有边长相等，则完全兼容
        if (uniqueEdges.length === 1) return true;

        // 如果允许镜像，增加兼容性
        if (allowMirror) return uniqueEdges.length <= 3;

        return uniqueEdges.length <= 2;
    }

    /**
     * 计算边长
     */
    calculateEdgeLengths(vertices) {
        const lengths = [];
        const n = vertices.length;

        for (let i = 0; i < n; i++) {
            const j = (i + 1) % n;
            const dx = vertices[j].x - vertices[i].x;
            const dy = vertices[j].y - vertices[i].y;
            lengths.push(Math.sqrt(dx * dx + dy * dy));
        }

        return lengths;
    }

    /**
     * 检查是否为爱因斯坦瓷砖
     */
    checkEinsteinTile(shape) {
        const type = shape.type;

        const einsteinTypes = {
            hat: {
                isEinstein: true,
                subtype: '帽子形 (Hat)',
                substitutionRules: this.getHatSubstitutionRules(),
                metatiles: this.getHatMetatiles()
            },
            spectre: {
                isEinstein: true,
                subtype: '鬼影形 (Spectre)',
                substitutionRules: this.getSpectreSubstitutionRules(),
                metatiles: this.getSpectreMetatiles()
            },
            turtle: {
                isEinstein: true,
                subtype: '海龟形 (Turtle)',
                substitutionRules: this.getTurtleSubstitutionRules(),
                metatiles: this.getTurtleMetatiles()
            },
            chevron: {
                isEinstein: true,
                subtype: 'V字肩章 Tile(0,1)',
                substitutionRules: this.getChevronSubstitutionRules(),
                metatiles: [
                    { name: 'Chevron (V字肩章)', count: 2, color: '#EC4899' },
                    { name: 'Triangle (三角)', count: 1, color: '#F472B6' }
                ]
            },
            comet: {
                isEinstein: true,
                subtype: '彗星形 Tile(1,0)',
                substitutionRules: this.getCometSubstitutionRules(),
                metatiles: [
                    { name: 'Comet (彗星)', count: 2, color: '#F59E0B' },
                    { name: 'Triangle (三角)', count: 1, color: '#FBBF24' }
                ]
            },
            equilateral: {
                isEinstein: true,
                subtype: '等边多边形',
                substitutionRules: [
                    {
                        name: 'Equilateral → Equilateral₁',
                        description: '等边多边形替换规则',
                        factor: 2,
                        components: ['Equilateral', 'Equilateral', 'Triangle']
                    }
                ],
                metatiles: [
                    { name: 'Equilateral (等边)', count: 2, color: '#10B981' },
                    { name: 'Triangle (三角)', count: 1, color: '#34D399' }
                ]
            }
        };

        return einsteinTypes[type] || { isEinstein: false };
    }

    /**
     * 检查周期性密铺可能性
     */
    checkPeriodicTessellation(shape, allowRotation, allowMirror) {
        const type = shape.type;

        // 已知的周期性密铺形状
        const periodicShapes = {
            triangle: {
                isPossible: true,
                symmetryGroup: 'p3m1',
                unitCell: { tiles: 2 },
                translationVectors: [
                    { x: 1, y: 0 },
                    { x: 0.5, y: Math.sqrt(3) / 2 }
                ],
                substitutionRules: [
                    {
                        name: '三角形 → 4三角形',
                        description: '每个三角形分解为4个更小的三角形',
                        factor: 2,
                        components: ['△', '△', '△', '△']
                    }
                ],
                metatiles: [
                    { name: '正三角形', count: 4, color: '#6366F1' }
                ]
            },
            square: {
                isPossible: true,
                symmetryGroup: 'p4m',
                unitCell: { tiles: 1 },
                translationVectors: [
                    { x: 1, y: 0 },
                    { x: 0, y: 1 }
                ],
                substitutionRules: [
                    {
                        name: '正方形 → 4正方形',
                        description: '每个正方形分解为4个更小的正方形',
                        factor: 2,
                        components: ['□', '□', '□', '□']
                    }
                ],
                metatiles: [
                    { name: '正方形', count: 4, color: '#8B5CF6' }
                ]
            },
            hexagon: {
                isPossible: true,
                symmetryGroup: 'p6m',
                unitCell: { tiles: 1 },
                translationVectors: [
                    { x: 1.5, y: Math.sqrt(3) / 2 },
                    { x: 0, y: Math.sqrt(3) }
                ],
                substitutionRules: [
                    {
                        name: '六边形 → 7六边形',
                        description: '每个六边形分解为7个更小的六边形',
                        factor: Math.sqrt(7),
                        components: ['⬡', '⬡', '⬡', '⬡', '⬡', '⬡', '⬡']
                    }
                ],
                metatiles: [
                    { name: '正六边形', count: 7, color: '#A855F7' }
                ]
            },
            pentagon: {
                isPossible: false,
                reason: '正五边形不能单独密铺平面',
                substitutionRules: [
                    {
                        name: '五边形组合密铺',
                        description: '正五边形需要与其他形状组合才能密铺',
                        factor: 1,
                        components: ['⬠', '⬠', '◇', '△']
                    }
                ],
                metatiles: [
                    { name: '正五边形', count: 2, color: '#6366F1' },
                    { name: '菱形填充', count: 1, color: '#8B5CF6' },
                    { name: '三角形填充', count: 1, color: '#A855F7' }
                ]
            }
        };

        return periodicShapes[type] || { isPossible: false };
    }

    /**
     * 检查非周期性密铺可能性
     */
    checkAperiodicPossibility(shape) {
        // 对于非标准形状，进行启发式检查
        const geometry = this.analyzeGeometry(shape);

        // 如果边数大于6且具有特定的角度组合，可能支持非周期性密铺
        if (geometry.edges > 6) {
            return {
                isPossible: true,
                reason: '复杂多边形可能支持非周期性密铺方案'
            };
        }

        return { isPossible: false };
    }

    /**
     * 生成替换法则
     */
    generateSubstitutionRules(shape) {
        const type = shape.type;

        switch (type) {
            case 'hat':
                return this.getHatSubstitutionRules();
            case 'spectre':
                return this.getSpectreSubstitutionRules();
            default:
                return this.generateGenericSubstitutionRules(shape);
        }
    }

    /**
     * 帽子形替换法则
     */
    getHatSubstitutionRules() {
        return [
            {
                name: 'H → H₁',
                description: '帽子形分解为更小的帽子形组合',
                factor: Math.sqrt(7),
                components: ['H', 'H', 'H', 'T']
            },
            {
                name: 'T → T₁',
                description: '三角形分解规则',
                factor: Math.sqrt(7),
                components: ['T', 'T', 'H']
            },
            {
                name: 'P → P₁',
                description: '平行四边形分解规则',
                factor: Math.sqrt(7),
                components: ['P', 'H', 'H']
            },
            {
                name: 'F → F₁',
                description: 'F形分解规则',
                factor: Math.sqrt(7),
                components: ['F', 'H', 'T']
            }
        ];
    }

    /**
     * 帽子形元瓷砖
     */
    getHatMetatiles() {
        return [
            { name: 'H (帽子)', count: 4, color: '#6366F1' },
            { name: 'T (三角)', count: 2, color: '#8B5CF6' },
            { name: 'P (平行)', count: 2, color: '#A855F7' },
            { name: 'F (F形)', count: 1, color: '#D946EF' }
        ];
    }

    /**
     * 鬼影形替换法则
     */
    getSpectreSubstitutionRules() {
        return [
            {
                name: 'S → S₁',
                description: '鬼影形自相似替换',
                factor: 2 + Math.sqrt(3),
                components: ['S', 'S', 'S', 'S', 'S', 'S', 'S', 'S', 'S']
            },
            {
                name: 'Mystic → Mystic₁',
                description: '神秘形替换规则',
                factor: 2 + Math.sqrt(3),
                components: ['Mystic', 'S', 'S', 'S']
            }
        ];
    }

    /**
     * 鬼影形元瓷砖
     */
    getSpectreMetatiles() {
        return [
            { name: 'Spectre', count: 9, color: '#10B981' },
            { name: 'Mystic', count: 1, color: '#14B8A6' }
        ];
    }

    /**
     * 海龟形替换法则
     */
    getTurtleSubstitutionRules() {
        return [
            {
                name: 'Turtle → Turtle₁',
                description: '海龟形等价于帽子形的替换',
                factor: Math.sqrt(7),
                components: ['Turtle', 'Turtle', 'Turtle', 'Triangle']
            }
        ];
    }

    /**
     * 海龟形元瓷砖
     */
    getTurtleMetatiles() {
        return [
            { name: 'Turtle', count: 4, color: '#F59E0B' },
            { name: 'Triangle', count: 2, color: '#EAB308' }
        ];
    }

    /**
     * V字肩章替换法则
     */
    getChevronSubstitutionRules() {
        return [
            {
                name: 'Chevron → Chevron₁',
                description: 'V字肩章边界条件替换',
                factor: 2,
                components: ['Chevron', 'Chevron', 'Triangle']
            }
        ];
    }

    /**
     * 彗星形替换法则
     */
    getCometSubstitutionRules() {
        return [
            {
                name: 'Comet → Comet₁',
                description: '彗星形边界条件替换',
                factor: 2,
                components: ['Comet', 'Comet', 'Triangle']
            }
        ];
    }

    /**
     * 生成通用替换法则
     */
    generateGenericSubstitutionRules(shape) {
        return [
            {
                name: 'Generic → Generic₁',
                description: '通用替换法则',
                factor: 2,
                components: ['Generic', 'Generic']
            }
        ];
    }
}

export default TessellationAnalyzer;
