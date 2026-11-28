/**
 * huzf.cn 图片工具 - 通用工具函数库
 * 所有图片处理基于 Canvas API，纯前端实现
 */

const HuzfUtils = {
  // ===== 文件处理 =====
  readFile(file) {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = e => resolve(e.target.result);
      reader.onerror = () => reject(new Error('读取文件失败'));
      reader.readAsDataURL(file);
    });
  },

  loadImage(src) {
    return new Promise((resolve, reject) => {
      const img = new Image();
      img.crossOrigin = 'anonymous';
      img.onload = () => resolve(img);
      img.onerror = () => reject(new Error('加载图片失败: ' + src.substring(0, 50)));
      img.src = src;
    });
  },

  async fileToImage(file) {
    const dataUrl = await this.readFile(file);
    return this.loadImage(dataUrl);
  },

  // ===== 工具函数 =====
  formatSize(bytes) {
    if (bytes < 1024) return bytes + ' B';
    if (bytes < 1048576) return (bytes / 1024).toFixed(1) + ' KB';
    return (bytes / 1048576).toFixed(2) + ' MB';
  },

  dataUrlSize(dataUrl) {
    const base64 = dataUrl.split(',')[1];
    return Math.round(base64.length * 0.75);
  },

  createCanvas(w, h) {
    const canvas = document.createElement('canvas');
    canvas.width = Math.max(1, Math.round(w));
    canvas.height = Math.max(1, Math.round(h));
    return canvas;
  },

  /** 从 Image / Canvas / Video 等绘制到新 Canvas */
  imageToCanvas(source, w, h) {
    const sw = source.naturalWidth || source.videoWidth || source.width;
    const sh = source.naturalHeight || source.videoHeight || source.height;
    w = w || sw;
    h = h || sh;
    const canvas = this.createCanvas(w, h);
    const ctx = canvas.getContext('2d');
    ctx.drawImage(source, 0, 0, w, h);
    return canvas;
  },

  canvasToBlob(canvas, type = 'image/jpeg', quality = 0.9) {
    return new Promise((resolve, reject) => {
      try {
        canvas.toBlob(blob => {
          if (blob) resolve(blob);
          else reject(new Error('Canvas 转 Blob 失败'));
        }, type, quality);
      } catch (e) {
        reject(e);
      }
    });
  },

  canvasToDataUrl(canvas, type = 'image/jpeg', quality = 0.9) {
    return canvas.toDataURL(type, quality);
  },

  // ===== 下载 =====
  downloadBlob(blob, filename) {
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    a.style.display = 'none';
    document.body.appendChild(a);
    a.click();
    setTimeout(() => {
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
    }, 100);
  },

  downloadDataUrl(dataUrl, filename) {
    const a = document.createElement('a');
    a.href = dataUrl;
    a.download = filename;
    a.style.display = 'none';
    document.body.appendChild(a);
    a.click();
    setTimeout(() => document.body.removeChild(a), 100);
  },

  // ===== 图片压缩 =====
  async compress(source, options = {}) {
    const { maxWidth = 1920, maxHeight = 1080, quality = 0.8, format = 'image/jpeg' } = options;
    const img = source instanceof File ? await this.fileToImage(source) : source;
    let w = img.naturalWidth || img.width;
    let h = img.naturalHeight || img.height;

    if (w > maxWidth || h > maxHeight) {
      const ratio = Math.min(maxWidth / w, maxHeight / h);
      w = Math.round(w * ratio);
      h = Math.round(h * ratio);
    }

    const canvas = this.imageToCanvas(img, w, h);
    const blob = await this.canvasToBlob(canvas, format, quality);
    return {
      blob, canvas, width: w, height: h,
      originalSize: source instanceof File ? source.size : w * h * 4,
      compressedSize: blob.size
    };
  },

  // ===== 调整尺寸 =====
  async resize(source, width, height, keepRatio = true) {
    const img = source instanceof File ? await this.fileToImage(source) : source;
    const origW = img.naturalWidth || img.width;
    const origH = img.naturalHeight || img.height;
    let newW = width, newH = height;

    if (keepRatio) {
      if (width && !height) {
        newH = Math.round(origH * (width / origW));
      } else if (height && !width) {
        newW = Math.round(origW * (height / origH));
      } else if (width && height) {
        const ratio = Math.min(width / origW, height / origH);
        newW = Math.round(origW * ratio);
        newH = Math.round(origH * ratio);
      }
    }

    const canvas = this.imageToCanvas(img, newW, newH);
    const blob = await this.canvasToBlob(canvas, 'image/png');
    return { blob, canvas, width: newW, height: newH };
  },

  // ===== 格式转换 =====
  async convert(source, targetFormat, quality = 0.92) {
    const img = source instanceof File ? await this.fileToImage(source) : source;
    const mimeMap = {
      'jpg': 'image/jpeg', 'jpeg': 'image/jpeg',
      'png': 'image/png', 'webp': 'image/webp',
      'gif': 'image/png', 'bmp': 'image/png', 'svg': 'image/png'
    };
    const mime = mimeMap[targetFormat.toLowerCase()] || 'image/png';
    const canvas = this.imageToCanvas(img);
    const blob = await this.canvasToBlob(canvas, mime, quality);
    return { blob, canvas, format: targetFormat };
  },

  // ===== 旋转 =====
  async rotate(source, degrees) {
    const img = source instanceof File ? await this.fileToImage(source) : source;
    const w = img.naturalWidth || img.width;
    const h = img.naturalHeight || img.height;
    let cw = w, ch = h;
    if (degrees === 90 || degrees === 270) { cw = h; ch = w; }

    const canvas = this.createCanvas(cw, ch);
    const ctx = canvas.getContext('2d');
    ctx.translate(cw / 2, ch / 2);
    ctx.rotate((degrees * Math.PI) / 180);
    ctx.drawImage(img, -w / 2, -h / 2);

    const blob = await this.canvasToBlob(canvas, 'image/png');
    return { blob, canvas, width: cw, height: ch };
  },

  // ===== 水印 =====
  async addWatermark(source, text, options = {}) {
    const {
      fontSize = 36, color = 'rgba(255,255,255,0.5)',
      position = 'center', angle = -30, fontFamily = 'Arial'
    } = options;

    const img = source instanceof File ? await this.fileToImage(source) : source;
    const w = img.naturalWidth || img.width;
    const h = img.naturalHeight || img.height;
    const canvas = this.createCanvas(w, h);
    const ctx = canvas.getContext('2d');
    ctx.drawImage(img, 0, 0);

    ctx.save();
    ctx.font = `${fontSize}px ${fontFamily}`;
    ctx.fillStyle = color;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';

    if (position === 'center') {
      ctx.translate(w / 2, h / 2);
      ctx.rotate((angle * Math.PI) / 180);
      const metrics = ctx.measureText(text);
      const tw = metrics.width + 120;
      const th = fontSize + 80;
      for (let y = -h; y < h; y += th) {
        for (let x = -w; x < w; x += tw) {
          ctx.fillText(text, x, y);
        }
      }
    } else {
      const margin = 20;
      const positions = {
        'top-left': [margin, margin + fontSize],
        'top-right': [w - margin, margin + fontSize],
        'bottom-left': [margin, h - margin],
        'bottom-right': [w - margin, h - margin],
      };
      const [px, py] = positions[position] || positions['bottom-right'];
      ctx.textAlign = position.includes('right') ? 'right' : 'left';
      ctx.fillText(text, px, py);
    }
    ctx.restore();

    const blob = await this.canvasToBlob(canvas, 'image/png');
    return { blob, canvas };
  },

  // ===== 图片提升质量 (锐化) =====
  async enhance(source, strength = 1) {
    // 统一处理：支持 File / Image / Canvas
    let img;
    if (source instanceof File) {
      img = await this.fileToImage(source);
    } else {
      img = source;
    }
    const w = img.naturalWidth || img.videoWidth || img.width;
    const h = img.naturalHeight || img.videoHeight || img.height;
    const canvas = this.imageToCanvas(img, w, h);
    const ctx = canvas.getContext('2d');

    const imageData = ctx.getImageData(0, 0, w, h);
    const data = imageData.data;
    const copy = new Uint8ClampedArray(data);

    // 锐化卷积核
    const s = strength;
    const kernel = [0, -s, 0, -s, 1 + 4 * s, -s, 0, -s, 0];

    for (let y = 1; y < h - 1; y++) {
      for (let x = 1; x < w - 1; x++) {
        for (let c = 0; c < 3; c++) {
          let val = 0;
          for (let ky = -1; ky <= 1; ky++) {
            for (let kx = -1; kx <= 1; kx++) {
              const idx = ((y + ky) * w + (x + kx)) * 4 + c;
              val += copy[idx] * kernel[(ky + 1) * 3 + (kx + 1)];
            }
          }
          data[(y * w + x) * 4 + c] = Math.min(255, Math.max(0, Math.round(val)));
        }
      }
    }

    ctx.putImageData(imageData, 0, 0);
    const blob = await this.canvasToBlob(canvas, 'image/png');
    return { blob, canvas };
  },

  // ===== 去除背景 (基于颜色泛洪填充) =====
  async removeBg(source, options = {}) {
    const { tolerance = 30 } = options;
    const img = source instanceof File ? await this.fileToImage(source) : source;
    const w = img.naturalWidth || img.width;
    const h = img.naturalHeight || img.height;
    const canvas = this.imageToCanvas(img, w, h);
    const ctx = canvas.getContext('2d');
    const imageData = ctx.getImageData(0, 0, w, h);
    const data = imageData.data;

    // 取四个角的平均颜色作为背景色
    const corners = [[0, 0], [w - 1, 0], [0, h - 1], [w - 1, h - 1]];
    let rSum = 0, gSum = 0, bSum = 0;
    corners.forEach(([cx, cy]) => {
      const idx = (cy * w + cx) * 4;
      rSum += data[idx]; gSum += data[idx + 1]; bSum += data[idx + 2];
    });
    const bgR = rSum / 4, bgG = gSum / 4, bgB = bSum / 4;

    // 泛洪填充 - 从四个角开始
    const visited = new Uint8Array(w * h);
    const stack = [];
    corners.forEach(([cx, cy]) => { stack.push(cy * w + cx); });

    const tolSq = tolerance * tolerance;
    while (stack.length > 0) {
      const pos = stack.pop();
      if (pos < 0 || pos >= w * h || visited[pos]) continue;
      visited[pos] = 1;
      const idx = pos * 4;
      const dr = data[idx] - bgR, dg = data[idx + 1] - bgG, db = data[idx + 2] - bgB;
      if (dr * dr + dg * dg + db * db > tolSq) continue;

      data[idx + 3] = 0;
      const x = pos % w, y = (pos - x) / w;
      if (x > 0) stack.push(pos - 1);
      if (x < w - 1) stack.push(pos + 1);
      if (y > 0) stack.push(pos - w);
      if (y < h - 1) stack.push(pos + w);
    }

    ctx.putImageData(imageData, 0, 0);
    const blob = await this.canvasToBlob(canvas, 'image/png');
    return { blob, canvas };
  },

  // ===== 模糊区域 =====
  /**
   * 对指定区域应用模糊（正确实现：先模糊整个图，再把模糊区域贴回去）
   */
  async blurRegion(source, regions) {
    const img = source instanceof File ? await this.fileToImage(source) : source;
    const w = img.naturalWidth || img.width;
    const h = img.naturalHeight || img.height;

    // 1. 绘制原图
    const canvas = this.createCanvas(w, h);
    const ctx = canvas.getContext('2d');
    ctx.drawImage(img, 0, 0, w, h);

    // 2. 创建模糊版本的全图
    const blurCanvas = this.createCanvas(w, h);
    const blurCtx = blurCanvas.getContext('2d');
    // 多次模糊以增强效果
    for (let i = 0; i < 3; i++) {
      blurCtx.filter = `blur(${(regions[0]?.radius || 20)}px)`;
      blurCtx.drawImage(i === 0 ? img : blurCanvas, 0, 0, w, h);
    }

    // 3. 将模糊区域裁剪贴回原图
    regions.forEach(({ x, y, w: rw, h: rh }) => {
      x = Math.max(0, Math.round(x));
      y = Math.max(0, Math.round(y));
      rw = Math.min(Math.round(rw), w - x);
      rh = Math.min(Math.round(rh), h - y);
      if (rw > 0 && rh > 0) {
        ctx.drawImage(blurCanvas, x, y, rw, rh, x, y, rw, rh);
      }
    });

    const blob = await this.canvasToBlob(canvas, 'image/png');
    return { blob, canvas };
  },

  // ===== Meme 生成 =====
  async generateMeme(source, topText, bottomText, options = {}) {
    const { fontSize = 40, color = '#ffffff', strokeColor = '#000000' } = options;
    const img = source instanceof File ? await this.fileToImage(source) : source;
    const w = img.naturalWidth || img.width;
    const h = img.naturalHeight || img.height;
    const canvas = this.imageToCanvas(img, w, h);
    const ctx = canvas.getContext('2d');

    const drawText = (text, yPos) => {
      if (!text) return;
      let size = Math.round(fontSize * (w / 500));
      if (size < 16) size = 16;
      if (size > 200) size = 200;
      ctx.font = `bold ${size}px Impact, "Arial Black", sans-serif`;
      ctx.fillStyle = color;
      ctx.strokeStyle = strokeColor;
      ctx.lineWidth = Math.max(2, size / 12);
      ctx.lineJoin = 'round';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.strokeText(text, w / 2, yPos);
      ctx.fillText(text, w / 2, yPos);
    };

    drawText(topText ? topText.toUpperCase() : '', fontSize * (w / 500));
    drawText(bottomText ? bottomText.toUpperCase() : '', h - fontSize * (w / 500));

    const blob = await this.canvasToBlob(canvas, 'image/png');
    return { blob, canvas };
  },

  // ===== HTML 转图片 (通过 iframe + Canvas) =====
  /**
   * 用隐藏 iframe 渲染 HTML，然后用 Canvas 绘制
   * 注意：由于浏览器安全限制，纯 CSS 效果可以渲染，外部资源可能受限
   */
  htmlToImageViaIframe(htmlContent, width = 800, height = 600) {
    return new Promise((resolve, reject) => {
      const iframe = document.createElement('iframe');
      iframe.style.cssText = 'position:fixed;left:-9999px;top:-9999px;width:' + width + 'px;height:' + height + 'px;';
      iframe.sandbox = 'allow-same-origin';
      document.body.appendChild(iframe);

      iframe.onload = () => {
        try {
          const doc = iframe.contentDocument || iframe.contentWindow.document;
          const canvas = document.createElement('canvas');
          canvas.width = width;
          canvas.height = height;
          const ctx = canvas.getContext('2d');

          // 使用 SVG foreignObject 渲染
          const svgStr = `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}">
            <foreignObject width="100%" height="100%">
              <div xmlns="http://www.w3.org/1999/xhtml">
                ${doc.documentElement.outerHTML}
              </div>
            </foreignObject>
          </svg>`;

          const blob = new Blob([svgStr], { type: 'image/svg+xml;charset=utf-8' });
          const url = URL.createObjectURL(blob);
          const img = new Image();
          img.onload = () => {
            ctx.drawImage(img, 0, 0);
            URL.revokeObjectURL(url);
            document.body.removeChild(iframe);
            canvas.toBlob(b => {
              if (b) resolve({ blob: b, canvas });
              else reject(new Error('转换失败'));
            }, 'image/png');
          };
          img.onerror = () => {
            URL.revokeObjectURL(url);
            document.body.removeChild(iframe);
            reject(new Error('渲染失败'));
          };
          img.src = url;
        } catch (e) {
          document.body.removeChild(iframe);
          reject(e);
        }
      };

      const doc = iframe.contentDocument || iframe.contentWindow.document;
      doc.open();
      doc.write(`<!DOCTYPE html><html><head><style>*{margin:0;padding:0;box-sizing:border-box;}</style></head><body>${htmlContent}</body></html>`);
      doc.close();
    });
  },

  // ===== Toast 通知 =====
  toast(message, type = 'info') {
    let container = document.querySelector('.toast-container');
    if (!container) {
      container = document.createElement('div');
      container.className = 'toast-container';
      document.body.appendChild(container);
    }
    const t = document.createElement('div');
    t.className = `toast ${type}`;
    t.textContent = message;
    container.appendChild(t);
    setTimeout(() => {
      t.style.opacity = '0';
      t.style.transform = 'translateX(100%)';
      t.style.transition = 'all 0.3s ease';
      setTimeout(() => { if (t.parentNode) t.remove(); }, 300);
    }, 3000);
  },

  // ===== 拖拽上传 =====
  setupDragDrop(element, onDrop) {
    ['dragenter', 'dragover', 'dragleave', 'drop'].forEach(evt => {
      element.addEventListener(evt, e => { e.preventDefault(); e.stopPropagation(); });
    });
    element.addEventListener('dragenter', () => element.classList.add('dragover'));
    element.addEventListener('dragover', () => element.classList.add('dragover'));
    element.addEventListener('dragleave', (e) => {
      if (!element.contains(e.relatedTarget)) {
        element.classList.remove('dragover');
      }
    });
    element.addEventListener('drop', e => {
      element.classList.remove('dragover');
      const files = Array.from(e.dataTransfer.files).filter(f => f.type.startsWith('image/'));
      if (files.length) onDrop(files);
    });
  },

  // ===== 工具函数 =====
  uid() {
    return Date.now().toString(36) + Math.random().toString(36).substr(2, 5);
  },

  getExt(filename) {
    return filename.split('.').pop().toLowerCase();
  },

  outputName(originalName, suffix = '', newExt = null) {
    const parts = originalName.split('.');
    const ext = newExt || parts.pop();
    const base = parts.join('.');
    return `${base}${suffix}.${ext}`;
  },

  async downloadMultiple(files) {
    for (let i = 0; i < files.length; i++) {
      this.downloadBlob(files[i].blob, files[i].filename);
      await new Promise(r => setTimeout(r, 300));
    }
  }
};

window.HuzfUtils = HuzfUtils;
