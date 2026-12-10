// 配置
const WEATHER_CONFIG = {
    API_KEY: atob('U2JJN0RzWEtpdzRMMWZwWk4='),
    DEFAULT_LOCATION: 'huizhou',
    UPDATE_INTERVAL: 180000,
    CITY_CACHE_KEY: 'weather_city',
    CITY_CACHE_TTL: 86400000, // 24小时
    ENDPOINTS: {
        WEATHER: atob('aHR0cHM6Ly9hcGkuc2VuaXZlcnNlLmNvbS92My93ZWF0aGVyL25vdy5qc29u'),
        FORECAST: atob('aHR0cHM6Ly9hcGkuc2VuaXZlcnNlLmNvbS92My93ZWF0aGVyL2RhaWx5Lmpzb24='),
        LIFE: atob('aHR0cHM6Ly9hcGkuc2VuaXZlcnNlLmNvbS92My9saWZlL3N1Z2dlc3Rpb24uanNvbg=='),
        IP_LOCATION: atob('aHR0cHM6Ly9pcGFwaS5jby9qc29uLw==')
    },
    AMAP_KEY: atob('NDAxMGY2OTE0NGQ3NDQ2MjNjOGJjNDkwMmI5MTlkNWU=')
};

// 缓存的城市名
function getCachedCity() {
    try {
        var raw = localStorage.getItem(WEATHER_CONFIG.CITY_CACHE_KEY);
        if (!raw) return null;
        var cache = JSON.parse(raw);
        if (Date.now() - cache.time > WEATHER_CONFIG.CITY_CACHE_TTL) return null;
        return cache.city;
    } catch (e) {
        return null;
    }
}

function setCachedCity(city) {
    try {
        localStorage.setItem(WEATHER_CONFIG.CITY_CACHE_KEY, JSON.stringify({
            city: city,
            time: Date.now()
        }));
    } catch (e) {}
}

// 通过高德 IP 定位获取城市（免定位权限弹窗，国内毫秒级响应）
async function getCurrentCity() {
    var cached = getCachedCity();
    if (cached) return cached;

    try {
        var controller = new AbortController();
        var timer = setTimeout(function() { controller.abort(); }, 3500);
        var amapRes = await fetch('https://restapi.amap.com/v3/ip?key=' + WEATHER_CONFIG.AMAP_KEY, {
            signal: controller.signal
        });
        clearTimeout(timer);
        if (amapRes.ok) {
            var amapData = await amapRes.json();
            if (amapData && amapData.status === '1' && typeof amapData.city === 'string' && amapData.city.length > 0) {
                var city = amapData.city.replace(/市$/, '');
                setCachedCity(city);
                return city;
            }
        }
    } catch (e) {}

    return WEATHER_CONFIG.DEFAULT_LOCATION;
}

// 天气类型决定本地图标与色彩；缺少 API 代码时按描述文字兼容回退。
function getWeatherType(text) {
    text = String(text || '');
    if (/雷|冰雹/.test(text)) return 'stormy';
    if (/雪|冻雨/.test(text)) return 'snowy';
    if (/雨|阵雨/.test(text)) return 'rainy';
    if (/雾|霾/.test(text)) return 'misty';
    if (/风|沙|尘/.test(text)) return 'windy';
    if (/晴间多云|晴转多云|多云转晴|多云/.test(text)) return 'partly-cloudy';
    if (/晴/.test(text)) return 'sunny';
    return 'cloudy';
}

function getWeatherIcon(text) {
    text = String(text || '');
    if (/晴间多云|晴转多云|多云转晴/.test(text)) return 'fa-cloud-sun';
    if (/雷|冰雹/.test(text)) return 'fa-cloud-bolt';
    if (/雪|冻雨/.test(text)) return 'fa-snowflake';
    if (/暴雨|大雨/.test(text)) return 'fa-cloud-showers-heavy';
    if (/雨|阵雨/.test(text)) return 'fa-cloud-rain';
    if (/雾|霾/.test(text)) return 'fa-smog';
    if (/风|沙|尘/.test(text)) return 'fa-wind';
    if (/晴/.test(text)) return 'fa-sun';
    if (/多云/.test(text)) return 'fa-cloud-sun';
    return 'fa-cloud';
}

