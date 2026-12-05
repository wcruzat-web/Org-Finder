import { useRef, useState } from "react";
import { View } from "react-native";
import { createBottomTabNavigator } from "@react-navigation/bottom-tabs";
import Header from "../components/Header";
import BottomNav from "../components/BottomNav";
import HomeScreen from "../screens/HomeScreen";
import ProfileScreen from "../screens/ProfileScreen.js";
import { ChangePasswordSheet } from "../components/cards";
import { AppModal } from "../components/ui";
import { changePassword } from "../../library/services/authService";
import theme from "../styles/theme-dark";
import OrgList from "../screens/OrgList.js";
import { useNavigation } from "@react-navigation/native";
import MyOrgsList from "../screens/MyOrgsList.js";
import {
  HomeIcon,
  OrgListIcon,
  MyOrgIcon,
  ProfileIcon,
} from "../../assets/icons/NavIcons";

const { colors } = theme;
const Tab = createBottomTabNavigator();

const TABS = [
  { key: "discover", label: "Discover", Icon: HomeIcon },
  { key: "orglists", label: "Org Lists", Icon: OrgListIcon },
  { key: "myorgs", label: "My Orgs", Icon: MyOrgIcon },
  { key: "profile", label: "Profile", Icon: ProfileIcon },
];

function renderNavBar({ state, navigation }) {
  return (
    <BottomNav
      tabs={TABS}
      activeKey={state.routes[state.index].name.toLowerCase()}
      onChange={(key) => {
        const route = state.routes.find((r) => r.name.toLowerCase() === key);
        if (route) navigation.navigate(route.name);
      }}
    />
  );
}

export default function MainTabs() {
  const navigation = useNavigation();
  const changePasswordRef = useRef(null);
  const [successModalVisible, setSuccessModalVisible] = useState(false);
  const [successMessage, setSuccessMessage] = useState("");

  const handleChangePassword = async ({ currentPassword, newPassword }) => {
    try {
      const result = await changePassword(currentPassword, newPassword);

      console.log(newPassword);
      setSuccessMessage(
        result.message || "Your password has been changed successfully.",
      );
      setSuccessModalVisible(true);
      return result;
    } catch (error) {
      console.log(error);
      console.log(currentPassword + " " + newPassword);
      throw error;
    }
  };

  return (
    <View style={{ flex: 1 }}>
      <Tab.Navigator
        initialRouteName="Discover"
        tabBar={renderNavBar}
        screenOptions={{
          headerTransparent: true,
          header: ({ options }) => (
            <Header
              title={options.title}
              onIconPress={() => navigation.navigate("Notifications")}
            />
          ),
          sceneStyle: { backgroundColor: colors.background },
        }}
      >
        <Tab.Screen
          name="Discover"
          component={HomeScreen}
          options={{ title: "Discover" }}
        />

        <Tab.Screen
          name="OrgLists"
          component={OrgList}
          options={{ title: "Organizations" }}
        />

        <Tab.Screen
          name="MyOrgs"
          component={MyOrgsList}
          options={{ title: "My Organizations" }}
        />

        <Tab.Screen name="Profile" options={{ title: "Profile" }}>
          {(props) => (
            <ProfileScreen {...props} changePasswordRef={changePasswordRef} />
          )}
        </Tab.Screen>
      </Tab.Navigator>

      <ChangePasswordSheet
        ref={changePasswordRef}
        onSubmit={handleChangePassword}
      />

      <AppModal
        visible={successModalVisible}
        title="Success"
        message={successMessage}
        type="alert"
        confirmText="OK"
        onConfirm={() => setSuccessModalVisible(false)}
        onClose={() => setSuccessModalVisible(false)}
      />
    </View>
  );
}
