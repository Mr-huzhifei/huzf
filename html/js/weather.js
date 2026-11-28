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

// 获取天气图标
function getWeatherIcon(text) {
    var icons = {
        '晴': 'sun', '多云': 'cloud', '阴': 'cloud',
        '雨': 'cloud-rain', '小雨': 'cloud-rain', '中雨': 'cloud-rain',
        '大雨': 'cloud-showers-heavy', '暴雨': 'cloud-showers-heavy',
        '雪': 'snowflake', '小雪': 'snowflake', '中雪': 'snowflake',
        '大雪': 'snowflake', '暴雪': 'snowflake',
        '雾': 'smog', '霾': 'smog', '雷阵雨': 'cloud-bolt',
        '冰雹': 'cloud-hail', '沙尘暴': 'wind'
    };
    for (var key in icons) {
        if (text.includes(key)) return 'fa-' + icons[key];
    }
    return 'fa-cloud';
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

// 生成天气预报HTML
function generateForecastHTML(forecast) {
    if (!forecast || !forecast.daily) return '';

    return forecast.daily.map(function(day, index) {
        var dateInfo = formatDate(day.date);
        return '<div class="forecast-item ' + (index === 0 ? 'today' : '') + '">' +
            '<div class="forecast-date"><span class="weekday">' + dateInfo.weekday + '</span></div>' +
            '<div class="forecast-icon"><i class="fa-solid ' + getWeatherIcon(day.text_day) + '"></i></div>' +
            '<div class="forecast-temp"><span class="high">' + day.high + '°</span><span class="low">' + day.low + '°</span></div>' +
            '</div>';
    }).join('');
}

// 更新天气显示
function updateWeatherDisplay(data) {
    var containers = [
        { el: document.getElementById('weather-container'), popup: 'weather-popup' },
        { el: document.getElementById('weather-container-mobile-inner'), popup: 'weather-popup-mobile' }
    ];

    if (!data) return;

    try {
        var weather = data.weather;
        var forecast = data.forecast;
        var now = weather.now;
        var location = weather.location;
        var weatherIcon = getWeatherIcon(now.text);

        containers.forEach(function(item) {
            var el = item.el;
            var popup = item.popup;
            if (!el) return;

            el.classList.add('weather-widget');

            el.innerHTML = '<div class="weather-main">' +
                '<i class="fa-solid fa-location-dot"></i>' +
                '<span>' + location.name + '</span>' +
                '<i class="fa-solid fa-temperature-half"></i>' +
                '<span>' + now.temperature + '°C</span>' +
                '<i class="fa-solid ' + weatherIcon + '"></i>' +
                '<span>' + now.text + '</span>' +
                '</div>';

            // 弹出框
            var weatherPopup = document.getElementById(popup);
            if (!weatherPopup) {
                weatherPopup = document.createElement('div');
                weatherPopup.id = popup;
                weatherPopup.className = 'weather-popup';
                document.body.appendChild(weatherPopup);
            }

            weatherPopup.innerHTML = '<div class="popup-content">' +
                '<div class="current-weather">' +
                '<div class="current-temp">' +
                '<span class="temp">' + now.temperature + '°</span>' +
                '<span class="text">' + now.text + '</span>' +
                '</div></div>' +
                '<div class="forecast">' + generateForecastHTML(forecast) + '</div>' +
                '</div>';

            // PC端悬停
            el.onmouseenter = function() {
                var rect = el.getBoundingClientRect();
                weatherPopup.style.top = (rect.bottom + window.scrollY) + 'px';
                weatherPopup.style.left = (rect.left + window.scrollX) + 'px';
                weatherPopup.classList.add('show');
            };

            el.onmouseleave = function(e) {
                var popupRect = weatherPopup.getBoundingClientRect();
                if (e.clientX >= popupRect.left && e.clientX <= popupRect.right &&
                    e.clientY >= popupRect.top && e.clientY <= popupRect.bottom) return;
                weatherPopup.classList.remove('show');
            };

            weatherPopup.onmouseleave = function() {
                weatherPopup.classList.remove('show');
            };

            // 手机端长按
            el.addEventListener('touchstart', function(e) {
                e.preventDefault();
                e.stopPropagation();
                var rect = el.getBoundingClientRect();
                weatherPopup.classList.add('show');
                var popupRect = weatherPopup.getBoundingClientRect();
                var popupCenter = rect.left + rect.width / 2;
                weatherPopup.style.setProperty('left', (popupCenter - popupRect.width / 2) + 'px', 'important');
                weatherPopup.style.setProperty('top', (rect.bottom + window.scrollY + 4) + 'px', 'important');
            }, { passive: false });

            el.addEventListener('touchend', function(e) {
                e.stopPropagation();
                weatherPopup.classList.remove('show');
            });
        });

        // 点击关闭
        document.addEventListener('click', function(e) {
            containers.forEach(function(item) {
                var wp = document.getElementById(item.popup);
                if (wp && (!item.el || e.target !== item.el)) {
                    wp.classList.remove('show');
                }
            });
        });

    } catch (error) {
        containers.forEach(function(item) {
            if (item.el) {
                item.el.innerHTML = '<span><i class="fa-solid fa-triangle-exclamation"></i> 显示错误</span>';
            }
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