// 按心知天气 API 天气代码映射本地图标与类别，保留文字匹配以兼容其它代码表版本。
function getWeatherIconInfo(code, text) {
    var safeCode = String(code == null ? '' : code).trim();
    var numericCode = /^[0-9]{1,3}$/.test(safeCode) ? Number(safeCode) : -1;
    var info = { type: getWeatherType(text), icon: getWeatherIcon(text) };

    if (numericCode === 0) {
        info.type = 'sunny'; info.icon = 'fa-sun';
    } else if (numericCode === 1) {
        info.type = 'cloudy'; info.icon = 'fa-cloud';
    } else if (numericCode === 2) {
        info.type = 'cloudy'; info.icon = 'fa-cloud';
    } else if (numericCode === 3 || numericCode >= 7 && numericCode <= 12 || numericCode >= 21 && numericCode <= 25) {
        info.type = 'rainy'; info.icon = numericCode >= 9 && numericCode <= 12 ? 'fa-cloud-showers-heavy' : 'fa-cloud-rain';
    } else if (numericCode === 4 || numericCode === 5) {
        info.type = 'stormy'; info.icon = 'fa-cloud-bolt';
    } else if (numericCode === 6 || numericCode === 13 || numericCode >= 14 && numericCode <= 17 || numericCode === 19 || numericCode >= 26 && numericCode <= 28) {
        info.type = 'snowy'; info.icon = 'fa-snowflake';
    } else if (numericCode === 18 || numericCode === 32) {
        info.type = 'misty'; info.icon = 'fa-smog';
    } else if (numericCode === 20 || numericCode >= 29 && numericCode <= 34) {
        info.type = 'windy'; info.icon = 'fa-wind';
    } else if (numericCode === 35) {
        info.type = 'stormy'; info.icon = 'fa-cloud-bolt';
    } else if (numericCode === 36) {
        info.type = 'stormy'; info.icon = 'fa-tornado';
    } else if (numericCode === 37) {
        info.type = 'snowy'; info.icon = 'fa-temperature-low';
    } else if (numericCode === 38) {
        info.type = 'sunny'; info.icon = 'fa-temperature-high';
    }

    return info;
}

function getWeatherIconHTML(code, text, className) {
    var info = getWeatherIconInfo(code, text);
    var iconClass = className ? ' ' + className : '';
    return '<i class="fa-solid ' + info.icon + ' weather-glyph weather-type-' + info.type + iconClass + '" aria-hidden="true"></i>';
}

// 通用天气数据请求
async function fetchWeatherAPI(endpoint, location, extraParams) {
    if (!location) throw new Error('location 参数不能为空');
    var params = {
        key: WEATHER_CONFIG.API_KEY,
        location: location,
        language: 'zh-Hans',
        unit: 'c'
    };
    if (extraParams) {
        for (var k in extraParams) params[k] = extraParams[k];
    }
    var qs = new URLSearchParams(params);
    var response = await fetch(endpoint + '?' + qs);
    if (!response.ok) throw new Error('天气数据请求失败: ' + response.status);
    var data = await response.json();
    if (!data.results || !data.results[0]) throw new Error('无效的天气数据响应');
    return data.results[0];
}

// 获取实时天气数据
function getWeatherData(location) {
    return fetchWeatherAPI(WEATHER_CONFIG.ENDPOINTS.WEATHER, location);
}

// 获取天气预报数据
function getForecastData(location) {
    return fetchWeatherAPI(WEATHER_CONFIG.ENDPOINTS.FORECAST, location, { start: 0, days: 3 });
}

