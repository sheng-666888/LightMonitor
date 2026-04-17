import defaultConfig from './config';
import eventBus from './eventBus';

/**
 * MonitorCore - SDK 核心模块
 * 负责配置管理、会话管理、采样控制
 */
class MonitorCore {
  constructor(options = {}) {
    this.config = this._deepMerge(defaultConfig, options);
    this.eventBus = eventBus;
    this.isInitialized = false;
    this.sessionId = this._generateSessionId();
    this.userId = null;
    this.userData = {};
  }

  init() {
    if (this.isInitialized) return;

    // 采样控制：随机数超过采样率则不启用监控
    if (Math.random() > this.config.sampleRate) {
      this.config.enable = false;
      return;
    }

    this.isInitialized = true;
    this.eventBus.emit('core:initialized', this.config);

    if (this.config.debug) {
      console.log('[LightMonitor] SDK 初始化完成，配置:', this.config);
    }
  }

  setConfig(options) {
    this.config = this._deepMerge(this.config, options);
    this.eventBus.emit('core:configUpdated', this.config);
  }

  setUserId(userId) {
    this.userId = userId;
    this.userData.id = userId;
    this.eventBus.emit('core:userIdSet', userId);
  }

  setUserData(data) {
    this.userData = { ...this.userData, ...data };
    this.eventBus.emit('core:userDataSet', this.userData);
  }

  getSessionId() {
    return this.sessionId;
  }

  getConfig() {
    return this.config;
  }

  destroy() {
    this.eventBus.clear();
    this.isInitialized = false;
    if (this.config.debug) {
      console.log('[LightMonitor] SDK 已销毁');
    }
  }

  _generateSessionId() {
    return 'session_' + Date.now() + '_' + Math.random().toString(36).substring(2, 11);
  }

  _deepMerge(target, source) {
    const result = { ...target };
    for (const key in source) {
      if (source.hasOwnProperty(key)) {
        if (
          source[key] &&
          typeof source[key] === 'object' &&
          !Array.isArray(source[key]) &&
          target[key] &&
          typeof target[key] === 'object' &&
          !Array.isArray(target[key])
        ) {
          result[key] = this._deepMerge(target[key], source[key]);
        } else {
          result[key] = source[key];
        }
      }
    }
    return result;
  }
}

export default MonitorCore;
