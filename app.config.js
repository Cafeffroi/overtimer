const ads = require('./ads.config.json');

module.exports = ({ config }) => {
  if (ads.enabled) return config;

  const plugins = (config.plugins ?? []).filter(
    (p) => (Array.isArray(p) ? p[0] : p) !== 'react-native-google-mobile-ads',
  );
  const { NSUserTrackingUsageDescription, ...infoPlist } = config.ios?.infoPlist ?? {};

  return {
    ...config,
    plugins,
    ios: { ...config.ios, infoPlist },
  };
};
