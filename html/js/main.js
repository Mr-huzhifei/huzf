// 隐藏加载动画（DOMContentLoaded 立即淡出 + 1s 兜底，避免外部资源卡顿锁死首屏）
(function() {
    var hidden = false;
    function hideLoading() {
        if (hidden) return;
        hidden = true;
        var lb = document.getElementById('loading-box');
        if (lb) {
            lb.style.setProperty('opacity', '0', 'important');
            lb.style.setProperty('pointer-events', 'none', 'important');
            setTimeout(function() {
                lb.style.setProperty('display', 'none', 'important');
                lb.style.setProperty('z-index', '-9999', 'important');
            }, 220);
        }
        if (typeof lozad === 'function') {
            var observer = lozad();
            observer.observe();
        }
    }
    if (document.readyState === 'interactive' || document.readyState === 'complete') {
        hideLoading();
    } else {
        document.addEventListener('DOMContentLoaded', hideLoading);
        window.addEventListener('load', hideLoading);
        setTimeout(hideLoading, 1000);
    }
})();

// 手机端页脚移出 main-content，放到 page-container 下，确保 flex 布局正确
(function() {
    function moveFooter() {
        var pc = document.querySelector('.page-container');
        var mc = pc && pc.querySelector('.main-content');
        var footer = mc && mc.querySelector('.main-footer');
        var footerOuter = pc && pc.querySelector(':scope > .main-footer');
        if (window.innerWidth <= 768) {
            if (footer && pc && footer.parentNode !== pc) {
                pc.appendChild(footer);
            }
        } else {
            if (footerOuter && mc && footerOuter.parentNode === pc) {
                mc.appendChild(footerOuter);
            }
        }
    }
    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', moveFooter);
    } else {
        moveFooter();
    }
    window.addEventListener('resize', moveFooter);
})();
