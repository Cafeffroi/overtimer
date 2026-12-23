const ads = require('./ads.config.json');

module.exports = {
  dependencies: ads.enabled
    ? {}
    : {
        'react-native-google-mobile-ads': { platforms: { android: null, ios: null } },
      },
};
