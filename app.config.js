// Extends app.json. CI sets ANDROID_VERSION_CODE (the GitHub run number) so every
// build distributed to testers has a higher versionCode and installs as an update.
module.exports = ({ config }) => ({
  ...config,
  android: {
    ...config.android,
    versionCode: Number(process.env.ANDROID_VERSION_CODE) || config.android?.versionCode || 1,
  },
});
