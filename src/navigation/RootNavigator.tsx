import React from 'react';
import {createNativeStackNavigator} from '@react-navigation/native-stack';

import {CameraScreen} from '../screens/CameraScreen';
import {ResultsScreen} from '../screens/ResultsScreen';

export type RootStackParamList = {
  Camera: undefined;
  Results: undefined;
};

const Stack = createNativeStackNavigator<RootStackParamList>();

export function RootNavigator() {
  return (
    <Stack.Navigator initialRouteName="Camera">
      <Stack.Screen
        name="Camera"
        component={CameraScreen}
        options={{title: 'Scan Marker'}}
      />
      <Stack.Screen
        name="Results"
        component={ResultsScreen}
        options={{title: 'Results'}}
      />
    </Stack.Navigator>
  );
}
