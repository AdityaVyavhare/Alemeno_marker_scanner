import React from 'react';
import {NavigationContainer} from '@react-navigation/native';
import {StatusBar} from 'react-native';

import {MarkerProvider} from './src/context/MarkerContext';
import {RootNavigator} from './src/navigation/RootNavigator';

export default function App() {
  return (
    <MarkerProvider>
      <StatusBar barStyle="light-content" backgroundColor="#000" />
      <NavigationContainer>
        <RootNavigator />
      </NavigationContainer>
    </MarkerProvider>
  );
}