// 格式化日期
function formatDate(dateStr) {
    var date = new Date(dateStr);
    var weekdays = ['周日', '周一', '周二', '周三', '周四', '周五', '周六'];
    return {
        date: (date.getMonth() + 1) + '月' + date.getDate() + '日',
        weekday: weekdays[date.getDay()]
    };
}

// 将天气接口返回值转义后再写入HTML
function escapeWeatherHTML(value) {
    return String(value == null ? '' : value).replace(/[&<>"']/g, function(char) {
        return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[char];
    });
}

// 生成天气预报HTML
function generateForecastHTML(forecast) {
    if (!forecast || !Array.isArray(forecast.daily)) return '';

    return forecast.daily.slice(0, 3).map(function(day, index) {
        var dateInfo = formatDate(day.date);
        var label = index === 0 ? '今天' : dateInfo.weekday;
        var dayText = day.text_day || '';
        var nightText = day.text_night || '';
        var hasNight = day.code_night != null || !!nightText;
        var condition = escapeWeatherHTML(nightText && nightText !== dayText ? dayText + ' / ' + nightText : dayText);
        var dayIconInfo = getWeatherIconInfo(day.code_day, dayText);
        var nightIconInfo = getWeatherIconInfo(day.code_night, nightText || dayText);
        var weatherType = dayIconInfo.type;
        var high = escapeWeatherHTML(day.high);
        var low = escapeWeatherHTML(day.low);
        var dayIcon = getWeatherIconHTML(day.code_day, dayText, 'day-icon');
        var nightIcon = hasNight ? getWeatherIconHTML(day.code_night, nightText || dayText, 'night-icon') : '';
        var nightIconClass = hasNight ? ' weather-type-' + nightIconInfo.type : '';
        return '<div class="forecast-item ' + (index === 0 ? 'today' : '') + '">' +
            '<div class="forecast-date">' + label + '</div>' +
            '<div class="forecast-icons" aria-label="白天 ' + escapeWeatherHTML(dayText) + (nightText ? '，夜间 ' + escapeWeatherHTML(nightText) : '') + '">' +
            '<span class="forecast-icon weather-type-' + weatherType + '">' + dayIcon + '</span>' +
            (nightIcon ? '<span class="forecast-icon night-icon' + nightIconClass + '">' + nightIcon + '</span>' : '') +
            '</div>' +
            '<div class="forecast-condition">' + condition + '</div>' +
            '<div class="forecast-temp"><span class="high">' + high + '°</span><span class="low">' + low + '°</span></div>' +
            '</div>';
    }).join('');
}

