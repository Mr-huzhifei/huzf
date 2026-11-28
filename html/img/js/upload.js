/**
 * huzf.cn 通用上传组件
 * 支持拖拽上传、多文件选择、预览
 */
class Uploader {
  constructor(options = {}) {
    this.accept = options.accept || 'image/*';
    this.multiple = options.multiple !== false;
    this.onFiles = options.onFiles || (() => {});
    this.maxFiles = options.maxFiles || 50;
    this.files = [];
  }

  /**
   * 绑定到上传区域
   */
  bind(element) {
    this.element = element;
    const input = element.querySelector('input[type="file"]');
    if (input) {
      input.accept = this.accept;
      input.multiple = this.multiple;
      input.addEventListener('change', e => {
        const files = Array.from(e.target.files);
        this.addFiles(files);
        input.value = '';
      });
    }

    // 拖拽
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
      this.addFiles(files);
    });

    // 点击 (排除 input 自身的点击)
    element.addEventListener('click', e => {
      if (e.target.tagName !== 'INPUT' && e.target.tagName !== 'BUTTON') {
        if (input) input.click();
      }
    });
  }

  addFiles(files) {
    const newFiles = files.slice(0, this.maxFiles - this.files.length);
    if (newFiles.length === 0) {
      HuzfUtils.toast(`最多上传 ${this.maxFiles} 个文件`, 'error');
      return;
    }
    this.files = this.files.concat(newFiles);
    this.onFiles(this.files, newFiles);
  }

  removeFile(index) {
    this.files.splice(index, 1);
    this.onFiles(this.files, []);
  }

  clear() {
    this.files = [];
    this.onFiles([], []);
  }

  getFiles() {
    return this.files;
  }
}

window.Uploader = Uploader;
