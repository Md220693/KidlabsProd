const { getDefaultConfig, mergeConfig } = require('@react-native/metro-config');

/**
 * Metro configuration
 * https://reactnative.dev/docs/metro
 *
 * @type {import('@react-native/metro-config').MetroConfig}
 */
const config = {
  // Ignore Android/Gradle build outputs so Metro does not crash when
  // native builds create/delete temp folders under node_modules (Windows).
  resolver: {
    blockList: [
      /.*[/\\]android[/\\]\.cxx[/\\].*/,
      /.*[/\\]android[/\\]build[/\\].*/,
      /.*[/\\]android[/\\]\.gradle[/\\].*/,
      /node_modules[/\\]\.[^/\\]+[/\\].*/,
    ],
  },
};

module.exports = mergeConfig(getDefaultConfig(__dirname), config);
