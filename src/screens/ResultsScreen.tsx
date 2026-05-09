import React, {useCallback} from 'react';
import {FlatList, Pressable, StyleSheet, Text, View} from 'react-native';
import type {NativeStackScreenProps} from '@react-navigation/native-stack';

import type {RootStackParamList} from '../navigation/RootNavigator';
import {MarkerPreview} from '../components/MarkerPreview';
import {useMarkers} from '../context/MarkerContext';

type Props = NativeStackScreenProps<RootStackParamList, 'Results'>;

export function ResultsScreen({navigation}: Props) {
  const {markers, reset} = useMarkers();

  const onRescan = useCallback(() => {
    reset();
    navigation.replace('Camera');
  }, [navigation, reset]);

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.title}>Processed markers</Text>
        <Text style={styles.subtitle}>All tiles are 300×300 px outputs.</Text>
        <Pressable style={styles.button} onPress={onRescan}>
          <Text style={styles.buttonText}>Rescan</Text>
        </Pressable>
      </View>

      <FlatList
        data={markers}
        keyExtractor={m => m.id}
        numColumns={2}
        contentContainerStyle={styles.list}
        columnWrapperStyle={styles.row}
        renderItem={({item, index}) => (
          <MarkerPreview
            index={index}
            score={item.score}
            base64Png={item.base64Png}
          />
        )}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {flex: 1, backgroundColor: '#0b0b0c'},
  header: {padding: 16, gap: 6},
  title: {color: '#fff', fontSize: 18, fontWeight: '800'},
  subtitle: {color: 'rgba(255,255,255,0.7)', fontSize: 13},
  button: {
    alignSelf: 'flex-start',
    marginTop: 8,
    paddingHorizontal: 14,
    paddingVertical: 10,
    backgroundColor: '#1f6feb',
    borderRadius: 12,
  },
  buttonText: {color: '#fff', fontWeight: '700'},
  list: {paddingHorizontal: 12, paddingBottom: 16},
  row: {gap: 12},
});
