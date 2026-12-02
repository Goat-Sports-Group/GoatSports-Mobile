const assert = require('node:assert/strict');
const Module = require('node:module');

module.exports = async function () {
  const good = { coords: { latitude: 10.77, longitude: 106.69, accuracy: 5 } };
  let granted = true,
    services = true,
    cached = good,
    current = good,
    failure = false;
  let reads = 0,
    cachedReads = 0,
    currentOptions;
  const provider = {
    Accuracy: { High: 4, Balanced: 3 },
    requestForegroundPermissionsAsync: async () => ({ granted }),
    hasServicesEnabledAsync: async () => services,
    getLastKnownPositionAsync: async (options) => {
      cachedReads++;
      assert.equal(options.maxAge, 300000);
      return typeof cached === 'function' ? cached(options) : cached;
    },
    getCurrentPositionAsync: async (options) => {
      reads++;
      currentOptions = options;
      if (failure) throw new Error('GPS unavailable');
      return current;
    },
  };
  const load = Module._load;
  let getDevicePosition;
  try {
    Module._load = function (name, ...args) {
      if (name === 'expo-location') return provider;
      if (name === 'react-native') return { Platform: { OS: 'android' } };
      return load.call(this, name, ...args);
    };
    ({ getDevicePosition } = require('../src/presentation/utils/device-position.ts'));
  } finally {
    Module._load = load;
  }
  const recent = await getDevicePosition();
  assert.equal(recent.latitude, 10.77);
  assert.equal(recent.label, 'Vị trí gần đây của thiết bị');
  assert.equal(reads, 0);
  cached = null;
  const fresh = await getDevicePosition();
  assert.equal(fresh.longitude, 106.69);
  assert.equal(currentOptions.accuracy, 4);
  failure = true;
  cached = (options) =>
    options.requiredAccuracy ? null : { coords: { ...good.coords, accuracy: 2500 } };
  const coarse = await getDevicePosition();
  assert.equal(coarse.accuracyKm, 2.5);
  assert.equal(coarse.label, 'Vị trí gần đây của thiết bị');
  granted = false;
  const beforeDenied = cachedReads;
  await assert.rejects(getDevicePosition(), /chưa cấp quyền/);
  assert.equal(cachedReads, beforeDenied);
  granted = true;
  cached = null;
  services = false;
  await assert.rejects(getDevicePosition(), /đang tắt/);
  services = true;
  await assert.rejects(getDevicePosition(), /vẫn có thể xem sân/);
  failure = false;
  current = new Promise(() => {});
  const originalTimeout = global.setTimeout;
  const originalClear = global.clearTimeout;
  try {
    global.setTimeout = (callback, milliseconds) => {
      assert.equal(milliseconds, 12000);
      queueMicrotask(callback);
      return 123;
    };
    global.clearTimeout = () => {};
    await assert.rejects(getDevicePosition(), /vẫn có thể xem sân/);
  } finally {
    global.setTimeout = originalTimeout;
    global.clearTimeout = originalClear;
  }
  console.log(
    'Device location: recent fix, Android GPS accuracy, coarse fallback, denied/disabled/unavailable and timeout passed.',
  );
};
