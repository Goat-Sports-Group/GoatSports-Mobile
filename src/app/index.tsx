import { useSession } from '@/presentation/providers/application-provider';
import { workspaceHome } from '@/application';
import { fonts, useThemedStyles, type ThemeColors } from '@/presentation/theme/theme';
import { Redirect } from 'expo-router';
import { Image, StyleSheet, Text, View } from 'react-native';

export default function IndexRoute() {
  const styles = useStyles();

  const session = useSession();
  if (session.ready) {
    if (!session.user) return <Redirect href="/player/home" />;
    return <Redirect href={workspaceHome(session.user)} />;
  }
  return (
    <View style={styles.container}>
      <Image
        source={require('@/assets/branding/goat.png')}
        style={styles.logo}
        resizeMode="contain"
      />
      <Text style={styles.title}>GOAT SPORTS</Text>
      <Text style={styles.subtitle}>MOBILE APP</Text>
    </View>
  );
}

const createStyles = (colors: ThemeColors) =>
  StyleSheet.create({
    container: {
      flex: 1,
      alignItems: 'center',
      justifyContent: 'center',
      backgroundColor: '#073A29',
    },
    logo: { width: 150, height: 150 },
    title: {
      color: colors.white,
      fontFamily: fonts.extrabold,
      fontSize: 25,
      letterSpacing: 1.5,
      marginTop: 5,
    },
    subtitle: {
      color: '#9CE2C2',
      fontFamily: fonts.bold,
      fontSize: 10,
      letterSpacing: 3,
      marginTop: 4,
    },
  });
function useStyles() {
  return useThemedStyles(createStyles);
}
