const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const React = require('react');
const { renderToStaticMarkup } = require('react-dom/server');
const ts = require('typescript');

function loadScreen(file, mocks) {
  const filename = path.resolve(file);
  const code = ts.transpileModule(fs.readFileSync(filename, 'utf8'), {
    compilerOptions: { module: ts.ModuleKind.CommonJS, jsx: ts.JsxEmit.ReactJSX },
  }).outputText;
  const loaded = { exports: {} };
  vm.runInThisContext(`(function(require, module, exports) { ${code}\n})`, { filename })(
    (name) => mocks[name] ?? require(name),
    loaded,
    loaded.exports,
  );
  return loaded.exports;
}

module.exports = async () => {
  let session = { ready: true, user: null };
  let redirects = [];
  let loginTargets = [];
  let privateMounts = 0;
  const provider = { useSession: () => session };
  const navigation = {
    ...require('../src/application/navigation.ts'),
    ...require('../src/application/workspaces.ts'),
  };
  const router = {
    Redirect: ({ href }) => {
      redirects.push(href);
      return null;
    },
    // Background layouts must not depend on the globally active route.
    usePathname: () => '/login',
    useGlobalSearchParams: () => ({ redirect: '/player/bookings' }),
  };
  const { PlayerSessionGuard } = loadScreen(
    'src/presentation/components/player-session-guard.tsx',
    {
      '@/application': navigation,
      'expo-router': router,
      '../providers/application-provider': provider,
      './sign-in-prompt': {
        SignInPrompt: ({ redirect }) => {
          loginTargets.push(redirect);
          return React.createElement('span', null, 'Sign in required');
        },
      },
      './ui': {
        Screen: ({ children }) => React.createElement(React.Fragment, null, children),
        PageHeader: ({ title }) => React.createElement('h1', null, title),
      },
    },
  );
  function PrivateScreen() {
    privateMounts++;
    return React.createElement('span', null, 'private booking history');
  }
  function renderRoute(routeName, routeParams) {
    redirects = [];
    loginTargets = [];
    return renderToStaticMarkup(
      React.createElement(
        PlayerSessionGuard,
        { routeName, routeParams },
        React.createElement(PrivateScreen),
      ),
    );
  }

  for (const routeName of [
    'bookings',
    'profile',
    'notifications',
    'settings',
    'content-moderation',
  ]) {
    renderRoute(routeName);
    assert.equal(privateMounts, 0, `Guest must not mount ${routeName}`);
    assert.equal(redirects.length, 0, 'Guest tab focus must not replace the native screen');
    assert.deepEqual(loginTargets, [`/player/${routeName}`]);
  }
  renderRoute('bookings/[id]', { id: 'booking/one', matchmakingSessionId: 'match one' });
  assert.equal(privateMounts, 0);
  assert.equal(loginTargets[0], '/player/bookings/booking%2Fone?matchmakingSessionId=match+one');

  for (const routeName of [
    '(tabs)',
    'home',
    'venues',
    'venues/[id]',
    'community',
    'feed',
    'support',
  ]) {
    assert.match(renderRoute(routeName, { id: 'venue-one' }), /private booking history/);
    assert.equal(redirects.length, 0, `Guest can browse ${routeName}`);
  }
  session = { ready: true, user: { userId: 'player-one' } };
  assert.match(renderRoute('bookings'), /private booking history/);
  assert.equal(redirects.length, 0);
  for (const role of ['VENUE_OWNER', 'ADMIN', 'MODERATOR']) {
    session = { ready: true, user: { userId: 'staff-one', role: { name: role }, permissions: [] } };
    const before = privateMounts;
    for (const route of ['home', 'bookings', 'banking', 'community']) {
      renderRoute(route);
      assert.deepEqual(redirects, [navigation.workspaceHome(session.user)]);
      assert.equal(privateMounts, before, `${role} must not mount player ${route}`);
    }
  }
  session = { ready: true, user: { userId: 'player-one' } };
  const mountsBeforeLogout = privateMounts;
  session = { ready: true, user: null };
  assert.match(renderRoute('bookings'), /Sign in required/);
  assert.equal(privateMounts, mountsBeforeLogout, 'Logout must hide protected content');

  // The guarded leaf has not mounted, so its explicit return path takes precedence
  // over the router's still-active public route. Sign-in pushes above the tabs.
  const pushes = [];
  const buttons = [];
  const { SignInPrompt } = loadScreen('src/presentation/components/sign-in-prompt.tsx', {
    'expo-router': {
      useRouter: () => ({ push: (href) => pushes.push(href) }),
      usePathname: () => '/player/home',
      useLocalSearchParams: () => ({}),
    },
    '@/application': navigation,
    './feature-ui': { Copy: ({ children }) => React.createElement('span', null, children) },
    './ui': {
      Card: ({ children }) => React.createElement('div', null, children),
      PrimaryButton: ({ label, onPress }) => {
        buttons.push({ label, onPress });
        return null;
      },
    },
  });
  renderToStaticMarkup(
    React.createElement(SignInPrompt, {
      redirect: '/player/bookings/booking-one?matchmakingSessionId=match-one',
    }),
  );
  buttons.find(({ label }) => label === 'Đăng nhập').onPress();
  assert.deepEqual(pushes, [
    {
      pathname: '/login',
      params: { redirect: '/player/bookings/booking-one?matchmakingSessionId=match-one' },
    },
  ]);

  function Navigator() {}
  Navigator.Screen = function NavigatorScreen() {
    return null;
  };
  function PlayerContainer() {}
  function AssistantWidget() {}
  const commonMocks = {
    'react-native': { View: PlayerContainer },
    '@/presentation/components/assistant-widget': { AssistantWidget },
    'expo-router': { ...router, Stack: Navigator, Tabs: Navigator },
    '@/presentation/providers/application-provider': provider,
    '@/presentation/components/player-session-guard': { PlayerSessionGuard },
    '@/presentation/theme/theme': { useTheme: () => ({ colors: {} }), fonts: {} },
    '@/presentation/components/ui': { LoadingState: () => null },
    '@/presentation/components/app-icon': { AppIcon: () => null },
    'react-native-safe-area-context': {
      SafeAreaView: () => null,
      useSafeAreaInsets: () => ({ top: 0, right: 0, bottom: 24, left: 0 }),
    },
    '@/application': navigation,
  };
  for (const file of ['src/app/player/_layout.tsx', 'src/app/player/(tabs)/_layout.tsx']) {
    const Layout = loadScreen(file, commonMocks).default;
    for (const user of [null, { userId: 'player-one' }, null]) {
      session = { ready: true, user };
      const layout = Layout();
      const navigator = layout.type === Navigator ? layout : layout.props.children[0];
      assert.equal(navigator.type, Navigator, `${file} must keep its navigator mounted`);
      if (file === 'src/app/player/_layout.tsx') {
        assert.equal(layout.type, PlayerContainer, 'Keep the same parent around the player stack');
        assert.equal(
          layout.props.children[1].type,
          AssistantWidget,
          'Assistant must float outside screen content',
        );
        assert.equal(
          layout.props.children[1].key,
          user?.userId ?? 'guest',
          'Reset the assistant when the account changes',
        );
      }
      assert.equal(
        navigator.props.screenLayout({ route: { name: 'bookings' }, children: null }).type,
        PlayerSessionGuard,
        `${file} must guard screen content`,
      );
    }
  }
  let scoutingParams = {};
  const ClubScoutingRoute = loadScreen('src/app/player/club-scouting.tsx', {
    'expo-router': { ...router, useLocalSearchParams: () => scoutingParams },
    '@/presentation/screens/client/club-scouting-screen': { ClubScoutingScreen: PrivateScreen },
  }).default;
  const beforeScouting = privateMounts;
  redirects = [];
  renderToStaticMarkup(React.createElement(ClubScoutingRoute));
  assert.deepEqual(redirects, ['/player/clubs']);
  assert.equal(privateMounts, beforeScouting, 'Missing club must not request /clubs/undefined');
  scoutingParams = { clubId: 'club-one' };
  assert.match(
    renderToStaticMarkup(React.createElement(ClubScoutingRoute)),
    /private booking history/,
  );
  console.log(
    'Player navigation: guest prompts, pushed sign-in, return paths, and stable navigators passed.',
  );
};
