import type { SocialPost } from '@/application';
import { StyleSheet, Text, View } from 'react-native';
import { AppIcon } from './app-icon';
import { fonts, useTheme } from '../theme/theme';

export function PostHighlight({ highlight }: { highlight: NonNullable<SocialPost['highlight']> }) {
  const { colors } = useTheme();
  const match = highlight.kind !== 'TOURNAMENT';
  const scored = highlight.sides.length === 2 && highlight.sides.every((s) => s.score != null);
  const winningResult = /^(Thắng|Vô địch|Hạng 1\/)/.test(highlight.result ?? '');
  return (
    <View
      style={[styles.card, !match && { borderColor: colors.gold, borderWidth: 1 }]}
      accessibilityLabel={match ? 'Trận đấu GOAT' : 'Thành tích giải đấu'}
    >
      <View style={styles.header}>
        <View style={styles.kind}>
          <AppIcon name={match ? 'sports' : 'trophy'} size={17} color="#BDD3DF" />
          <Text style={styles.muted}>
            {match
              ? 'Trận đấu GOAT'
              : highlight.clubName
                ? `CLB ${highlight.clubName}`
                : 'Giải đấu'}
          </Text>
        </View>
        {highlight.result ? (
          <View style={[styles.result, winningResult && styles.resultWin]}>
            <Text style={[styles.resultText, winningResult && { color: '#A7F3D0' }]}>
              {highlight.result}
            </Text>
          </View>
        ) : null}
      </View>
      {match && highlight.sides.length === 2 ? (
        <View style={styles.board}>
          <Text style={[styles.side, highlight.sides[0].winner && styles.winner]}>
            {highlight.sides[0].name}
          </Text>
          <Text
            style={styles.score}
            accessibilityLabel={
              scored
                ? `Tỷ số ${highlight.sides[0].score} – ${highlight.sides[1].score}`
                : 'Chưa có tỷ số'
            }
          >
            {scored ? `${highlight.sides[0].score} – ${highlight.sides[1].score}` : 'VS'}
          </Text>
          <Text style={[styles.side, styles.away, highlight.sides[1].winner && styles.winner]}>
            {highlight.sides[1].name}
          </Text>
        </View>
      ) : null}
      {highlight.headline ? <Text style={styles.text}>{highlight.headline}</Text> : null}
      {highlight.subtitle ? (
        <View style={styles.subtitle}>
          <AppIcon name={match ? 'calendar' : 'shield'} size={17} color="#BDD3DF" />
          <Text style={[styles.text, { flex: 1 }]}>{highlight.subtitle}</Text>
        </View>
      ) : null}
      {highlight.stats?.length ? (
        <View style={styles.stats}>
          {highlight.stats.map((stat, index) => (
            <View key={`${stat.label}-${index}`} style={styles.stat}>
              <Text style={styles.muted}>{stat.label}</Text>
              <Text style={styles.value}>{stat.value}</Text>
            </View>
          ))}
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  card: { backgroundColor: '#081E30', borderRadius: 16, padding: 16, gap: 14 },
  header: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  kind: { flexDirection: 'row', alignItems: 'center', gap: 7, flexShrink: 1 },
  muted: { fontFamily: fonts.regular, fontSize: 12, color: '#BDD3DF', lineHeight: 19 },
  result: {
    paddingHorizontal: 9,
    paddingVertical: 5,
    borderRadius: 7,
    backgroundColor: '#254854',
    maxWidth: '100%',
  },
  resultWin: { backgroundColor: '#124E40' },
  resultText: { color: '#F1F7FC', fontFamily: fonts.bold, fontSize: 12 },
  board: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  side: {
    flex: 1,
    minWidth: 0,
    fontFamily: fonts.bold,
    color: '#E2EDF5',
    fontSize: 14,
    lineHeight: 22,
  },
  away: { textAlign: 'right' },
  winner: { color: '#6EE7B7' },
  score: {
    color: '#FFFFFF',
    fontFamily: fonts.extrabold,
    fontSize: 20,
    textAlign: 'center',
    flexShrink: 0,
  },
  text: { fontFamily: fonts.regular, color: '#DFEAF3', fontSize: 13, lineHeight: 22 },
  subtitle: { flexDirection: 'row', gap: 8, alignItems: 'flex-start' },
  stats: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  stat: { backgroundColor: '#1C3446', borderRadius: 10, padding: 10, gap: 3, maxWidth: '100%' },
  value: { color: '#FFFFFF', fontFamily: fonts.extrabold, fontSize: 18 },
});
