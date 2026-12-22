const { withGradleProperties } = require('expo/config-plugins');

/**
 * Gradle settings this project needs to build the Android app on Windows:
 *
 * - android.cmakeVersion: pick a CMake whose bundled Ninja supports long paths
 *   (AGP's default CMake 3.22 ships an old Ninja that fails on deep codegen paths).
 * - expo.android.cmakeObjectPathMax: hash long CMake object paths so the build
 *   stays under Windows' 260-character MAX_PATH.
 */
module.exports = function withAndroidBuildFixes(config) {
  return withGradleProperties(config, cfg => {
    const properties = cfg.modResults;
    const setProperty = (key, value) => {
      const existing = properties.find(entry => entry.type === 'property' && entry.key === key);
      if (existing) existing.value = value;
      else properties.push({ type: 'property', key, value });
    };
    setProperty('android.cmakeVersion', '3.30.3');
    setProperty('expo.android.cmakeObjectPathMax', '220');
    return cfg;
  });
};
