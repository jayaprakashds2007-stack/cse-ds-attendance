import Ionicons from '@expo/vector-icons/Ionicons';
import { useEffect, useMemo, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { addDays, fromKey, MONTH_LONG, pad, todayKey } from '../lib/dates';
import { colors } from '../theme';
import { Sheet } from './Sheet';

const HEAD = ['M', 'T', 'W', 'T', 'F', 'S', 'S'];

export function CalendarModal({
  visible,
  value,
  title = 'Pick a date',
  onSelect,
  onClose,
  dotColor,
}: {
  visible: boolean;
  value: string;
  title?: string;
  onSelect: (key: string) => void;
  onClose: () => void;
  dotColor?: (key: string) => string | undefined;
}) {
  const [month, setMonth] = useState(() => value.slice(0, 7));
  useEffect(() => {
    if (visible) setMonth(value.slice(0, 7));
  }, [visible, value]);

  const cells = useMemo(() => {
    const first = `${month}-01`;
    const d = fromKey(first);
    const lead = (d.getDay() + 6) % 7; // Monday-first
    const daysInMonth = new Date(d.getFullYear(), d.getMonth() + 1, 0).getDate();
    const out: (string | null)[] = Array(lead).fill(null);
    for (let i = 0; i < daysInMonth; i++) out.push(addDays(first, i));
    while (out.length % 7) out.push(null);
    return out;
  }, [month]);

  const shift = (n: number) => {
    const d = fromKey(`${month}-01`);
    d.setMonth(d.getMonth() + n);
    setMonth(`${d.getFullYear()}-${pad(d.getMonth() + 1)}`);
  };
  const md = fromKey(`${month}-01`);
  const today = todayKey();

  return (
    <Sheet visible={visible} onClose={onClose} title={title}>
      <View style={styles.monthRow}>
        <Pressable onPress={() => shift(-1)} hitSlop={10} accessibilityLabel="Previous month" style={styles.navBtn}>
          <Ionicons name="chevron-back" size={20} color={colors.text} />
        </Pressable>
        <Text style={styles.monthText}>
          {MONTH_LONG[md.getMonth()]} {md.getFullYear()}
        </Text>
        <Pressable onPress={() => shift(1)} hitSlop={10} accessibilityLabel="Next month" style={styles.navBtn}>
          <Ionicons name="chevron-forward" size={20} color={colors.text} />
        </Pressable>
      </View>
      <View style={styles.grid}>
        {HEAD.map((h, i) => (
          <Text key={`h${i}`} style={styles.head}>
            {h}
          </Text>
        ))}
        {cells.map((key, i) => {
          if (!key) return <View key={`e${i}`} style={styles.cell} />;
          const selected = key === value;
          const isToday = key === today;
          const dot = dotColor?.(key);
          return (
            <Pressable
              key={key}
              onPress={() => {
                onSelect(key);
                onClose();
              }}
              style={styles.cell}
              accessibilityLabel={key}
            >
              <View
                style={[
                  styles.day,
                  isToday && { borderColor: colors.primary, borderWidth: 1.5 },
                  selected && { backgroundColor: colors.primary, borderColor: colors.primary },
                ]}
              >
                <Text style={[styles.dayText, selected && { color: '#fff' }]}>{Number(key.slice(8))}</Text>
              </View>
              <View style={[styles.dot, { backgroundColor: dot ?? 'transparent' }]} />
            </Pressable>
          );
        })}
      </View>
      <Pressable
        onPress={() => {
          onSelect(today);
          onClose();
        }}
        style={styles.todayBtn}
      >
        <Text style={{ color: colors.primary, fontWeight: '700' }}>Go to today</Text>
      </Pressable>
    </Sheet>
  );
}

const styles = StyleSheet.create({
  monthRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 8 },
  navBtn: { padding: 6, borderRadius: 10, backgroundColor: colors.graySoft },
  monthText: { fontSize: 16, fontWeight: '700', color: colors.text },
  grid: { flexDirection: 'row', flexWrap: 'wrap' },
  head: { width: `${100 / 7}%`, textAlign: 'center', color: colors.faint, fontWeight: '700', paddingVertical: 6 },
  cell: { width: `${100 / 7}%`, alignItems: 'center', paddingVertical: 3 },
  day: {
    width: 38,
    height: 38,
    borderRadius: 19,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1.5,
    borderColor: 'transparent',
  },
  dayText: { fontSize: 15, fontWeight: '600', color: colors.text },
  dot: { width: 6, height: 6, borderRadius: 3, marginTop: 2 },
  todayBtn: { alignSelf: 'center', padding: 12, marginTop: 4 },
});
