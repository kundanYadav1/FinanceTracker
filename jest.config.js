module.exports = {
  preset: 'jest-expo',
  // The first render in a component suite can exceed Jest's 5s default on CI runners.
  testTimeout: 20000,
  transformIgnorePatterns: [
    'node_modules/(?!(jest-|@react-native|@expo|expo(nent)?|@expo/native|@expo/config-plugins|expo-modules-core|react-native|@react-native-community|@react-navigation|@unimodules|unimodules|sentry-expo|native-base|@sentry))',
  ],
  moduleNameMapper: {
    '\\.(css|less|scss|sass)$': 'identity-obj-proxy',
  },
};