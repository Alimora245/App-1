import { registerRootComponent } from 'expo';

import { Platform } from 'react-native';
import App from './App';

// On web, react-native-web ignores the `direction` style, so set it on the page itself.
// On iOS/Android the root view's `direction: 'rtl'` style (App.tsx) handles layout.
if (Platform.OS === 'web' && typeof document !== 'undefined') {
  document.documentElement.dir = 'rtl';
  document.documentElement.lang = 'ar';
}

// registerRootComponent calls AppRegistry.registerComponent('main', () => App);
// It also ensures that whether you load the app in Expo Go or in a native build,
// the environment is set up appropriately
registerRootComponent(App);
