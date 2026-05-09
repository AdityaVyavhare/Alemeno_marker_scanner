import React from 'react';
import {Image, StyleSheet, Text, View} from 'react-native';

type Props = {
  index: number;
  score: number;
  base64Png: string;
};

export function MarkerPreview({index, score, base64Png}: Props) {
  return (
    <View style={styles.card}>
      <Image
        source={{uri: `data:image/png;base64,${base64Png}`}}
        style={styles.img}
        resizeMode="cover"
      />
      <Text style={styles.cardLabel}>
        #{index + 1} | match {(score * 100).toFixed(0)}%
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    flex: 1,
    marginTop: 12,
    backgroundColor: '#111215',
    borderRadius: 14,
    padding: 10,
  },
  img: {
    width: '100%',
    aspectRatio: 1,
    borderRadius: 10,
    backgroundColor: '#fff',
  },
  cardLabel: {color: 'rgba(255,255,255,0.8)', marginTop: 8, fontSize: 12},
});
