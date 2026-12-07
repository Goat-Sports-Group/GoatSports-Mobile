import { useEffect, useRef, type PropsWithChildren } from 'react';
import {
  Animated,
  Easing,
  Image,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { fonts, radius, shadow, useThemedStyles, type ThemeColors } from '../theme/theme';
import { ThemeToggle } from './theme-controls';

const SPORT_IMAGES = [
  { key: 'football', source: require('@/assets/sports/football.jpg') },
  { key: 'basketball', source: require('@/assets/sports/basketball.jpg') },
  { key: 'volleyball', source: require('@/assets/sports/volleyball.jpg') },
  { key: 'badminton', source: require('@/assets/sports/badminton.jpg') },
  { key: 'tennis', source: require('@/assets/sports/tennis.jpg') },
  { key: 'table-tennis', source: require('@/assets/sports/table_tennis.jpg') },
] as const;

const SPORT_IMAGE_WIDTH = 132;
const SPORT_IMAGE_GAP = 14;
const SPORT_SET_WIDTH = (SPORT_IMAGE_WIDTH + SPORT_IMAGE_GAP) * SPORT_IMAGES.length;

export function AuthScaffold({
  children,
  title,
  subtitle,
}: PropsWithChildren<{ title: string; subtitle: string }>) {
  const styles = useStyles();

  const marquee = useRef(new Animated.Value(-SPORT_SET_WIDTH)).current;
  const entrance = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    const entranceAnimation = Animated.timing(entrance, {
      toValue: 1,
      duration: 800,
      easing: Easing.bezier(0.16, 1, 0.3, 1),
      useNativeDriver: true,
    });
    const marqueeAnimation = Animated.loop(
      Animated.timing(marquee, {
        toValue: 0,
        duration: 10000,
        easing: Easing.linear,
        useNativeDriver: true,
      }),
    );
    entranceAnimation.start();
    marqueeAnimation.start();
    return () => {
      entranceAnimation.stop();
      marqueeAnimation.stop();
    };
  }, [entrance, marquee]);

  return (
    <View style={styles.background}>
      <View style={{ position: 'absolute', top: 12, right: 12, zIndex: 2 }}>
        <ThemeToggle />
      </View>
      <View style={styles.marqueeViewport} pointerEvents="none">
        <Animated.View style={[styles.marqueeTrack, { transform: [{ translateX: marquee }] }]}>
          {[0, 1].map((setIndex) => (
            <View key={setIndex} style={styles.sportsSet}>
              {SPORT_IMAGES.map((sport) => (
                <Image
                  key={`${setIndex}-${sport.key}`}
                  source={sport.source}
                  style={styles.sportImage}
                  resizeMode="cover"
                />
              ))}
            </View>
          ))}
        </Animated.View>
      </View>
      <View style={styles.emeraldGlow} pointerEvents="none" />
      <View style={styles.skyGlow} pointerEvents="none" />
      <SafeAreaView style={styles.safeArea}>
        <KeyboardAvoidingView
          style={styles.flex}
          behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        >
          <ScrollView
            keyboardShouldPersistTaps="handled"
            showsVerticalScrollIndicator={false}
            contentContainerStyle={styles.content}
          >
            <Animated.View
              style={[
                styles.entrance,
                {
                  opacity: entrance,
                  transform: [
                    {
                      translateY: entrance.interpolate({
                        inputRange: [0, 1],
                        outputRange: [25, 0],
                      }),
                    },
                  ],
                },
              ]}
            >
              <View style={styles.brand}>
                <Image
                  source={require('@/assets/branding/goat.png')}
                  style={styles.logo}
                  resizeMode="contain"
                />
                <View>
                  <View style={styles.brandWordmark}>
                    <Text style={styles.brandName}>GOAT</Text>
                    <Text style={styles.brandAccent}>SPORTS</Text>
                  </View>
                  <Text style={styles.brandTag}>CỘNG ĐỒNG THỂ THAO</Text>
                </View>
              </View>
              <View style={styles.card}>
                <Text style={styles.title}>{title}</Text>
                <Text style={styles.subtitle}>{subtitle}</Text>
                <View style={styles.form}>{children}</View>
              </View>
            </Animated.View>
          </ScrollView>
        </KeyboardAvoidingView>
      </SafeAreaView>
    </View>
  );
}

const createStyles = (colors: ThemeColors) =>
  StyleSheet.create({
    background: { flex: 1, backgroundColor: colors.background, overflow: 'hidden' },
    marqueeViewport: {
      ...StyleSheet.absoluteFillObject,
      justifyContent: 'center',
      overflow: 'hidden',
    },
    marqueeTrack: { flexDirection: 'row', width: SPORT_SET_WIDTH * 2 },
    sportsSet: {
      width: SPORT_SET_WIDTH,
      flexDirection: 'row',
      gap: SPORT_IMAGE_GAP,
      paddingRight: SPORT_IMAGE_GAP,
    },
    sportImage: { width: SPORT_IMAGE_WIDTH, height: 176, borderRadius: radius.lg, opacity: 0.18 },
    emeraldGlow: {
      position: 'absolute',
      top: -100,
      alignSelf: 'center',
      width: 430,
      height: 430,
      borderRadius: 215,
      backgroundColor: 'rgba(167, 243, 208, 0.20)',
    },
    skyGlow: {
      position: 'absolute',
      bottom: -130,
      alignSelf: 'center',
      width: 460,
      height: 460,
      borderRadius: 230,
      backgroundColor: 'rgba(186, 230, 253, 0.20)',
    },
    safeArea: { flex: 1 },
    flex: { flex: 1 },
    content: { flexGrow: 1, justifyContent: 'center', padding: 20 },
    entrance: { width: '100%', maxWidth: 580, alignSelf: 'center', gap: 20 },
    brand: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 10 },
    logo: { width: 74, height: 74 },
    brandWordmark: { flexDirection: 'row', alignItems: 'baseline' },
    brandName: {
      color: colors.text,
      fontFamily: fonts.extrabold,
      fontSize: 23,
      letterSpacing: 1.8,
    },
    brandAccent: {
      color: colors.primary,
      fontFamily: fonts.extrabold,
      fontSize: 23,
      letterSpacing: 1.8,
    },
    brandTag: {
      color: colors.textMuted,
      fontFamily: fonts.bold,
      fontSize: 9,
      letterSpacing: 2.5,
      marginTop: 2,
    },
    card: {
      width: '100%',
      maxWidth: 520,
      alignSelf: 'center',
      borderRadius: radius.xl,
      padding: 20,
      backgroundColor: colors.surface,
      borderWidth: 1,
      borderColor: colors.border,
      ...shadow,
    },
    title: {
      color: colors.primary,
      fontFamily: fonts.extrabold,
      fontSize: 27,
      textAlign: 'center',
      textTransform: 'uppercase',
    },
    subtitle: {
      color: colors.textMuted,
      fontFamily: fonts.regular,
      fontSize: 12,
      lineHeight: 19,
      textAlign: 'center',
      marginTop: 5,
    },
    form: { gap: 15, marginTop: 22 },
  });
function useStyles() {
  return useThemedStyles(createStyles);
}
