import firestore from "@react-native-firebase/firestore";
import { useEffect, useState } from "react";
import { ActivityIndicator, View } from "react-native";

import SubscriptionScreen from "./SubscriptionScreen";

export default function SubscriptionGuard({ children, user }) {

  const [checking, setChecking] = useState(true);
  const [active, setActive] = useState(false);

  useEffect(() => {
    if (!user?.uid) return;

    // 🔥 REAL-TIME LISTENER (CRITICAL FIX)
    const unsubscribe = firestore()
      .collection("users")
      .doc(user.uid)
      .onSnapshot(
        (snap) => {

          if (!snap.exists) {
            setActive(false);
            setChecking(false);
            return;
          }

          const data = snap.data();

          // wait until role exists
          if (!data?.role) {
            setChecking(false);
            return;
          }

          const expiresAt = data?.subscription?.expiresAt;

          if (!expiresAt) {
            setActive(false);
          } else {
            const expiryDate = expiresAt.toDate();
            setActive(expiryDate > new Date());
          }

          setChecking(false);
        },
        (error) => {
          console.log("SUBSCRIPTION LISTENER ERROR:", error);
          setActive(false);
          setChecking(false);
        }
      );

    return unsubscribe;

  }, [user?.uid]);

  if (checking) {
    return (
      <View style={{ flex:1, justifyContent:"center", alignItems:"center" }}>
        <ActivityIndicator color="#D4AF37"/>
      </View>
    );
  }

  if (!active) {
    return <SubscriptionScreen />;
  }

  return children;
}