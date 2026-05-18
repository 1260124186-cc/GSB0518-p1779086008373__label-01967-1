/**
 * 密铺验证器模块
 * 用于验证密铺的正确性和完整性
 */

export class TessellationValidator {
    constructor() {
        this.tolerance = 1e-6;
    }

    /**
     * 验证密铺是否有效
     * @param {Array} tiles - 瓷砖数组
     * @param {Object} bounds - 边界范围
     * @returns {Object} 验证结果
     */
    validate(tiles, bounds) {
        const result = {
            isValid: true,
            hasOverlaps: false,
            hasGaps: false,
            coverageRatio: 0,
            errors: [],
            warnings: []
        };

        // 检查重叠
        const overlapCheck = this.checkOverlaps(tiles);
        if (overlapCheck.hasOverlaps) {
            result.isValid = false;
            result.hasOverlaps = true;
            result.errors.push(`发现 ${overlapCheck.count} 处重叠`);
        }

        // 检查间隙
        const gapCheck = this.checkGaps(tiles, bounds);
        if (gapCheck.hasGaps) {
            result.hasGaps = true;
            result.warnings.push(`发现 ${gapCheck.count} 处间隙`);
        }

        // 计算覆盖率
        result.coverageRatio = this.calculateCoverage(tiles, bounds);

        return result;
    }

    /**
     * 检查瓷砖重叠
     */
    checkOverlaps(tiles) {
        let overlapCount = 0;

        for (let i = 0; i < tiles.length; i++) {
            for (let j = i + 1; j < tiles.length; j++) {
                if (this.tilesOverlap(tiles[i], tiles[j])) {
                    overlapCount++;
                }
            }
        }

        return {
            hasOverlaps: overlapCount > 0,
            count: overlapCount
        };
    }

    /**
     * 检查两个瓷砖是否重叠
     */
    tilesOverlap(tile1, tile2) {
        // 使用分离轴定理(SAT)检查多边形重叠
        const poly1 = this.getTilePolygon(tile1);
        const poly2 = this.getTilePolygon(tile2);

        return this.polygonsOverlap(poly1, poly2);
    }

    /**
     * 获取瓷砖的多边形顶点
     */
    getTilePolygon(tile) {
        const vertices = tile.vertices || [];
        const transform = tile.transform || { x: 0, y: 0, rotation: 0, scale: 1 };

        return vertices.map(v => {
            const cos = Math.cos(transform.rotation);
            const sin = Math.sin(transform.rotation);
            return {
                x: (v.x * cos - v.y * sin) * transform.scale + transform.x,
                y: (v.x * sin + v.y * cos) * transform.scale + transform.y
            };
        });
    }

    /**
     * 使用SAT检查多边形重叠
     */
    polygonsOverlap(poly1, poly2) {
        const axes = this.getAxes(poly1).concat(this.getAxes(poly2));

        for (const axis of axes) {
            const proj1 = this.projectPolygon(poly1, axis);
            const proj2 = this.projectPolygon(poly2, axis);

            if (!this.projectionsOverlap(proj1, proj2)) {
                return false;
            }
        }

        return true;
    }

    /**
     * 获取多边形的分离轴
     */
    getAxes(polygon) {
        const axes = [];
        const n = polygon.length;

        for (let i = 0; i < n; i++) {
            const j = (i + 1) % n;
            const edge = {
                x: polygon[j].x - polygon[i].x,
                y: polygon[j].y - polygon[i].y
            };
            // 法向量
            const normal = { x: -edge.y, y: edge.x };
            const len = Math.sqrt(normal.x * normal.x + normal.y * normal.y);
            axes.push({ x: normal.x / len, y: normal.y / len });
        }

        return axes;
    }

    /**
     * 将多边形投影到轴上
     */
    projectPolygon(polygon, axis) {
        let min = Infinity;
        let max = -Infinity;

        for (const vertex of polygon) {
            const proj = vertex.x * axis.x + vertex.y * axis.y;
            min = Math.min(min, proj);
            max = Math.max(max, proj);
        }

        return { min, max };
    }

    /**
     * 检查投影是否重叠
     */
    projectionsOverlap(proj1, proj2) {
        return !(proj1.max < proj2.min - this.tolerance || 
                 proj2.max < proj1.min - this.tolerance);
    }

