// 通知栏配置
const notificationConfig = {
    message: '',
    showDuration: 0, // 0表示不自动关闭
    icon: 'fa-solid fa-bullhorn'
};

// 显示通知栏
function showNotification() {
    if (!notificationConfig.message) return;

    var existing = document.querySelector('.notification-bar');
    if (existing) existing.remove();

    var notification = document.createElement('div');
    notification.className = 'notification-bar';
    notification.innerHTML =
        '<i class="' + notificationConfig.icon + '"></i>' +
        '<span class="message">' + notificationConfig.message + '</span>' +
        '<span class="close-btn">×</span>';

    document.body.appendChild(notification);

    var closeBtn = notification.querySelector('.close-btn');
    closeBtn.addEventListener('click', function() {
        notification.classList.add('hiding');
        setTimeout(function() { notification.remove(); }, 300);
    });

    if (notificationConfig.showDuration > 0) {
        setTimeout(function() {
            if (notification.parentNode) {
                notification.classList.add('hiding');
                setTimeout(function() { notification.remove(); }, 300);
            }
        }, notificationConfig.showDuration);
    }
}

document.addEventListener('DOMContentLoaded', showNotification);
