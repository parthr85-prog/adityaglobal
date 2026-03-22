import { createNativeStackNavigator } from "@react-navigation/native-stack";
import { useEffect, useState } from "react";

import auth from "@react-native-firebase/auth";
import firestore from "@react-native-firebase/firestore";

import { ActivityIndicator, View } from "react-native";

import CompanyDrawer from "../screens/company/CompanyDrawer";
import ContractorDrawer from "../screens/contractor/ContractorDrawer";
import LabourDrawer from "../screens/labour/LabourDrawer";

import ViewListing from "../screens/company/view-listing";
import ViewMyListing from "../screens/company/view-my-listing";
import SubscriptionGuard from "../screens/subscription/SubscriptionGuard";
import SubscriptionScreen from "../screens/subscription/SubscriptionScreen";

import DocumentViewer from "../screens/common/DocumentViewer";
import NotificationScreen from "../screens/common/NotificationsScreen";
import RateUser from "../screens/company/RateUser";



import AuthStack from "./AuthStack";

const Stack = createNativeStackNavigator();

export default function RootNavigator() {

  const [user, setUser] = useState(null);
  const [role, setRole] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
  let unsubscribeUser = null;

  const unsubscribeAuth = auth().onAuthStateChanged((firebaseUser) => {

    if (!firebaseUser) {
      setUser(null);
      setRole(null);
      setLoading(false);
      return;
    }

    setUser(firebaseUser);

    // 🔥 REAL-TIME LISTENER
    unsubscribeUser = firestore()
      .collection("users")
      .doc(firebaseUser.uid)
      .onSnapshot(
        (snap) => {
          if (snap.exists) {
            const data = snap.data();
            setRole(data?.role || null);
          } else {
            setRole(null);
          }
          setLoading(false);
        },
        (error) => {
          console.log("ROLE LISTENER ERROR:", error);
          setRole(null);
          setLoading(false);
        }
      );
  });

  return () => {
    unsubscribeAuth();
    if (unsubscribeUser) unsubscribeUser();
  };
}, []);

  if (loading) {
    return (
      <View style={{flex:1,justifyContent:"center",alignItems:"center"}}>
        <ActivityIndicator />
      </View>
    );
  }

  if (!user || !role) {
    return (
      <Stack.Navigator screenOptions={{ headerShown: false }}>
        <Stack.Screen name="Auth" component={AuthStack} />
      </Stack.Navigator>
    );
  }

  return (
    <Stack.Navigator screenOptions={{ headerShown: false }}>
      {role === "company" && (
        <Stack.Screen name="Company" component={() =>
          <SubscriptionGuard user={user}><CompanyDrawer/></SubscriptionGuard>
        }/>
      )}

      {role === "contractor" && (
        <Stack.Screen name="Contractor" component={() =>
          <SubscriptionGuard user={user}><ContractorDrawer/></SubscriptionGuard>
        }/>
      )}

      {role === "labour" && (
        <Stack.Screen name="Labour" component={() =>
          <SubscriptionGuard user={user}><LabourDrawer/></SubscriptionGuard>
        }/>
      )}

      <Stack.Screen name="SubscriptionScreen" component={SubscriptionScreen} />
      <Stack.Screen name="NotificationScreen" component={NotificationScreen} />
      <Stack.Screen name="DocumentViewer" component={DocumentViewer} />
      <Stack.Screen name="ViewListing" component={ViewListing} />
      <Stack.Screen name="ViewMyListing" component={ViewMyListing} />
      <Stack.Screen name="RateUser" component={RateUser} />
     
    </Stack.Navigator>
  );
}