// 更新天气显示
function updateWeatherDisplay(data) {
    var containers = [
        { el: document.getElementById('weather-container'), popup: 'weather-popup' },
        { el: document.getElementById('weather-container-mobile-inner'), popup: 'weather-popup-mobile' }
    ];

    if (!data || !data.weather || !data.weather.now) return;

    try {
        var weather = data.weather;
        var forecast = data.forecast;
        var now = weather.now;
        var location = weather.location || {};
        var city = escapeWeatherHTML(location.name || '本地');
        var condition = escapeWeatherHTML(now.text || '');
        var temperature = escapeWeatherHTML(now.temperature);
        var feelsLike = now.feels_like == null ? '' : escapeWeatherHTML(now.feels_like) + '°';
        var humidity = now.humidity == null ? '' : escapeWeatherHTML(now.humidity) + '%';
        var wind = [now.wind_direction, now.wind_scale ? now.wind_scale + '级' : ''].filter(Boolean).map(function(value) { return escapeWeatherHTML(value); }).join(' ');
        var currentIconInfo = getWeatherIconInfo(now.code, now.text || '');
        var weatherType = currentIconInfo.type;
        var weatherIconHTML = getWeatherIconHTML(now.code, now.text || '', 'current-condition-icon');
        var updatedAt = new Date().toLocaleTimeString('zh-CN', { hour: '2-digit', minute: '2-digit' });

        containers.forEach(function(item) {
            var el = item.el;
            if (!el) return;

            el.classList.remove('weather-type-sunny', 'weather-type-partly-cloudy', 'weather-type-cloudy', 'weather-type-rainy', 'weather-type-snowy', 'weather-type-misty', 'weather-type-windy', 'weather-type-stormy');
            el.classList.add('weather-widget', 'weather-type-' + weatherType);
            el.dataset.weatherType = weatherType;
            el.setAttribute('role', 'button');
            el.setAttribute('tabindex', '0');
            el.setAttribute('aria-haspopup', 'dialog');
            el.setAttribute('aria-label', city + '天气：' + temperature + '度，' + condition + '。点击查看详情');
            el.innerHTML = '<div class="weather-main">' +
                '<i class="fa-solid fa-location-dot" aria-hidden="true"></i>' +
                '<span class="weather-city">' + city + '</span>' +
                '<span class="weather-temperature">' + temperature + '°</span>' +
                '<span class="weather-condition-icon weather-type-' + weatherType + '">' + weatherIconHTML + '</span>' +
                '<span class="weather-condition">' + condition + '</span>' +
                '<i class="fa-solid fa-chevron-down weather-chevron" aria-hidden="true"></i>' +
                '</div>';

            var weatherPopup = document.getElementById(item.popup);
            if (!weatherPopup) {
                weatherPopup = document.createElement('div');
                weatherPopup.id = item.popup;
                weatherPopup.className = 'weather-popup';
                weatherPopup.setAttribute('role', 'dialog');
                weatherPopup.setAttribute('aria-label', city + '天气详情');
                document.body.appendChild(weatherPopup);
            }

            weatherPopup.innerHTML = '<div class="weather-popup-header">' +
                '<div><span class="weather-popup-eyebrow">当前天气</span><strong><i class="fa-solid fa-location-dot" aria-hidden="true"></i> ' + city + '</strong></div>' +
                '<span class="weather-updated">更新于 ' + updatedAt + '</span>' +
                '</div>' +
                '<div class="current-weather weather-type-' + weatherType + '">' +
                '<div class="current-temp"><span class="temp">' + temperature + '°</span>' +
                '<span class="description">' + condition + '</span></div>' +
                '<div class="weather-icon">' + getWeatherIconHTML(now.code, now.text || '', 'current-detail-icon') + '</div>' +
                '</div>' +
                '<div class="weather-details">' +
                (feelsLike ? '<div class="detail-item"><span class="detail-label">体感</span><span class="detail-value">' + feelsLike + '</span></div>' : '') +
                (humidity ? '<div class="detail-item"><span class="detail-label">湿度</span><span class="detail-value">' + humidity + '</span></div>' : '') +
                (wind ? '<div class="detail-item"><span class="detail-label">风力</span><span class="detail-value">' + wind + '</span></div>' : '') +
                '</div>' +
                (forecast && Array.isArray(forecast.daily) && forecast.daily.length ?
                    '<div class="forecast-heading">未来天气</div><div class="forecast">' + generateForecastHTML(forecast) + '</div>' :
                    '<div class="forecast-empty">暂时没有天气预报</div>');

            if (el.dataset.weatherPopupBound === 'true') return;
            el.dataset.weatherPopupBound = 'true';

            function positionPopup() {
                var rect = el.getBoundingClientRect();
                weatherPopup.classList.add('show');
                var popupRect = weatherPopup.getBoundingClientRect();
                var left = Math.max(8, Math.min(rect.left + rect.width / 2 - popupRect.width / 2, window.innerWidth - popupRect.width - 8));
                var top = rect.bottom + 8;
                if (top + popupRect.height > window.innerHeight - 8 && rect.top > popupRect.height + 16) {
                    top = rect.top - popupRect.height - 8;
                }
                weatherPopup.style.setProperty('left', left + 'px', 'important');
                weatherPopup.style.setProperty('top', Math.max(8, top) + 'px', 'important');
                el.setAttribute('aria-expanded', 'true');
            }

            function hidePopup() {
                weatherPopup.classList.remove('show');
                el.setAttribute('aria-expanded', 'false');
            }

            function togglePopup(event) {
                if (event) event.stopPropagation();
                if (weatherPopup.classList.contains('show')) {
                    hidePopup();
                } else {
                    positionPopup();
                    el.setAttribute('aria-expanded', 'true');
                }
            }

            el.setAttribute('aria-expanded', 'false');
            el.addEventListener('click', togglePopup);
            el.addEventListener('keydown', function(event) {
                if (event.key === 'Enter' || event.key === ' ') {
                    event.preventDefault();
                    togglePopup(event);
                } else if (event.key === 'Escape') {
                    hidePopup();
                }
            });
            el.addEventListener('mouseleave', function(event) {
                if (weatherPopup.classList.contains('show') && !weatherPopup.contains(event.relatedTarget)) hidePopup();
            });
            weatherPopup.addEventListener('mouseleave', hidePopup);
            weatherPopup.addEventListener('click', function(event) { event.stopPropagation(); });
            window.addEventListener('resize', hidePopup);
            window.addEventListener('scroll', hidePopup, { passive: true });
        });

        if (!document.documentElement.dataset.weatherOutsideClickBound) {
            document.documentElement.dataset.weatherOutsideClickBound = 'true';
            document.addEventListener('click', function() {
                containers.forEach(function(item) {
                    var popup = document.getElementById(item.popup);
                    if (popup) popup.classList.remove('show');
                    if (item.el) item.el.setAttribute('aria-expanded', 'false');
                });
            });
        }
    } catch (error) {
        containers.forEach(function(item) {
            if (item.el) item.el.innerHTML = '<span><i class="fa-solid fa-triangle-exclamation"></i> 天气显示暂不可用</span>';
        });
    }
}

