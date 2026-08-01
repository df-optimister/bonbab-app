import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { colors } from '../constants/colors';
import HomeScreen from '../screens/HomeScreen';
import QRScreen from '../screens/QRScreen';
import EventsScreen from '../screens/EventsScreen';
import RewardsScreen from '../screens/RewardsScreen';

const Tab = createBottomTabNavigator();

const tabIcons = {
  Home: 'home',
  QR: 'camera',
  Events: 'notifications',
  Rewards: 'gift',
};

const TAB_BAR_HEIGHT = 72;
const TAB_BAR_PADDING_BOTTOM = 12;

export default function TabNavigator() {
  const insets = useSafeAreaInsets();

  return (
    <Tab.Navigator
      screenOptions={({ route }) => ({
        headerShown: false,
        tabBarActiveTintColor: colors.red,
        tabBarInactiveTintColor: '#a89b86',
        tabBarStyle: {
          backgroundColor: colors.cream,
          borderTopColor: colors.beige,
          height: TAB_BAR_HEIGHT + insets.bottom,
          paddingTop: 8,
          paddingBottom: TAB_BAR_PADDING_BOTTOM + insets.bottom,
        },
        tabBarLabelStyle: {
          fontSize: 11,
          fontWeight: '700',
        },
        tabBarIcon: ({ color, focused }) => (
          <Ionicons
            name={focused ? tabIcons[route.name] : `${tabIcons[route.name]}-outline`}
            size={22}
            color={color}
          />
        ),
      })}
    >
      <Tab.Screen name="Home" component={HomeScreen} />
      <Tab.Screen name="QR" component={QRScreen} />
      <Tab.Screen name="Events" component={EventsScreen} />
      <Tab.Screen name="Rewards" component={RewardsScreen} />
    </Tab.Navigator>
  );
}
