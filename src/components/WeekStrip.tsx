import { Pressable, StyleSheet, Text, View } from 'react-native';
import { addDays, DAY_SHORT, fromKey, startOfWeek, todayKey } from '../lib/dates';
import { colors } from '../theme';

export function WeekStrip({
  selected,
  onSelect,
  dotColor,
}: {
  selected: string;
  onSelect: (key: string) => void;
  dotColor: (key: string) => string | undefined;
}) {
  const monday = startOfWeek(selected);
  const today = todayKey();
  const days = Array.from({ length: 7 }, (_, i) => addDays(monday, i));
  return (
    <View style={styles.row}>
      {days.map((key) => {
        const d = fromKey(key);
        const active = key === selected;
        const isToday = key === today;
        const dot = dotColor(key);
        return (
          <Pressable key={key} onPress={() => onSelect(key)} style={[styles.day, active && styles.dayActive]}>
            <Text style={[styles.dow, active && { color: '#E0E7FF' }]}>{DAY_SHORT[d.getDay()]}</Text>
            <Text style={[styles.num, active && { color: '#fff' }, isToday && !active && { color: colors.primary }]}>
              {d.getDate()}
            </Text>
            <View style={[styles.dot, { backgroundColor: dot ?? 'transparent' }, active && dot ? { borderColor: '#fff', borderWidth: 1 } : null]} />
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', gap: 6 },
  day: {
    flex: 1,
    alignItems: 'center',
    paddingVertical: 8,
    borderRadius: 14,
    backgroundColor: colors.card,
  },
  dayActive: { backgroundColor: colors.primary },
  dow: { fontSize: 11, fontWeight: '600', color: colors.muted },
  num: { fontSize: 17, fontWeight: '800', color: colors.text, marginTop: 2 },
  dot: { width: 7, height: 7, borderRadius: 4, marginTop: 4 },
});
