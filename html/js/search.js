// 搜索功能（支持多引擎切换 + URL 安全编码 + 站内书签卡片实时检索 + 快捷键 "/" 聚焦）
(function () {
    var radios = document.querySelectorAll('input[name="type"]');
    var searchText = document.getElementById('search-text');
    var searchForm = document.getElementById('super-search-fm');
    var typeText = document.querySelector('.type-text');
    var newWindowCheckbox = document.getElementById('set-search-blank');
    var currentType = localStorage.getItem('search-type') || 'type-baidu';

    function setActiveRadio(id) {
        var el = document.querySelector('input[name="type"][id="' + id + '"]');
        if (el) {
            el.checked = true;
            updateSearch(el);
        }
    }

    function updateSearch(radio) {
        if (!radio) radio = document.querySelector('input[name="type"]:checked');
        if (!radio) return;
        searchForm.action = radio.value;
        var basePlaceholder = radio.getAttribute('data-placeholder') || '输入关键字搜索';
        searchText.placeholder = basePlaceholder + '（直接输入可实时筛选站内卡片，按 / 快捷聚焦）';
        document.querySelectorAll('.search-group').forEach(function (g) {
            g.classList.remove('s-current');
        });
        var parent = radio.closest('.search-group');
        if (parent) {
            parent.classList.add('s-current');
            var typeTextEl = parent.querySelector('.type-text');
            if (typeTextEl && typeText) typeText.textContent = typeTextEl.textContent;
        }
        localStorage.setItem('search-type', radio.id);
    }

    function toggleNewWindow(enabled) {
        if (enabled) {
            searchForm.target = '_blank';
        } else {
            searchForm.removeAttribute('target');
        }
    }

    // 站内卡片实时过滤
    function filterCards(keyword) {
        var kw = (keyword || '').trim().toLowerCase();
        var container = document.querySelector('.card-container');
        if (!container) return;

        var rows = container.querySelectorAll('.row');
        rows.forEach(function (row) {
            var cols = row.querySelectorAll('.col-sm-3');
            var visibleInRow = 0;
            cols.forEach(function (col) {
                if (!kw) {
                    col.style.display = '';
                    visibleInRow++;
                    return;
                }
                var text = (col.textContent || '').toLowerCase();
                var widget = col.querySelector('.xe-widget');
                var origTitle = widget ? (widget.getAttribute('data-original-title') || widget.getAttribute('title') || '').toLowerCase() : '';
                if (text.indexOf(kw) !== -1 || origTitle.indexOf(kw) !== -1) {
                    col.style.display = '';
                    visibleInRow++;
                } else {
                    col.style.display = 'none';
                }
            });
            row.style.display = (!kw || visibleInRow > 0) ? '' : 'none';
            // 同步控制分类标题 h4 与末尾 br 的显隐
            var prev = row.previousElementSibling;
            if (prev && prev.tagName === 'H4') {
                prev.style.display = (!kw || visibleInRow > 0) ? '' : 'none';
            }
            var next = row.nextElementSibling;
            if (next && next.tagName === 'BR') {
                next.style.display = (!kw || visibleInRow > 0) ? '' : 'none';
            }
        });

        // 触发懒加载以防过滤出的卡片图标未加载
        if (typeof lozad === 'function') {
            lozad().observe();
        }
    }

    radios.forEach(function (radio) {
        radio.addEventListener('change', function () {
            updateSearch(radio);
        });
    });

    if (newWindowCheckbox) {
        newWindowCheckbox.addEventListener('change', function () {
            toggleNewWindow(newWindowCheckbox.checked);
        });
    }

    if (searchText) {
        searchText.addEventListener('input', function () {
            filterCards(searchText.value);
        });
        searchText.addEventListener('keydown', function (e) {
            if (e.key === 'Escape') {
                searchText.value = '';
                filterCards('');
                searchText.blur();
            }
        });
    }

    document.addEventListener('keydown', function (e) {
        if (e.key === '/' && document.activeElement !== searchText &&
            !['INPUT', 'TEXTAREA'].includes((document.activeElement && document.activeElement.tagName) || '')) {
            e.preventDefault();
            if (searchText) searchText.focus();
        }
    });

    if (searchForm) {
        searchForm.addEventListener('submit', function (e) {
            e.preventDefault();
            var kw = searchText ? searchText.value.trim() : '';
            if (!kw) return false;
            var finalAction = searchForm.action + encodeURIComponent(kw);
            var isNewWindow = searchForm.target === '_blank';
            if (isNewWindow) {
                window.open(finalAction, '_blank', 'noopener');
            } else {
                window.location.href = finalAction;
            }
            return false;
        });
    }

    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', function () {
            setActiveRadio(currentType);
        });
    } else {
        setActiveRadio(currentType);
    }
})();
