module.exports = function (api) {
  api.cache(true);
  return {
    presets: ['babel-preset-expo'],
    plugins: [
      // react-native-reanimated deve ser sempre o último plugin
      'react-native-reanimated/plugin',
    ],
  };
};