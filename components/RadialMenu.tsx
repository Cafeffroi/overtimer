// components/RadialMenu.tsx
// Radial menu that appears on long-press of the floating widget.
// In-app version — the native overlay version will mirror this API.

import React, { useEffect, useRef, useState } from 'react';
import {
  Text,
  TouchableOpacity,
  StyleSheet,
  Animated,
  Modal,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { colors, radii } from '../utils/theme';
import { MENU_ITEM_SIZE, radialPositions } from '../utils/radialLayout';

export interface RadialMenuItem {
  id: string;
  label: string;
  icon: string; // emoji for now, replace with icon lib
  color?: string;
}

interface Props {
  visible: boolean;
  items: RadialMenuItem[];
  onSelect: (id: string) => void;
  onClose: () => void;
  centerX: number;
  centerY: number;
}

export function RadialMenu({
  visible,
  items,
  onSelect,
  onClose,
  centerX,
  centerY,
}: Props) {
  const insets = useSafeAreaInsets();
  const [size, setSize] = useState({ width: 0, height: 0 });
  const fadeAnim = useRef(new Animated.Value(0)).current;
  const scaleAnim = useRef(new Animated.Value(0.5)).current;

  useEffect(() => {
    if (visible) {
      Animated.parallel([
        Animated.spring(fadeAnim, {
          toValue: 1,
          useNativeDriver: true,
          tension: 100,
          friction: 8,
        }),
        Animated.spring(scaleAnim, {
          toValue: 1,
          useNativeDriver: true,
          tension: 100,
          friction: 8,
        }),
      ]).start();
    } else {
      fadeAnim.setValue(0);
      scaleAnim.setValue(0.5);
    }
  }, [visible]);

  if (!visible) return null;

  const positions = radialPositions(
    centerX,
    centerY,
    {
      left: insets.left,
      top: insets.top,
      right: size.width - insets.right,
      bottom: size.height - insets.bottom,
    },
    items.length,
  );

  return (
    <Modal
      transparent
      visible={visible}
      onRequestClose={onClose}
      statusBarTranslucent
      navigationBarTranslucent
    >
      <TouchableOpacity
        style={styles.overlay}
        activeOpacity={1}
        onPress={onClose}
        onLayout={(e) => setSize(e.nativeEvent.layout)}
      >
        {size.width > 0 && <Animated.View
          style={[
            StyleSheet.absoluteFill,
            {
              opacity: fadeAnim,
              transform: [{ scale: scaleAnim }],
              transformOrigin: [centerX, centerY, 0],
            },
          ]}
        >
          {items.map((item, index) => {
            const { x, y } = positions[index];

            return (
              <TouchableOpacity
                key={item.id}
                style={[
                  styles.menuItem,
                  {
                    left: x - MENU_ITEM_SIZE / 2,
                    top: y - MENU_ITEM_SIZE / 2,
                    backgroundColor: item.color ?? colors.surface,
                  },
                ]}
                onPress={() => {
                  onSelect(item.id);
                  onClose();
                }}
              >
                <Text style={styles.menuIcon}>{item.icon}</Text>
                <Text style={styles.menuLabel}>{item.label}</Text>
              </TouchableOpacity>
            );
          })}
        </Animated.View>}
      </TouchableOpacity>
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.7)',
  },
  menuItem: {
    position: 'absolute',
    width: MENU_ITEM_SIZE,
    height: MENU_ITEM_SIZE,
    borderRadius: radii.full,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: colors.textDim + '30',
  },
  menuIcon: {
    fontSize: 22,
  },
  menuLabel: {
    color: colors.textPrimary,
    fontSize: 10,
    fontWeight: '600',
    marginTop: 2,
  },
});
