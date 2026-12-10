// app.js - ICO图片转换核心逻辑
(function () {
  'use strict';

  // 状态
  let originalImage = null;
  let originalFile = null;
  let convertedBlob = null;

  // DOM
  const uploadZone = document.getElementById('uploadZone');
  const fileInput = document.getElementById('fileInput');
  const editorPanel = document.getElementById('editorPanel');
  const originalImg = document.getElementById('originalImg');
  const resultCanvas = document.getElementById('resultCanvas');
  const originalSize = document.getElementById('originalSize');
  const resultSize = document.getElementById('resultSize');
  const sizeGrid = document.getElementById('sizeGrid');
  const formatSelect = document.getElementById('formatSelect');
  const pngSizeSelect = document.getElementById('pngSizeSelect');
  const convertBtn = document.getElementById('convertBtn');
  const downloadBtn = document.getElementById('downloadBtn');
  const resetBtn = document.getElementById('resetBtn');
  const changeImageBtn = document.getElementById('changeImageBtn');
  const previewGridSection = document.getElementById('previewGridSection');
  const previewGrid = document.getElementById('previewGrid');
  const toast = document.getElementById('toast');

  // ===== Toast =====
  function showToast(msg) {
    toast.textContent = msg;
    toast.classList.add('show');
    setTimeout(() => toast.classList.remove('show'), 2500);
  }

  // ===== 格式切换：显示/隐藏PNG尺寸选项 =====
  formatSelect.addEventListener('change', () => {
    pngSizeSelect.parentElement.style.opacity = formatSelect.value === 'png' ? '1' : '0.4';
    pngSizeSelect.disabled = formatSelect.value !== 'png';
  });

  // ===== 文件上传 =====
  uploadZone.addEventListener('click', () => fileInput.click());

  uploadZone.addEventListener('dragover', e => {
    e.preventDefault();
    uploadZone.classList.add('drag-over');
  });

  uploadZone.addEventListener('dragleave', () => {
    uploadZone.classList.remove('drag-over');
  });

  uploadZone.addEventListener('drop', e => {
    e.preventDefault();
    uploadZone.classList.remove('drag-over');
    handleFile(e.dataTransfer.files[0]);
  });

  fileInput.addEventListener('change', () => {
    if (fileInput.files[0]) handleFile(fileInput.files[0]);
    fileInput.value = '';
  });

  function handleFile(file) {
    if (!file || !file.type.startsWith('image/')) {
      showToast('请选择有效的图片文件');
      return;
    }
    if (file.size > 50 * 1024 * 1024) {
      showToast('文件超过 50MB 限制');
      return;
    }

    originalFile = file;
    loadImage(file);
  }

  // ===== 加载图片 =====
  function loadImage(file) {
    const reader = new FileReader();
    reader.onload = e => {
      const img = new Image();
      img.onload = () => {
        originalImage = img;
        originalImg.src = img.src;

        // 原图信息
        originalSize.textContent = `${img.naturalWidth} × ${img.naturalHeight} 像素 · ${formatBytes(file.size)}`;

        // 显示编辑器
        uploadZone.style.display = 'none';
        editorPanel.style.display = '';
        downloadBtn.style.display = 'none';
        previewGridSection.style.display = 'none';
        convertedBlob = null;

        // 更新预览canvas
        updateMainPreview();
      };
      img.src = e.target.result;
    };
    reader.readAsDataURL(file);
  }

  // ===== 更新主预览 =====
  function updateMainPreview() {
    if (!originalImage) return;
    const canvas = resultCanvas;
    const ctx = canvas.getContext('2d');

    // 选中的最大尺寸用于预览
    const sizes = getSelectedSizes();
    const maxSize = sizes.length > 0 ? Math.max(...sizes) : 32;

    let pw = maxSize, ph = maxSize;
    canvas.width = pw;
    canvas.height = ph;
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = 'high';

    // 居中绘制正方形预览
    const src = originalImage;
    const scale = Math.min(pw / src.naturalWidth, ph / src.naturalHeight);
    const dw = Math.round(src.naturalWidth * scale);
    const dh = Math.round(src.naturalHeight * scale);
    const dx = Math.round((pw - dw) / 2);
    const dy = Math.round((ph - dh) / 2);

    ctx.clearRect(0, 0, pw, ph);
    ctx.drawImage(src, dx, dy, dw, dh);

    if (sizes.length > 0) {
      resultSize.textContent = `包含 ${sizes.length} 个尺寸 · 最大 ${maxSize}×${maxSize}`;
    } else {
      resultSize.textContent = '请选择至少一个尺寸';
    }
  }

  // ===== 尺寸选择 =====
  sizeGrid.addEventListener('click', e => {
    const btn = e.target.closest('.size-btn');
    if (!btn) return;
    btn.classList.toggle('active');
    updateMainPreview();
  });

  function getSelectedSizes() {
    const btns = sizeGrid.querySelectorAll('.size-btn.active');
    return Array.from(btns).map(b => parseInt(b.dataset.size)).sort((a, b) => a - b);
  }

  // ===== 转换 =====
  convertBtn.addEventListener('click', () => {
    if (!originalImage) return;

    const format = formatSelect.value;

    if (format === 'ico') {
      convertToIco();
    } else {
      convertToPng();
    }
  });

  function convertToIco() {
    const sizes = getSelectedSizes();
    if (sizes.length === 0) {
      showToast('请至少选择一个图标尺寸');
      return;
    }

    convertBtn.classList.add('loading');
    setTimeout(() => {
      try {
        const src = originalImage;
        const icoData = buildIcoFile(src, sizes);

        convertedBlob = new Blob([icoData], { type: 'image/x-icon' });

        // 生成各尺寸预览
        renderSizePreviews(sizes);

        const totalSizes = sizes.length;
        resultSize.textContent = `${totalSizes} 个尺寸 · ${formatBytes(convertedBlob.size)}`;
        downloadBtn.style.display = '';
        showToast('ICO图标转换完成！');
      } catch (err) {
        showToast('转换失败: ' + err.message);
      }
      convertBtn.classList.remove('loading');
    }, 50);
  }

  function convertToPng() {
    convertBtn.classList.add('loading');
    setTimeout(() => {
      try {
        const src = originalImage;
        const pngSize = pngSizeSelect.value;

        let w, h;
        if (pngSize === 'original') {
          w = src.naturalWidth;
          h = src.naturalHeight;
        } else {
          w = parseInt(pngSize);
          h = parseInt(pngSize);
        }

        const canvas = document.createElement('canvas');
        canvas.width = w;
        canvas.height = h;
        const ctx = canvas.getContext('2d');
        ctx.imageSmoothingEnabled = true;
        ctx.imageSmoothingQuality = 'high';

        const scale = Math.min(w / src.naturalWidth, h / src.naturalHeight);
        const dw = Math.round(src.naturalWidth * scale);
        const dh = Math.round(src.naturalHeight * scale);
        const dx = Math.round((w - dw) / 2);
        const dy = Math.round((h - dh) / 2);

        ctx.drawImage(src, dx, dy, dw, dh);

        canvas.toBlob(blob => {
          convertedBlob = blob;

          // 更新预览
          const previewCanvas = resultCanvas;
          previewCanvas.width = w;
          previewCanvas.height = h;
          const pctx = previewCanvas.getContext('2d');
          pctx.imageSmoothingEnabled = true;
          pctx.imageSmoothingQuality = 'high';
          pctx.clearRect(0, 0, w, h);
          pctx.drawImage(src, dx, dy, dw, dh);

          resultSize.textContent = `${w} × ${h} 像素 · ${formatBytes(blob.size)}`;
          downloadBtn.style.display = '';
          previewGridSection.style.display = 'none';
          showToast('PNG图片转换完成！');
          convertBtn.classList.remove('loading');
        }, 'image/png');
      } catch (err) {
        showToast('转换失败: ' + err.message);
        convertBtn.classList.remove('loading');
      }
    }, 50);
  }

  // ===== 构建ICO文件 =====
  function buildIcoFile(src, sizes) {
    // 先生成每个尺寸的PNG数据
    const images = [];
    for (const size of sizes) {
      const canvas = document.createElement('canvas');
      canvas.width = size;
      canvas.height = size;
      const ctx = canvas.getContext('2d');
      ctx.imageSmoothingEnabled = true;
      ctx.imageSmoothingQuality = 'high';

      // 居中绘制，保持比例
      const scale = Math.min(size / src.naturalWidth, size / src.naturalHeight);
      const dw = Math.round(src.naturalWidth * scale);
      const dh = Math.round(src.naturalHeight * scale);
      const dx = Math.round((size - dw) / 2);
      const dy = Math.round((size - dh) / 2);
      ctx.drawImage(src, dx, dy, dw, dh);

      // 获取PNG数据
      const dataUrl = canvas.toDataURL('image/png');
      const pngBytes = dataURLToBytes(dataUrl);
      images.push({ size, data: pngBytes });
    }

    // 计算偏移量
    // Header: 6 bytes, 每个目录条目: 16 bytes
    const headerSize = 6;
    const dirEntrySize = 16;
    const dirSize = headerSize + dirEntrySize * images.length;

    let totalSize = dirSize;
    const offsets = [];
    for (const img of images) {
      offsets.push(totalSize);
      totalSize += img.data.length;
    }

    // 构建二进制数据
    const buf = new ArrayBuffer(totalSize);
    const view = new DataView(buf);
    const bytes = new Uint8Array(buf);

    // ICONDIR header
    view.setUint16(0, 0, true);   // reserved
    view.setUint16(2, 1, true);   // type: 1 = ICO
    view.setUint16(4, images.length, true); // count

    // ICONDIRENTRY for each image
    for (let i = 0; i < images.length; i++) {
      const entryOffset = headerSize + i * dirEntrySize;
      const sz = images[i].size;
      const width = sz === 256 ? 0 : sz;   // 0 means 256 in ICO
      const height = sz === 256 ? 0 : sz;

      view.setUint8(entryOffset + 0, width);     // width
      view.setUint8(entryOffset + 1, height);    // height
      view.setUint8(entryOffset + 2, 0);         // color count (0 for true color)
      view.setUint8(entryOffset + 3, 0);         // reserved
      view.setUint16(entryOffset + 4, 1, true);  // color planes
      view.setUint16(entryOffset + 6, 32, true); // bits per pixel
      view.setUint32(entryOffset + 8, images[i].data.length, true); // size
      view.setUint32(entryOffset + 12, offsets[i], true);           // offset
    }

    // 写入图像数据
    for (let i = 0; i < images.length; i++) {
      bytes.set(images[i].data, offsets[i]);
    }

    return bytes;
  }

  // ===== DataURL 转字节数组 =====
  function dataURLToBytes(dataURL) {
    const base64 = dataURL.split(',')[1];
    const binary = atob(base64);
    const bytes = new Uint8Array(binary.length);
    for (let i = 0; i < binary.length; i++) {
      bytes[i] = binary.charCodeAt(i);
    }
    return bytes;
  }

  // ===== 渲染各尺寸预览 =====
  function renderSizePreviews(sizes) {
    previewGrid.innerHTML = '';
    previewGridSection.style.display = '';

    for (const size of sizes) {
      const item = document.createElement('div');
      item.className = 'preview-item';

      const displaySize = Math.min(size, 128);
      const canvas = document.createElement('canvas');
      canvas.width = displaySize;
      canvas.height = displaySize;
      canvas.style.width = displaySize + 'px';
      canvas.style.height = displaySize + 'px';

      const ctx = canvas.getContext('2d');
      ctx.imageSmoothingEnabled = true;
      ctx.imageSmoothingQuality = 'high';

      const src = originalImage;
      const scale = Math.min(size / src.naturalWidth, size / src.naturalHeight);
      const dw = Math.round(src.naturalWidth * scale);
      const dh = Math.round(src.naturalHeight * scale);
      const dx = Math.round((size - dw) / 2);
      const dy = Math.round((size - dh) / 2);

      // 先画到正确尺寸再放大显示
      const tempCanvas = document.createElement('canvas');
      tempCanvas.width = size;
      tempCanvas.height = size;
      const tctx = tempCanvas.getContext('2d');
      tctx.imageSmoothingEnabled = true;
      tctx.imageSmoothingQuality = 'high';
      tctx.drawImage(src, dx, dy, dw, dh);

      ctx.drawImage(tempCanvas, 0, 0, displaySize, displaySize);

      const dim = document.createElement('span');
      dim.className = 'preview-dim';
      dim.textContent = `${size}×${size}`;

      item.appendChild(canvas);
      item.appendChild(dim);
      previewGrid.appendChild(item);
    }
  }

  // ===== 下载 =====
  downloadBtn.addEventListener('click', () => {
    if (!convertedBlob) return;

    const format = formatSelect.value;
    const ext = format === 'ico' ? 'ico' : 'png';
    const baseName = originalFile.name.replace(/\.[^.]+$/, '');
    const url = URL.createObjectURL(convertedBlob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${baseName}.${ext}`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    showToast('文件已下载！');
  });

  // ===== 重置 =====
  resetBtn.addEventListener('click', () => {
    if (!originalImage) return;

    // 重置尺寸选择为默认
    sizeGrid.querySelectorAll('.size-btn').forEach(btn => {
      const sz = parseInt(btn.dataset.size);
      btn.classList.toggle('active', sz === 32 || sz === 64 || sz === 256);
    });

    formatSelect.value = 'ico';
    pngSizeSelect.value = '32';
    pngSizeSelect.disabled = false;
    pngSizeSelect.parentElement.style.opacity = '1';

    downloadBtn.style.display = 'none';
    convertedBlob = null;
    previewGridSection.style.display = 'none';

    updateMainPreview();
    showToast('已重置为默认设置');
  });

  // ===== 换图 =====
  changeImageBtn.addEventListener('click', () => {
    resetAll();
    fileInput.click();
  });

  function resetAll() {
    originalImage = null;
    originalFile = null;
    convertedBlob = null;
    editorPanel.style.display = 'none';
    uploadZone.style.display = '';
    downloadBtn.style.display = 'none';
    previewGridSection.style.display = 'none';
    originalSize.textContent = '-';
    resultSize.textContent = '-';
  }

  // ===== 工具函数 =====
  function formatBytes(bytes) {
    if (bytes < 1024) return bytes + ' B';
    if (bytes < 1024 * 1024) return (bytes / 1024).toFixed(1) + ' KB';
    return (bytes / (1024 * 1024)).toFixed(2) + ' MB';
  }
})();
