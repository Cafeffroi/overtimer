import { useEffect, useRef } from 'react';
import { Animated } from 'react-native';

export function useBlinkLoop(active: boolean) {
  const value = useRef(new Animated.Value(1)).current;

  useEffect(() => {
    if (!active) {
      value.setValue(1);
      return;
    }
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(value, { toValue: 0.15, duration: 300, useNativeDriver: true }),
        Animated.timing(value, { toValue: 1, duration: 300, useNativeDriver: true }),
      ]),
    );
    loop.start();
    return () => {
      loop.stop();
      value.setValue(1);
    };
  }, [active, value]);

  return value;
}
