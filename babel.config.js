module.exports = function (api) {
  api.cache(true);
  return {
    presets: [
      [
        'babel-preset-expo',
        {
          jsxImportSource: 'nativewind',
        },
      ],
    ],
    plugins: [
      'react-native-reanimated/plugin',
      'babel-plugin-transform-import-meta',
      [
        '@babel/plugin-proposal-decorators',
        {
          version: '2023-05',
        },
      ],
      'nativewind/babel',
    ],
  };
};