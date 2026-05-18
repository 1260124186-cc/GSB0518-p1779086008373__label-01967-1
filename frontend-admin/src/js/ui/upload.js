/**
 * 文件上传组件
 */

export class FileUploader {
    constructor(options = {}) {
        this.uploadZone = document.getElementById(options.uploadZoneId || 'upload-zone');
        this.fileInput = document.getElementById(options.fileInputId || 'file-input');
        this.previewContainer = document.getElementById(options.previewContainerId || 'preview-container');
        this.previewImage = document.getElementById(options.previewImageId || 'preview-image');
        this.removeBtn = document.getElementById(options.removeBtnId || 'remove-preview');

        this.acceptedTypes = options.acceptedTypes || ['image/png', 'image/jpeg', 'image/svg+xml', 'image/gif', 'image/webp'];
        this.maxFileSize = options.maxFileSize || 10 * 1024 * 1024; // 10MB
        
        this.currentFile = null;
        this.onFileSelect = options.onFileSelect || null;
        this.onFileRemove = options.onFileRemove || null;

        this.init();
    }

    /**
     * 初始化
     */
    init() {
        if (!this.uploadZone || !this.fileInput) return;

        // 点击上传
        this.uploadZone.addEventListener('click', () => this.fileInput.click());

        // 文件选择
        this.fileInput.addEventListener('change', (e) => this.handleFileSelect(e));

        // 拖放上传
        this.uploadZone.addEventListener('dragover', (e) => this.handleDragOver(e));
        this.uploadZone.addEventListener('dragleave', () => this.handleDragLeave());
        this.uploadZone.addEventListener('drop', (e) => this.handleDrop(e));

        // 移除预览
        if (this.removeBtn) {
            this.removeBtn.addEventListener('click', (e) => {
                e.stopPropagation();
                this.removeFile();
            });
        }
    }

    /**
     * 处理拖拽悬停
     */
    handleDragOver(e) {
        e.preventDefault();
        e.stopPropagation();
        this.uploadZone.classList.add('dragover');
    }

    /**
     * 处理拖拽离开
     */
    handleDragLeave() {
        this.uploadZone.classList.remove('dragover');
    }

    /**
     * 处理文件拖放
     */
    handleDrop(e) {
        e.preventDefault();
        e.stopPropagation();
        this.uploadZone.classList.remove('dragover');

        const files = e.dataTransfer.files;
        if (files.length > 0) {
            this.processFile(files[0]);
        }
    }

    /**
     * 处理文件选择
     */
    handleFileSelect(e) {
        const files = e.target.files;
        if (files.length > 0) {
            this.processFile(files[0]);
        }
    }

    /**
     * 处理文件
     */
    processFile(file) {
        // 验证文件类型
        if (!this.validateFileType(file)) {
            this.showError('不支持的文件格式，请上传 PNG、JPG、SVG 或 GIF 格式的图片');
            return;
        }

        // 验证文件大小
        if (!this.validateFileSize(file)) {
            this.showError(`文件过大，最大支持 ${this.formatFileSize(this.maxFileSize)}`);
            return;
        }

        this.currentFile = file;
        this.showPreview(file);

        if (this.onFileSelect) {
            this.onFileSelect(file);
        }
    }

    /**
     * 验证文件类型
     */
    validateFileType(file) {
        return this.acceptedTypes.includes(file.type);
    }

    /**
     * 验证文件大小
     */
    validateFileSize(file) {
        return file.size <= this.maxFileSize;
    }

    /**
     * 显示预览
     */
    showPreview(file) {
        const reader = new FileReader();
        
        reader.onload = (e) => {
            if (this.previewImage) {
                this.previewImage.src = e.target.result;
            }
            if (this.previewContainer) {
                this.previewContainer.style.display = 'block';
            }
            if (this.uploadZone) {
                this.uploadZone.style.display = 'none';
            }
        };

        reader.readAsDataURL(file);
    }