    /**
     * 检查间隙
     */
    checkGaps(tiles, bounds) {
        // 使用网格采样检查间隙
        const resolution = 50;
        let gapCount = 0;
        const totalSamples = resolution * resolution;

        for (let i = 0; i < resolution; i++) {
            for (let j = 0; j < resolution; j++) {
                const x = bounds.minX + (bounds.maxX - bounds.minX) * i / resolution;
                const y = bounds.minY + (bounds.maxY - bounds.minY) * j / resolution;

                let covered = false;
                for (const tile of tiles) {
                    if (this.pointInTile({ x, y }, tile)) {
                        covered = true;
                        break;
                    }
                }

                if (!covered) {
                    gapCount++;
                }
            }
        }

        const gapRatio = gapCount / totalSamples;
        return {
            hasGaps: gapRatio > 0.01, // 允许1%的误差
            count: Math.floor(gapCount * (bounds.maxX - bounds.minX) * (bounds.maxY - bounds.minY) / totalSamples),
            ratio: gapRatio
        };
    }

    /**
     * 检查点是否在瓷砖内
     */
    pointInTile(point, tile) {
        const polygon = this.getTilePolygon(tile);
        return this.pointInPolygon(point, polygon);
    }

    /**
     * 检查点是否在多边形内（射线法）
     */
    pointInPolygon(point, polygon) {
        let inside = false;
        const n = polygon.length;

        for (let i = 0, j = n - 1; i < n; j = i++) {
            const xi = polygon[i].x, yi = polygon[i].y;
            const xj = polygon[j].x, yj = polygon[j].y;

            if (((yi > point.y) !== (yj > point.y)) &&
                (point.x < (xj - xi) * (point.y - yi) / (yj - yi) + xi)) {
                inside = !inside;
            }
        }

        return inside;
    }

    /**
     * 计算覆盖率
     */
    calculateCoverage(tiles, bounds) {
        let totalTileArea = 0;

        for (const tile of tiles) {
            const polygon = this.getTilePolygon(tile);
            totalTileArea += this.calculatePolygonArea(polygon);
        }

        const boundsArea = (bounds.maxX - bounds.minX) * (bounds.maxY - bounds.minY);
        return Math.min(totalTileArea / boundsArea, 1);
    }

    /**
     * 计算多边形面积
     */
    calculatePolygonArea(polygon) {
        let area = 0;
        const n = polygon.length;

        for (let i = 0; i < n; i++) {
            const j = (i + 1) % n;
            area += polygon[i].x * polygon[j].y;
            area -= polygon[j].x * polygon[i].y;
        }

        return Math.abs(area) / 2;
    }

    /**
     * 验证周期性
     */
    validatePeriodicity(tiles, expectedPeriod) {
        if (tiles.length < 2) return { isPeriodic: false };

        // 尝试找到平移向量
        const translations = this.findTranslationVectors(tiles);

        if (translations.length < 2) {
            return { isPeriodic: false };
        }

        // 验证平移向量是否形成周期性
        const isLinearlyIndependent = this.areVectorsIndependent(translations[0], translations[1]);

        return {
            isPeriodic: isLinearlyIndependent,
            vectors: translations.slice(0, 2)
        };
    }

    /**
     * 查找平移向量
     */
    findTranslationVectors(tiles) {
        const translations = [];
        const referenceTile = tiles[0];
        const refCenter = this.getTileCenter(referenceTile);

        for (let i = 1; i < Math.min(tiles.length, 100); i++) {
            const center = this.getTileCenter(tiles[i]);
            const vector = {
                x: center.x - refCenter.x,
                y: center.y - refCenter.y
            };

            // 检查是否为新的独立向量
            if (this.isNewVector(vector, translations)) {
                translations.push(vector);
            }
        }

        // 按长度排序
        translations.sort((a, b) => {
            const lenA = Math.sqrt(a.x * a.x + a.y * a.y);
            const lenB = Math.sqrt(b.x * b.x + b.y * b.y);
            return lenA - lenB;
        });

        return translations;
    }