// 获取完整天气信息
async function getWeather(location) {
    if (!location) throw new Error('location 参数不能为空');
    var results = await Promise.all([
        getWeatherData(location),
        getForecastData(location).catch(function() { return null; })
    ]);
    return { weather: results[0], forecast: results[1] };
}

// 更新天气
async function updateWeather() {
    var allContainers = [
        document.getElementById('weather-container'),
        document.getElementById('weather-container-mobile-inner')
    ];
    var weatherContainer = allContainers.find(function(c) { return c; }) || document.getElementById('weather-container');
    if (!weatherContainer) return;

    try {
        weatherContainer.classList.add('loading');

        var location = await getCurrentCity();
        if (!location) throw new Error('无法获取位置信息');

        var weatherData = await getWeather(location);
        if (!weatherData) throw new Error('无法获取天气数据');

        updateWeatherDisplay(weatherData);
    } catch (error) {
        allContainers.forEach(function(c) {
            if (c) {
                c.innerHTML = '<span><i class="fa-solid fa-triangle-exclamation"></i> 更新失败</span>';
            }
        });
    } finally {
        weatherContainer.classList.remove('loading');
    }
}

// 初始化天气功能
async function initWeather() {
    var allContainers = [
        document.getElementById('weather-container'),
        document.getElementById('weather-container-mobile-inner')
    ];
    var weatherContainer = allContainers.find(function(c) { return c; });
    if (!weatherContainer) return;

    try {
        allContainers.forEach(function(c) {
            if (c) {
                c.innerHTML = '<span><i class="fa-solid fa-spinner fa-spin"></i> 加载中...</span>';
            }
        });

        await updateWeather();
        setInterval(updateWeather, WEATHER_CONFIG.UPDATE_INTERVAL);

        document.addEventListener('visibilitychange', function() {
            if (document.visibilityState === 'visible') {
                updateWeather();
            }
        });
    } catch (error) {
        allContainers.forEach(function(c) {
            if (c) {
                c.innerHTML = '<span><i class="fa-solid fa-triangle-exclamation"></i> 初始化失败</span>';
            }
        });
    }
}

document.addEventListener('DOMContentLoaded', initWeather);
