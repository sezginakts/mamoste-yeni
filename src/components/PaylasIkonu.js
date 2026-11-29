// Evrensel "paylaş" simgesi: iPhone'da kutudan çıkan ok, Android/web'de üç bağlı nokta.
import React from 'react';
import { Platform } from 'react-native';
import Svg, { Path, Circle, Line } from 'react-native-svg';

export default function PaylasIkonu({ size = 24, color = '#000' }) {
  if (Platform.OS === 'ios') {
    return (
      <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
        <Path d="M12 3v12" stroke={color} strokeWidth={2} strokeLinecap="round" />
        <Path d="M7.5 7.5L12 3l4.5 4.5" stroke={color} strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" />
        <Path d="M8 10H6a1 1 0 0 0-1 1v9a1 1 0 0 0 1 1h12a1 1 0 0 0 1-1v-9a1 1 0 0 0-1-1h-2" stroke={color} strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" />
      </Svg>
    );
  }
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
      <Line x1="8.6" y1="10.7" x2="15.4" y2="6.8" stroke={color} strokeWidth={2} />
      <Line x1="8.6" y1="13.3" x2="15.4" y2="17.2" stroke={color} strokeWidth={2} />
      <Circle cx="18" cy="5" r="3" fill={color} />
      <Circle cx="6" cy="12" r="3" fill={color} />
      <Circle cx="18" cy="19" r="3" fill={color} />
    </Svg>
  );
}
