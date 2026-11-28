// app.js - 图片缩放核心逻辑
(function () {
  'use strict';

  // 状态
  let files = [];
  let activeIndex = 0;
  let originalImage = null;
  let ratioLocked = true;
  let currentMode = 'pixel';

  // DOM
  const uploadZone = document.getElementById('uploadZone');
  const fileInput = document.getElementById('fileInput');
  const editorPanel = document.getElementById('editorPanel');
  const originalImg = document.getElementById('originalImg');
  const resultCanvas = document.getElementById('resultCanvas');
  const widthInput = document.getElementById('widthInput');
  const heightInput = document.getElementById('heightInput');
  const percentSlider = document.getElementById('percentSlider');
  const percentValue = document.getElementById('percentValue');
  const qualitySlider = document.getElementById('qualitySlider');
  const qualityValue = document.getElementById('qualityValue');
  const formatSelect = document.getElementById('formatSelect');
  const lockBtn = document.getElementById('lockRatio');
  const originalSize = document.getElementById('originalSize');
  const resultSize = document.getElementById('resultSize');
  const applyBtn = document.getElementById('applyBtn');
  const downloadBtn = document.getElementById('downloadBtn');
  const resetBtn = document.getElementById('resetBtn');
  const changeImageBtn = document.getElementById('changeImageBtn');
  const fileItems = document.getElementById('fileItems');
  const toast = document.getElementById('toast');

  // ===== Toast =====
  function showToast(msg) {
    toast.textContent = msg;
    toast.classList.add('show');
    setTimeout(() => toast.classList.remove('show'), 2500);
  }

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
    handleFiles(e.dataTransfer.files);
  });

  fileInput.addEventListener('change', () => {
    handleFiles(fileInput.files);
    fileInput.value = '';
  });

  function handleFiles(fileList) {
    const valid = Array.from(fileList).filter(f => f.type.startsWith('image/'));
    if (valid.length === 0) {
      showToast('请选择有效的图片文件');
      return;
    }
    // 检查大小
    for (const f of valid) {
      if (f.size > 50 * 1024 * 1024) {
        showToast(`文件 "${f.name}" 超过 50MB 限制`);
        return;
      }
    }

    files = valid;
    activeIndex = 0;
    renderFileList();
    loadImage(files[0]);
  }

  // ===== 文件列表 =====
  function renderFileList() {
    if (files.length <= 1) {
      document.getElementById('fileList').style.display = 'none';
      return;
    }
    document.getElementById('fileList').style.display = '';
    fileItems.innerHTML = '';
    files.forEach((f, i) => {
      const chip = document.createElement('div');
      chip.className = 'file-chip' + (i === activeIndex ? ' active' : '');
      chip.innerHTML = `${f.name} <span class="remove-btn" data-idx="${i}">&times;</span>`;
      chip.addEventListener('click', e => {
        if (e.target.classList.contains('remove-btn')) {
          removeFile(parseInt(e.target.dataset.idx));
          return;
        }
        activeIndex = i;
        loadImage(f);
        renderFileList();
      });
      fileItems.appendChild(chip);
    });
  }

  function removeFile(idx) {
    files.splice(idx, 1);
    if (files.length === 0) {
      resetAll();
      return;
    }
    if (activeIndex >= files.length) activeIndex = files.length - 1;
    loadImage(files[activeIndex]);
    renderFileList();
  }

  // ===== 加载图片 =====
  function loadImage(file) {
    const reader = new FileReader();
    reader.onload = e => {
      const img = new Image();
      img.onload = () => {
        originalImage = img;
        originalImg.src = img.src;

        // 设置初始值
        widthInput.value = img.naturalWidth;
        heightInput.value = img.naturalHeight;
        percentSlider.value = 100;
        percentValue.textContent = '100%';

        // 原图大小
        originalSize.textContent = `${img.naturalWidth} × ${img.naturalHeight} 像素 · ${formatBytes(file.size)}`;

        // 画初始预览
        drawPreview(img.naturalWidth, img.naturalHeight);

        // 显示编辑器
        uploadZone.style.display = 'none';
        editorPanel.style.display = '';
        downloadBtn.style.display = 'none';
      };
      img.src = e.target.result;
    };
    reader.readAsDataURL(file);
  }

  // ===== 绘制预览 =====
  function drawPreview(w, h) {
    const canvas = resultCanvas;
    const ctx = canvas.getContext('2d');

    // 限制canvas最大尺寸以保证预览性能
    const maxPreview = 800;
    let pw = w, ph = h;
    if (w > maxPreview || h > maxPreview) {
      const scale = maxPreview / Math.max(w, h);
      pw = Math.round(w * scale);
      ph = Math.round(h * scale);
    }

    canvas.width = pw;
    canvas.height = ph;

    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = 'high';
    ctx.drawImage(originalImage, 0, 0, pw, ph);

    resultSize.textContent = `${w} × ${h} 像素`;
  }

  // ===== 实时预览（防抖） =====
  let previewTimer;
  function schedulePreview() {
    clearTimeout(previewTimer);
    previewTimer = setTimeout(() => {
      const w = parseInt(widthInput.value);
      const h = parseInt(heightInput.value);
      if (w > 0 && h > 0) drawPreview(w, h);
    }, 200);
  }

  // ===== 模式切换 =====
  document.querySelectorAll('.mode-tab').forEach(tab => {
    tab.addEventListener('click', () => {
      document.querySelectorAll('.mode-tab').forEach(t => t.classList.remove('active'));
      tab.classList.add('active');
      currentMode = tab.dataset.mode;

      document.getElementById('pixelMode').style.display = currentMode === 'pixel' ? '' : 'none';
      document.getElementById('percentMode').style.display = currentMode === 'percent' ? '' : 'none';
      document.getElementById('presetMode').style.display = currentMode === 'preset' ? '' : 'none';

      if (currentMode === 'percent') {
        percentSlider.value = 100;
        percentValue.textContent = '100%';
      }
    });
  });

  // ===== 宽高输入 =====
  widthInput.addEventListener('input', () => {
    if (!originalImage) return;
    if (ratioLocked) {
      const ratio = originalImage.naturalHeight / originalImage.naturalWidth;
      heightInput.value = Math.round(parseInt(widthInput.value) * ratio) || '';
    }
    schedulePreview();
  });

  heightInput.addEventListener('input', () => {
    if (!originalImage) return;
    if (ratioLocked) {
      const ratio = originalImage.naturalWidth / originalImage.naturalHeight;
      widthInput.value = Math.round(parseInt(heightInput.value) * ratio) || '';
    }
    schedulePreview();
  });

  // ===== 锁定比例 =====
  lockBtn.classList.add('locked');
  lockBtn.addEventListener('click', () => {
    ratioLocked = !ratioLocked;
    lockBtn.classList.toggle('locked', ratioLocked);
    showToast(ratioLocked ? '已锁定宽高比例' : '已解锁宽高比例');
  });

  // ===== 百分比滑块 =====
  percentSlider.addEventListener('input', () => {
    if (!originalImage) return;
    const pct = parseInt(percentSlider.value);
    percentValue.textContent = pct + '%';
    const w = Math.round(originalImage.naturalWidth * pct / 100);
    const h = Math.round(originalImage.naturalHeight * pct / 100);
    widthInput.value = w;
    heightInput.value = h;
    schedulePreview();
  });

  // ===== 质量滑块 =====
  qualitySlider.addEventListener('input', () => {
    qualityValue.textContent = qualitySlider.value + '%';
  });

  // ===== 预设尺寸 =====
  document.querySelectorAll('.preset-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      document.querySelectorAll('.preset-btn').forEach(b => b.classList.remove('active'));
      btn.classList.add('active');
      const w = parseInt(btn.dataset.w);
      const h = parseInt(btn.dataset.h);
      widthInput.value = w;
      heightInput.value = h;
      schedulePreview();
    });
  });

  // ===== 应用调整 =====
  applyBtn.addEventListener('click', () => {
    if (!originalImage) return;

    applyBtn.classList.add('loading');
    setTimeout(() => {
      const w = parseInt(widthInput.value);
      const h = parseInt(heightInput.value);
      if (!w || !h || w < 1 || h < 1) {
        showToast('请输入有效的宽高尺寸');
        applyBtn.classList.remove('loading');
        return;
      }

      // 生成最终图片
      const canvas = resultCanvas;
      const ctx = canvas.getContext('2d');
      canvas.width = w;
      canvas.height = h;
      ctx.imageSmoothingEnabled = true;
      ctx.imageSmoothingQuality = 'high';
      ctx.drawImage(originalImage, 0, 0, w, h);

      // 获取格式和质量
      let format = formatSelect.value;
      if (format === 'original') format = files[activeIndex].type || 'image/png';
      const quality = parseInt(qualitySlider.value) / 100;

      // 计算文件大小
      canvas.toBlob(blob => {
        resultSize.textContent = `${w} × ${h} 像素 · ${formatBytes(blob.size)}`;
        downloadBtn.style.display = '';
        downloadBtn._blob = blob;
        downloadBtn._format = format;
        downloadBtn._fileName = files[activeIndex].name;
        applyBtn.classList.remove('loading');
        showToast('图片调整完成！');
      }, format, quality);
    }, 50);
  });

  // ===== 下载 =====
  downloadBtn.addEventListener('click', () => {
    if (!downloadBtn._blob) return;

    const ext = getExt(downloadBtn._format);
    const baseName = downloadBtn._fileName.replace(/\.[^.]+$/, '');
    const url = URL.createObjectURL(downloadBtn._blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${baseName}_resized.${ext}`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    showToast('图片已下载！');
  });

  // ===== 重置 =====
  resetBtn.addEventListener('click', () => {
    if (!originalImage) return;
    widthInput.value = originalImage.naturalWidth;
    heightInput.value = originalImage.naturalHeight;
    percentSlider.value = 100;
    percentValue.textContent = '100%';
    qualitySlider.value = 90;
    qualityValue.textContent = '90%';
    formatSelect.value = 'original';
    document.querySelectorAll('.preset-btn').forEach(b => b.classList.remove('active'));
    drawPreview(originalImage.naturalWidth, originalImage.naturalHeight);
    downloadBtn.style.display = 'none';
    showToast('已重置为原图尺寸');
  });

  // ===== 换图 =====
  changeImageBtn.addEventListener('click', () => {
    resetAll();
    fileInput.click();
  });

  function resetAll() {
    files = [];
    activeIndex = 0;
    originalImage = null;
    editorPanel.style.display = 'none';
    uploadZone.style.display = '';
    downloadBtn.style.display = 'none';
    downloadBtn._blob = null;
    originalSize.textContent = '-';
    resultSize.textContent = '-';
  }

  // ===== 工具函数 =====
  function formatBytes(bytes) {
    if (bytes < 1024) return bytes + ' B';
    if (bytes < 1024 * 1024) return (bytes / 1024).toFixed(1) + ' KB';
    return (bytes / (1024 * 1024)).toFixed(2) + ' MB';
  }

  function getExt(mime) {
    const map = {
      'image/jpeg': 'jpg',
      'image/png': 'png',
      'image/webp': 'webp',
      'image/gif': 'gif'
    };
    return map[mime] || 'png';
  }
})();
