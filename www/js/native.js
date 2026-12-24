// Phone features. Capacitor adds window.Capacitor inside the apps; in a browser these all do nothing.
const plugins = window.Capacitor?.isNativePlatform?.() ? window.Capacitor.Plugins : {};

// Phones can refuse any of these (vibration turned off, for example), which is fine to ignore.
const run = (call) => call?.catch?.(() => {});

export const vibrate = {
  key: () => run(plugins.Haptics?.impact({ style: 'LIGHT' })),
  rejected: () => run(plugins.Haptics?.notification({ type: 'ERROR' })),
  won: () => run(plugins.Haptics?.notification({ type: 'SUCCESS' })),
};

// Keeps the clock and battery icons readable on the game's own theme.
export function setSystemBars(dark) {
  run(plugins.SystemBars?.setStyle({ style: dark ? 'DARK' : 'LIGHT' }));
}

// Android's back button. goBack returns false when there's nowhere left to go back to.
export function onBackButton(goBack) {
  run(plugins.App?.addListener('backButton', () => {
    if (!goBack()) run(plugins.App.minimizeApp());
  }));
}
