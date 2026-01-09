import { View as MView } from 'moti';
import { View, StyleSheet } from 'react-native';
import { Brand, Colors } from '@/constants/theme';

const _size = 64;
const _border = Math.round(_size / 10);

export function Preloader() {
  return (
    <View style={styles.container}>
      <MView
        from={{
          borderWidth: 0,
          width: _size,
          height: _size,
          opacity: 0,
          shadowOpacity: 0,
        }}
        animate={{
          borderWidth: _border,
          width: _size + 12,
          height: _size + 12,
          opacity: 1,
          shadowOpacity: 0.3,
        }}
        transition={{
          type: 'timing',
          duration: 1000,
          loop: true,
        }}
        style={[styles.ring, {
          width: _size,
          height: _size,
          borderRadius: _size,
          borderWidth: _border,
        }]}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: Brand.background,
  },
  ring: {
    borderColor: Colors.gray[800],
    shadowColor: Colors.gray[800],
    shadowRadius: 10,
    shadowOpacity: 0.3,
    shadowOffset: { width: 0, height: 0 },
  },
});