    /**
     * 获取瓷砖中心
     */
    getTileCenter(tile) {
        const polygon = this.getTilePolygon(tile);
        let cx = 0, cy = 0;

        for (const vertex of polygon) {
            cx += vertex.x;
            cy += vertex.y;
        }

        return {
            x: cx / polygon.length,
            y: cy / polygon.length
        };
    }

    /**
     * 检查是否为新的独立向量
     */
    isNewVector(vector, existing) {
        const len = Math.sqrt(vector.x * vector.x + vector.y * vector.y);
        if (len < this.tolerance) return false;

        for (const v of existing) {
            // 检查是否平行
            const cross = Math.abs(vector.x * v.y - vector.y * v.x);
            const vLen = Math.sqrt(v.x * v.x + v.y * v.y);
            if (cross / (len * vLen) < this.tolerance) {
                return false;
            }
        }

        return true;
    }

    /**
     * 检查两个向量是否线性独立
     */
    areVectorsIndependent(v1, v2) {
        const cross = Math.abs(v1.x * v2.y - v1.y * v2.x);
        const len1 = Math.sqrt(v1.x * v1.x + v1.y * v1.y);
        const len2 = Math.sqrt(v2.x * v2.x + v2.y * v2.y);

        return cross / (len1 * len2) > this.tolerance;
    }

    /**
     * 验证替换法则的收敛性
     */
    validateSubstitutionConvergence(rules, iterations = 10) {
        const result = {
            isConvergent: true,
            growthRate: 0,
            tileCountHistory: []
        };

        let currentCount = 1;

        for (let i = 0; i < iterations; i++) {
            // 模拟替换
            let newCount = 0;
            for (const rule of rules) {
                newCount += currentCount * rule.components.length;
            }
            newCount = Math.floor(newCount / rules.length);

            result.tileCountHistory.push(newCount);
            currentCount = newCount;
        }

        // 计算增长率
        if (result.tileCountHistory.length >= 2) {
            const last = result.tileCountHistory[result.tileCountHistory.length - 1];
            const secondLast = result.tileCountHistory[result.tileCountHistory.length - 2];
            result.growthRate = last / secondLast;

            // 检查收敛性（增长率应该趋于常数）
            const rates = [];
            for (let i = 1; i < result.tileCountHistory.length; i++) {
                rates.push(result.tileCountHistory[i] / result.tileCountHistory[i - 1]);
            }

            const avgRate = rates.reduce((a, b) => a + b, 0) / rates.length;
            const variance = rates.reduce((sum, r) => sum + Math.pow(r - avgRate, 2), 0) / rates.length;

            result.isConvergent = variance < 0.1; // 允许10%的方差
        }

        return result;
    }

    /**
     * 检查是否存在周期性密铺可能
     */
    checkPeriodicPossibility(tiles, maxChecks = 1000) {
        // 使用自相关函数检查周期性
        const centers = tiles.slice(0, maxChecks).map(t => this.getTileCenter(t));
        
        if (centers.length < 10) {
            return { hasPeriodicity: false, confidence: 0 };
        }

        const distances = [];
        for (let i = 0; i < Math.min(centers.length, 100); i++) {
            for (let j = i + 1; j < Math.min(centers.length, 100); j++) {
                const dx = centers[j].x - centers[i].x;
                const dy = centers[j].y - centers[i].y;
                const dist = Math.sqrt(dx * dx + dy * dy);
                distances.push(dist);
            }
        }

        // 检查距离的周期性
        distances.sort((a, b) => a - b);
        
        // 查找重复间隔
        const intervalCounts = new Map();
        for (let i = 1; i < distances.length; i++) {
            const interval = Math.round((distances[i] - distances[i - 1]) * 100) / 100;
            if (interval > 0.1) {
                intervalCounts.set(interval, (intervalCounts.get(interval) || 0) + 1);
            }
        }

        // 找到最常见的间隔
        let maxCount = 0;
        let dominantInterval = 0;
        for (const [interval, count] of intervalCounts) {
            if (count > maxCount) {
                maxCount = count;
                dominantInterval = interval;
            }
        }

        const confidence = maxCount / distances.length;
        const hasPeriodicity = confidence > 0.3; // 30%以上的间隔相同

        return {
            hasPeriodicity,
            confidence,
            dominantInterval: hasPeriodicity ? dominantInterval : null
        };
    }
}

export default TessellationValidator;