    /**
     * 移除文件
     */
    removeFile() {
        this.currentFile = null;
        
        if (this.fileInput) {
            this.fileInput.value = '';
        }
        if (this.previewContainer) {
            this.previewContainer.style.display = 'none';
        }
        if (this.uploadZone) {
            this.uploadZone.style.display = 'block';
        }
        if (this.previewImage) {
            this.previewImage.src = '';
        }

        if (this.onFileRemove) {
            this.onFileRemove();
        }
    }

    /**
     * 获取当前文件
     */
    getFile() {
        return this.currentFile;
    }

    /**
     * 获取文件的图像数据
     */
    async getImageData() {
        if (!this.currentFile) return null;

        return new Promise((resolve, reject) => {
            const reader = new FileReader();
            
            reader.onload = (e) => {
                const img = new Image();
                img.onload = () => {
                    const canvas = document.createElement('canvas');
                    canvas.width = img.width;
                    canvas.height = img.height;
                    
                    const ctx = canvas.getContext('2d');
                    ctx.drawImage(img, 0, 0);
                    
                    const imageData = ctx.getImageData(0, 0, canvas.width, canvas.height);
                    resolve({
                        data: imageData,
                        width: img.width,
                        height: img.height,
                        dataUrl: e.target.result
                    });
                };
                img.onerror = reject;
                img.src = e.target.result;
            };
            
            reader.onerror = reject;
            reader.readAsDataURL(this.currentFile);
        });
    }

    /**
     * 显示错误消息
     */
    showError(message) {
        // 如果有全局 toast，使用它
        if (window.toast) {
            window.toast.error(message);
        } else {
            alert(message);
        }
    }

    /**
     * 格式化文件大小
     */
    formatFileSize(bytes) {
        if (bytes === 0) return '0 Bytes';
        
        const k = 1024;
        const sizes = ['Bytes', 'KB', 'MB', 'GB'];
        const i = Math.floor(Math.log(bytes) / Math.log(k));
        
        return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
    }

    /**
     * 从 URL 加载图像
     */
    async loadFromUrl(url) {
        try {
            const response = await fetch(url);
            const blob = await response.blob();
            const file = new File([blob], 'image.png', { type: blob.type });
            this.processFile(file);
        } catch (error) {
            this.showError('无法加载图像');
            console.error('Load image error:', error);
        }
    }

    /**
     * 从 Canvas 加载图像
     */
    loadFromCanvas(canvas) {
        canvas.toBlob((blob) => {
            const file = new File([blob], 'canvas.png', { type: 'image/png' });
            this.processFile(file);
        });
    }

    /**
     * 分析上传的图像轮廓
     */
    async extractContours() {
        const imageData = await this.getImageData();
        if (!imageData) return null;

        const { data, width, height } = imageData;
        const pixels = data.data;
        
        // 简化的轮廓提取（边缘检测）
        const edges = [];
        const threshold = 128;

        for (let y = 1; y < height - 1; y++) {
            for (let x = 1; x < width - 1; x++) {
                const idx = (y * width + x) * 4;
                const gray = (pixels[idx] + pixels[idx + 1] + pixels[idx + 2]) / 3;
                
                if (gray < threshold) {
                    // 检查是否为边缘点
                    const neighbors = [
                        ((y - 1) * width + x) * 4,
                        ((y + 1) * width + x) * 4,
                        (y * width + (x - 1)) * 4,
                        (y * width + (x + 1)) * 4
                    ];
                    
                    const isEdge = neighbors.some(nIdx => {
                        const nGray = (pixels[nIdx] + pixels[nIdx + 1] + pixels[nIdx + 2]) / 3;
                        return nGray >= threshold;
                    });
                    
                    if (isEdge) {
                        edges.push({ x, y });
                    }
                }
            }
        }

        // 简化顶点（采样）
        const vertices = this.simplifyContour(edges, 20);
        
        return {
            vertices,
            width,
            height,
            edgeCount: edges.length
        };
    }

    /**
     * 简化轮廓点
     */
    simplifyContour(points, maxPoints) {
        if (points.length <= maxPoints) return points;

        const step = Math.floor(points.length / maxPoints);
        const simplified = [];

        for (let i = 0; i < points.length; i += step) {
            simplified.push(points[i]);
        }

        return simplified;
    }
}

export default FileUploader;
