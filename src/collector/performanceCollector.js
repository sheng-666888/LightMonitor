import eventBus from '../core/eventBus';

let webVitals = null;

async function loadWebVitals() {
  try {
    const module = await import('web-vitals');
    webVitals = module;
  } catch (error) {
    console.warn('[LightMonitor] web-vitals 加载失败，Web Vitals 指标将不会被采集');
  }
}

/**
 * PerformanceCollector - 性能采集模块
 * 采集 Web Vitals、资源加载计时、长任务、内存使用
 */
class PerformanceCollector {
  constructor(config) {
    this.config = config;
    this.resourceObserver = null;
    this.longTaskObserver = null;
    this.memoryInterval = null;
  }

  init() {
    if (!this.config.performance.enable) return;

    if (this.config.performance.captureWebVitals) {
      this.setupWebVitalsCollector();
    }

    if (this.config.performance.captureResourceTiming) {
      this.setupResourceTimingCollector();
    }

    if (this.config.performance.captureLongTasks) {
      this.setupLongTasksCollector();
    }

    if (this.config.performance.captureMemory) {
      this.setupMemoryCollector();
    }

    eventBus.emit('collector:performance:initialized');
  }

  setupWebVitalsCollector() {
    if (webVitals) {
      this._setupWebVitalsHandlers();
    } else {
      loadWebVitals().then(() => {
        if (webVitals) {
          this._setupWebVitalsHandlers();
        }
      });
    }
  }

  _setupWebVitalsHandlers() {
    if (!webVitals) return;

    const handleWebVital = (metric) => {
      const data = {
        type: 'web-vital',
        name: metric.name,
        value: metric.value,
        delta: metric.delta,
        id: metric.id,
        entries: metric.entries,
        timestamp: Date.now()
      };

      eventBus.emit('performance:web-vital', data);
    };

    if (webVitals.onCLS) webVitals.onCLS(handleWebVital);
    if (webVitals.onFCP) webVitals.onFCP(handleWebVital);
    if (webVitals.onFID) webVitals.onFID(handleWebVital);
    if (webVitals.onLCP) webVitals.onLCP(handleWebVital);
    if (webVitals.onTTFB) webVitals.onTTFB(handleWebVital);
  }

  setupResourceTimingCollector() {
    if (!window.PerformanceObserver) return;

    this.resourceObserver = new PerformanceObserver((list) => {
      list.getEntries().forEach((entry) => {
        // 过滤网络请求，由行为采集模块处理
        if (['fetch', 'xmlhttprequest', 'beacon'].includes(entry.initiatorType)) {
          return;
        }

        const data = {
          type: 'resource',
          name: entry.name,
          entryType: entry.entryType,
          initiatorType: entry.initiatorType,
          startTime: entry.startTime,
          duration: entry.duration,
          responseEnd: entry.responseEnd,
          transferSize: entry.transferSize,
          encodedBodySize: entry.encodedBodySize,
          decodedBodySize: entry.decodedBodySize,
          nextHopProtocol: entry.nextHopProtocol,
          isCache: entry.transferSize === 0 || (entry.transferSize !== 0 && entry.encodedBodySize === 0),
          timestamp: Date.now()
        };

        eventBus.emit('performance:resource', data);
      });
    });

    try {
      this.resourceObserver.observe({ type: 'resource', buffered: true });
    } catch (e) {
      // 降级：使用 entryTypes 兼容旧浏览器
      try {
        this.resourceObserver.observe({ entryTypes: ['resource'] });
      } catch (err) {
        // 浏览器不支持，跳过
      }
    }
  }

  setupLongTasksCollector() {
    if (!window.PerformanceObserver) return;

    try {
      this.longTaskObserver = new PerformanceObserver((list) => {
        list.getEntries().forEach((entry) => {
          const data = {
            type: 'long-task',
            duration: entry.duration,
            startTime: entry.startTime,
            attribution: entry.attribution,
            timestamp: Date.now()
          };

          eventBus.emit('performance:long-task', data);
        });
      });

      this.longTaskObserver.observe({ entryTypes: ['longtask'] });
    } catch (e) {
      // 浏览器不支持 longtask，跳过
    }
  }

  setupMemoryCollector() {
    if (!window.performance || !window.performance.memory) return;

    const collectMemory = () => {
      const memory = window.performance.memory;
      const data = {
        type: 'memory',
        jsHeapSizeLimit: memory.jsHeapSizeLimit,
        totalJSHeapSize: memory.totalJSHeapSize,
        usedJSHeapSize: memory.usedJSHeapSize,
        timestamp: Date.now()
      };

      eventBus.emit('performance:memory', data);
    };

    // 页面加载完成后采集一次
    window.addEventListener('load', collectMemory);

    // 每 30 秒定期采集
    this.memoryInterval = setInterval(collectMemory, 30000);
  }

  destroy() {
    if (this.resourceObserver) {
      this.resourceObserver.disconnect();
    }

    if (this.longTaskObserver) {
      this.longTaskObserver.disconnect();
    }

    if (this.memoryInterval) {
      clearInterval(this.memoryInterval);
    }

    eventBus.emit('collector:performance:destroyed');
  }
}

export default PerformanceCollector;
